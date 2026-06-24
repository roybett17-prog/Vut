import { Router } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "@workspace/db";
import {
  applicationsTable,
  loginAttemptsTable,
  otpVerificationsTable,
  auditLogsTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { answerCallbackQuery, editMessageText, sendTelegramMessage } from "../lib/telegram.js";
import { emitToApplication } from "../lib/sockets.js";
import { logger } from "../lib/logger.js";

const router = Router();

router.post("/callback", async (req, res) => {
  try {
    const update = req.body;
    logger.info({ update }, "Telegram webhook received");

    const callbackQuery = update?.callback_query;
    if (!callbackQuery) {
      res.json({ ok: true, status: "no_callback" });
      return;
    }

    const { id: callbackId, data, message } = callbackQuery;
    const chatId = message?.chat?.id;
    const messageId = message?.message_id;

    if (!data) {
      await answerCallbackQuery(callbackId, "Invalid action");
      res.json({ ok: true });
      return;
    }

    // Handle application approve/reject
    if (data.startsWith("approve_app_") || data.startsWith("reject_app_")) {
      const action = data.startsWith("approve_app_") ? "approved" : "rejected";
      const appId = data.replace("approve_app_", "").replace("reject_app_", "");

      const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, appId));
      if (!app) {
        await answerCallbackQuery(callbackId, "Application not found");
        res.json({ ok: true });
        return;
      }

      await db.update(applicationsTable)
        .set({ status: action, updatedAt: new Date() })
        .where(eq(applicationsTable.id, appId));

      await db.insert(auditLogsTable).values({
        id: uuidv4(),
        applicationId: appId,
        event: `application_${action}`,
        details: { adminAction: action },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId, `${message.text}\n\n<b>Status: ${action === "approved" ? "✅ APPROVED" : "❌ REJECTED"}</b>`);
      }

      await answerCallbackQuery(callbackId, `Application ${action}!`);
      emitToApplication(appId, "application_status", { status: action, applicationId: appId });

      logger.info({ appId, action }, "Application status updated via Telegram");
    }

    // Handle login approve/reject
    else if (data.startsWith("approve_login_") || data.startsWith("reject_login_")) {
      const action = data.startsWith("approve_login_") ? "approved" : "rejected";
      const loginId = data.replace("approve_login_", "").replace("reject_login_", "");

      const [loginAttempt] = await db.select().from(loginAttemptsTable).where(eq(loginAttemptsTable.id, loginId));
      if (!loginAttempt) {
        await answerCallbackQuery(callbackId, "Login attempt not found");
        res.json({ ok: true });
        return;
      }

      await db.update(loginAttemptsTable)
        .set({ status: action, updatedAt: new Date() })
        .where(eq(loginAttemptsTable.id, loginId));

      // Update application status accordingly
      const newAppStatus = action === "approved" ? "login_approved" : "login_rejected";
      await db.update(applicationsTable)
        .set({ status: newAppStatus, updatedAt: new Date() })
        .where(eq(applicationsTable.id, loginAttempt.applicationId));

      await db.insert(auditLogsTable).values({
        id: uuidv4(),
        applicationId: loginAttempt.applicationId,
        event: `login_${action}`,
        details: { loginId, adminAction: action },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId, `${message.text}\n\n<b>Login: ${action === "approved" ? "✅ APPROVED" : "❌ REJECTED"}</b>`);
      }

      await answerCallbackQuery(callbackId, `Login ${action}!`);
      emitToApplication(loginAttempt.applicationId, "login_status", {
        status: action,
        applicationId: loginAttempt.applicationId,
      });

      if (action === "rejected") {
        const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, loginAttempt.applicationId));
        if (app) {
          await sendTelegramMessage(
            `⚠️ Application <b>${app.referenceNumber}</b> — Login <b>REJECTED</b>.\nApplicant: ${app.firstName} ${app.lastName}`,
          );
        }
      }

      logger.info({ loginId, action }, "Login status updated via Telegram");
    }

    // Handle OTP correct/wrong
    else if (data.startsWith("correct_otp_") || data.startsWith("wrong_otp_")) {
      const action = data.startsWith("correct_otp_") ? "correct" : "wrong";
      const otpId = data.replace("correct_otp_", "").replace("wrong_otp_", "");

      const [otpVerification] = await db.select().from(otpVerificationsTable).where(eq(otpVerificationsTable.id, otpId));
      if (!otpVerification) {
        await answerCallbackQuery(callbackId, "OTP record not found");
        res.json({ ok: true });
        return;
      }

      await db.update(otpVerificationsTable)
        .set({ status: action, updatedAt: new Date() })
        .where(eq(otpVerificationsTable.id, otpId));

      const newAppStatus = action === "correct" ? "otp_approved" : "otp_rejected";
      await db.update(applicationsTable)
        .set({ status: newAppStatus, updatedAt: new Date() })
        .where(eq(applicationsTable.id, otpVerification.applicationId));

      await db.insert(auditLogsTable).values({
        id: uuidv4(),
        applicationId: otpVerification.applicationId,
        event: `otp_${action}`,
        details: { otpId, adminAction: action },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId, `${message.text}\n\n<b>OTP: ${action === "correct" ? "✅ CORRECT" : "❌ WRONG"}</b>`);
      }

      await answerCallbackQuery(callbackId, `OTP marked as ${action}!`);
      emitToApplication(otpVerification.applicationId, "otp_status", {
        status: action,
        applicationId: otpVerification.applicationId,
      });

      logger.info({ otpId, action }, "OTP status updated via Telegram");
    }

    else {
      await answerCallbackQuery(callbackId, "Unknown action");
    }

    res.json({ ok: true, status: "processed" });
  } catch (err) {
    logger.error({ err }, "Telegram webhook error");
    res.status(500).json({ ok: false });
  }
});

export default router;
