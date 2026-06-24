import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import axios from "axios";
import { logger } from "../lib/logger.js";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  let dbStatus = "disconnected";
  let telegramStatus = "not_configured";

  try {
    await db.execute(sql`SELECT 1`);
    dbStatus = "connected";
  } catch (err) {
    logger.error({ err }, "Health check: DB connection failed");
    dbStatus = "disconnected";
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    telegramStatus = "not_configured";
  } else {
    try {
      const r = await axios.get(`https://api.telegram.org/bot${token}/getMe`, { timeout: 5000 });
      telegramStatus = r.data?.ok ? "connected" : "error";
    } catch {
      telegramStatus = "error";
    }
  }

  const allOk = dbStatus === "connected" && telegramStatus === "connected";

  res.status(allOk ? 200 : 503).json({
    status: allOk ? "ok" : "degraded",
    database: dbStatus,
    telegram: telegramStatus,
    timestamp: new Date().toISOString(),
  });
});

// Also expose /health (without the z) as an alias
router.get("/health", async (_req, res) => {
  res.redirect("/api/healthz");
});

export default router;
