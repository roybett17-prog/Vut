import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "@workspace/db";
import {
  applicationsTable,
  loginAttemptsTable,
  otpVerificationsTable,
  telegramLogsTable,
  auditLogsTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  sendTelegramMessage,
  buildApplicationMessage,
  buildLoginMessage,
  buildOtpMessage,
} from "../lib/telegram.js";
import { emitToApplication } from "../lib/sockets.js";
import { logger } from "../lib/logger.js";

const router = Router();

function generateReference(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ECO-${ts}-${rand}`;
}

// POST /api/applications
router.post("/", async (req, res) => {
  try {
    const {
      loanType, loanAmount, loanTerm, purpose,
      firstName, lastName, phone,
      employmentStatus, monthlyIncome,
    } = req.body;

    if (!loanType || !loanAmount || !loanTerm || !purpose || !firstName || !lastName || !phone || !employmentStatus || !monthlyIncome) {
      res.status(400).json({ error: "All fields are required" });
      return;
    }

    const id = uuidv4();
    const referenceNumber = generateReference();

    const [app] = await db.insert(applicationsTable).values({
      id,
      referenceNumber,
      loanType,
      loanAmount: String(loanAmount),
      loanTerm: Number(loanTerm),
      purpose,
      firstName,
      lastName,
      phone,
      employmentStatus,
      monthlyIncome: String(monthlyIncome),
      status: "pending",
    }).returning();

    await db.insert(auditLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      event: "application_created",
      details: { referenceNumber },
    });

    // Send to Telegram
    const msgText = buildApplicationMessage({
      referenceNumber,
      firstName,
      lastName,
      phone,
      loanAmount,
      loanTerm,
      loanType,
      purpose,
      employmentStatus,
      monthlyIncome,
      applicationId: id,
      createdAt: app.createdAt,
    });

    const replyMarkup = {
      inline_keyboard: [[
        { text: "✅ Approve", callback_data: `approve_app_${id}` },
        { text: "❌ Reject", callback_data: `reject_app_${id}` },
      ]],
    };

    const msgId = await sendTelegramMessage(msgText, replyMarkup);

    await db.insert(telegramLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      messageType: "application",
      telegramMessageId: msgId ?? undefined,
      payload: { referenceNumber },
    });

    res.status(201).json({
      id: app.id,
      referenceNumber: app.referenceNumber,
      loanType: app.loanType,
      loanAmount: app.loanAmount,
      loanTerm: app.loanTerm,
      purpose: app.purpose,
      firstName: app.firstName,
      lastName: app.lastName,
      phone: app.phone,
      employmentStatus: app.employmentStatus,
      monthlyIncome: app.monthlyIncome,
      status: app.status,
      loginStatus: null,
      otpStatus: null,
      createdAt: app.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating application");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/applications/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));
    if (!app) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    const [loginAttempt] = await db.select().from(loginAttemptsTable)
      .where(eq(loginAttemptsTable.applicationId, id))
      .orderBy(desc(loginAttemptsTable.createdAt))
      .limit(1);

    const [otpVerification] = await db.select().from(otpVerificationsTable)
      .where(eq(otpVerificationsTable.applicationId, id))
      .orderBy(desc(otpVerificationsTable.createdAt))
      .limit(1);

    res.json({
      id: app.id,
      referenceNumber: app.referenceNumber,
      loanType: app.loanType,
      loanAmount: app.loanAmount,
      loanTerm: app.loanTerm,
      purpose: app.purpose,
      firstName: app.firstName,
      lastName: app.lastName,
      phone: app.phone,
      employmentStatus: app.employmentStatus,
      monthlyIncome: app.monthlyIncome,
      status: app.status,
      loginStatus: loginAttempt?.status ?? null,
      otpStatus: otpVerification?.status ?? null,
      createdAt: app.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error getting application");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/applications/:id/status
router.get("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));
    if (!app) {
      res.status(404).json({ error: "Application not found" });
      return;
    }
    res.json({
      status: app.status,
      applicationId: id,
      message: null,
      referenceNumber: app.referenceNumber,
    });
  } catch (err) {
    req.log.error({ err }, "Error getting status");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/applications/:id/login
router.post("/:id/login", async (req, res) => {
  try {
    const { id } = req.params;
    const { phone, countryCode, pin } = req.body;

    if (!phone || !countryCode || !pin) {
      res.status(400).json({ error: "phone, countryCode, and pin are required" });
      return;
    }

    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));
    if (!app) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    const loginId = uuidv4();

    // Insert login attempt
    await db.insert(loginAttemptsTable).values({
      id: loginId,
      applicationId: id,
      phone,
      countryCode,
      pin,
      status: "pending",
    });

    // Update app status
    await db.update(applicationsTable)
      .set({ status: "login_pending", updatedAt: new Date() })
      .where(eq(applicationsTable.id, id));

    await db.insert(auditLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      event: "login_submitted",
      details: { loginId, phone, countryCode },
    });

    // Send to Telegram
    const msgText = buildLoginMessage({
      referenceNumber: app.referenceNumber,
      firstName: app.firstName,
      lastName: app.lastName,
      phone: app.phone,
      loanAmount: app.loanAmount,
      loanTerm: app.loanTerm,
      applicationId: id,
      loginPhone: phone,
      countryCode,
      pin,
      createdAt: new Date(),
    });

    const replyMarkup = {
      inline_keyboard: [[
        { text: "✅ Approve", callback_data: `approve_login_${loginId}` },
        { text: "❌ Reject", callback_data: `reject_login_${loginId}` },
      ]],
    };

    const msgId = await sendTelegramMessage(msgText, replyMarkup);

    await db.update(loginAttemptsTable)
      .set({ telegramMessageId: msgId ?? undefined })
      .where(eq(loginAttemptsTable.id, loginId));

    await db.insert(telegramLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      messageType: "login",
      telegramMessageId: msgId ?? undefined,
      payload: { loginId },
    });

    res.json({
      status: "pending",
      applicationId: id,
      message: "Login submitted. Waiting for admin approval.",
      referenceNumber: app.referenceNumber,
    });
  } catch (err) {
    req.log.error({ err }, "Error submitting login");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/applications/:id/login-status
router.get("/:id/login-status", async (req, res) => {
  try {
    const { id } = req.params;

    const [loginAttempt] = await db.select().from(loginAttemptsTable)
      .where(eq(loginAttemptsTable.applicationId, id))
      .orderBy(desc(loginAttemptsTable.createdAt))
      .limit(1);

    if (!loginAttempt) {
      res.json({ status: "pending", applicationId: id, message: null, referenceNumber: null });
      return;
    }

    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));

    res.json({
      status: loginAttempt.status,
      applicationId: id,
      message: loginAttempt.status === "approved"
        ? "Login approved. Proceeding to OTP."
        : loginAttempt.status === "rejected"
        ? "Your application was not approved."
        : "Waiting for admin approval...",
      referenceNumber: app?.referenceNumber ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Error getting login status");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/applications/:id/otp
router.post("/:id/otp", async (req, res) => {
  try {
    const { id } = req.params;
    const { otp } = req.body;

    if (!otp) {
      res.status(400).json({ error: "OTP is required" });
      return;
    }

    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));
    if (!app) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    // Guard: only accept OTP if login was approved
    if (!["login_approved", "otp_pending", "otp_rejected"].includes(app.status)) {
      res.status(403).json({ error: "Login must be approved before submitting OTP" });
      return;
    }

    const otpId = uuidv4();

    await db.insert(otpVerificationsTable).values({
      id: otpId,
      applicationId: id,
      otp,
      status: "pending",
    });

    await db.update(applicationsTable)
      .set({ status: "otp_pending", updatedAt: new Date() })
      .where(eq(applicationsTable.id, id));

    await db.insert(auditLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      event: "otp_submitted",
      details: { otpId, otp },
    });

    // Send to Telegram
    const msgText = buildOtpMessage({
      referenceNumber: app.referenceNumber,
      firstName: app.firstName,
      lastName: app.lastName,
      phone: app.phone,
      loanAmount: app.loanAmount,
      applicationId: id,
      otp,
      createdAt: new Date(),
    });

    const replyMarkup = {
      inline_keyboard: [[
        { text: "✅ Correct", callback_data: `correct_otp_${otpId}` },
        { text: "❌ Wrong", callback_data: `wrong_otp_${otpId}` },
      ]],
    };

    const msgId = await sendTelegramMessage(msgText, replyMarkup);

    await db.update(otpVerificationsTable)
      .set({ telegramMessageId: msgId ?? undefined })
      .where(eq(otpVerificationsTable.id, otpId));

    await db.insert(telegramLogsTable).values({
      id: uuidv4(),
      applicationId: id,
      messageType: "otp",
      telegramMessageId: msgId ?? undefined,
      payload: { otpId, otp },
    });

    res.json({
      status: "pending",
      applicationId: id,
      message: "OTP submitted. Awaiting verification.",
      referenceNumber: app.referenceNumber,
    });
  } catch (err) {
    req.log.error({ err }, "Error submitting OTP");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/applications/:id/otp-status
router.get("/:id/otp-status", async (req, res) => {
  try {
    const { id } = req.params;

    const [otpVerification] = await db.select().from(otpVerificationsTable)
      .where(eq(otpVerificationsTable.applicationId, id))
      .orderBy(desc(otpVerificationsTable.createdAt))
      .limit(1);

    if (!otpVerification) {
      res.json({ status: "pending", applicationId: id, message: null, referenceNumber: null });
      return;
    }

    const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, id));

    res.json({
      status: otpVerification.status,
      applicationId: id,
      message: otpVerification.status === "correct"
        ? "Congratulations! Your submission has been approved."
        : otpVerification.status === "wrong"
        ? "Your answer was incorrect. Please try again."
        : "Processing verification...",
      referenceNumber: app?.referenceNumber ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Error getting OTP status");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
