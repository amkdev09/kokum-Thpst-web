// pages/SensesForm.jsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Paper,
  Grid,
  Typography,
  Slider,
  Stack,
  Button,
  Chip,
  AppBar,
  Toolbar,
  Snackbar,
  Alert,
  LinearProgress,
  Backdrop,
  CircularProgress,
} from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useLocation, useNavigate } from "react-router-dom";
import RoundedButton from "../../components/button/roundedButton";
import therapistService from "../../services/therapistService";
import RegularText from "../../components/typography/regularText";
import useSnackbar from "../../hooks/useSnackbar";

const SENSE_FIELDS = [
  "Hearing",
  "Taste",
  "Sight",
  "Smell",
  "Touch",
  "Body Balance and Position",
  "Sense of Surroundings",
  "Body Awareness (Hunger, Thirst)",
  "Body Movement Sensitivity",
];

// UI label -> API field key
const labelToApi = {
  Hearing: "hearing",
  Taste: "taste",
  Sight: "sight",
  Smell: "smell",
  Touch: "touch",
  "Body Balance and Position": "bodyBalanceAndPosition",
  "Sense of Surroundings": "senseOfSurroundings",
  "Body Awareness (Hunger, Thirst)": "bodyAwareness",
  "Body Movement Sensitivity": "bodyMovementSensitivity",
};

const defaultValues = SENSE_FIELDS.reduce((acc, key) => {
  acc[key] = 50;
  return acc;
}, {});

const schema = Yup.object(
  SENSE_FIELDS.reduce((acc, key) => {
    acc[key] = Yup.number().min(0).max(100);
    return acc;
  }, {})
);

function SenseSliderCard({ label, value, onChange }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2,
        p: 1.25,
        display: "grid",
        gap: 1,
        bgcolor: "background.paper",
        position: "relative",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="subtitle2">{label}</Typography>
        <Chip
          size="small"
          label={`${value}%`}
          sx={{
            fontWeight: 600,
            bgcolor: (theme) =>
              theme.palette.mode === "light" ? "#f3f6ff" : "action.selected",
          }}
        />
      </Stack>

      <Box sx={{ position: "relative", pt: 1, pb: 1.5 }}>
        <Slider
          value={value}
          onChange={(_, v) => onChange(Number(v))}
          step={1}
          min={0}
          max={100}
          aria-label={`${label} percentage`}
          sx={{
            "& .MuiSlider-thumb": {
              width: 12,
              height: 12,
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              bgcolor: "white",
            },
            "& .MuiSlider-track": {
              bgcolor: "primary.hlt_main",
              border: "none",
              height: 10,
            },
            "& .MuiSlider-rail": {
              height: 8,
              opacity: 0.4,
            },
          }}
        />

        <Box
          sx={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            justifyContent: "space-between",
            pointerEvents: "none",
            px: "15%",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            <Box
              sx={{ width: "2px", height: "14px", backgroundColor: " #fff" }}
            />
            <Typography variant="caption" color="text.secondary">
              Less Affected
            </Typography>
          </Box>

          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            <Box
              sx={{ width: "2px", height: "11px", backgroundColor: " #fff" }}
            />
            <Typography variant="caption" color="text.secondary">
              More Affected
            </Typography>
          </Box>
        </Box>
      </Box>
    </Paper>
  );
}

function SensesProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showSnackbar } = useSnackbar();

  const routeState = location?.state || {};
  const patientCode = routeState?.patientCode || "";
  const isEdit = routeState?.mode === "edit";

  const [prefilling, setPrefilling] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Formik
  const formik = useFormik({
    initialValues: defaultValues,
    validationSchema: schema,
    validateOnBlur: false,
    validateOnChange: false,
    onSubmit: async (values) => {
      // Build payload as in RN
      const payload = { patientId: patientCode || "" };
      SENSE_FIELDS.forEach((label) => {
        const apiKey = labelToApi[label];
        payload[apiKey] = Math.round(values[label] || 0);
      });

      if (!payload.patientId) {
        showSnackbar(
          "Missing Patient ID. Please complete Basic Details.",
          "error"
        );
        return;
      }

      try {
        setSubmitting(true);

        const rest = await therapistService.createSensory(payload);

        if (rest.success) {
          showSnackbar(
            isEdit ? "Sensory profile updated." : "Sensory profile saved.",
            "success"
          );
          navigate("/home");
        }
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to submit sensory profile.";
        showSnackbar(msg || "Failed to submit sensory profile.", "error");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const { values, setFieldValue, handleSubmit, setValues } = formik;

  useEffect(() => {
    const fetchSensoryDetails = async () => {
      if (!isEdit) return;
      try {
        setPrefilling(true);
        const rest = await therapistService.getSensoryDetails(patientCode);

        if (rest.success && rest.data) {
          const data = rest.data;

          const filledValues = { ...defaultValues };
          Object.entries(labelToApi).forEach(([label, apiKey]) => {
            filledValues[label] = data[apiKey] ?? 50;
          });

          setValues(filledValues);
        }
      } catch (e) {
        console.log("error: ", e);
      } finally {
        setPrefilling(false);
      }
    };
    fetchSensoryDetails();
  }, [isEdit]);

  return (
    <Box>
      {prefilling && <LinearProgress sx={{ mb: 1 }} />}
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Grid container spacing={1.5}>
          {SENSE_FIELDS.map((label) => (
            <Grid key={label} size={{ xs: 12, md: 6 }}>
              <SenseSliderCard
                label={label}
                value={values[label]}
                onChange={(v) => setFieldValue(label, v)}
              />
            </Grid>
          ))}

          <Grid size={{ xs: 12 }}>
            <Stack
              direction={{ xs: "column-reverse", sm: "row" }}
              spacing={1.5}
              justifyContent="center"
              sx={{ mt: 1 }}
            >
              <RoundedButton
                type="submit"
                size="large"
                disabled={submitting}
                sx={{ width: "fit-content", px: 10 }}
              >
                Save
              </RoundedButton>
            </Stack>
          </Grid>
        </Grid>
      </Box>

      {/* Submit Backdrop */}
      <Backdrop open={submitting} sx={{ zIndex: (t) => t.zIndex.modal + 1 }}>
        <Box
          sx={{
            bgcolor: "background.paper",
            p: 2,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            gap: 2,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <CircularProgress size={24} />
          <RegularText>Saving...</RegularText>
        </Box>
      </Backdrop>
    </Box>
  );
}

export default SensesProfile;
