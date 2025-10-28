// pages/SosPatients.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  List,
  ListItemButton,
  Divider,
  IconButton,
  Paper,
  TextField,
  CircularProgress,
  Snackbar,
  Alert,
  Popover,
  Grid,
  Card,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import { createSosSocket } from "../../utils/socket";
import useAuth from "../../hooks/useAuth";
import sosChatService from "../../services/sosChatService";
import { FilterAltOutlined } from "@mui/icons-material";
import SemiBoldText from "../../components/typography/semiBoldText";
import RegularText from "../../components/typography/regularText";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import NormalButton from "../../components/button/normalButton";

const COLORS = {
  pageBg: "#f7f9fc",
  headerBg: "#f6f7fb",
  headerBorder: "#ecf1fb",
  cardBg: "#fff",
  avatarBg: "#e6f0ff",
  avatarText: "#2d4fc1",
  name: "#1e1e2d",
  sub: "#6a6a7b",
  subLight: "#9090a0",
  bubbleMe: "#deeaff",
  bubbleOther: "#fff",
  bubbleOtherBorder: "rgba(0,0,0,0.08)",
  chipDateBg: "rgba(0,0,0,0.05)",
  unreadBadge: "#0078d4",
  sendBg: "#deeaff",
  inputBorder: "rgba(0,0,0,0.08)",
};

const RADIUS = { card: 14, bubble: 12, input: 24 };

const formatTime = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const formatDateSeparator = (dateStr) => {
  const d = new Date(dateStr);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);

  const isToday =
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
  if (isToday) return "Today";

  const isYesterday =
    d.getDate() === yest.getDate() &&
    d.getMonth() === yest.getMonth() &&
    d.getFullYear() === yest.getFullYear();
  if (isYesterday) return "Yesterday";

  return d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Fixed: removed stray semicolon and simplified
const showMessageTime = (ts) => {
  if (!ts) return "";
  const date = new Date(ts);
  const now = new Date();

  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  return isToday
    ? new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(date)
    : new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(date);
};

const isSameDay = (a, b) => {
  if (!a || !b) return false;
  const d1 = new Date(a),
    d2 = new Date(b);
  return (
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear()
  );
};

const socket = createSosSocket();

function normalizeMsg(data) {
  const created =
    data?.createdAt ||
    data?.timestamp ||
    data?.time ||
    new Date().toISOString();
  return {
    _id: String(
      data?._id ||
        data?.id ||
        data?.messageId ||
        `${Date.now()}_${Math.random()}`
    ),
    clientId: data?.clientId,
    content: data?.content ?? data?.message ?? "",
    userId: String(data?.senderId ?? data?.userId ?? data?.from ?? ""),
    roomId: data?.roomId || data?.roomid || data?.roomID,
    createdAt:
      typeof created === "string" ? created : new Date(created).toISOString(),
    status: data?.status || "sent",
  };
}
const makeClientId = () =>
  `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function sortUsersByLatest(list) {
  // Newest first; users without messages at bottom
  return [...list].sort((a, b) => {
    const ta = a?.latestMessage?.createdAt
      ? new Date(a.latestMessage.createdAt).getTime()
      : 0;
    const tb = b?.latestMessage?.createdAt
      ? new Date(b.latestMessage.createdAt).getTime()
      : 0;
    return tb - ta;
  });
}

export default function SosPatients() {
  const therapist = useAuth();
  const selfId = therapist?.id;

  const [selectedUser, setSelectedUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [filter, setFilter] = useState("");
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [toast, setToast] = useState({
    open: false,
    msg: "",
    severity: "success",
  });

  // Keep track of the current joined room to leave before switching
  const currentRoomRef = useRef(null);

  const applyFilterAndSort = useCallback(
    (raw) => {
      const base = Array.isArray(raw) ? raw : [];
      const filtered =
        filter === "read"
          ? base.filter((u) => (u.unreadMessages || 0) === 0)
          : filter === "unread"
          ? base.filter((u) => (u.unreadMessages || 0) > 0)
          : base;

      return sortUsersByLatest(filtered);
    },
    [filter]
  );

  const fetchCaretakers = useCallback(async () => {
    setLoading(true);
    try {
      setFilter("");
      const data = await sosChatService.getPatients();
      const list = Array.isArray(data) ? data : data?.users || [];
      const sorted = sortUsersByLatest(list);
      setUsers(sorted);
      setFilteredUsers(sorted);
    } catch (err) {
      console.log("Failed to load caretakers", err);
      setToast({
        open: true,
        msg: "Failed to load caretakers",
        severity: "error",
      });
      setUsers([]);
      setFilteredUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCaretakers();
  }, [fetchCaretakers]);

  // Re-apply filter/sort whenever users or filter changes
  useEffect(() => {
    setFilteredUsers(applyFilterAndSort(users));
  }, [users, filter, applyFilterAndSort]);

  const handleSelectFilter = (id) => {
    setFilter(id);
    setMenuVisible(false);
  };

  const selectUser = useCallback(
    (u) => {
      // Leave previously joined room if different
      if (currentRoomRef.current && currentRoomRef.current !== u?.roomId) {
        socket.leaveRoom({ roomId: currentRoomRef.current, userId: selfId });
      }

      setSelectedUser(u || null);
      setMessages([]);

      if (!u?.roomId) return;

      currentRoomRef.current = u.roomId;
      socket.joinRoom({ roomId: u.roomId, userId: selfId });

      (async () => {
        try {
          setChatLoading(true);
          const chatHistory = await sosChatService.getChatHistory(u.roomId, 1);
          if (chatHistory?.success) {
            const normalized = (chatHistory.chats || []).map(normalizeMsg);
            setMessages(normalized);
            socket.markMessageRead({ roomId: u.roomId, userId: selfId });
            // Also zero unread count for this user in the list
            setUsers((prev) =>
              prev.map((usr) =>
                String(usr?._id || usr?.id) === String(u?._id || u?.id)
                  ? { ...usr, unreadMessages: 0 }
                  : usr
              )
            );
          } else {
            setMessages([]);
          }
        } catch (e) {
          console.log("history error", e);
          setMessages([]);
        } finally {
          setChatLoading(false);
        }
      })();
    },
    [selfId]
  );

  // leave room on unmount
  useEffect(() => {
    return () => {
      if (currentRoomRef.current) {
        socket.leaveRoom({ roomId: currentRoomRef.current, userId: selfId });
      }
    };
  }, [selfId]);

  // Socket listeners
  useEffect(() => {
    const handleIncoming = (data) => {
      const msg = normalizeMsg(data);
      const incomingRoomId = msg.roomId;

      // Update latestMessage and unread count in users list
      setUsers((prev) => {
        let changed = false;
        const next = prev.map((u) => {
          if (u.roomId && String(u.roomId) === String(incomingRoomId)) {
            const isFromOther = String(msg.userId) !== String(selfId);
            const updated = {
              ...u,
              latestMessage: {
                content: msg.content,
                createdAt: msg.createdAt,
                from: msg.userId,
                status: msg.status,
              },
              unreadMessages:
                currentRoomRef.current === u.roomId && document.hasFocus()
                  ? 0
                  : (u.unreadMessages || 0) + (isFromOther ? 1 : 0),
            };
            changed = true;
            return updated;
          }
          return u;
        });
        return changed ? sortUsersByLatest(next) : prev;
      });

      // Ignore messages for other rooms
      if (
        !selectedUser?.roomId ||
        String(incomingRoomId) !== String(selectedUser.roomId)
      )
        return;

      const clientId = data?.clientId;
      setMessages((prev) => {
        if (clientId) {
          const idx = prev.findIndex(
            (m) => m.clientId === clientId || m._id === clientId
          );
          if (idx !== -1) {
            const next = prev.slice();
            next[idx] = { ...prev[idx], ...msg, _id: msg._id || prev[idx]._id };
            return next;
          }
        }
        return [...prev, msg];
      });
    };

    const handleDeliveredAck = (ack) => {
      const id = String(ack?._id || ack?.messageId || ack?.clientId || "");
      const ackRoomId =
        ack?.roomId || ack?.roomid || ack?.roomID || selectedUser?.roomId;

      // Update list latestMessage status if it matches
      if (ackRoomId) {
        setUsers((prev) =>
          prev.map((u) => {
            if (String(u.roomId) !== String(ackRoomId)) return u;
            if (
              u.latestMessage &&
              (String(u.latestMessage._id) === id ||
                String(u.latestMessage?.clientId) === id)
            ) {
              return {
                ...u,
                latestMessage: { ...u.latestMessage, status: "delivered" },
              };
            }
            return u;
          })
        );
      }

      if (
        !selectedUser?.roomId ||
        String(ackRoomId) !== String(selectedUser.roomId)
      )
        return;
      if (!id) return;

      setMessages((prev) =>
        prev.map((m) =>
          String(m._id) === id || String(m.clientId) === id
            ? { ...m, status: "delivered" }
            : m
        )
      );
    };

    const handleReadAck = (ack) => {
      const id = String(ack?._id || ack?.messageId || ack?.clientId || "");
      const ackRoomId =
        ack?.roomId || ack?.roomid || ack?.roomID || selectedUser?.roomId;

      // Update list latestMessage status if it matches
      if (ackRoomId) {
        setUsers((prev) =>
          prev.map((u) => {
            if (String(u.roomId) !== String(ackRoomId)) return u;
            if (!id) {
              // bulk read for own messages
              if (String(u.latestMessage?.from) === String(selfId)) {
                return {
                  ...u,
                  latestMessage: { ...u.latestMessage, status: "read" },
                  unreadMessages: 0,
                };
              }
              return u;
            }
            if (
              u.latestMessage &&
              (String(u.latestMessage._id) === id ||
                String(u.latestMessage?.clientId) === id)
            ) {
              return {
                ...u,
                latestMessage: { ...u.latestMessage, status: "read" },
                unreadMessages: 0,
              };
            }
            return u;
          })
        );
      }

      if (
        !selectedUser?.roomId ||
        String(ackRoomId) !== String(selectedUser.roomId)
      )
        return;

      setMessages((prev) =>
        id
          ? prev.map((m) =>
              String(m._id) === id || String(m.clientId) === id
                ? { ...m, status: "read" }
                : m
            )
          : prev.map((m) =>
              String(m.userId) === String(selfId) ? { ...m, status: "read" } : m
            )
      );
    };

    socket.on("receiveMessage", handleIncoming);
    socket.on("messageDeliveredAck", handleDeliveredAck);
    socket.on("messageReadAck", handleReadAck);
    return () => {
      socket.off("receiveMessage", handleIncoming);
      socket.off("messageDeliveredAck", handleDeliveredAck);
      socket.off("messageReadAck", handleReadAck);
    };
  }, [selectedUser?.roomId, selfId]);

  const send = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed || !selectedUser?.roomId) return;

    const clientId = makeClientId();
    const nowIso = new Date().toISOString();

    const optimistic = {
      _id: clientId,
      clientId,
      content: trimmed,
      userId: String(selfId),
      createdAt: nowIso,
      status: "sent",
      roomId: selectedUser.roomId,
    };

    setMessages((prev) => [...prev, optimistic]);

    // Update patient list latest preview immediately and sort
    setUsers((prev) => {
      const next = prev.map((u) =>
        String(u?.roomId) === String(selectedUser.roomId)
          ? {
              ...u,
              latestMessage: {
                _id: clientId,
                clientId,
                content: trimmed,
                createdAt: nowIso,
                from: String(selfId),
                status: "sent",
              },
            }
          : u
      );
      return sortUsersByLatest(next);
    });

    socket.sendMessage({
      roomId: selectedUser.roomId,
      userId: selfId,
      content: trimmed,
      clientId,
    });

    setInput("");
  }, [input, selectedUser?.roomId, selfId]);

  const currentMsgs = useMemo(() => messages, [messages]);

  return (
    <Box
      sx={{
        height: "100%",
        bgcolor: COLORS.pageBg,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Grid container>
        <Grid
          size={{ xs: 12, md: 3 }}
          sx={{
            borderRight: "1px solid #ddd",
            bgcolor: "#fff",
            display: "flex",
            flexDirection: "column",
            borderTopLeftRadius: 8,
            height: { xs: "calc(100vh - 80px)", md: "calc(100vh - 90px)" },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              p: 2,
              borderBottom: "1px solid #ddd",
            }}
          >
            <SemiBoldText>Patients</SemiBoldText>
            <IconButton
              size="small"
              aria-label="filter"
              onClick={(e) => {
                setMenuVisible(true);
                setMenuAnchor(e.currentTarget);
              }}
              sx={{ color: "primary.icon" }}
            >
              <FilterAltOutlined />
            </IconButton>
            <FilterModal
              anchorEl={menuAnchor}
              open={menuVisible}
              filter={filter}
              onClose={() => setMenuVisible(false)}
              onSelect={handleSelectFilter}
            />
          </Box>

          {loading ? (
            <Box
              sx={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CircularProgress />
            </Box>
          ) : (
            <PatientList
              users={filteredUsers}
              selectedUser={selectedUser}
              onSelect={selectUser}
            />
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 9 }}>
          <ChatPane
            selfId={selfId}
            user={selectedUser}
            messages={currentMsgs?.reverse() || []}
            onSend={send}
            input={input}
            setInput={setInput}
            chatLoading={chatLoading}
          />
        </Grid>
      </Grid>

      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast((s) => ({ ...s, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}

function FilterModal({ anchorEl, open, filter, onClose, onSelect }) {
  return (
    <Popover
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      PaperProps={{ sx: { borderRadius: 1, minWidth: 160 } }}
    >
      <Box>
        <Box
          sx={{
            px: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #ccc",
          }}
        >
          <SemiBoldText>Filter</SemiBoldText>
          <NormalButton
            variant="text"
            onClick={() => onSelect("")}
            sx={{ color: "red", my: 1.5 }}
          >
            Clear
          </NormalButton>
        </Box>
        {[
          { id: "", name: "All" },
          { id: "read", name: "Read" },
          { id: "unread", name: "Unread" },
        ].map((it) => (
          <Box
            key={it.id}
            onClick={() => onSelect(it.id)}
            sx={{
              px: 2,
              py: 1.5,
              cursor: "pointer",
              bgcolor: filter === it.id ? "#c9c9c9" : "transparent",
              "&:hover": { bgcolor: "#eee" },
            }}
          >
            <RegularText>{it.name}</RegularText>
          </Box>
        ))}
      </Box>
    </Popover>
  );
}

function PatientList({ users, selectedUser, onSelect }) {
  return (
    <List sx={{ flex: 1, overflowY: "auto" }}>
      {users.map((u) => {
        const idStr = String(u?._id || u?.id || u?.roomId);
        const displayName = u?.patientName || u?.name || u?.email || "User";
        const preview = u?.latestMessage
          ? u.latestMessage.content
          : "No messages";
        const t = u?.latestMessage ? u.latestMessage.createdAt : null;
        const unread = u?.unreadMessages || 0;
        const isSelected =
          String(selectedUser?._id || selectedUser?.id) ===
          String(u?._id || u?.id);

        return (
          <React.Fragment key={idStr}>
            <ListItemButton
              onClick={() => onSelect(u)}
              selected={isSelected}
              sx={{
                bgcolor: isSelected ? "#f5f5f5" : "#fff",
                alignItems: "flex-start",
                py: 1.25,
              }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  bgcolor: COLORS.avatarBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  mr: 1.5,
                  flexShrink: 0,
                }}
              >
                <SemiBoldText
                  sx={{
                    fontSize: 18,
                    fontWeight: 600,
                    color: COLORS.avatarText,
                  }}
                >
                  {String(displayName).charAt(0).toUpperCase()}
                </SemiBoldText>
              </Box>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <SemiBoldText>{displayName}</SemiBoldText>
                  <RegularText>{showMessageTime(t)}</RegularText>
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                  }}
                >
                  <RegularText
                    sx={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      maxWidth: "240px",
                    }}
                  >
                    {preview}
                  </RegularText>
                  {unread > 0 && (
                    <Box
                      sx={{
                        fontSize: 12,
                        color: "#fff",
                        bgcolor: COLORS.unreadBadge,
                        px: 1,
                        py: 0.5,
                        borderRadius: 12,
                        flexShrink: 0,
                      }}
                    >
                      {unread}
                    </Box>
                  )}
                </Box>
              </Box>
            </ListItemButton>
            <Divider />
          </React.Fragment>
        );
      })}
      {users.length === 0 && (
        <Box sx={{ p: 3, color: COLORS.sub, textAlign: "center" }}>
          <SemiBoldText>No caretakers found.</SemiBoldText>
          <RegularText>Click Refresh or try again later.</RegularText>
        </Box>
      )}
    </List>
  );
}

function ChatPane({
  selfId,
  user,
  messages,
  onSend,
  input,
  setInput,
  chatLoading,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, user?._id]);

  const items = useMemo(() => {
    const out = [];
    const ordered = [...messages].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    ); // oldest → newest

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const prev = ordered[i - 1];
      const showDate = i === 0 || !isSameDay(prev?.createdAt, m.createdAt);

      if (showDate) {
        out.push(
          <Box
            key={`sep_${i}`}
            sx={{ display: "flex", justifyContent: "center", my: 1.25 }}
          >
            <Card
              sx={{
                bgcolor: COLORS.chipDateBg,
                px: 1.75,
                py: 0.75,
                borderRadius: 20,
              }}
            >
              <RegularText color={"primary.black"}>
                {formatDateSeparator(m.createdAt)}
              </RegularText>
            </Card>
          </Box>
        );
      }

      const isSelf = String(m.userId) === String(selfId);
      out.push(
        <Box key={m._id} sx={{ mb: 1.5, display: "flex" }}>
          <Box sx={{ ml: isSelf ? "auto" : 0, mr: isSelf ? 0 : "auto" }}>
            <Card
              elevation={1}
              sx={{
                bgcolor: isSelf ? COLORS.bubbleMe : COLORS.bubbleOther,
                borderBottomRightRadius: RADIUS.bubble,
                borderBottomLeftRadius: RADIUS.bubble,
                borderTopRightRadius: isSelf ? 0 : RADIUS.bubble,
                borderTopLeftRadius: isSelf ? RADIUS.bubble : 0,
                px: 1.75,
                py: 1.25,
              }}
            >
              <RegularText>{m.content}</RegularText>
              <Box
                sx={{
                  mt: 0.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 0.5,
                }}
              >
                <RegularText>{formatTime(m.createdAt)}</RegularText>
                {isSelf && (
                  <DoneAllIcon
                    sx={{
                      fontSize: 16,
                      color: m.status === "read" ? "#0078d4" : "black",
                    }}
                  />
                )}
              </Box>
            </Card>
          </Box>
        </Box>
      );
    }

    return out;
  }, [messages, selfId]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "calc(100vh - 90px)",
      }}
    >
      <Box
        sx={{
          p: 2.6,
          bgcolor: "#fff",
          boxShadow: "0px 1px 3px rgba(0,0,0,0.05)",
          borderTopRightRadius: 8,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <SemiBoldText>
            {user?.patientName || "Patient Not Selected"}
          </SemiBoldText>
          {chatLoading && <CircularProgress size={16} />}
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          px: 1.5,
          pt: 1.5,
          pb: 10,
          overflowY: "auto",
          background: "transparent",
        }}
      >
        {user ? (
          items
        ) : (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: COLORS.sub,
            }}
          >
            <SemiBoldText>Select a patient</SemiBoldText>
          </Box>
        )}
        <div ref={bottomRef} />
      </Box>

      {user && (
        <Box
          sx={{
            position: "sticky",
            bottom: 0,
            bgcolor: "transparent",
            px: 1,
            pb: 1,
          }}
        >
          <Card
            elevation={2}
            sx={{
              bgcolor: "#fff",
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.25,
              borderRadius: RADIUS.input,
              border: `1px solid ${COLORS.inputBorder}`,
              mx: 0.5,
            }}
          >
            <TextField
              placeholder="Type your message"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              multiline
              maxRows={6}
              fullWidth
              sx={{ "& fieldset": { border: "none" } }}
              InputProps={{
                sx: {
                  "& textarea": {
                    fontFamily: "regular",
                    fontSize: FONT_SIZE.BODY,
                    color: "#000",
                  },
                },
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSend();
                }
              }}
            />
            <IconButton
              onClick={onSend}
              sx={{
                "&:hover": { bgcolor: "#d4e4ff" },
              }}
            >
              <SendIcon sx={{ color: "primary.icon", fontSize: 24 }} />
            </IconButton>
          </Card>
        </Box>
      )}
    </Box>
  );
}
