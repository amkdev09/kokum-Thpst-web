import React, { useState } from "react";
import {
  Box,
  Card,
  Typography,
  Button,
  Divider,
  Stack,
  Collapse,
  alpha,
  Modal,
  Paper,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import BarIcon from "../assets/svg/barIcon.svg";
import DiagnosisIcon from "../assets/svg/diagnosis.svg";
import ProgressReportIcon from "../assets/svg/progress-report.svg";
import { useNavigate } from "react-router-dom";
import usePatient from "../hooks/usePatient";
import PolarChart from "./polarChart";
import RegularText from "./typography/regularText";
import SemiBoldText from "./typography/semiBoldText";
import RoundedButton from "./button/roundedButton";
import { ChartColors } from "../constant/appColors";
import { FONT_SIZE } from "../constant/lookUpConstant";

const PatientCard = ({ patient, index }) => {
  const navigate = useNavigate();
  const { setPatient } = usePatient();

  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up("md"));
  const isSmUp = useMediaQuery(theme.breakpoints.up("sm"));

  let cardsPerRow = 1;
  if (isMdUp) cardsPerRow = 3;
  else if (isSmUp) cardsPerRow = 2;

  const isInFirstRow = index < cardsPerRow;

  const [expand, setExpand] = useState(isInFirstRow);
  const [diagnosisModalVisible, setDiagnosisModalVisible] = useState(false);
  const [diagnosisContent, setDiagnosisContent] = useState({
    text: "",
    fileUrl: "",
  });

  const {
    patientId = "",
    patientCode = "",
    caretakerId = "",
    patientName = "",
    patientAge = null,
    patientGender = "",
    caretakerName = "",
    caretakerEmail = "",
    therapyType = "",
    DailyActivities = [],
    journeyEntries = [],
    activity = "",
    interest = "",
    aggressionValue = "",
    aggression = "",
    diagnosisReport,
  } = (() => {
    const bd = patient?.basicDetails ?? {};
    const cd = patient?.childDetails ?? {};
    const ct = patient?.caretaker ?? {};

    // Fix: journeyEntries should be an array of values if journeyEntries[0] exists
    let journey = [];
    if (Array.isArray(patient?.journeyEntries) && patient.journeyEntries[0]) {
      journey = Object.values(patient.journeyEntries[0]);
    }

    // Fix: activities should be an array of strings
    const firstActivities =
      Array.isArray(patient.activities) && patient.activities.length > 0
        ? patient.activities.slice(0, 3).map((a) => a?.name ?? "")
        : [];

    const activity = patient?.preferred[0]?.activities?.join(", ") ?? "--";
    const interest = patient?.preferred[0]?.interests?.join(", ") ?? "--";

    const dReport = {
      text: bd?.diagnosisReportText ?? "",
      fileUrl: bd?.diagnosisReportFile?.fileUrl ?? "",
    };

    return {
      patientId: bd._id ?? "",
      patientCode: bd.patientId ?? "",
      caretakerId: ct._id ?? "",
      patientName: bd.patientName ?? "",
      patientAge: cd.age ?? null,
      patientGender: cd.gender ? cd.gender.charAt(0).toUpperCase() : "",
      caretakerName: ct.name ?? "",
      caretakerEmail: ct.email ?? "",
      therapyType: Array.isArray(cd.therapyDetails)
        ? cd.therapyDetails.join(", ")
        : "",
      journeyEntries: journey,
      DailyActivities: firstActivities,
      activity,
      interest,
      aggressionValue: cd.aggressionValue ?? "",
      aggression: cd.aggression ?? "",
      diagnosisReport: dReport,
    };
  })();

  const handleExplore = () => {
    const patientData = {
      patientId,
      patientName,
      patientAge,
      patientGender,
      caretakerName,
      caretakerEmail,
      caretakerId,
      therapyType,
      patientCode,
    };

    setPatient(patientData);
    navigate(`/patientDetails`);
  };

  const openDiagnosisModal = (diagnosisReport = {}) => {
    const text = diagnosisReport?.text || "No diagnosis text available.";
    const fileUrl = diagnosisReport?.fileUrl || "";
    setDiagnosisContent({ text, fileUrl });
    setDiagnosisModalVisible(true);
  };

  return (
    <Card
      onClick={() => setExpand((prev) => !prev)}
      sx={{
        mb: 3,
        p: 2,
        borderRadius: 5,
        boxShadow: 3,
        transition: "all 0.3s ease",
        cursor: "pointer",
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <SemiBoldText>{patientName}</SemiBoldText>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <RegularText>
            {patientAge || "--"} yr / {patientGender || "--"}
          </RegularText>
        </Box>
      </Box>

      <Divider
        sx={{
          my: 1,
          height: 3,
          mx: -2,
          backgroundColor: "primary.main",
        }}
      />

      <RegularText color="primary.hlt_main">
        {therapyType || "No Diagnosis"}
      </RegularText>
      <Collapse in={expand} timeout="auto" unmountOnExit>
        <Box sx={{ mt: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
            <PolarChart
              values={journeyEntries?.length > 0 ? journeyEntries : null}
            />
            <Stack spacing={0.7}>
              <SemiBoldText>Daily Activity</SemiBoldText>
              {DailyActivities?.length <= 0 ? (
                <RegularText color="text.secondary">No activity</RegularText>
              ) : (
                DailyActivities.map((act, index) => (
                  <Box
                    key={index}
                    sx={{ display: "flex", alignItems: "center", gap: 1 }}
                  >
                    <Box
                      sx={{
                        width: 14,
                        height: 10,
                        bgcolor: alpha(ChartColors[index], 0.3),
                        borderRadius: 5,
                      }}
                    />
                    <RegularText>{act}</RegularText>
                  </Box>
                ))
              )}
            </Stack>
          </Box>

          <Box sx={{ display: "flex", gap: 1, mb: 1 }}>
            <SemiBoldText>Activity:</SemiBoldText>
            <RegularText
              sx={{
                backgroundColor: "secondary.light_error",
                px: 1,
                borderRadius: 1,
              }}
            >
              {activity}
            </RegularText>
          </Box>

          <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
            <SemiBoldText>Interest:</SemiBoldText>
            <RegularText
              sx={{
                backgroundColor: "secondary.light_error",
                px: 1,
                borderRadius: 1,
              }}
            >
              {interest}
            </RegularText>
          </Box>
        </Box>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-evenly",
            alignItems: "start",
          }}
        >
          <RoundedButton sx={{ width: 200 }} onClick={handleExplore}>
            Explore More
          </RoundedButton>
          <Button
            sx={{
              p: 0,
              display: "flex",
              flexDirection: "column",
              color: "primary.black",
              fontFamily: "regular",
              fontSize: "0.8rem",
              textTransform: "none",
              lineHeight: 1.2,
            }}
            onClick={() => openDiagnosisModal(diagnosisReport || {})}
          >
            <img
              src={DiagnosisIcon}
              width={"36em"}
              height={"36em"}
              alt="diagnosisIcon"
            />
            Diagnosis <br /> Report
          </Button>
          <Button
            sx={{
              p: 0,
              display: "flex",
              flexDirection: "column",
              color: "primary.black",
              fontFamily: "regular",
              fontSize: "0.8rem",
              textTransform: "none",
              lineHeight: 1.2,
            }}
            onClick={() => navigate(`/reports/?id=${caretakerId}`)}
          >
            <img
              src={ProgressReportIcon}
              width={"36em"}
              height={"36em"}
              alt="progressIcon"
            />
            Progress <br />
            Report
          </Button>
        </Box>
      </Collapse>

      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 2 }}>
        <img src={BarIcon} alt="medalIcon" />
        <SemiBoldText sx={{ fontSize: 18 }}>
          {aggressionValue || "0"}%
        </SemiBoldText>
        <RegularText>{aggression || "No Aggression"}</RegularText>
      </Box>
      <Modal
        open={diagnosisModalVisible}
        onClose={() => setDiagnosisModalVisible(false)}
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          bgcolor: "rgba(0, 0, 0, 0.07)",
          p: 2,
        }}
      >
        <Paper
          sx={{
            width: "100%",
            maxWidth: 640,
            bgcolor: "#fff",
            borderRadius: 2,
            p: 3,
            boxShadow: 5,
            outline: "none",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <SemiBoldText>Diagnosis Report</SemiBoldText>

          <Box
            sx={{
              maxHeight: 300,
              overflowY: "auto",
              mb: 2,
            }}
          >
            <RegularText>
              {diagnosisContent.text || "No diagnosis text available."}
            </RegularText>
          </Box>

          <Box sx={{ display: "flex", gap: 2 }}>
            <Button
              variant="outlined"
              fullWidth
              onClick={() => setDiagnosisModalVisible(false)}
              sx={{
                borderColor: "#E6E6E6",
                color: "primary.main",
                "&:hover": {
                  borderColor: "#0B726E",
                  bgcolor: "#f9f9f9",
                },
              }}
            >
              Close
            </Button>
            {diagnosisContent.fileUrl && (
              <Button
                variant="contained"
                sx={{ backgroundColor: "primary.label", color: "secondary" }}
                fullWidth
                onClick={() => window.open(diagnosisContent.fileUrl, "_blank")}
              >
                Open Report File
              </Button>
            )}
          </Box>
        </Paper>
      </Modal>
    </Card>
  );
};

export default PatientCard;
