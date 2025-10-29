// TherapyPlanPage.jsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Grid,
  Paper,
  Typography,
  IconButton,
  CircularProgress,
  Stack,
  AppBar,
  Container,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { Close } from "@mui/icons-material";
import { today } from "../../utils/helper";
import { SPACING } from "../../constant/lookUpConstant";
import api from "../../utils/axios";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import AttachmentIcon from "@mui/icons-material/Attachment";
import ChildDetailCard from "../../components/childDetailCard";
import patientService from "../../services/patientService";
import useSnackbar from "../../hooks/useSnackbar";
import SemiBoldText from "../../components/typography/semiBoldText";
import NormalInput from "../../components/input/normalInput";
import NormalButton from "../../components/button/normalButton";
import RoundedButton from "../../components/button/roundedButton";
import RegularText from "../../components/typography/regularText";
import ParallelCalendar from "../../components/parallelCalendar";
import DateTimePicker from "../../components/input/dateTimePicker";
import AutoComplete from "../../components/input/autoComplete";
import usePatient from "../../hooks/usePatient";
import dayjs from "dayjs";

const PALETTE = {
  primary: "#042F8A",
  accentPink: "#FF5A82",
  softBlue: "#EFF9FD",
  cardBorder: "rgba(44,127,255,0.08)",
  bg: "#F9F9FB",
  inputBorder: "#EEF2FF",
  greenCTA: "#0B726E",
};

const CATEGORY_OPTIONS = [
  { label: "Physical Therapy", value: "Physical" },
  { label: "Occupational Therapy", value: "Occupational" },
  { label: "Speech Therapy", value: "Speech" },
];

const blankHomeCare = () => ({
  title: "",
  category: "",
  instructions: "",
  reference: null,
});

export default function TherapyPlanPage() {
  const navigate = useNavigate();
  const { patient } = usePatient();

  const caretakerId = patient?.caretakerId;
  const patientId = patient?.patientCode;
  const { showSnackbar } = useSnackbar();

  const [startTime, setStartTime] = useState(dayjs());
  const [endTime, setEndTime] = useState(dayjs());

  const [therapyNotes, setTherapyNotes] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");

  const [goalOne, setGoalOne] = useState("");
  const [goalTwo, setGoalTwo] = useState("");
  const [showShortComment, setShowShortComment] = useState(false);
  const [showLongComment, setShowLongComment] = useState(false);
  const [shortTermComment, setShortTermComment] = useState("");
  const [longTermComment, setLongTermComment] = useState("");

  const [homeCarePlans, setHomeCarePlans] = useState([blankHomeCare()]);
  const [latestPlanId, setLatestPlanId] = useState(null);
  const [prefillLoading, setPrefillLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchLatestPlan = async () => {
      if (!patientId) return;
      setPrefillLoading(true);
      try {
        const res = await patientService.getTherapyPlanById(patientId);
        const latest = res?.therapyPlans || {};
        setGoalOne(latest?.shortTermGoals || "");
        setGoalTwo(latest?.longTermGoals || "");
        setShortTermComment(latest?.shortTermComments || "");
        setLongTermComment(latest?.longTermComments || "");
        setShowShortComment(!!latest?.shortTermComments);
        setShowLongComment(!!latest?.longTermComments);
        setGeneralNotes(latest?.generalNotes || "");

        const mapped =
          (latest?.homeCarePlans || []).map((p) => ({
            title: p?.title || "",
            category: p?.assignedCategory || "",
            instructions: p?.instructions || "",
            reference: null,
          })) || [];

        setHomeCarePlans(mapped.length ? mapped : [blankHomeCare()]);
        setLatestPlanId(latest?._id || null);
      } catch (e) {
        console.warn("prefill error", e);
      } finally {
        setPrefillLoading(false);
      }
    };
    fetchLatestPlan();
  }, [patientId]);

  const handleAddPlan = () => setHomeCarePlans((s) => [...s, blankHomeCare()]);

  const handleRemovePlan = (index) =>
    setHomeCarePlans((s) => s.filter((_, i) => i !== index));

  const handleHomeCareChange = (index, field, value) => {
    setHomeCarePlans((s) => {
      const next = [...s];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleFilePick = (index, file) => {
    if (!file) return;
    handleHomeCareChange(index, "reference", {
      file,
      name: file.name,
      size: file.size,
      type: file.type,
    });
  };

  const buildPayload = () => ({
    patientId,
    caretakerId,
    planDate: new Date(today()),
    startTime: startTime,
    endTime: endTime,
    therapyNotes: therapyNotes || "",
    shortTermGoals: goalOne || "",
    shortTermComments: shortTermComment || "",
    longTermGoals: goalTwo || "",
    longTermComments: longTermComment || "",
    generalNotes: generalNotes || "",
    homeCarePlans: homeCarePlans.map((p) => ({
      title: p.title || "",
      assignedCategory: p.category || "",
      instructions: p.instructions || "",
    })),
  });

  const handleSubmit = async () => {
    try {
      if (!caretakerId || !patientId) {
        showSnackbar("Missing patient or caretaker id.", "error");
        return;
      }
      setSubmitting(true);

      const basePayload = buildPayload();
      const files = homeCarePlans.map((p) => p.reference?.file).filter(Boolean);

      if (files.length > 0) {
        const form = new FormData();
        Object.entries(basePayload).forEach(([k, v]) => {
          if (k === "homeCarePlans") return;
          if (v !== undefined && v !== null) form.append(k, String(v));
        });
        form.append("homeCarePlans", JSON.stringify(basePayload.homeCarePlans));
        files.forEach((file, idx) => {
          const name = file.name || `attachment-${idx + 1}`;
          form.append("attachments", file, name);
        });
        await api.post("/therapy-plan", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.post("/therapy-plan", basePayload);
      }

      showSnackbar("Therapy plan created successfully.", "success");
      navigate(`/therapyPlans/last`);
    } catch (err) {
      console.error("submit error", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to submit therapy plan.";
      showSnackbar(msg || "Failed to submit therapy plan.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => navigate(-1);

  return (
    <Container maxWidth="lg" sx={{ mb: SPACING.MD }}>
      <AppBar position="static" color="transparent" elevation={0}>
        <Box sx={{ width: "50%", mx: "auto", mb: 2 }}>
          <ChildDetailCard
            childData={{
              name: patient?.patientName,
              age: patient?.patientAge,
              gender: patient?.patientGender,
              caretakerName: patient?.caretakerName,
            }}
          />
        </Box>
      </AppBar>

      <ParallelCalendar selectedDate={today()} />
      {/* Prefill notice */}
      <Box sx={{ maxWidth: 1200, mx: "auto", mb: 2 }}>
        {prefillLoading ? (
          <Box display="flex" gap={1} alignItems="center">
            <CircularProgress size={18} />
            <SemiBoldText>Checking previous plans…</SemiBoldText>
          </Box>
        ) : latestPlanId ? (
          <RegularText color="primary.hlt_main">
            Goals and Home care plans are prefilled from last therapy plan.
          </RegularText>
        ) : null}
      </Box>

      <Stack spacing={2}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <SemiBoldText>Start Time</SemiBoldText>
              <DateTimePicker
                value={startTime}
                onChange={(t) => t && setStartTime(t)}
                type="time"
              />
            </Stack>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={2}>
              <SemiBoldText>End Time</SemiBoldText>
              <DateTimePicker
                value={endTime}
                onChange={(t) => t && setEndTime(t)}
                type="time"
              />
            </Stack>
          </Grid>
        </Grid>

        {/* Therapy notes */}
        <Stack spacing={2}>
          <SemiBoldText>Therapy Notes</SemiBoldText>
          <NormalInput
            multiline
            minRows={2}
            placeholder="Type therapy notes"
            value={therapyNotes}
            onChange={(e) => setTherapyNotes(e.target.value)}
          />
        </Stack>

        {/* Goals */}
        <Stack spacing={2}>
          <SemiBoldText>Goals</SemiBoldText>
          <Paper
            sx={{
              p: 2,
              borderRadius: 2,
              border: `1px solid ${PALETTE.inputBorder}`,
            }}
          >
            <SemiBoldText>Short Term Goals</SemiBoldText>
            <NormalInput
              multiline
              minRows={2}
              placeholder="Enter short-term goals"
              value={goalOne}
              onChange={(e) => setGoalOne(e.target.value)}
              sx={{ my: 1 }}
            />
            <NormalButton
              variant="text"
              onClick={() => {
                if (!showShortComment) {
                  setShowShortComment(true);
                }
              }}
              sx={{ color: "primary.hlt_main" }}
            >
              {showShortComment ? "Comment" : "Add Comment"}
            </NormalButton>
            {showShortComment && (
              <NormalInput
                multiline
                placeholder="Short term goal comment"
                value={shortTermComment}
                onChange={(e) => {
                  if (!e.target.value) {
                    setShowShortComment(false);
                    setShortTermComment("");
                  } else {
                    setShortTermComment(e.target.value);
                  }
                }}
                sx={{ mt: 1 }}
              />
            )}
          </Paper>

          <Paper
            sx={{
              p: 2,
              borderRadius: 2,
              border: `1px solid ${PALETTE.inputBorder}`,
            }}
          >
            <SemiBoldText>Long Term Goals</SemiBoldText>
            <NormalInput
              multiline
              minRows={2}
              placeholder="Enter long-term goals"
              value={goalTwo}
              onChange={(e) => setGoalTwo(e.target.value)}
              sx={{ my: 1 }}
            />
            <NormalButton
              variant="text"
              onClick={() => {
                if (!showLongComment) {
                  setShowLongComment(true);
                }
              }}
              sx={{ color: "primary.hlt_main" }}
            >
              {showLongComment ? "Comment" : "Add Comment"}
            </NormalButton>
            {showLongComment && (
              <NormalInput
                multiline
                placeholder="Long term goal comment"
                value={longTermComment}
                onChange={(e) => {
                  if (!e.target.value) {
                    setShowLongComment(false);
                    setLongTermComment("");
                  } else {
                    setLongTermComment(e.target.value);
                  }
                }}
                sx={{ mt: 1 }}
              />
            )}
          </Paper>
        </Stack>

        {/* Home care plans */}
        <Stack spacing={2}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <SemiBoldText>Home Care Plan</SemiBoldText>
            <NormalButton
              variant="text"
              startIcon={<AddCircleOutlineIcon />}
              onClick={handleAddPlan}
              sx={{
                color: "primary.icon",
              }}
            >
              Add
            </NormalButton>
          </Box>

          <Stack spacing={2}>
            {homeCarePlans.map((plan, idx) => (
              <Paper
                key={idx}
                sx={{
                  p: 2,
                  pt: 4,
                  bgcolor: "#F6F9FF",
                  borderRadius: 1.5,
                  border: "1px solid #EEF2FF",
                  position: "relative",
                }}
              >
                <RegularText
                  color="text.secondary"
                  sx={{
                    position: "absolute",
                    top: 1,
                    left: 4,
                  }}
                >
                  #{idx + 1}
                </RegularText>
                {homeCarePlans.length > 1 && (
                  <IconButton
                    size="small"
                    onClick={() => handleRemovePlan(idx)}
                    sx={{ position: "absolute", top: 4, right: 4 }}
                  >
                    <Close />
                  </IconButton>
                )}

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <SemiBoldText sx={{ mb: 1 }}>Title</SemiBoldText>
                    <NormalInput
                      fullWidth
                      size="small"
                      placeholder="Enter Title"
                      value={plan.title}
                      onChange={(e) =>
                        handleHomeCareChange(idx, "title", e.target.value)
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <SemiBoldText sx={{ mb: 1 }}>
                      Assigned Category
                    </SemiBoldText>
                    <AutoComplete
                      options={CATEGORY_OPTIONS}
                      placeholder="Select Category"
                      value={plan.category}
                      onChange={(v) => handleHomeCareChange(idx, "category", v)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <SemiBoldText sx={{ mb: 1 }}>Instructions</SemiBoldText>
                    <NormalInput
                      fullWidth
                      multiline
                      placeholder="Add Instructions"
                      value={plan.instructions}
                      sx={{ backgroundColor: "#fff" }}
                      onChange={(e) =>
                        handleHomeCareChange(
                          idx,
                          "instructions",
                          e.target.value
                        )
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <SemiBoldText sx={{ mb: 1 }}>Attach Reference</SemiBoldText>
                    <Box
                      component="label"
                      htmlFor={`file-input-${idx}`}
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        bgcolor: PALETTE.softBlue,
                        p: 1,
                        borderRadius: 1,
                        cursor: "pointer",
                        width: "100%",
                      }}
                    >
                      <Typography variant="body2">
                        {plan.reference?.name || "Attach Reference"}
                      </Typography>
                      <input
                        id={`file-input-${idx}`}
                        type="file"
                        accept="*/*"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          handleFilePick(idx, file);
                        }}
                      />
                      <AttachmentIcon sx={{ color: "primary.icon" }} />
                    </Box>
                  </Grid>
                </Grid>
              </Paper>
            ))}
          </Stack>
        </Stack>
        {/* Actions */}
        <Box>
          <Grid container spacing={2} sx={{ mt: 4, maxWidth: 700, mx: "auto" }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <RoundedButton
                onClick={handleCancel}
                fullWidth
                variant="outlined"
                sx={{
                  borderColor: "#00000018",
                  bgcolor: "#fff",
                  color: "#000",
                  boxShadow: 1,
                }}
                disabled={submitting}
              >
                Cancel
              </RoundedButton>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <RoundedButton
                onClick={handleSubmit}
                fullWidth
                disabled={submitting}
                startIcon={submitting ? <CircularProgress size={16} /> : null}
                sx={{
                  boxShadow: 1,
                }}
              >
                {submitting ? "Saving..." : "Save"}
              </RoundedButton>
            </Grid>
          </Grid>
        </Box>
      </Stack>
    </Container>
  );
}
