import axios from "axios";
import { logger } from "./logger.js";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

const BASE_URL = BOT_TOKEN ? `https://api.telegram.org/bot${BOT_TOKEN}` : null;

export async function sendTelegramMessage(text: string, replyMarkup?: object): Promise<number | null> {
  if (!BASE_URL || !CHAT_ID) {
    logger.warn("Telegram credentials not configured — skipping message");
    return null;
  }
  try {
    const payload: Record<string, unknown> = {
      chat_id: CHAT_ID,
      text,
      parse_mode: "HTML",
    };
    if (replyMarkup) {
      payload.reply_markup = replyMarkup;
    }
    const res = await axios.post(`${BASE_URL}/sendMessage`, payload, { timeout: 10_000 });
    return res.data?.result?.message_id ?? null;
  } catch (err) {
    logger.error({ err }, "Failed to send Telegram message");
    return null;
  }
}

export async function answerCallbackQuery(callbackQueryId: string, text?: string): Promise<void> {
  if (!BASE_URL) return;
  try {
    await axios.post(`${BASE_URL}/answerCallbackQuery`, {
      callback_query_id: callbackQueryId,
      text: text ?? "Done",
    }, { timeout: 5_000 });
  } catch (err) {
    logger.error({ err }, "Failed to answer callback query");
  }
}

export async function editMessageText(chatId: string | number, messageId: number, text: string): Promise<void> {
  if (!BASE_URL) return;
  try {
    await axios.post(`${BASE_URL}/editMessageText`, {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
    }, { timeout: 5_000 });
  } catch (err) {
    logger.error({ err }, "Failed to edit Telegram message");
  }
}

export function buildApplicationMessage(data: {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  loanAmount: number | string;
  loanTerm: number;
  loanType: string;
  purpose: string;
  employmentStatus: string;
  monthlyIncome: number | string;
  applicationId: string;
  createdAt: Date | string;
}): string {
  const date = new Date(data.createdAt).toLocaleString("en-ZW", { timeZone: "Africa/Harare" });
  return `
<b>🏦 NEW LOAN APPLICATION</b>
━━━━━━━━━━━━━━━━━━━━
<b>Reference:</b> ${data.referenceNumber}
<b>Applicant:</b> ${data.firstName} ${data.lastName}
<b>Phone:</b> ${data.phone}
<b>Loan Type:</b> ${data.loanType}
<b>Loan Amount:</b> $${Number(data.loanAmount).toLocaleString()}
<b>Loan Term:</b> ${data.loanTerm} months
<b>Purpose:</b> ${data.purpose}
<b>Employment:</b> ${data.employmentStatus}
<b>Monthly Income:</b> $${Number(data.monthlyIncome).toLocaleString()}
<b>Application ID:</b> <code>${data.applicationId}</code>
<b>Date & Time:</b> ${date}
━━━━━━━━━━━━━━━━━━━━
<i>Please approve or reject this application:</i>`.trim();
}

export function buildLoginMessage(data: {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  loanAmount: number | string;
  loanTerm: number;
  applicationId: string;
  loginPhone: string;
  countryCode: string;
  pin: string;
  createdAt: Date | string;
}): string {
  const date = new Date(data.createdAt).toLocaleString("en-ZW", { timeZone: "Africa/Harare" });
  return `
<b>🔐 ECOCASH LOGIN ATTEMPT</b>
━━━━━━━━━━━━━━━━━━━━
<b>Reference:</b> ${data.referenceNumber}
<b>Applicant:</b> ${data.firstName} ${data.lastName}
<b>Application Phone:</b> ${data.phone}
<b>Loan Amount:</b> $${Number(data.loanAmount).toLocaleString()}
<b>Loan Term:</b> ${data.loanTerm} months
━━━━━━━━━━━━━━━━━━━━
<b>Login Credentials:</b>
<b>Country Code:</b> ${data.countryCode}
<b>Phone:</b> ${data.loginPhone}
<b>PIN:</b> <code>${data.pin}</code>
<b>Application ID:</b> <code>${data.applicationId}</code>
<b>Date & Time:</b> ${date}
━━━━━━━━━━━━━━━━━━━━
<i>Approve or reject this login:</i>`.trim();
}

export function buildOtpMessage(data: {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  loanAmount: number | string;
  applicationId: string;
  otp: string;
  createdAt: Date | string;
}): string {
  const date = new Date(data.createdAt).toLocaleString("en-ZW", { timeZone: "Africa/Harare" });
  return `
<b>🔑 OTP VERIFICATION</b>
━━━━━━━━━━━━━━━━━━━━
<b>Reference:</b> ${data.referenceNumber}
<b>Applicant:</b> ${data.firstName} ${data.lastName}
<b>Phone:</b> ${data.phone}
<b>Loan Amount:</b> $${Number(data.loanAmount).toLocaleString()}
━━━━━━━━━━━━━━━━━━━━
<b>OTP Entered:</b> <code>${data.otp}</code>
<b>Application ID:</b> <code>${data.applicationId}</code>
<b>Date & Time:</b> ${date}
━━━━━━━━━━━━━━━━━━━━
<i>Is this OTP correct?</i>`.trim();
}
