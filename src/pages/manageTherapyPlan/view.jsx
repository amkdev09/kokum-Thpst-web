// pages/TherapyPlanViewPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  AppBar,
  Container,
  Box,
  Stack,
  Button,
  Skeleton,
  Alert,
  Paper,
} from "@mui/material";
import AddTaskIcon from "@mui/icons-material/PlaylistAdd";
import usePatient from "../../hooks/usePatient";
import patientService from "../../services/patientService";
import ChildDetailCard from "../../components/childDetailCard";
import { useLocation, useNavigate } from "react-router-dom";
import SemiBoldText from "../../components/typography/semiBoldText";
import RegularText from "../../components/typography/regularText";
import { AttachFile, Download } from "@mui/icons-material";
import { formatLocal12Hour } from "../../utils/helper";
import { FONT_SIZE, SPACING } from "../../constant/lookUpConstant";

const formatLongDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
    : "—";

export default function TherapyPlanViewPage() {
  const location = useLocation();
  const planId = location.state?.planId;
  const navigate = useNavigate();
  const { patient } = usePatient();

  const patientId = patient?.patientCode;

  const [plan, setPlan] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchLatestPlan = useCallback(async () => {
    try {
      if (!patientId) return;
      setLoading(true);
      setError(null);

      const res = await patientService.getTherapyPlanById(patientId, {
        planId,
      });
      const plans = res?.therapyPlans;
      setPlan(plans || null);
    } catch (e) {
      console.log("e: ", e);
      setError("Failed to load therapy plan");
    } finally {
      setLoading(false);
    }
  }, [patientId, planId]);

  useEffect(() => {
    fetchLatestPlan(false);
  }, [patientId, fetchLatestPlan]);

  const planDate = plan?.planDate
    ? formatLongDate(plan.planDate)
    : plan?.createdAt
    ? formatLongDate(plan.createdAt)
    : "—";

  return (
    <Container maxWidth="lg" sx={{ mb: SPACING.MD }}>
      <AppBar position="static" color="transparent" elevation={0}>
        <Box sx={{ width: "50%", mx: "auto" }}>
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
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="text" width={60} height={20} />
          <Skeleton variant="rounded" height={60} />
          <Skeleton variant="text" width={60} height={20} />
          <Skeleton variant="rounded" height={100} />
          <Skeleton variant="text" width={60} height={20} />
          <Skeleton variant="rounded" height={60} />
          <Skeleton variant="text" width={60} height={20} />
          <Skeleton variant="rounded" height={150} />
        </Stack>
      ) : !plan ? (
        <Box
          sx={{
            p: 2.5,
            textAlign: "center",
            mt: 4
          }}
        >
          <RegularText>No last therapy plan found</RegularText>
          <Button
            variant="text"
            onClick={() => navigate("/therapyPlans/last")}
            startIcon={
              <AddTaskIcon
                sx={{
                  color: "primary.icon",
                }}
              />
            }
            sx={{
              color: "#000",
              fontFamily: "semibold ",
              fontSize: FONT_SIZE.TITLE,
              textTransform: "none",
              mt: 1,
            }}
          >
            Add New Therapy Plan
          </Button>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {/* Date & Time */}
          <Stack spacing={1}>
            <SemiBoldText>Date & Time</SemiBoldText>
            <Box
              sx={{
                bgcolor: "#fff",
                borderRadius: 1.5,
                p: 1.25,
                border: "1px solid #EEF2FF",
              }}
            >
              <RegularText color="text.secondary">{planDate}</RegularText>
              <RegularText color="text.secondary">
                {(formatLocal12Hour(plan?.startTime) || "—") +
                  " - " +
                  (formatLocal12Hour(plan?.endTime) || "—")}
              </RegularText>
            </Box>
          </Stack>

          {/* Therapy Notes */}
          <Stack spacing={1}>
            <SemiBoldText>Therapy Notes</SemiBoldText>
            <Box
              sx={{
                minHeight: 100,
                bgcolor: "#fff",
                borderRadius: 1.5,
                p: 1.25,
                border: "1px solid #EEF2FF",
              }}
            >
              <RegularText color="text.secondary">
                {plan?.therapyNotes || "—"}
              </RegularText>
            </Box>
          </Stack>

          {/* Short-term goals */}
          <SemiBoldText>Gaols</SemiBoldText>
          <Box
            sx={{
              bgcolor: "#fff",
              borderRadius: 1.5,
              p: 1.75,
              border: "1px solid #EEF2FF",
            }}
          >
            <SemiBoldText mb={1}>Short Term Goals</SemiBoldText>
            <RegularText
              color="text.secondary"
              sx={{ backgroundColor: "#fafafa", p: 1, borderRadius: 1 }}
              mb={1}
            >
              {plan?.shortTermGoals || "—"}
            </RegularText>

            {plan?.shortTermComments && (
              <>
                <SemiBoldText>Comment</SemiBoldText>
                <RegularText
                  color="text.secondary"
                  sx={{ backgroundColor: "#fafafa", p: 1, borderRadius: 1 }}
                >
                  {plan?.shortTermComments || "—"}
                </RegularText>
              </>
            )}
          </Box>

          {/* Long-term goals */}
          <Box
            sx={{
              bgcolor: "#fff",
              borderRadius: 1.5,
              p: 1.75,
              border: "1px solid #EEF2FF",
            }}
          >
            <SemiBoldText mb={1}>Long Term Goals</SemiBoldText>

            <RegularText
              color="text.secondary"
              mb={1}
              sx={{ backgroundColor: "#fafafa", p: 1, borderRadius: 1 }}
            >
              {plan?.longTermGoals || "—"}
            </RegularText>
            {plan?.longTermComments && (
              <>
                <SemiBoldText>Comment</SemiBoldText>
                <RegularText
                  color="text.secondary"
                  sx={{ backgroundColor: "#fafafa", p: 1, borderRadius: 1 }}
                >
                  {plan?.longTermComments || "—"}
                </RegularText>
              </>
            )}
          </Box>

          {/* Home Care Plan list */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <SemiBoldText>Home Care Plan</SemiBoldText>
          </Stack>

          {(plan?.homeCarePlans || []).map((hp, idx) => (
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
              <SemiBoldText mb={1}>Title</SemiBoldText>
              <RegularText
                color="text.secondary"
                mb={1}
                sx={{ backgroundColor: "#fff", p: 1, borderRadius: 1 }}
              >
                {hp.title || "—"}
              </RegularText>

              <SemiBoldText mb={1}>Assigned Category</SemiBoldText>
              <RegularText
                color="text.secondary"
                mb={1}
                sx={{ backgroundColor: "#fff", p: 1, borderRadius: 1 }}
              >
                {hp.assignedCategory || "—"}
              </RegularText>

              <SemiBoldText mb={1}>Instructions</SemiBoldText>
              <RegularText
                color="text.secondary"
                mb={1}
                sx={{ backgroundColor: "#fff", p: 1, borderRadius: 1 }}
              >
                {hp.instructions || "—"}
              </RegularText>

              <SemiBoldText mb={1}>Attach Reference</SemiBoldText>
              <Box
                sx={{
                  bgcolor: "#EFF9FD",
                  p: 1.25,
                  borderRadius: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <RegularText color="text.secondary">
                  {hp.reference
                    ? hp.reference.name || "Attached"
                    : "Attach Reference"}
                </RegularText>
                {/* paperclip visual via unicode or icon; MUI doesn't have Feather directly */}
                <Download sx={{ color: "primary.icon" }} />
              </Box>
            </Paper>
          ))}
        </Stack>
      )}
    </Container>
  );
}
