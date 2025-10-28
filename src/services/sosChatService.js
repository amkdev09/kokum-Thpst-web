import api from "../utils/axios";

const sosChatService = {
  getPatients: async (payload) => {
    const response = await api.get("/chat/caretaker", payload);
    return response.data;
  },
  getChatHistory: async (roomId, page) => {
    const response = await api.get(
      `/chat/sos-chat?sessionId=${roomId}&page=${page}`
    );
    return response.data;
  },
  getUnReadMessageCount: async () => {
    try {
      const response = await api.get(`/chat/unread-message-count`);
      return response.data;
    } catch (error) {
      console.error("Get chat history error:", error);
      throw error;
    }
  },
};

export default sosChatService;
