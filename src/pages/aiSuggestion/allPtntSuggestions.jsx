// SuggestionsListPage.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Tabs,
  Tab,
  Container,
  Box,
  IconButton,
  Card,
  CardHeader,
  CardContent,
  Divider,
  Chip,
  Stack,
  TextField,
  InputAdornment,
  Skeleton,
  CircularProgress,
  Alert,
  capitalize,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import SendIcon from "@mui/icons-material/Send";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import dayjs from "dayjs";
import suggestionService from "../../services/suggestions";
import RenderFormattedText from "../../components/aiResponse";
import SemiBoldText from "../../components/typography/semiBoldText";
import RegularText from "../../components/typography/regularText";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import SuggestionDetails from "../../components/suggestionDetails";
import NormalInput from "../../components/input/normalInput";
import { useNavigate } from "react-router-dom";
import DateTimePicker from "../../components/input/dateTimePicker";
import { formatDate } from "../../utils/helper";

const PAGE_SIZE = 10;

export default function SuggestionsListPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("daily"); // "daily" | "specific"
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [suggestions, setSuggestions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const sentinelRef = useRef(null);

  const queryKey = useMemo(
    () => `${activeTab}_${selectedDate.format("YYYY-MM-DD")}`,
    [activeTab, selectedDate]
  );

  const resetList = useCallback(() => {
    setSuggestions([]);
    setPagination({
      currentPage: 1,
      totalPages: 1,
      totalCount: 0,
      hasNextPage: false,
      hasPrevPage: false,
    });
  }, []);

  const fetchPage = useCallback(
    async (page, opts = {}) => {
      try {
        setError(null);
        if (page === 1 && !opts.append) setLoading(true);
        else setLoadingMore(true);

        const response = await suggestionService.getAllAiSuggestion(
          page,
          PAGE_SIZE,
          activeTab,
          formatDate(selectedDate)
        );

        if (response?.success) {
          const incoming = response.suggestions || [];
          setSuggestions((prev) =>
            page === 1 && !opts.append ? incoming : [...prev, ...incoming]
          );
          setPagination(response.pagination || {});
        }
      } catch (e) {
        setError(e?.message || "Failed to load suggestions");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeTab, selectedDate]
  );

  useEffect(() => {
    resetList();
    fetchPage(1);
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
          fetchPage((pagination.currentPage || 1) + 1, { append: true });
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(sentinelRef.current);
    return () => io.disconnect();
  }, [pagination, loadingMore, loading, fetchPage]);

  const handleTabChange = (_, value) => {
    setActiveTab(value);
  };

  const handleOpenDetail = (item) => {
    setDetailData(item);
    setDetailOpen(true);
  };

  const handleCloseDetail = () => {
    setDetailOpen(false);
    setDetailData(null);
  };

  const goToPatientSuggestion = (item) => {
    navigate(`/patient/suggestions`, {
      state: {
        patient: {
          caretakerId: item?.caretaker?._id,
          patientName: item?.childProfile?.name,
          patientAge: item?.childProfile?.age,
          patientGender: item?.childProfile?.gender?.charAt(0),
          caretakerName: item?.caretaker?.name,
          sentAt: formatDate(item?.sentAt),
        },
      },
      replace: false,
    });
  };

  const renderSkeleton = () => (
    <Stack spacing={2} sx={{ mt: 2 }}>
      {[...Array(4)].map((_, i) => (
        <Card
          key={`sk-${i}`}
          elevation={0}
          variant="outlined"
          sx={{ borderRadius: 2 }}
        >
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
      ))}
    </Stack>
  );

  return (
    <Container maxWidth={false}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: "background.default",
          boxShadow: "none",
          borderRadius: 2,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #e0e0e0",
          }}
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
          <Box
            sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1 }}
          >
            <DateTimePicker
              value={selectedDate}
              onChange={(v) => v && setSelectedDate(v)}
            />
          </Box>
        </Box>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2, fontFamily: "regular" }}>
            {error}
          </Alert>
        )}

        {!loading && suggestions.length === 0 && (
          <Card
            variant="outlined"
            sx={{ p: 3, textAlign: "center", borderRadius: 2 }}
          >
            <SemiBoldText>No suggestions found</SemiBoldText>
            <RegularText>Try switching tabs or check back later</RegularText>
          </Card>
        )}

        {loading && renderSkeleton()}

        {!loading &&
          suggestions.map((item) => {
            const child = item.childProfile || {};
            const genderShort = child.gender?.charAt(0)?.toUpperCase();

            return (
              <Card
                key={item._id}
                variant="outlined"
                elevation={0}
                sx={{
                  borderRadius: 2,
                  mb: 2,
                  "&:hover": { boxShadow: 2, borderColor: "transparent" },
                  transition: "box-shadow 120ms ease, border-color 120ms ease",
                }}
              >
                <CardHeader
                  titleTypographyProps={{
                    fontFamily: "semibold",
                    fontSize: FONT_SIZE.TITLE,
                  }}
                  title={child.name || "Unknown Child"}
                  action={
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                      <SemiBoldText sx={{ fontSize: FONT_SIZE.BODY }}>
                        {child.age && child.gender
                          ? `${child.age} yr / ${genderShort}`
                          : undefined}
                      </SemiBoldText>
                      <IconButton
                        onClick={() => goToPatientSuggestion(item)}
                        aria-label="open suggestion"
                      >
                        <ChevronRightIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                />

                <CardContent sx={{ pt: 0 }}>
                  {child.therapyType && (
                    <Box sx={{ mb: 1.5 }}>
                      <SemiBoldText>Therapy Type</SemiBoldText>
                      <Box
                        sx={{
                          mt: 0.5,
                          p: 1.25,
                          borderRadius: 1.5,
                          bgcolor: "success.50",
                          border: "1px solid",
                          borderColor: "success.100",
                        }}
                      >
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                        >
                          <RegularText color="success.dark">
                            {child.therapyType}
                          </RegularText>
                          <Chip
                            size="small"
                            label={`#${
                              item.suggestionType || "Specific"
                            } Suggestion`}
                            color="success"
                            variant="outlined"
                          />
                        </Stack>
                      </Box>
                    </Box>
                  )}

                  <Box>
                    <RenderFormattedText textLike={item.content} />
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    flexWrap="wrap"
                    gap={1}
                  >
                    <RegularText color="secondary.error">
                      This suggestion is purely based out of AI
                    </RegularText>
                    <Stack direction="row" gap={1}>
                      <IconButton
                        onClick={() => handleOpenDetail(item)}
                        aria-label="open metadata"
                        sx={{ color: "primary.icon" }}
                      >
                        <InfoOutlinedIcon />
                      </IconButton>
                    </Stack>
                  </Stack>
                  <Typography
                    style={{
                      fontFamily: "regular",
                      color: "primary.hlt_main",
                      fontSize: FONT_SIZE.BODY,
                    }}
                  >
                    Status:{" "}
                    {item.status === "pending"
                      ? "Pending for review"
                      : `${capitalize(item.status)}`}
                  </Typography>

                  <Box
                    sx={{
                      mt: 1,
                    }}
                  >
                    <SemiBoldText>Comments</SemiBoldText>
                    <RegularText>
                      {item.feedback ? item.feedback : "No Feedbacks"}
                    </RegularText>
                  </Box>
                </CardContent>
              </Card>
            );
          })}

        <Box ref={sentinelRef} sx={{ height: 1 }} />

        {loadingMore && (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 2 }}>
            <CircularProgress size={20} />
            <RegularText sx={{ mt: 1 }}>Loading more…</RegularText>
          </Stack>
        )}
        <SuggestionDetails
          open={detailOpen}
          close={handleCloseDetail}
          data={detailData}
          type={activeTab}
        />
      </Container>
    </Container>
  );
}
