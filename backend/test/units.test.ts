import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { parseReportReason, parseSignal, sanitizeProfile } from "../src/validation.ts";
import { Moderation } from "../src/moderation.ts";
import { TokenBucket } from "../src/rateLimiter.ts";
import { turnRestCredentials } from "../src/iceServers.ts";
import { clientIp } from "../src/app.ts";
import { interestKey } from "../src/interests.ts";

test("sanitizeProfile survives garbage input", () => {
  for (const input of [null, undefined, 42, "x", [], { interests: "music" }]) {
    assert.deepEqual(sanitizeProfile(input), { username: "Stranger", interests: [], chatType: "video" });
  }
});

test("sanitizeProfile normalizes, dedupes and caps interests", () => {
  const p = sanitizeProfile({
    username: "  Cool‮Cat\u0000  ",
    chatType: "text",
    interests: ["  Music ", "music", "ANIME", 7, null, "x".repeat(100), ...Array(20).fill("y").map((y, i) => y + i)],
  });
  assert.equal(p.username, "CoolCat");
  assert.equal(p.chatType, "text");
  assert.deepEqual(p.interests.slice(0, 3), ["music", "anime", "x".repeat(30)]);
  assert.equal(p.interests.length, 10);
});

test("sanitizeProfile truncates long usernames and defaults chatType", () => {
  const p = sanitizeProfile({ username: "a".repeat(100), chatType: "hologram" });
  assert.equal(p.username.length, 32);
  assert.equal(p.chatType, "video");
});

test("parseSignal accepts only known types with object data", () => {
  assert.deepEqual(parseSignal({ type: "offer", data: { sdp: "x" } }), { type: "offer", data: { sdp: "x" } });
  assert.equal(parseSignal({ type: "evil", data: {} }), null);
  assert.equal(parseSignal({ type: "offer", data: "x" }), null);
  assert.equal(parseSignal({ type: "offer", data: [] }), null);
  assert.equal(parseSignal(null), null);
});

test("parseReportReason falls back to 'other'", () => {
  assert.equal(parseReportReason({ reason: "nudity" }), "nudity");
  assert.equal(parseReportReason("harassment"), "harassment");
  assert.equal(parseReportReason({ reason: "<script>" }), "other");
  assert.equal(parseReportReason(undefined), "other");
});

test("moderation bans only after N distinct reporters within the window", () => {
  let now = 0;
  const mod = new Moderation({
    banThreshold: 3,
    windowMs: 1_000,
    banDurationMs: 5_000,
    ipHashSalt: "salt",
    now: () => now,
  });
  const target = mod.hashIp("1.1.1.1");
  assert.equal(mod.report(target, "r1", "nudity").banned, false);
  assert.equal(mod.report(target, "r1", "nudity").banned, false, "same reporter counts once");
  assert.equal(mod.report(target, target, "nudity").reportCount, 0, "self-reports ignored");
  assert.equal(mod.report(target, "r2", "nudity").banned, false);
  const outcome = mod.report(target, "r3", "spam");
  assert.equal(outcome.banned, true);
  assert.equal(mod.bannedUntil(target), 5_000);

  now = 5_000;
  assert.equal(mod.bannedUntil(target), undefined, "ban expires");
});

test("moderation reports outside the window do not count", () => {
  let now = 0;
  const mod = new Moderation({ banThreshold: 2, windowMs: 1_000, banDurationMs: 5_000, ipHashSalt: "s", now: () => now });
  mod.report("t", "r1", "other");
  now = 2_000;
  assert.equal(mod.report("t", "r2", "other").banned, false);
  mod.prune();
});

test("ip hashes are salted and stable", () => {
  const a = new Moderation({ banThreshold: 1, windowMs: 1, banDurationMs: 1, ipHashSalt: "a" });
  const b = new Moderation({ banThreshold: 1, windowMs: 1, banDurationMs: 1, ipHashSalt: "b" });
  assert.equal(a.hashIp("9.9.9.9"), a.hashIp("9.9.9.9"));
  assert.notEqual(a.hashIp("9.9.9.9"), b.hashIp("9.9.9.9"));
  assert.ok(!a.hashIp("9.9.9.9").includes("9.9.9.9"));
});

test("token bucket allows a burst then refills", () => {
  let now = 0;
  const bucket = new TokenBucket(2, 1, () => now);
  assert.equal(bucket.take(), true);
  assert.equal(bucket.take(), true);
  assert.equal(bucket.take(), false);
  now = 1_000;
  assert.equal(bucket.take(), true);
  assert.equal(bucket.take(), false);
});

test("TURN REST credentials follow the coturn use-auth-secret scheme", () => {
  const { username, credential } = turnRestCredentials("secret", 3600, 1_000_000);
  const [expiry] = username.split(":");
  assert.equal(Number(expiry), 1_000 + 3600);
  assert.equal(credential, createHmac("sha1", "secret").update(username).digest("base64"));
});

test("clientIp honours proxy headers only when trusted", () => {
  const headers = { "x-forwarded-for": "203.0.113.5, 10.0.0.1" };
  assert.equal(clientIp(headers, "10.0.0.1", true), "203.0.113.5");
  assert.equal(clientIp(headers, "10.0.0.1", false), "10.0.0.1");
  assert.equal(clientIp({ "cf-connecting-ip": "198.51.100.7", ...headers }, "x", true), "198.51.100.7");
});

test("interestKey treats spelling variants and synonyms as the same interest", () => {
  const same = [
    ["K-Pop", "kpop", "k pop"],
    ["movies", "movie", "Films", "cinema"],
    ["gaming", "games", "Video Games"],
    ["coding", "programming"],
    ["books", "reading"],
    ["café", "cafe"],
    ["glasses", "glass"],
  ];
  for (const group of same) {
    const keys = new Set(group.map(interestKey));
    assert.equal(keys.size, 1, `${group.join(" / ")} -> ${[...keys].join(", ")}`);
  }
});

test("interestKey keeps genuinely different interests apart", () => {
  const different = [
    ["chess", "chest"],
    ["c++", "c#", "c"],
    ["tennis", "tenni"],
    ["music", "musical"],
    ["🎮", "🎵"],
  ];
  for (const group of different) {
    const keys = new Set(group.map(interestKey));
    assert.equal(keys.size, group.length, `${group.join(" / ")} -> ${[...keys].join(", ")}`);
  }
});
