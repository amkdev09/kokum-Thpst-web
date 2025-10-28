const VITE_NEUROSURGERY_URL = import.meta.env.VITE_NEUROSURGERY_URL?.trim();

const neurosurgeryService = {
  getReports: async (payload) => {
    try {
      const response = await fetch(
        `${VITE_NEUROSURGERY_URL}/generate-bi-report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,PUT,POST,DELETE,PATCH,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Allow-Credentials": "true",
            Accept: "application/pdf",
          },
          body: JSON.stringify(payload), // ✅ send payload correctly
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return response;
    } catch (error) {
      console.error("Error fetching report:", error);
      throw error;
    }
  },
};

export default neurosurgeryService;
