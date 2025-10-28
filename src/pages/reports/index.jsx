import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  Box,
  Grid,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import { useLocation } from "react-router-dom";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import DownloadIcon from "@mui/icons-material/Download";
import moment from "moment";
import dayjs from "dayjs";
import useAuth from "../../hooks/useAuth";
import useSnackbar from "../../hooks/useSnackbar";
import RoundedButton from "../../components/button/roundedButton";
import SemiBoldText from "../../components/typography/semiBoldText";
import RegularText from "../../components/typography/regularText";
import AutoComplete from "../../components/input/autoComplete";
import DateTimePicker from "../../components/input/dateTimePicker";
import therapistService from "../../services/therapistService";
import neurosurgeryService from "../../services/neurosurgeryService";

const ReportsPage = () => {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const id = query.get("id");

  const { id: therapistIdFromHook } = useAuth() || {};

  const [caretaker, setCaretaker] = useState(id || "");
  const [patientList, setPatientList] = useState([]);
  const [fromDate, setFromDate] = useState(dayjs());
  const [toDate, setToDate] = useState(dayjs());
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const { showSnackbar } = useSnackbar();

  // keep track of created object URLs so we can revoke them on unmount
  const createdUrlsRef = useRef(new Set());

  // fetch patient / caretaker list
  const fetchCaretaker = async () => {
    setFetchLoading(true);
    try {
      const response = await therapistService.getTherapistPatients();
      if (response?.success && Array.isArray(response.caretakerProfiles)) {
        const caretakers = response.caretakerProfiles.map((c) => ({
          label: c?.basicDetails?.patientName || "Unknown",
          value: c?._id,
        }));
        setPatientList(caretakers);
      } else {
        setPatientList([]);
      }
    } catch (err) {
      console.error("Error fetching caretakers:", err);
      setPatientList([]);
    } finally {
      setFetchLoading(false);
    }
  };

  useEffect(() => {
    fetchCaretaker();

    // cleanup on unmount: revoke all created object URLs
    return () => {
      createdUrlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch (e) {
          console.error(e);
        }
      });
      createdUrlsRef.current.clear();
    };
  }, []);

  // helper to update a specific request row (immutably)
  const updateRequestRow = (index, patch) => {
    setRequests((prev) => {
      const copy = [...prev];
      if (!copy[index]) return prev;
      copy[index] = { ...copy[index], ...patch };
      return copy;
    });
  };

  // Request the BI report; optimistic UI and store the PDF blob URL for download
  const handleRequestReport = async () => {
    if (!fromDate || !toDate) {
      showSnackbar("Please pick both From and To dates.", "error");
      return;
    }
    if (moment(toDate).isBefore(moment(fromDate), "day")) {
      showSnackbar("End date cannot be earlier than start date.", "error");
      return;
    }

    const therapistId = therapistIdFromHook;

    if (!caretaker) {
      showSnackbar("Please choose a patient / caretaker", "error");
      return;
    }
    if (!therapistId) {
      showSnackbar("No therapist id found in storage.", "error");
      return;
    }

    // optimistic insert at top
    const childName =
      patientList.find((c) => c.value === caretaker)?.label || "Unknown";
    const periodFrom = fromDate.format("YYYY-MM-DD");
    const periodTo = toDate.format("YYYY-MM-DD");

    const newRow = {
      childName,
      periodFrom,
      periodTo,
      status: "Generating Report...", // will update later
      caretaker,
      fileUrl: null, // will store blob URL when ready
      createdAt: new Date().toISOString(),
    };

    setRequests((prev) => [newRow, ...prev]);
    const rowIndex = 0; // newest row

    setLoading(true);
    try {
      const payload = {
        therapist_id: String(therapistId),
        caretaker_id: String(caretaker),
        start_date: periodFrom,
        end_date: periodTo,
      };

      console.log("🟢 Requesting BI report:", payload);

      const response = await neurosurgeryService.getReports(payload);

      if (!response.ok) {
        showSnackbar(`Server returned ${response?.status}: ${response?.message}`, "error");
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/pdf")) {
        throw new Error("Response is not a valid PDF file");
      }

      const arrayBuffer = await response.arrayBuffer();
      const blob = new Blob([new Uint8Array(arrayBuffer)], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      createdUrlsRef.current.add(url);

      updateRequestRow(rowIndex, {
        status: "Ready to Download",
        fileUrl: url,
      });
    } catch (err) {
      console.error("BI Download failed:", err);
      updateRequestRow(rowIndex, { status: "Failed to Generate" });
      showSnackbar(err.message || "Could not generate the BI report.", "error");
    } finally {
      setLoading(false);
    }
  };

  const triggerDownload = (url, fileName) => {
    // download via anchor
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Download a report already generated and stored in the request row
  const handleDownloadFromRow = (item) => {
    if (!item?.fileUrl) {
      showSnackbar(
        "Report not yet available. Please request it first.",
        "error"
      );
      return;
    }
    const safeStart = (item.periodFrom || "").replace(/[:\s]/g, "-");
    const safeEnd = (item.periodTo || "").replace(/[:\s]/g, "-");
    const fileName = `bi_report_${
      item.caretaker || "caretaker"
    }_${safeStart}_${safeEnd}.pdf`;
    triggerDownload(item.fileUrl, fileName);
  };

  const tableData = useMemo(() => requests, [requests]);

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <Grid container spacing={2} alignItems="center">
        <Grid size={{ xs: 12, md: 3 }}>
          <SemiBoldText>Patient Name</SemiBoldText>
        </Grid>

        <Grid size={{ xs: 12, md: 9 }}>
          <AutoComplete
            options={patientList}
            loading={fetchLoading}
            value={caretaker}
            onChange={(v) => setCaretaker(v)}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 3 }}>
          <SemiBoldText>Select Period</SemiBoldText>
        </Grid>

        <Grid size={{ xs: 6, md: 4 }}>
          <DateTimePicker value={fromDate} onChange={(v) => setFromDate(v)} />
        </Grid>

        <Grid size={{ xs: 6, md: 5 }}>
          <DateTimePicker value={toDate} onChange={(v) => setToDate(v)} />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Box sx={{ mt: 2 }}>
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <RoundedButton
                onClick={handleRequestReport}
                disabled={loading}
                sx={{
                  width: { xs: "100%", sm: "15em" },
                }}
                startIcon={loading ? <CircularProgress size={18} /> : null}
              >
                {loading ? "Requesting..." : "Request Report"}
              </RoundedButton>
            </Box>
            <SemiBoldText>View Requested Download</SemiBoldText>
          </Box>
        </Grid>
      </Grid>

      {/* Table */}
      <Box sx={{ mt: 3 }}>
        <TableContainer
          sx={{
            border: "1px solid #000",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell
                  align="center"
                  sx={{
                    fontFamily: "semibold",
                    color: "#000",
                    fontSize: FONT_SIZE.TITLE,
                  }}
                >
                  Child Name
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontFamily: "semibold",
                    color: "#000",
                    fontSize: FONT_SIZE.TITLE,
                  }}
                >
                  Period
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontFamily: "semibold",
                    color: "#000",
                    fontSize: FONT_SIZE.TITLE,
                  }}
                >
                  Status
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {tableData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    align="center"
                    sx={{
                      py: 4,
                      fontFamily: "regular",
                      color: "#000",
                      fontSize: FONT_SIZE.BODY,
                    }}
                  >
                    No reports requested yet.
                  </TableCell>
                </TableRow>
              ) : (
                tableData.map((item, idx) => {
                  const startISO = item.periodFrom;
                  const endISO = item.periodTo;
                  return (
                    <TableRow key={idx}>
                      <TableCell
                        align="center"
                        sx={{
                          fontFamily: "regular",
                          color: "#000",
                          fontSize: FONT_SIZE.BODY,
                        }}
                      >
                        {item.childName}
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{
                          fontFamily: "regular",
                          color: "#000",
                          fontSize: FONT_SIZE.BODY,
                        }}
                      >
                        {moment(startISO).format("DD-MM-YYYY")} to{" "}
                        {moment(endISO).format("DD-MM-YYYY")}
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{
                          fontFamily: "regular",
                          color: "#000",
                          fontSize: FONT_SIZE.BODY,
                        }}
                      >
                        <RegularText>{item.status}</RegularText>
                        {item.fileUrl && (
                          <RoundedButton
                            startIcon={<DownloadIcon />}
                            onClick={() => handleDownloadFromRow(item)}
                            disabled={
                              loading || item.status === "Generating Report..."
                            }
                            sx={{ mt: 1, width: "fit-content", px: 4 }}
                          >
                            {loading ? "Please wait..." : "Download BI Report"}
                          </RoundedButton>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
};

export default ReportsPage;
