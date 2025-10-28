// PatientFormGrid.jsx (web MUI version with RN features applied)
import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Grid, // MUI v6 Grid2 API; if using Grid v5, switch to Grid and use item/container props accordingly
  TextField,
  Typography,
  Button,
  Paper,
  Snackbar,
  Alert as MuiAlert,
  Backdrop,
  CircularProgress,
  LinearProgress,
  Stack,
} from "@mui/material";
import { AttachFile } from "@mui/icons-material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useLocation, useNavigate } from "react-router-dom";
import RoundedButton from "../../components/button/roundedButton";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import SemiBoldText from "../../components/typography/semiBoldText";
import NormalInput from "../../components/input/normalInput";
import patientService from "../../services/patientService";
import useSnackbar from "../../hooks/useSnackbar";
import RegularText from "../../components/typography/regularText";

const nameRule = Yup.string()
  .trim()
  .min(2, "Too short")
  .max(60, "Too long")
  .matches(/^[\p{L}\p{M}\s'.-]+$/u, "Letters only");

const schema = Yup.object({
  patientName: nameRule.required("Patient name is required"),
  caretakerName: nameRule.required("Caretaker name is required"),
  fatherName: nameRule.optional(),
  motherName: nameRule.optional(),
  location: Yup.string().trim().max(100).required("Location is required"),
  email: Yup.string()
    .trim()
    .email("Invalid email")
    .required("Email is required"),
  diagnosisReportText: Yup.string().trim().max(500).optional(),
  diagnosisReportFile: Yup.mixed()
    // .test(
    //   "fileSize",
    //   "File too large (<= 5MB)",
    //   (f) => !f || f.size <= 5 * 1024 * 1024
    // )
    // .test("fileType", "Unsupported file", (f) => {
    //   if (!f) return true;
    //   const ok = [
    //     "application/pdf",
    //     "image/png",
    //     "image/jpeg",
    //     "image/jpg",
    //     "image/webp",
    //     // Accept common office/text types to match RN picker behavior
    //     "application/msword",
    //     "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    //     "text/plain",
    //   ];
    //   return ok.includes(f.type);
    // })
    .nullable(),
});

const initialValues = {
  patientId: "",
  patientName: "",
  caretakerName: "",
  fatherName: "",
  motherName: "",
  location: "",
  email: "",
  diagnosisReportText: "",
  diagnosisReportFile: null,
};

const GridSize = { xs: 12, sm: 6, md: 4 };

function BasicDetails({ onNext }) {
  const fileRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { showSnackbar } = useSnackbar();

  const routeState = location?.state || {};
  const patientCode = routeState?.patientCode;
  const isEdit = patientCode || routeState?.mode === "edit";

  const [prefilling, setPrefilling] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [initialFetchedValues, setInitialFetchedValues] =
    useState(initialValues);

  const formik = useFormik({
    initialValues,
    validationSchema: schema,
    validateOnBlur: true,
    validateOnChange: false,
    enableReinitialize: true,
    onSubmit: async (values) => {
      try {
        // Check if in edit mode and nothing changed
        if (isEdit) {
          const hasChanges = Object.keys(values).some(
            (key) => (values[key] ?? "") !== (initialFetchedValues[key] ?? "")
          );

          if (!hasChanges) {
            showSnackbar("No changes to save.", "info");
            onNext?.(values); // still move to next page
            navigate("/managePatient/childDetails", {
              state: {
                from: "BasicDetails",
                mode: "edit",
                patientCode,
              },
              replace: false,
            });
            return;
          }
        }

        setSubmitting(true);

        const body = new FormData();
        body.append("patientName", values.patientName || "");
        body.append("caretakerName", values.caretakerName || "");
        body.append("fatherName", values.fatherName || "");
        body.append("motherName", values.motherName || "");
        body.append("location", values.location || "");
        body.append("email", values.email || "");
        body.append("diagnosisReportText", values.diagnosisReportText || "");

        if (values.diagnosisReportFile) {
          body.append("diagnosisReportFile", values.diagnosisReportFile);
        }

        let res;
        if (isEdit) {
          await patientService.editBasicDetails(patientCode, body);
        } else {
          res = await patientService.createNewPatient(body);
        }

        const created = res?.data ?? res;
        const pidForNext =
          patientCode ||
          created?.patientId ||
          created?.basicDetails?.patientId ||
          values.patientId ||
          "";

        if (pidForNext) {
          localStorage.setItem("createdPatientId", String(pidForNext));
        }

        showSnackbar("Details saved.", "success");

        onNext?.(values);
        navigate("/managePatient/childDetails", {
          state: {
            from: "BasicDetails",
            mode: isEdit ? "edit" : "create",
            patientCode: pidForNext || patientCode,
          },
          replace: false,
        });
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          (isEdit ? "Failed to update details" : "Failed to save details");
        showSnackbar(msg || "Something went wrong.", "error");
        console.log("Submit error:", err?.response || err);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const {
    values,
    touched,
    errors,
    handleSubmit,
    handleBlur,
    setFieldValue,
    setValues,
  } = formik;

  const fetchPatient = async () => {
    setPrefilling(true);
    try {
      const { data } = await patientService.getBasicDetails(patientCode);
      const patient = data?.data ?? data;
      setValues(patient);
      setInitialFetchedValues(patient);
    } catch (err) {
      console.error("Error fetching patient:", err);
    } finally {
      setPrefilling(false);
    }
  };

  useEffect(() => {
    if (isEdit) fetchPatient();
  }, [isEdit]);

  const field = (name) => ({
    name,
    value: values[name],
    onChange: (e) => setFieldValue(name, e.target.value),
    onBlur: handleBlur,
    error: Boolean(touched[name] && errors[name]),
    helperText: touched[name] && errors[name] ? errors[name] : " ",
    fullWidth: true,
    size: "medium",
    variant: "outlined",
    fontFamily: "regular",
  });

  const Label = ({ children }) => (
    <SemiBoldText sx={{ mb: 1 }}>{children}</SemiBoldText>
  );

  return (
    <Box>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        {prefilling && <LinearProgress sx={{ mb: 2 }} />}
        <Paper
          elevation={0}
          sx={{
            mx: "auto",
            p: { xs: 2, sm: 3, md: 4 },
            borderRadius: 2,
          }}
        >
          <Grid container spacing={2.5}>
            <Grid size={GridSize}>
              <Label>
                Patient Name<span style={{ color: "red" }}>*</span>
              </Label>
              <NormalInput
                placeholder="Enter Patient Name"
                {...field("patientName")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>
                Patient’s Caretaker Name<span style={{ color: "red" }}>*</span>
              </Label>
              <NormalInput
                placeholder="Enter Caretaker Name"
                {...field("caretakerName")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>Patient’s Father Name</Label>
              <NormalInput
                placeholder="Enter Father Name"
                {...field("fatherName")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>Patient’s Mother Name</Label>
              <NormalInput
                placeholder="Enter Mother Name"
                {...field("motherName")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>
                Location<span style={{ color: "red" }}>*</span>
              </Label>
              <NormalInput
                placeholder="Enter Location"
                {...field("location")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>
                Email<span style={{ color: "red" }}>*</span>
              </Label>
              <NormalInput
                type="email"
                placeholder="Enter Email"
                autoComplete="email"
                disabled={isEdit}
                {...field("email")}
              />
            </Grid>

            <Grid size={GridSize}>
              <Label>Diagnosis Report</Label>
              <NormalInput
                placeholder="Enter Diagnosis Details"
                multiline
                {...field("diagnosisReportText")}
              />
            </Grid>

            {/* File uploader with edit-mode hint */}
            <Grid size={GridSize}>
              <Label>Attach File</Label>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => {
                  const f = e.currentTarget.files?.[0] || null;
                  if (f) {
                    setFieldValue("diagnosisReportFile", f);
                  }
                }}
              />
              <Grid container spacing={1} alignItems="center">
                <Grid size={{ xs: 12 }}>
                  <Button
                    variant="outlined"
                    startIcon={<AttachFile sx={{ color: "primary.icon" }} />}
                    onClick={() => fileRef.current?.click()}
                    sx={{
                      width: "100%",
                      color: "primary.icon",
                      py: 1.5,
                      fontSize: FONT_SIZE.BODY, // Correct font size
                      fontFamily: "regular",
                    }}
                  >
                    {values.diagnosisReportFile
                      ? values.diagnosisReportFile.fileName ||
                        values.diagnosisReportFile.name ||
                        "Change File"
                      : "Attach File"}
                  </Button>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Typography
                    variant="caption"
                    color={
                      errors.diagnosisReportFile ? "error" : "text.disabled"
                    }
                  >
                    {errors.diagnosisReportFile
                      ? String(errors.diagnosisReportFile)
                      : " "}
                  </Typography>
                </Grid>
              </Grid>
            </Grid>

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
                  Save & Next
                </RoundedButton>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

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
    </Box>
  );
}

export default BasicDetails;
