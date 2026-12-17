const https = require("https");

const EMAIL_SEND_TIMEOUT_MS = 12000;
const OTP_SUBJECT = "StudyGenie Password Reset OTP";
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const buildOtpMessage = (otp) => ({
  subject: OTP_SUBJECT,
  text: `Your StudyGenie OTP code is: ${otp}. It expires in 10 minutes.`,
  html: `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2937;">
      <h2 style="margin-bottom: 8px;">StudyGenie Password Reset</h2>
      <p>Your OTP code is:</p>
      <p style="font-size: 24px; font-weight: 700; letter-spacing: 4px; color: #4f46e5;">${otp}</p>
      <p>This code expires in 10 minutes.</p>
    </div>
  `,
});

const parseSender = (fallbackFrom = "") => {
  const brevoSenderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  const brevoSenderName = process.env.BREVO_SENDER_NAME?.trim();
  if (brevoSenderEmail) {
    return {
      email: brevoSenderEmail,
      name: brevoSenderName || "StudyGenie",
    };
  }

  const match = fallbackFrom.match(/^\s*([^<]+?)\s*<([^>]+)>\s*$/);
  if (match) {
    return {
      name: match[1].trim(),
      email: match[2].trim(),
    };
  }

  if (fallbackFrom.includes("@")) {
    return {
      email: fallbackFrom.trim(),
      name: "StudyGenie",
    };
  }

  return null;
};

const sendViaBrevoApi = ({ to, message, from }) => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) return Promise.resolve(false);

  const sender = parseSender(from);
  if (!sender?.email) {
    throw new Error("Brevo sender is not configured. Set BREVO_SENDER_EMAIL.");
  }

  const payload = JSON.stringify({
    sender,
    to: [{ email: to }],
    subject: message.subject,
    textContent: message.text,
    htmlContent: message.html,
  });

  return new Promise((resolve, reject) => {
    const request = https.request(
      BREVO_API_URL,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
          "api-key": apiKey,
        },
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          const ok = response.statusCode >= 200 && response.statusCode < 300;
          if (ok) {
            let messageId = "";
            try {
              messageId = JSON.parse(body || "{}").messageId || "";
            } catch (_) {
              messageId = "";
            }
            console.info(`[Email] Brevo accepted the OTP email (status ${response.statusCode}${messageId ? `, id ${messageId}` : ""}).`);
            resolve(true);
            return;
          }
          reject(
            new Error(
              `Brevo API error (${response.statusCode || "unknown"}): ${body || "request failed"}`
            )
          );
        });
      }
    );

    request.setTimeout(EMAIL_SEND_TIMEOUT_MS, () => {
      request.destroy(new Error("Brevo API send timeout"));
    });
    request.on("error", reject);
    request.write(payload);
    request.end();
  });
};

const sendOtpEmail = async ({ to, otp }) => {
  const from = process.env.BREVO_SENDER_EMAIL || "";
  if (!from) {
    throw new Error("Email sender is not configured. Set BREVO_SENDER_EMAIL.");
  }

  const message = buildOtpMessage(otp);
  if (!process.env.BREVO_API_KEY?.trim()) {
    throw new Error("Brevo is not configured. Set BREVO_API_KEY in backend/.env.");
  }
  await sendViaBrevoApi({ to, message, from });
};

module.exports = {
  sendOtpEmail,
};
