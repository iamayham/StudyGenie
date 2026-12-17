const Document = require("../models/Document");
const AIResult = require("../models/AIResult");
const {
  summarizeContent,
  generateQuiz,
  explainSimply,
  chatWithHistory,
} = require("../services/aiService");

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// Input limits (characters) keep requests and token costs bounded.
const LIMITS = {
  content: toInt(process.env.AI_MAX_INPUT_CHARS, 12000),
  message: toInt(process.env.AI_MAX_MESSAGE_CHARS, 4000),
  context: toInt(process.env.AI_MAX_CONTEXT_CHARS, 12000),
  historyMessages: toInt(process.env.AI_MAX_HISTORY_MESSAGES, 20),
  historyChars: toInt(process.env.AI_MAX_HISTORY_CHARS, 16000),
};

const badRequest = (res, message, code = "INVALID_INPUT") =>
  res.status(400).json({ message, code });

// Returns { value } or { error } for a required text field.
const readText = (raw, label, maxChars) => {
  if (typeof raw !== "string" || !raw.trim()) {
    return { error: { message: `${label} is required`, code: "INPUT_REQUIRED" } };
  }
  const value = raw.trim();
  if (value.length > maxChars) {
    return {
      error: {
        message: `${label} is too long. Please keep it under ${maxChars} characters.`,
        code: "INPUT_TOO_LONG",
      },
    };
  }
  return { value };
};

// Keeps only valid user/assistant turns, newest last, within count and size limits.
const sanitizeHistory = (raw) => {
  if (!Array.isArray(raw)) return [];
  const cleaned = raw
    .filter(
      (item) =>
        item &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim()
    )
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, LIMITS.message),
    }))
    .slice(-LIMITS.historyMessages);

  const kept = [];
  let total = 0;
  for (let i = cleaned.length - 1; i >= 0; i -= 1) {
    total += cleaned[i].content.length;
    if (total > LIMITS.historyChars) break;
    kept.unshift(cleaned[i]);
  }
  // A conversation sent to the model should start with a user turn.
  while (kept.length && kept[0].role !== "user") kept.shift();
  return kept;
};

const createDocument = (userId, content) => Document.create({ userId, content });

const saveAIResult = (documentId, payload) =>
  AIResult.findOneAndUpdate(
    { documentId },
    { $set: payload },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

const runContentMode = (generate, resultField, responseField) => async (req, res, next) => {
  try {
    const { value: content, error } = readText(req.body?.content, "Content", LIMITS.content);
    if (error) return badRequest(res, error.message, error.code);

    const result = await generate(content);
    const doc = await createDocument(req.user._id, content);
    await saveAIResult(doc._id, { [resultField]: result });

    return res.status(200).json({ documentId: doc._id, [responseField]: result });
  } catch (err) {
    return next(err);
  }
};

const summary = runContentMode(summarizeContent, "summary", "summary");
const quiz = runContentMode(generateQuiz, "quiz", "quiz");
const explain = runContentMode(explainSimply, "explanation", "explanation");

const chat = async (req, res, next) => {
  try {
    // Accepts { message, history, context }; also the older { question, content } shape.
    const body = req.body || {};
    const { value: message, error } = readText(
      body.message ?? body.question,
      "Message",
      LIMITS.message
    );
    if (error) return badRequest(res, error.message, error.code);

    let context = "";
    if (typeof body.context === "string" && body.context.trim()) {
      context = body.context.trim();
    } else if (
      body.message === undefined &&
      typeof body.content === "string" &&
      body.content.trim() &&
      body.content.trim() !== message
    ) {
      context = body.content.trim();
    }
    if (context.length > LIMITS.context) {
      return badRequest(
        res,
        `Study material is too long. Please keep it under ${LIMITS.context} characters.`,
        "INPUT_TOO_LONG"
      );
    }

    const history = sanitizeHistory(body.history);
    const answer = await chatWithHistory({ message, history, context });
    const doc = await createDocument(req.user._id, message);

    return res.status(200).json({ documentId: doc._id, answer });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  summary,
  quiz,
  explain,
  chat,
  _internal: { sanitizeHistory, readText, LIMITS },
};
