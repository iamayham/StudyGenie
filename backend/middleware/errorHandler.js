// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const isServerError = statusCode >= 500;

  // Log the technical cause on the server only.
  console.error(
    `[Error] ${req.method} ${req.originalUrl} -> ${statusCode}:`,
    err.code ? `${err.code}:` : "",
    err.message
  );
  if (isServerError && !err.expose && err.stack) {
    console.error(err.stack);
  }

  if (err.type === "entity.too.large") {
    return res
      .status(413)
      .json({ message: "Request is too large.", code: "PAYLOAD_TOO_LARGE" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON body.", code: "INVALID_JSON" });
  }

  // Only show messages that were written for users; hide internal ones.
  const message =
    err.expose || !isServerError
      ? err.message || "Request failed"
      : "Something went wrong on our side. Please try again.";

  return res.status(statusCode).json({ message, ...(typeof err.code === "string" ? { code: err.code } : {}) });
};

module.exports = errorHandler;
