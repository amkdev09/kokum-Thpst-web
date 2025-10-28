// ChildProfileForm.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Paper,
  Grid,
  Typography,
  RadioGroup,
  FormControlLabel,
  Radio,
  Chip,
  Stack,
  LinearProgress,
  Backdrop,
  CircularProgress,
} from "@mui/material";
import RoundedButton from "../../components/button/roundedButton";
import RegularText from "../../components/typography/regularText";
import SemiBoldText from "../../components/typography/semiBoldText";
import therapistService from "../../services/therapistService";
import { useLocation, useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import * as Yup from "yup";
import NormalInput from "../../components/input/normalInput";
import useSnackbar from "../../hooks/useSnackbar";

const GENDER_OPTIONS = ["Male", "Female", "Other"];
const RELATION_OPTIONS = [
  "Parent",
  "Teacher",
  "Sibling",
  "Family",
  "Friend",
  "Therapist",
  "Educator",
  "Caretaker",
];
const SCHOOL_OPTIONS = ["Regular", "Special", "Home", "None"];
const THERAPY_SUGGESTIONS = [
  "Speech Therapy",
  "Occupational Therapy",
  "Counseling",
  "Play Therapy",
  "Behaviour Therapy",
];
// const INTEREST_SUGGESTIONS = [
//   "Music",
//   "Art",
//   "Dance",
//   "Athletics",
//   "Coding",
//   "Books",
//   "Games",
//   "Nature",
// ];

const schema = Yup.object({
  gender: Yup.string()
    .oneOf([...GENDER_OPTIONS, "Prefer not to say"], "Invalid gender option")
    .required("Select a gender"),
  age: Yup.number()
    .min(3, "Age must be at least 3")
    .max(30, "Age cannot exceed 30")
    .required("Age is required"),
  relation: Yup.string()
    .oneOf(RELATION_OPTIONS, "Invalid relation option")
    .required("Select relation"),
  schoolDetail: Yup.string()
    .oneOf(SCHOOL_OPTIONS, "Invalid school type")
    .required("Select school type"),
  therapies: Yup.array()
    .of(Yup.string().trim())
    .min(1, "Select at least one therapy type")
    .max(10, "Too many therapies selected")
    .required("Select at least one therapy type"),
  specialTalents: Yup.string().trim().max(300, "Max 300 characters").nullable(),
  difficulties: Yup.string().trim().max(500, "Max 500 characters").nullable(),
});

const initialValues = {
  gender: "",
  age: 18,
  relation: "",
  schoolDetail: "",
  therapies: [],
  interests: [],
  specialTalents: "",
  difficulties: "",
};

function pickFromBundle(bundle) {
  if (!bundle) return null;
  const cd = bundle?.childDetails || bundle;
  return {
    gender: cd?.gender ?? "",
    age:
      Number.isFinite(Number(cd?.age)) && Number(cd?.age) > 0
        ? Number(cd?.age)
        : 18,
    relation: cd?.relationshipToChild ?? "",
    schoolDetail: cd?.schoolType ?? "",
    therapies: Array.isArray(cd?.therapyDetails) ? cd?.therapyDetails : [],
    interests: Array.isArray(cd?.childInterests) ? cd?.childInterests : [],
    specialTalents: cd?.specialTalents ?? "",
    difficulties: cd?.difficulties ?? "",
  };
}

function ChildDetails({ onNext }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { showSnackbar } = useSnackbar();

  const routeState = location?.state || {};
  const patientCode = routeState?.patientCode || "";
  const isEdit = routeState?.mode === "edit";

  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const ages = useMemo(() => Array.from({ length: 30 }, (_, i) => i + 1), []);

  const [prefilling, setPrefilling] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const formik = useFormik({
    initialValues,
    validationSchema: schema,
    validateOnBlur: true,
    validateOnChange: false,
    enableReinitialize: true,
    onSubmit: async (values) => {
      if (!patientCode) {
        showSnackbar("Missing Patient. Complete Basic Details first.", "error");
        return;
      }
      setSubmitting(true);
      try {
        const payload = {
          patientId: patientCode,
          gender: values.gender,
          age: Number(values.age),
          relationshipToChild: values.relation,
          schoolType: values.schoolDetail,
          therapyDetails: values.therapies,
          // childInterests: values.interests,
          specialTalents: values.specialTalents,
          difficulties: values.difficulties,
        };

        await therapistService.createChildDetails(payload);
        showSnackbar(
          isEdit ? "Child details updated." : "Child details saved.",
          "success"
        );

        onNext?.(values);
        navigate("/managePatient/sensoryProfile", {
          state: {
            from: "ChildDetails",
            mode: isEdit ? "edit" : "create",
            patientCode, // pass along if present
          },
        });
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to save child details";
        showSnackbar(msg || "Failed to save child details", "error");
        console.log("child-details error:", err?.response || err);
      } finally {
        setSubmitting(false);
      }
    },
  });

  const { values, errors, touched, setFieldValue, handleSubmit, setValues } =
    formik;

  useEffect(() => {
    const selectedIndex = values.age ? values.age - 1 : -1;
    if (selectedIndex >= 0 && itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex].scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [values.age]);

  useEffect(() => {
    const fetchChildDetails = async () => {
      if (!isEdit) return;
      try {
        setPrefilling(true);
        const rest = await therapistService.getChildDetails(patientCode);
        if (rest.success) {
          const base = pickFromBundle(rest.data);
          setValues({
            gender: base.gender || "",
            age: base.age ?? 18,
            relation: base.relation || "",
            schoolDetail: base.schoolDetail || "",
            therapies: base.therapies || [],
            interests: base.interests || [],
            specialTalents: base.specialTalents || "",
            difficulties: base.difficulties || "",
          });
        }
      } catch (e) {
        console.log("error: ", e);
      } finally {
        setPrefilling(false);
      }
    };
    fetchChildDetails();
  }, [isEdit]);

  const helper = (name) => (touched[name] && errors[name] ? errors[name] : " ");

  return (
    <Box>
      <Box component="form" onSubmit={handleSubmit} noValidate>
        {prefilling && <LinearProgress sx={{ mb: 1 }} />}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            borderRadius: 4,
            bgcolor: "background.paper",
          }}
        >
          <Grid container spacing={4}>
            {/* Gender & Age Section */}
            <Grid container spacing={3} size={{ xs: 12, md: 6 }}>
              {/* Gender */}
              <Grid size={{ xs: 12, md: 6 }}>
                <SemiBoldText sx={{ mb: 1 }}>
                  Gender <span style={{ color: "red" }}>*</span>
                </SemiBoldText>
                <RadioGroup
                  value={values.gender}
                  onChange={(e) => setFieldValue("gender", e.target.value)}
                  name="gender"
                  sx={{ display: "flex", flexDirection: "column", gap: 1 }}
                >
                  {GENDER_OPTIONS.map((g) => (
                    <FormControlLabel
                      key={g}
                      value={g}
                      control={<Radio />}
                      label={g}
                      sx={{
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: 2,
                        px: 1,
                        py: 0,
                        bgcolor: "background.default",
                        transition: "all 0.2s ease",
                        "&:hover": {
                          bgcolor: "action.hover",
                        },
                        "& .MuiFormControlLabel-label": {
                          fontFamily: "regular", // or your preferred font
                          fontSize: FONT_SIZE.BODY, // adjust as needed
                        },
                      }}
                    />
                  ))}
                </RadioGroup>
                <RegularText
                  variant="caption"
                  color={
                    errors.gender && touched.gender ? "error" : "text.secondary"
                  }
                >
                  {helper("gender")}
                </RegularText>
              </Grid>

              {/* Age */}
              <Grid size={{ xs: 12, md: 6 }}>
                <SemiBoldText sx={{ mb: 1 }}>
                  Age <span style={{ color: "red" }}>*</span>
                </SemiBoldText>

                <Box
                  ref={containerRef}
                  sx={{
                    width: "100%",
                    maxHeight: 180,
                    overflowY: "auto",
                    textAlign: "center",
                    p: 1,
                    borderRadius: 2,
                    bgcolor: "transparent",
                    "&::-webkit-scrollbar": { width: 6 },
                    "&::-webkit-scrollbar-thumb": {
                      bgcolor: "grey.400",
                      borderRadius: 12,
                    },
                  }}
                >
                  {ages.map((age, index) => {
                    const selected = values.age === age;
                    return (
                      <Box
                        key={age}
                        ref={(el) => (itemRefs.current[index] = el)}
                        onClick={() => setFieldValue("age", age)}
                        sx={{
                          border: selected
                            ? "2px solid"
                            : "2px solid transparent",
                          borderColor: selected
                            ? "primary.main"
                            : "transparent",
                          borderRadius: 12,
                          px: 2,
                          py: 1,
                          cursor: "pointer",
                          bgcolor: selected ? "action.selected" : "transparent",
                          transition: "all 0.2s ease",
                          "&:hover": { bgcolor: "action.hover" },
                        }}
                      >
                        <RegularText
                          sx={{
                            fontFamily: selected ? "semiBold" : "regular",
                          }}
                        >
                          {age}
                        </RegularText>
                      </Box>
                    );
                  })}
                </Box>

                <RegularText
                  variant="caption"
                  color={errors.age && touched.age ? "error" : "text.secondary"}
                >
                  {helper("age")}
                </RegularText>
              </Grid>
            </Grid>

            {/* Relation */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SemiBoldText sx={{ mb: 1 }}>
                Relation<span style={{ color: "red" }}>*</span>
              </SemiBoldText>
              <RadioGroup
                value={values.relation}
                onChange={(e) => setFieldValue("relation", e.target.value)}
                name="relation"
              >
                <Grid container spacing={1.2}>
                  {RELATION_OPTIONS.map((r) => (
                    <Grid size={{ xs: 12, md: 6 }} key={r}>
                      <FormControlLabel
                        value={r}
                        control={<Radio />}
                        label={r}
                        sx={{
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 2,
                          px: 2,
                          py: 0,
                          bgcolor: "background.default",
                          transition: "all 0.2s ease",
                          "&:hover": { bgcolor: "action.hover" },
                          width: "100%",
                          "& .MuiFormControlLabel-label": {
                            fontFamily: "regular", // or your preferred font
                            fontSize: FONT_SIZE.BODY, // adjust as needed
                          },
                        }}
                      />
                    </Grid>
                  ))}
                </Grid>
              </RadioGroup>
              <RegularText
                variant="caption"
                color={
                  errors.relation && touched.relation
                    ? "error"
                    : "text.secondary"
                }
              >
                {helper("relation")}
              </RegularText>
            </Grid>

            {/* School Details */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SemiBoldText sx={{ mb: 1 }}>
                School Details<span style={{ color: "red" }}>*</span>
              </SemiBoldText>
              <RadioGroup
                value={values.schoolDetail}
                onChange={(e) => setFieldValue("schoolDetail", e.target.value)}
                name="schoolDetail"
                sx={{ display: "flex", flexDirection: "column", gap: 1 }}
              >
                {SCHOOL_OPTIONS.map((s) => (
                  <FormControlLabel
                    key={s}
                    value={s}
                    control={<Radio />}
                    label={s}
                    sx={{
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      px: 2,
                      py: 0,
                      bgcolor: "background.default",
                      transition: "all 0.2s ease",
                      "&:hover": { bgcolor: "action.hover" },
                      "& .MuiFormControlLabel-label": {
                        fontFamily: "regular", // or your preferred font
                        fontSize: FONT_SIZE.BODY, // adjust as needed
                      },
                    }}
                  />
                ))}
              </RadioGroup>
              <RegularText
                variant="caption"
                color={
                  errors.schoolDetail && touched.schoolDetail
                    ? "error"
                    : "text.secondary"
                }
              >
                {helper("schoolDetail")}
              </RegularText>
            </Grid>

            {/* Therapy & Interests */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SemiBoldText sx={{ mb: 1 }}>
                Therapy Details<span style={{ color: "red" }}>*</span>
              </SemiBoldText>
              <Stack direction="row" gap={1} flexWrap="wrap">
                {THERAPY_SUGGESTIONS.map((s) => {
                  const active = values.therapies.includes(s);
                  return (
                    <Chip
                      key={s}
                      label={s}
                      color="secondary.error"
                      variant={active ? "filled" : "outlined"}
                      onClick={() =>
                        setFieldValue(
                          "therapies",
                          active
                            ? values.therapies.filter((x) => x !== s)
                            : [...values.therapies, s]
                        )
                      }
                      sx={{
                        mb: 1,
                        cursor: "pointer",
                        "&:hover": { opacity: 0.8 },
                        "& .MuiChip-label ": {
                          fontFamily: "regular", // or your preferred font
                          fontSize: FONT_SIZE.BODY, // adjust as needed
                        },
                        "&.MuiChip-filled": {
                          bgcolor: "primary.label",
                          color: "common.white",
                        },
                      }}
                    />
                  );
                })}
              </Stack>
              <RegularText
                variant="caption"
                color={
                  errors.therapies && touched.therapies
                    ? "error"
                    : "text.secondary"
                }
              >
                {helper("therapies")}
              </RegularText>

              {/* <Typography
                variant="subtitle1"
                sx={{ mt: 3, mb: 1.5, fontWeight: 600 }}
              >
                Child Interests
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {INTEREST_SUGGESTIONS.map((s) => {
                  const active = values.interests.includes(s);
                  return (
                    <Chip
                      key={s}
                      label={s}
                      color="primary.label"
                      variant={active ? "filled" : "outlined"}
                      onClick={() =>
                        setFieldValue(
                          "interests",
                          active
                            ? values.interests.filter((x) => x !== s)
                            : [...values.interests, s]
                        )
                      }
                      sx={{
                        mb: 1,
                        cursor: "pointer",
                        "&:hover": { opacity: 0.8 },
                      }}
                    />
                  );
                })}
              </Stack>
              <Typography
                variant="caption"
                color={
                  errors.interests && touched.interests
                    ? "error"
                    : "text.secondary"
                }
              >
                {helper("interests")}
              </Typography> */}
            </Grid>

            {/* Special Talents */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SemiBoldText sx={{ mb: 1 }}>Special Talents</SemiBoldText>
              <NormalInput
                multiline
                minRows={3}
                fullWidth
                placeholder="Type here..."
                value={values.specialTalents}
                onChange={(e) =>
                  setFieldValue("specialTalents", e.target.value)
                }
                error={Boolean(touched.specialTalents && errors.specialTalents)}
                helperText={
                  touched.specialTalents && errors.specialTalents
                    ? errors.specialTalents
                    : " "
                }
              />
            </Grid>

            {/* Difficulties */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SemiBoldText sx={{ mb: 1 }}>Difficulties</SemiBoldText>
              <NormalInput
                multiline
                minRows={3}
                fullWidth
                placeholder="Type here..."
                value={values.difficulties}
                onChange={(e) => setFieldValue("difficulties", e.target.value)}
                error={Boolean(touched.difficulties && errors.difficulties)}
                helperText={
                  touched.difficulties && errors.difficulties
                    ? errors.difficulties
                    : " "
                }
              />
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
                  sx={{ width: "fit-content", px: 10 }}
                  disabled={submitting}
                >
                  Save & Next
                </RoundedButton>
              </Stack>
            </Grid>
          </Grid>
        </Paper>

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

export default ChildDetails;
