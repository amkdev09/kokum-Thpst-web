// pages/AISuggestionsListPage.jsx
import React, { useEffect, useRef, useState } from "react";
import {
  AppBar,
  Typography,
  Container,
  Box,
  Stack,
  Tabs,
  Tab,
  IconButton,
  Button,
  Card,
  CardContent,
  TextField,
  CircularProgress,
  Popover,
  CardHeader,
  Skeleton,
} from "@mui/material";
import { LuFilter } from "react-icons/lu";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import dayjs from "dayjs";

import usePatient from "../../hooks/usePatient";
import suggestionService from "../../services/suggestions";
import ChildDetailCard from "../../components/childDetailCard";
import RenderFormattedText from "../../components/aiResponse";
import SuggestionDetails from "../../components/suggestionDetails";
import RegularText from "../../components/typography/regularText";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import SemiBoldText from "../../components/typography/semiBoldText";
import { formatDate } from "../../utils/helper";
import { useLocation } from "react-router-dom";
import DateTimePicker from "../../components/input/dateTimePicker";
import NormalInput from "../../components/input/normalInput";

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export default function AISuggestionsListPage() {
  const location = useLocation();

  const routeState = location?.state || {};

  const { patient } = usePatient();

  const patientData = routeState?.patient || patient;

  const caretakerId = patientData?.caretakerId;

  const [commentDrafts, setCommentDrafts] = useState({});
  const [activeTab, setActiveTab] = useState("daily");

  const [selectedDate, setSelectedDate] = useState(() => {
    const sentAt = patientData?.selectedDate;
    return sentAt ? dayjs(sentAt) : dayjs();
  });

  const [filter, setFilter] = useState("");
  const [filterAnchor, setFilterAnchor] = useState(null);

  const [suggestionDetails, setSuggestionDetails] = useState({
    open: false,
    data: null,
  });

  const [suggestions, setSuggestions] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statusLoading, setStatusLoading] = useState({
    id: null,
    type: null,
    loading: false,
  });

  const sentinelRef = useRef(null);

  // Fetch
  const fetchSuggestions = async (page = 1, dateVal, filter = filter) => {
    try {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      const serviceMethod =
        activeTab === "daily"
          ? suggestionService.getDailyPatientAiSuggestion
          : suggestionService.getSpecificAiSuggestion;

      const res = await serviceMethod(
        caretakerId,
        formatDate(dateVal),
        10,
        page,
        filter
      );
      if (res?.success) {
        const incoming = res.data || [];
        setSuggestions((prev) =>
          page === 1 ? incoming : [...prev, ...incoming]
        );
        setPagination(res.pagination || {});
        setCurrentPage(page);
      }
    } catch (e) {
      console.log("e: ", e);
      // handle/log
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchSuggestions(1, selectedDate, filter);
  }, [activeTab, selectedDate]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          pagination.hasNextPage &&
          !loadingMore &&
          !loading
        ) {
          fetchSuggestions(currentPage + 1);
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(sentinelRef.current);
    return () => io.disconnect();
  }, [pagination, loadingMore, loading, currentPage, fetchSuggestions]);

  const handleTabChange = (_, val) => {
    setActiveTab(val);
    setCurrentPage(1);
    setSuggestions([]);
    setPagination({
      currentPage: 1,
      totalPages: 1,
      totalCount: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  };

  const handleSelectDate = (v) => {
    if (!v) return;
    setSelectedDate(v);
    fetchSuggestions(1, v, filter);
  };

  const handleFilterClick = (e) => setFilterAnchor(e.currentTarget);
  const handleFilterClose = () => setFilterAnchor(null);
  const handleSelectFilter = async (val) => {
    setFilter(val);
    await fetchSuggestions(1, selectedDate, val);
    setFilterAnchor(null);
  };

  const updateStatusSuggestion = async (suggestionId, status) => {
    setStatusLoading({ id: suggestionId, type: status, loading: true });
    try {
      const feedback = commentDrafts[suggestionId];
      const res = await suggestionService.approveSuggestion(
        suggestionId,
        status,
        feedback,
        activeTab
      );
      if (res?.success) {
        setSuggestions((prev) =>
          prev.map((it) => (it._id === suggestionId ? { ...it, status } : it))
        );
      }
    } finally {
      setStatusLoading({ id: null, type: null, loading: false });
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container maxWidth="lg">
        <AppBar position="static" color="transparent" elevation={0}>
          <Box sx={{ width: "50%", mx: "auto" }}>
            <ChildDetailCard
              childData={{
                name: patientData?.patientName,
                age: patientData?.patientAge,
                gender: patientData?.patientGender,
                caretakerName: patientData?.caretakerName,
              }}
            />
          </Box>
        </AppBar>

        <Box sx={{ mt: 1 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2, borderBottom: "1px solid #e0e0e0" }}
          >
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              textColor="inherit"
              indicatorColor="primary"
              sx={{
                borderBottom: "1px solid #e0e0e0",
                color: (theme) => theme.palette.primary.hlt_none,
                "& .MuiTab-root": {
                  textTransform: "none",
                  fontFamily: "regular",
                },
                "& .MuiTabs-indicator": {
                  backgroundColor: (theme) => theme.palette.primary.black,
                },
                "& .Mui-selected": {
                  fontFamily: "semibold",
                  color: (theme) => theme.palette.primary.black,
                },
              }}
            >
              <Tab value="daily" label="Daily Suggestions" />
              <Tab value="specific" label="Specific Suggestions" />
            </Tabs>

            <Stack direction="row" alignItems="center" spacing={2}>
              <DateTimePicker
                value={selectedDate}
                onChange={(v) => v && handleSelectDate(v)}
              />

              <IconButton
                onClick={handleFilterClick}
                sx={{ position: "relative", color: "primary.icon" }}
              >
                <LuFilter size={24} color="inherit" />
                {filter && (
                  <Box
                    sx={{
                      position: "absolute",
                      top: -3,
                      right: -3,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      bgcolor: "red",
                    }}
                  />
                )}
              </IconButton>

              <Popover
                open={Boolean(filterAnchor)}
                anchorEl={filterAnchor}
                onClose={handleFilterClose}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                PaperProps={{ sx: { width: 200, borderRadius: 2 } }}
              >
                <Box
                  sx={{
                    px: 2,
                    py: 1,
                    borderBottom: "1px solid #ccc",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <SemiBoldText>Filter</SemiBoldText>
                  <Button
                    size="small"
                    color="error"
                    onClick={() => {
                      if (filter) handleSelectFilter("");
                      else handleFilterClose();
                    }}
                    sx={{ textTransform: "none" }}
                  >
                    {filter ? "Clear" : "Close"}
                  </Button>
                </Box>
                <Stack sx={{ py: 0.5 }}>
                  {[
                    { id: "approved", name: "Approved" },
                    { id: "unapproved", name: "Unapproved" },
                  ].map((it) => (
                    <Button
                      key={it.id}
                      onClick={() => handleSelectFilter(it.id)}
                      sx={{
                        fontSize: FONT_SIZE.BODY,
                        fontFamily: "regular",
                        justifyContent: "flex-start",
                        borderRadius: 0,
                        textTransform: "none",
                        bgcolor: filter === it.id ? "#c9c9c9" : "transparent",
                        color: "#000",
                        "&:hover": { bgcolor: "#e9e9e9" },
                        px: 2,
                      }}
                    >
                      {it.name}
                    </Button>
                  ))}
                </Stack>
              </Popover>
            </Stack>
          </Stack>
        </Box>

        <Container maxWidth="md" sx={{ py: 3 }}>
          {loading ? (
            <Stack sx={{ py: 4 }}>
              <Card elevation={0} variant="outlined" sx={{ borderRadius: 2 }}>
                <CardHeader
                  title={<Skeleton variant="text" width="40%" />}
                  subheader={<Skeleton variant="text" width="25%" />}
                />
                <CardContent>
                  <Skeleton variant="text" width="90%" />
                  <Skeleton variant="text" width="80%" />
                  <Skeleton variant="text" width="70%" />
                </CardContent>
              </Card>
            </Stack>
          ) : suggestions.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <Typography
                sx={{ fontFamily: "semibold", color: "#0A0A0A", mb: 0.5 }}
              >
                No suggestions found
              </Typography>
              <Typography sx={{ fontFamily: "regular", color: "#667085" }}>
                Try switching tabs or check back later
              </Typography>
            </Box>
          ) : (
            suggestions.map((item) => {
              const isPending = item.status === "pending";
              const isApproveLoading =
                statusLoading.id === item._id &&
                statusLoading.type === "approved" &&
                statusLoading.loading;
              const isRejectLoading =
                statusLoading.id === item._id &&
                statusLoading.type === "rejected" &&
                statusLoading.loading;

              return (
                <Box key={item._id}>
                  <Card
                    variant="outlined"
                    sx={{
                      borderRadius: 2,
                      p: 1.25,
                      mt: 1.5,
                      borderColor: "#fff",
                      boxShadow: "0px 2px 8px rgba(0,0,0,0.08)",
                    }}
                  >
                    <CardContent sx={{ p: 0 }}>
                      {item?.requestMessage?.content && (
                        <Box
                          sx={{
                            borderColor: "primary.hlt_main",
                            borderWidth: 1,
                            borderStyle: "solid",
                            p: 1.25,
                            borderRadius: 1.25,
                            bgcolor: "primary.hlt_light",
                            mb: 1,
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: 12,
                              color: "primary.hlt_main",
                              fontWeight: 700,
                              mb: 0.5,
                            }}
                          >
                            Users Request
                          </Typography>
                          <Box>
                            <RenderFormattedText
                              textLike={item.requestMessage}
                            />
                          </Box>
                        </Box>
                      )}

                      <Box>
                        <RenderFormattedText textLike={item.content} />
                      </Box>

                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        sx={{ mt: 1 }}
                      >
                        <RegularText
                          sx={{
                            color: "secondary.error",
                          }}
                        >
                          This suggestion is purely based out of AI
                        </RegularText>

                        <Stack direction="row" spacing={1}>
                          <IconButton
                            onClick={() =>
                              setSuggestionDetails({ data: item, open: true })
                            }
                            sx={{ color: "primary.icon" }}
                          >
                            <InfoOutlinedIcon />
                          </IconButton>
                        </Stack>
                      </Stack>

                      <Box>
                        {isPending ? (
                          <Stack>
                            <NormalInput
                              placeholder={"Type your feedback"}
                              value={commentDrafts[item._id] ?? ""}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [item._id]: e.target.value,
                                }))
                              }
                            />
                            <Stack
                              direction="row"
                              spacing={1.25}
                              mt={1}
                              width="100%"
                            >
                              <Button
                                fullWidth
                                variant="outlined"
                                onClick={() =>
                                  item.status !== "rejected" &&
                                  updateStatusSuggestion(item._id, "rejected")
                                }
                                sx={{
                                  borderRadius: 22,
                                  borderColor: "#ff5a8325",
                                  bgcolor: "#ff5a8317",
                                  color: "#ff5a82",
                                  fontFamily: "semibold",
                                  fontSize: FONT_SIZE.TITLE,
                                  textTransform: "none",
                                  py: 1,
                                  "&:hover": {
                                    bgcolor: "#ffd1dc4d",
                                    borderColor: "#ff5a83",
                                  },
                                }}
                              >
                                {isRejectLoading ? (
                                  <CircularProgress
                                    size={16}
                                    sx={{ color: "#ff5a82" }}
                                  />
                                ) : (
                                  "Reject"
                                )}
                              </Button>
                              <Button
                                fullWidth
                                variant="outlined"
                                onClick={() =>
                                  item.status !== "approved" &&
                                  updateStatusSuggestion(item._id, "approved")
                                }
                                sx={{
                                  borderRadius: 22,
                                  borderColor: "#CFEAE0",
                                  bgcolor: "#F2FBF8",
                                  color: "#0B726E",
                                  fontFamily: "semibold",
                                  fontSize: FONT_SIZE.TITLE,
                                  textTransform: "none",
                                  py: 1,
                                  "&:hover": {
                                    bgcolor: "#EAF7F2",
                                    borderColor: "#9fd8c5",
                                  },
                                }}
                              >
                                {isApproveLoading ? (
                                  <CircularProgress
                                    size={16}
                                    sx={{ color: "#0B726E" }}
                                  />
                                ) : (
                                  "Approve"
                                )}
                              </Button>
                            </Stack>
                          </Stack>
                        ) : (
                          <Box
                            sx={{
                              maxWidth: 400,
                              margin: "auto",
                              px: 1.5,
                              py: 1,
                              borderRadius: 22,
                              border: "1px solid",
                              borderColor:
                                item.status === "approved"
                                  ? "#CFEAE0"
                                  : "#ff5a8325",
                              bgcolor:
                                item.status === "approved"
                                  ? "#F2FBF8"
                                  : "#ff5a8317",
                              color:
                                item.status === "approved"
                                  ? "#0B726E"
                                  : "#ff5a82",
                              fontFamily: "semibold",
                              fontSize: FONT_SIZE.TITLE,

                              textAlign: "center",
                            }}
                          >
                            {capitalize(item.status)}
                          </Box>
                        )}
                      </Box>
                      <Box
                        sx={{
                          mt: 1,
                        }}
                      >
                        <SemiBoldText
                          sx={{
                            mb: 1,
                          }}
                        >
                          Comments
                        </SemiBoldText>
                        <RegularText>
                          {item?.feedback ? item.feedback : "No Feedbacks"}
                        </RegularText>
                      </Box>
                    </CardContent>
                  </Card>
                </Box>
              );
            })
          )}
        </Container>
        {/* Infinite scroll sentinel */}
        <Box ref={sentinelRef} sx={{ height: 1 }} />

        {loadingMore && (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 2 }}>
            <CircularProgress size={20} />
            <Typography sx={{ mt: 1, color: "#022E8A", fontSize: 14 }}>
              Loading more...
            </Typography>
          </Stack>
        )}
      </Container>
      <SuggestionDetails
        data={suggestionDetails.data}
        open={suggestionDetails.open}
        close={() => setSuggestionDetails({ data: null, open: false })}
        type={activeTab}
      />
    </LocalizationProvider>
  );
}
