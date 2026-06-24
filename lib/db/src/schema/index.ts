import { pgTable, text, timestamp, numeric, integer, varchar, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const applicationsTable = pgTable("applications", {
  id: text("id").primaryKey(),
  referenceNumber: text("reference_number").notNull().unique(),
  loanType: text("loan_type").notNull(),
  loanAmount: numeric("loan_amount", { precision: 10, scale: 2 }).notNull(),
  loanTerm: integer("loan_term").notNull(),
  purpose: text("purpose").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  employmentStatus: text("employment_status").notNull(),
  monthlyIncome: numeric("monthly_income", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const loginAttemptsTable = pgTable("login_attempts", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applicationsTable.id),
  phone: text("phone").notNull(),
  countryCode: text("country_code").notNull(),
  pin: text("pin").notNull(),
  status: text("status").notNull().default("pending"),
  telegramMessageId: integer("telegram_message_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const otpVerificationsTable = pgTable("otp_verifications", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull().references(() => applicationsTable.id),
  otp: text("otp").notNull(),
  status: text("status").notNull().default("pending"),
  telegramMessageId: integer("telegram_message_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const telegramLogsTable = pgTable("telegram_logs", {
  id: text("id").primaryKey(),
  applicationId: text("application_id"),
  messageType: text("message_type").notNull(),
  telegramMessageId: integer("telegram_message_id"),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLogsTable = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  applicationId: text("application_id"),
  event: text("event").notNull(),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertApplicationSchema = createInsertSchema(applicationsTable).omit({
  id: true,
  referenceNumber: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertApplication = z.infer<typeof insertApplicationSchema>;
export type Application = typeof applicationsTable.$inferSelect;

export const insertLoginAttemptSchema = createInsertSchema(loginAttemptsTable).omit({
  id: true,
  status: true,
  telegramMessageId: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertLoginAttempt = z.infer<typeof insertLoginAttemptSchema>;
export type LoginAttempt = typeof loginAttemptsTable.$inferSelect;

export const insertOtpVerificationSchema = createInsertSchema(otpVerificationsTable).omit({
  id: true,
  status: true,
  telegramMessageId: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOtpVerification = z.infer<typeof insertOtpVerificationSchema>;
export type OtpVerification = typeof otpVerificationsTable.$inferSelect;
