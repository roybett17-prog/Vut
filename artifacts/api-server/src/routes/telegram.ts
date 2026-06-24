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

async function handleUpdate(req: import("express").Request, res: import("express").Response): Promise<void> {
  try {
    const update = req.body;
    logger.info({ updateId: update?.update_id }, "Telegram webhook received");

    const callbackQuery = update?.callback_query;
    if (!callbackQuery) {
      res.json({ ok: true, status: "no_callback" });
      return;
    }

    const { id: callbackId, data, message } = callbackQuery;
    const chatId = message?.chat?.id;
    const messageId = message?.message_id;
    const messageText: string = message?.text ?? "";

    if (!data) {
      await answerCallbackQuery(callbackId, "Invalid action");
      res.json({ ok: true });
      return;
    }

    // ── Application approve / reject ────────────────────────────
    if (data.startsWith("approve_app_") || data.startsWith("reject_app_")) {
      const action = data.startsWith("approve_app_") ? "approved" : "rejected";
      const appId = data.replace(/^(approve|reject)_app_/, "");

      const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, appId));
      if (!app) {
        await answerCallbackQuery(callbackId, "Application not found");
        res.json({ ok: true });
        return;
      }

      // Idempotency — ignore duplicate clicks
      if (app.status === action) {
        await answerCallbackQuery(callbackId, `Already ${action}`);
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
        details: { adminAction: action, callbackId },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId,
          `${messageText}\n\n<b>Status: ${action === "approved" ? "✅ APPROVED" : "❌ REJECTED"}</b>`);
      }

      await answerCallbackQuery(callbackId, `Application ${action}!`);
      emitToApplication(appId, "application_status", { status: action, applicationId: appId });
      logger.info({ appId, action }, "Application status updated via Telegram");
    }

    // ── Login approve / reject ───────────────────────────────────
    else if (data.startsWith("approve_login_") || data.startsWith("reject_login_")) {
      const action = data.startsWith("approve_login_") ? "approved" : "rejected";
      const loginId = data.replace(/^(approve|reject)_login_/, "");

      const [loginAttempt] = await db.select().from(loginAttemptsTable)
        .where(eq(loginAttemptsTable.id, loginId));
      if (!loginAttempt) {
        await answerCallbackQuery(callbackId, "Login attempt not found");
        res.json({ ok: true });
        return;
      }

      if (loginAttempt.status === action) {
        await answerCallbackQuery(callbackId, `Already ${action}`);
        res.json({ ok: true });
        return;
      }

      await db.update(loginAttemptsTable)
        .set({ status: action, updatedAt: new Date() })
        .where(eq(loginAttemptsTable.id, loginId));

      const newAppStatus = action === "approved" ? "login_approved" : "login_rejected";
      await db.update(applicationsTable)
        .set({ status: newAppStatus, updatedAt: new Date() })
        .where(eq(applicationsTable.id, loginAttempt.applicationId));

      await db.insert(auditLogsTable).values({
        id: uuidv4(),
        applicationId: loginAttempt.applicationId,
        event: `login_${action}`,
        details: { loginId, adminAction: action, callbackId },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId,
          `${messageText}\n\n<b>Login: ${action === "approved" ? "✅ APPROVED" : "❌ REJECTED"}</b>`);
      }

      await answerCallbackQuery(callbackId, `Login ${action}!`);
      emitToApplication(loginAttempt.applicationId, "login_status", {
        status: action,
        applicationId: loginAttempt.applicationId,
      });

      if (action === "rejected") {
        const [app] = await db.select().from(applicationsTable)
          .where(eq(applicationsTable.id, loginAttempt.applicationId));
        if (app) {
          await sendTelegramMessage(
            `⚠️ Ref <b>${app.referenceNumber}</b> — Login <b>REJECTED</b>\nApplicant: ${app.firstName} ${app.lastName}`
          );
        }
      }

      logger.info({ loginId, action }, "Login status updated via Telegram");
    }

    // ── OTP correct / wrong ──────────────────────────────────────
    else if (data.startsWith("correct_otp_") || data.startsWith("wrong_otp_")) {
      const action = data.startsWith("correct_otp_") ? "correct" : "wrong";
      const otpId = data.replace(/^(correct|wrong)_otp_/, "");

      const [otpVerification] = await db.select().from(otpVerificationsTable)
        .where(eq(otpVerificationsTable.id, otpId));
      if (!otpVerification) {
        await answerCallbackQuery(callbackId, "OTP record not found");
        res.json({ ok: true });
        return;
      }

      // Allow re-verification (wrong → correct is fine), block correct → wrong
      if (otpVerification.status === "correct" && action === "wrong") {
        await answerCallbackQuery(callbackId, "Already approved — cannot downgrade");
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
        details: { otpId, adminAction: action, callbackId },
      });

      if (chatId && messageId) {
        await editMessageText(chatId, messageId,
          `${messageText}\n\n<b>OTP: ${action === "correct" ? "✅ CORRECT" : "❌ WRONG"}</b>`);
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
    // Always return 200 to Telegram so it doesn't retry
    res.status(200).json({ ok: false });
  }
}

// Accept both /callback and /webhook so either registered URL works
router.post("/callback", handleUpdate);
router.post("/webhook", handleUpdate);

export default router;
