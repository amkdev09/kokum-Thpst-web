// pages/AppointmentSchedulePage.jsx
import React, { useCallback, useEffect, useState } from "react";
import {
  Container,
  Card,
  CardContent,
  Grid,
  Button,
  Stack,
  Skeleton,
  CircularProgress,
  Alert,
} from "@mui/material";
import dayjs from "dayjs";
import therapistService from "../../services/therapistService";
import { useLocation, useNavigate } from "react-router-dom";
import SemiBoldText from "../../components/typography/semiBoldText";
import RoundedButton from "../../components/button/roundedButton";
import NormalInput from "../../components/input/normalInput";
import useSnackbar from "../../hooks/useSnackbar";
import DateTimePicker from "../../components/input/dateTimePicker";
import AutoComplete from "../../components/input/autoComplete";

const to24Hour = (dateObj) => dayjs(dateObj).format("HH:mm");

export default function AppointmentSchedulePage() {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  const sltCaretakerId = query.get("id");
  const navigate = useNavigate();

  const [caretaker, setCaretaker] = useState(sltCaretakerId || "");
  const [patientList, setPatientList] = useState([]); // [{label, value}]
  const [patientData, setPatientData] = useState(null); // raw API caretakers
  const [loading, setLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [startTime, setStartTime] = useState(dayjs());
  const { showSnackbar } = useSnackbar();

  const [patientProfile, setPatientProfile] = useState({
    id: "",
    caretakerName: "",
  });

  const [error, setError] = useState(null);

  const fetchCaretaker = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await therapistService.getTherapistPatients();
      if (response?.success && Array.isArray(response.caretakerProfiles)) {
        const caretakers = response.caretakerProfiles
          .map((c) => ({
            label: c?.basicDetails?.patientName,
            value: c?._id,
          }))
          .filter(Boolean);
        setPatientData(response.caretakerProfiles);
        setPatientList(caretakers);

        if (sltCaretakerId) {
          const found = response.caretakerProfiles?.find(
            (c) => c?._id === sltCaretakerId
          );
          const { basicDetails, name } = found || {};
          if (basicDetails)
            setPatientProfile({
              id: basicDetails.patientId,
              caretakerName: name,
            });
        }
      } else {
        setPatientList([]);
      }
    } catch (err) {
      console.log("err: ", err);
      setError("Failed to load patients");
      setPatientList([]);
    } finally {
      setLoading(false);
    }
  }, [sltCaretakerId]);

  useEffect(() => {
    fetchCaretaker();
  }, [fetchCaretaker]);

  const onSelectCaretaker = (caretakerId) => {
    console.log("caretakerId: ", caretakerId);
    setCaretaker(caretakerId);
    const found = patientData?.find((c) => c?._id === caretakerId) || {};
    const { basicDetails, name } = found;
    if (basicDetails)
      setPatientProfile({ id: basicDetails.patientId, caretakerName: name });
  };

  const onSchedule = async () => {
    if (!caretaker) {
      showSnackbar("Please select a caretaker.", "error");
      return;
    }

    if (notes.length > 500) {
      showSnackbar("Notes cannot exceed 500 characters.", "error");
      return;
    }

    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const selected = new Date(selectedDate);
    const start = new Date(startTime);

    if (selected.setHours(0, 0, 0, 0) < now.setHours(0, 0, 0, 0)) {
      showSnackbar("Please select today or a future date.", "error");
      return;
    }

    const isSameDay =
      selected.getFullYear() === now.getFullYear() &&
      selected.getMonth() === now.getMonth() &&
      selected.getDate() === now.getDate();

    if (isSameDay && start <= oneHourLater) {
      showSnackbar("Start time must be at least 1 hour from now.", "error");
      return;
    }

    const appointmentAt = new Date(
      selected.getFullYear(),
      selected.getMonth(),
      selected.getDate(),
      start.getHours(),
      start.getMinutes(),
      start.getSeconds(),
      start.getMilliseconds()
    );

    try {
      setCreateLoading(true);
      const found = patientData?.find((p) => p._id === caretaker);
      const payload = {
        caretakerName: patientProfile.caretakerName,
        patientId: found?.basicDetails?._id,
        patientName: patientList.find((c) => c.value === caretaker)?.label,
        patientEmail: found?.email,
        appointmentAt,
        date: selectedDate,
        time: to24Hour(startTime.toDate()),
        notes,
      };

      const appointment = await therapistService.createAppointment(payload);
      if (appointment?.success) {
        showSnackbar("Appointment scheduled successfully!", "success");
        if (typeof navigate === "function") navigate("/appointments");
      }
    } catch (err) {
      console.log("err: ", err);
      // Log or show error UI
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <Container maxWidth="lg">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card variant="outlined" sx={{ borderRadius: 2, mt: 4 }}>
        <CardContent>
          {loading ? (
            <Stack spacing={2}>
              <Skeleton variant="text" width={120} height={24} />
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="text" width={90} height={24} />
              <Skeleton variant="rounded" height={100} />
              <Skeleton variant="text" width={90} height={24} />
              <Skeleton variant="rounded" height={56} />
              <Skeleton variant="text" width={90} height={24} />
              <Skeleton variant="rounded" height={150} />
            </Stack>
          ) : (
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <SemiBoldText mb={1}>Patient Name</SemiBoldText>
                <AutoComplete
                  options={patientList}
                  value={caretaker}
                  onChange={(val) => onSelectCaretaker(val || "")}
                />
              </Grid>

              {/* Patient ID (readonly) */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <SemiBoldText mb={1}>Patient ID</SemiBoldText>
                <NormalInput
                  fullWidth
                  value={patientProfile.id}
                  placeholder="Patient id"
                  InputProps={{ readOnly: true }}
                />
              </Grid>

              {/* Caretaker Name (readonly) */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <SemiBoldText mb={1}>Caretaker Name</SemiBoldText>
                <NormalInput
                  fullWidth
                  value={patientProfile.caretakerName}
                  placeholder="Enter Name"
                  InputProps={{ readOnly: true }}
                />
              </Grid>

              {/* Date and Time */}

              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={1}>
                  <SemiBoldText>
                    Date <span style={{ color: "#6B7280" }}>(DD/MM/YYYY)</span>
                  </SemiBoldText>
                  <DateTimePicker
                    value={selectedDate}
                    onChange={(v) => v && setSelectedDate(v)}
                  />
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={1}>
                  <SemiBoldText>
                    Time{" "}
                    <span style={{ color: "#6B7280" }}>(hours/minutes)</span>
                  </SemiBoldText>
                  <DateTimePicker
                    value={startTime}
                    onChange={(v) => v && setStartTime(v)}
                    type={"time"}
                  />
                </Stack>
              </Grid>

              {/* Notes with Clear */}
              <Grid size={{ xs: 12 }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  mb={1}
                >
                  <SemiBoldText>Add Notes</SemiBoldText>
                  {notes && (
                    <Button
                      color="error"
                      onClick={() => setNotes("")}
                      size="small"
                      sx={{
                        textTransform: "none",
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </Stack>
                <NormalInput
                  fullWidth
                  placeholder="Add Notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  multiline
                  minRows={2}
                />
              </Grid>

              {/* CTA */}
              <Grid size={{ xs: 12 }} textAlign="center">
                <RoundedButton
                  sx={{ width: "30em" }}
                  onClick={() => {
                    if (createLoading) return;
                    onSchedule();
                  }}
                >
                  {createLoading ? (
                    <Stack direction="row" gap={1} alignItems="center">
                      <CircularProgress size={18} sx={{ color: "#0B726E" }} />
                      <span>Scheduling...</span>
                    </Stack>
                  ) : (
                    "Schedule Appointment"
                  )}
                </RoundedButton>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
