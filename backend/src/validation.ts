// Everything arriving over the socket is untrusted. These helpers turn arbitrary
// client input into well-formed values (or reject it) so handlers never crash
// on `null`, wrong types, or oversized payloads.

export type ChatType = "video" | "text";

export type Profile = {
  username: string;
  interests: string[];
  chatType: ChatType;
};

export const LIMITS = {
  usernameMax: 32,
  interestMax: 30,
  interestsMax: 10,
} as const;

export const REPORT_REASONS = [
  "nudity",
  "harassment",
  "underage",
  "spam",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const SIGNAL_TYPES = ["offer", "answer", "candidate"] as const;
export type SignalType = (typeof SIGNAL_TYPES)[number];
export type Signal = { type: SignalType; data: Record<string, unknown> };

// Control characters and zero-width/bidi-override characters used for spoofing.
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(UNSAFE_CHARS, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function normalizeInterest(value: unknown): string {
  return cleanText(value, LIMITS.interestMax).toLowerCase();
}

export function sanitizeProfile(input: unknown): Profile {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;

  const username = cleanText(raw.username, LIMITS.usernameMax) || "Stranger";
  const chatType: ChatType = raw.chatType === "text" ? "text" : "video";

  const interests: string[] = [];
  if (Array.isArray(raw.interests)) {
    for (const item of raw.interests) {
      const interest = normalizeInterest(item);
      if (interest && !interests.includes(interest)) interests.push(interest);
      if (interests.length >= LIMITS.interestsMax) break;
    }
  }

  return { username, interests, chatType };
}

export function parseSignal(input: unknown): Signal | null {
  if (!input || typeof input !== "object") return null;
  const { type, data } = input as Record<string, unknown>;
  if (typeof type !== "string" || !(SIGNAL_TYPES as readonly string[]).includes(type)) return null;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  return { type: type as SignalType, data: data as Record<string, unknown> };
}

export function parseReportReason(input: unknown): ReportReason {
  const reason =
    input && typeof input === "object" ? (input as Record<string, unknown>).reason : input;
  return typeof reason === "string" && (REPORT_REASONS as readonly string[]).includes(reason)
    ? (reason as ReportReason)
    : "other";
}
