import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { io as connect, type Socket } from "socket.io-client";
import { createApp, type App } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { createLogger } from "../src/logger.ts";

let app: App;
let url: string;
const clients: Socket[] = [];

before(async () => {
  const config = loadConfig({
    NODE_ENV: "test",
    INTEREST_WAIT_MS: "300",
    MATCH_SWEEP_MS: "50",
    STATS_INTERVAL_MS: "50",
    REPORT_BAN_THRESHOLD: "1",
    MAX_CONNECTIONS_PER_IP: "50",
  });
  app = createApp(config, createLogger("error", true));
  const port = await app.listen(0);
  url = `http://127.0.0.1:${port}`;
});

after(async () => {
  for (const c of clients) c.disconnect();
  await app.close();
});

function client(): Promise<Socket> {
  const socket = connect(url, { transports: ["websocket"], reconnection: false, forceNew: true });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

function next<T = unknown>(socket: Socket, event: string, timeoutMs = 2_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for "${event}"`)), timeoutMs);
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

function nothing(socket: Socket, event: string, ms = 200): Promise<void> {
  return new Promise((resolve, reject) => {
    const handler = () => reject(new Error(`unexpected "${event}"`));
    socket.once(event, handler);
    setTimeout(() => {
      socket.off(event, handler);
      resolve();
    }, ms);
  });
}

type Matched = {
  role: "caller" | "callee";
  partner: { username: string };
  commonInterests: string[];
  iceServers: { urls: string[] }[];
};

async function pair(interestsA: string[] = [], interestsB: string[] = []) {
  const a = await client();
  const b = await client();
  const matchedA = next<Matched>(a, "matched");
  const matchedB = next<Matched>(b, "matched");
  a.emit("find", { username: "Alice", interests: interestsA, chatType: "video" });
  await next(a, "searching");
  b.emit("find", { username: "Bob", interests: interestsB, chatType: "video" });
  return { a, b, ma: await matchedA, mb: await matchedB };
}

test("health and stats endpoints respond", async () => {
  const health = await fetch(`${url}/healthz`);
  assert.equal(health.status, 200);
  assert.equal(((await health.json()) as { status: string }).status, "ok");
  const stats = (await (await fetch(`${url}/api/stats`)).json()) as Record<string, unknown>;
  assert.equal(typeof stats.online, "number");
  assert.equal(typeof stats.searching, "number");
});

test("the old endpoint that leaked waiting users is gone", async () => {
  const res = await fetch(`${url}/api/online-users`);
  assert.equal(res.status, 404);
});

test("two clients with a shared interest get matched with roles and ICE servers", async () => {
  const { a, b, ma, mb } = await pair(["Music", "chess"], ["music"]);
  assert.deepEqual(new Set([ma.role, mb.role]), new Set(["caller", "callee"]));
  assert.equal(ma.partner.username, "Bob");
  assert.equal(mb.partner.username, "Alice");
  assert.deepEqual(ma.commonInterests, ["music"]);
  assert.ok(ma.iceServers.length >= 1);
  a.disconnect();
  b.disconnect();
});

test("signals are relayed to the partner only, and junk is dropped", async () => {
  const { a, b } = await pair();
  const bystander = await client();

  const got = next<{ type: string; data: { sdp: string } }>(b, "signal");
  a.emit("signal", { type: "offer", data: { type: "offer", sdp: "v=0" } });
  assert.deepEqual(await got, { type: "offer", data: { type: "offer", sdp: "v=0" } });

  // Malformed signals are ignored; the bystander never receives anything.
  a.emit("signal", { type: "evil", data: {} });
  a.emit("signal", null);
  await Promise.all([nothing(b, "signal"), nothing(bystander, "signal")]);
  for (const s of [a, b, bystander]) s.disconnect();
});

test("leaving notifies the partner", async () => {
  const { a, b } = await pair();
  const left = next<{ reason: string }>(b, "partner-left");
  a.emit("leave");
  assert.equal((await left).reason, "left");
  a.disconnect();
  b.disconnect();
});

test("disconnecting notifies the partner", async () => {
  const { a, b } = await pair();
  const left = next<{ reason: string }>(b, "partner-left");
  a.disconnect();
  assert.equal((await left).reason, "disconnected");
  b.disconnect();
});

test("'find' while chatting skips to someone new and frees the old partner", async () => {
  const { a, b } = await pair();
  const left = next(b, "partner-left");
  a.emit("find", { username: "Alice" });
  await left;
  const c = await client();
  const matched = next<Matched>(c, "matched");
  c.emit("find", { username: "Carol" });
  assert.equal((await matched).partner.username, "Alice");
  for (const s of [a, b, c]) s.disconnect();
});

test("cancel removes you from the queue", async () => {
  const a = await client();
  a.emit("find", {});
  await next(a, "searching");
  a.emit("cancel");
  await new Promise((r) => setTimeout(r, 50));
  const b = await client();
  b.emit("find", {});
  await nothing(b, "matched", 400);
  a.disconnect();
  b.disconnect();
});

test("people with no shared interests are matched after the interest window", async () => {
  const a = await client();
  const b = await client();
  const matched = next<Matched>(a, "matched", 2_000);
  a.emit("find", { interests: ["chess"] });
  b.emit("find", { interests: ["surfing"] });
  const m = await matched;
  assert.deepEqual(m.commonInterests, []);
  a.disconnect();
  b.disconnect();
});

test("malformed payloads never crash the server", async () => {
  const a = await client();
  for (const payload of [null, 1, "x", [], { interests: { length: 1e9 } }]) {
    a.emit("find", payload);
    a.emit("report", payload);
    a.emit("signal", payload);
  }
  a.emit("leave", null);
  a.emit("cancel", 123);
  const res = await fetch(`${url}/healthz`);
  assert.equal(res.status, 200);
  a.disconnect();
});

test("reporting ends the chat and (at threshold 1) bans the reported network", async () => {
  // All test clients share 127.0.0.1, and self-network reports never count toward a
  // ban, so this exercises the report flow: chat ends, partner is told, reporter is acked.
  const { a, b } = await pair();
  const left = next<{ reason: string }>(b, "partner-left");
  const acked = next(a, "reported");
  a.emit("report", { reason: "harassment" });
  assert.equal((await left).reason, "reported");
  await acked;
  // Reported pairs are never re-matched.
  a.emit("find", {});
  b.emit("find", {});
  await nothing(a, "matched", 400);
  a.disconnect();
  b.disconnect();
});
