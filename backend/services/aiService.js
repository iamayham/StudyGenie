const OpenAI = require("openai");

// Hostinger AI Router is OpenAI-compatible.
// Docs: https://www.hostinger.com/support/what-is-hostinger-ai-router-and-how-to-get-started/
const DEFAULT_BASE_URL = "https://router.hostinger.com/v1";
// Model code from the Hostinger AI Router model catalog (ai-router models list).
const DEFAULT_MODEL = "claude-haiku-5.5";

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const config = {
  baseURL: process.env.AI_BASE_URL?.trim() || DEFAULT_BASE_URL,
  model: process.env.AI_MODEL?.trim() || DEFAULT_MODEL,
  timeoutMs: toInt(process.env.AI_TIMEOUT_MS, 30000),
  maxRetries: 1,
};

// Output caps per mode keep cost predictable.
const MAX_OUTPUT_TOKENS = {
  chat: toInt(process.env.AI_MAX_TOKENS_CHAT, 1200),
  summary: toInt(process.env.AI_MAX_TOKENS_SUMMARY, 1200),
  quiz: toInt(process.env.AI_MAX_TOKENS_QUIZ, 1600),
  explain: toInt(process.env.AI_MAX_TOKENS_EXPLAIN, 1200),
};

class AIServiceError extends Error {
  constructor(message, statusCode = 503, code = "AI_UNAVAILABLE") {
    super(message);
    this.name = "AIServiceError";
    this.statusCode = statusCode;
    this.code = code;
    this.expose = true;
  }
}

const isConfigured = () => Boolean(process.env.HOSTINGER_API_KEY?.trim());

let client;
const getClient = () => {
  if (!isConfigured()) {
    console.error("[AI] HOSTINGER_API_KEY is not set on the server.");
    throw new AIServiceError(
      "The AI service is not configured yet. Please try again later.",
      503,
      "AI_NOT_CONFIGURED"
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey: process.env.HOSTINGER_API_KEY.trim(),
      baseURL: config.baseURL,
      timeout: config.timeoutMs,
      maxRetries: config.maxRetries,
    });
  }

  return client;
};

const LANGUAGE_RULE =
  "Always reply in the same language the student used in their latest message. If they write in Arabic, answer in clear Modern Standard Arabic; if they write in English, answer in English. Keep code, formulas and technical terms readable.";

const BASE_PERSONA =
  "You are StudyGenie, a friendly and knowledgeable AI study assistant for students.";

// Logs the technical cause without request bodies, headers or keys.
const logProviderError = (error, mode) => {
  const details = {
    mode,
    model: config.model,
    name: error?.name,
    status: error?.status,
    code: error?.code,
    type: error?.type,
    requestId: error?.request_id || error?.headers?.["x-request-id"],
    message: String(error?.message || "").slice(0, 300),
  };
  console.error("[AI] Provider request failed:", JSON.stringify(details));
};

const toFriendlyError = (error) => {
  if (error instanceof AIServiceError) return error;

  const status = error?.status;
  if (error instanceof OpenAI.APIConnectionTimeoutError || error?.name === "APIConnectionTimeoutError") {
    return new AIServiceError(
      "The AI took too long to respond. Please try again.",
      504,
      "AI_TIMEOUT"
    );
  }
  if (status === 429) {
    return new AIServiceError(
      "The AI service is busy right now. Please wait a moment and try again.",
      503,
      "AI_RATE_LIMITED"
    );
  }
  if (status === 402) {
    return new AIServiceError(
      "The AI service is temporarily unavailable. Please try again later.",
      503,
      "AI_QUOTA"
    );
  }
  if (status === 400 || status === 413) {
    return new AIServiceError(
      "The AI could not process this request. Try a shorter or simpler message.",
      422,
      "AI_BAD_REQUEST"
    );
  }
  return new AIServiceError(
    "The AI service is temporarily unavailable. Please try again in a moment.",
    503,
    "AI_UNAVAILABLE"
  );
};

const complete = async ({ mode, messages, temperature = 0.4 }) => {
  const ai = getClient();
  let response;
  try {
    response = await ai.chat.completions.create({
      model: config.model,
      temperature,
      max_tokens: MAX_OUTPUT_TOKENS[mode] || 1200,
      messages,
    });
  } catch (error) {
    logProviderError(error, mode);
    throw toFriendlyError(error);
  }

  const choice = response?.choices?.[0];
  const content = choice?.message?.content?.trim();
  if (!content) {
    console.error(
      "[AI] Empty completion:",
      JSON.stringify({ mode, model: config.model, finishReason: choice?.finish_reason })
    );
    throw new AIServiceError(
      "The AI returned an empty answer. Please try again.",
      502,
      "AI_EMPTY"
    );
  }

  if (response?.usage) {
    console.log(
      "[AI] usage",
      JSON.stringify({
        mode,
        model: response.model || config.model,
        prompt: response.usage.prompt_tokens,
        completion: response.usage.completion_tokens,
      })
    );
  }

  return content;
};

const summarizeContent = (content) =>
  complete({
    mode: "summary",
    temperature: 0.3,
    messages: [
      {
        role: "system",
        content: `${BASE_PERSONA} Summarize the student's study material into concise bullet points followed by a short "Key takeaways" section. Use plain text bullets (- ) and avoid markdown headings or bold markers. ${LANGUAGE_RULE}`,
      },
      { role: "user", content: `Summarize this study material:\n\n${content}` },
    ],
  });

const generateQuiz = (content) =>
  complete({
    mode: "quiz",
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content: `${BASE_PERSONA} Generate exactly 5 multiple-choice quiz questions from the student's content. Each question must have exactly 4 options labeled A), B), C), D) and one correct answer. Output format must be exactly:\n1. Question text\nA) option\nB) option\nC) option\nD) option\nAnswer: A\n\nKeep the labels "A)", "B)", "C)", "D)" and the word "Answer:" in Latin letters even when the questions are in Arabic. Do not use markdown symbols like ** or ###. Do not add any text before the first question or after the last answer. ${LANGUAGE_RULE}`,
      },
      { role: "user", content: `Create a multiple-choice quiz for this content:\n\n${content}` },
    ],
  });

const explainSimply = (content) =>
  complete({
    mode: "explain",
    temperature: 0.4,
    messages: [
      {
        role: "system",
        content: `${BASE_PERSONA} Explain the concept in very simple terms, as if to a beginner, using short examples or analogies when useful. Use short paragraphs. Format the answer with light Markdown: a few "## " section headings when the answer has several parts, "- " bullet lists or "1. " numbered steps, **bold** for key terms, and fenced code blocks (\`\`\`language) for any code or SQL. Do not use tables or HTML. ${LANGUAGE_RULE}`,
      },
      { role: "user", content: `Explain this in simple language:\n\n${content}` },
    ],
  });

// history: [{ role: "user" | "assistant", content }], oldest first, already validated.
const chatWithHistory = ({ message, history = [], context = "" }) => {
  const system = [
    `${BASE_PERSONA} Talk naturally like a helpful tutor: answer greetings and small talk briefly and warmly, and answer study questions clearly with simple explanations and examples when helpful. Use the earlier messages in this conversation as context so follow-up questions make sense. Do not invent facts; say so when you are unsure. Keep short replies as plain sentences; for longer answers use light Markdown: "- " bullet lists, **bold** for key terms, and fenced code blocks (\`\`\`language) for any code. Do not use tables or HTML.`,
    LANGUAGE_RULE,
  ];
  if (context) {
    system.push(
      `The student also shared this study material. Use it as helpful context, but do not limit your answer to it:\n"""\n${context}\n"""`
    );
  }

  return complete({
    mode: "chat",
    temperature: 0.6,
    messages: [
      { role: "system", content: system.join("\n\n") },
      ...history,
      { role: "user", content: message },
    ],
  });
};

module.exports = {
  AIServiceError,
  isConfigured,
  aiConfig: { baseURL: config.baseURL, model: config.model, timeoutMs: config.timeoutMs },
  summarizeContent,
  generateQuiz,
  explainSimply,
  chatWithHistory,
};
