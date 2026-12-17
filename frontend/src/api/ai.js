import api from "./client";

export const getSummary = async (content) => {
  const { data } = await api.post("/ai/summary", { content });
  return data;
};

export const getQuiz = async (content) => {
  const { data } = await api.post("/ai/quiz", { content });
  return data;
};

export const getExplanation = async (content) => {
  const { data } = await api.post("/ai/explain", { content });
  return data;
};

// history: earlier turns of this chat, oldest first: [{ role: "user" | "assistant", content }]
export const chatWithAI = async (message, history = []) => {
  const { data } = await api.post("/ai/chat", {
    message,
    history: history
      .filter((item) => (item.role === "user" || item.role === "assistant") && item.content)
      .slice(-20)
      .map((item) => ({ role: item.role, content: String(item.content) })),
  });
  return data;
};
