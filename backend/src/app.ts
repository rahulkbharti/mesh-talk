import express from "express";
import http from "node:http";
import { randomUUID } from "node:crypto";
import { Server, type Socket } from "socket.io";
import type { Config } from "./config.ts";
import type { Logger } from "./logger.ts";
import { Matchmaker, type Match } from "./matchmaker.ts";
import { Moderation } from "./moderation.ts";
import { IceServerProvider } from "./iceServers.ts";
import { TokenBucket } from "./rateLimiter.ts";
import { parseReportReason, parseSignal, sanitizeProfile, type Profile } from "./validation.ts";

/*
 * Socket protocol
 *
 * client -> server
 *   find    (profile)          join the queue (ends any current chat first)
 *   cancel  ()                 leave the queue
 *   leave   ()                 end the current chat
 *   signal  ({type, data})     WebRTC offer/answer/candidate, relayed to your partner only
 *   report  ({reason})         report + block your current (or just-left) partner, ends the chat
 *
 * server -> client
 *   stats         {online, searching, chatting}
 *   searching     {}
 *   matched       {roomId, role: "caller"|"callee", partner: {username}, commonInterests, iceServers}
 *   signal        {type, data}
 *   partner-left  {reason: "left"|"disconnected"|"reported"}
 *   reported      {}
 *   banned        {until}
 *   rate-limited  {event}
 *
 * Connection errors (connect_error .message): "banned" (err.data.until), "too_many_connections"
 */

type PartnerRef = { id: string; ipHash: string; at: number };

type SocketData = {
  ipHash: string;
  profile?: Profile;
  partner?: PartnerRef;
  lastPartner?: PartnerRef;
  limits: { control: TokenBucket; signal: TokenBucket; report: TokenBucket };
};

type Events = Record<string, (...args: any[]) => void>;
type AppSocket = Socket<Events, Events, Events, SocketData>;

const LAST_PARTNER_REPORT_WINDOW_MS = 2 * 60 * 1000;

export type App = {
  httpServer: http.Server;
  io: Server<Events, Events, Events, SocketData>;
  matchmaker: Matchmaker;
  moderation: Moderation;
  listen(port: number): Promise<number>;
  close(): Promise<void>;
};

export function clientIp(
  headers: http.IncomingHttpHeaders,
  remoteAddress: string | undefined,
  trustProxy: boolean,
): string {
  if (trustProxy) {
    const cf = headers["cf-connecting-ip"];
    if (typeof cf === "string" && cf) return cf.trim();
    const xff = headers["x-forwarded-for"];
    const first = (Array.isArray(xff) ? xff[0] : xff)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return remoteAddress ?? "unknown";
}

export function createApp(config: Config, logger: Logger): App {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);

  const allowAnyOrigin = config.corsOrigins.includes("*");
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (allowAnyOrigin) res.setHeader("Access-Control-Allow-Origin", "*");
    else if (origin && config.corsOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    next();
  });

  const httpServer = http.createServer(app);
  const io = new Server<Events, Events, Events, SocketData>(httpServer, {
    cors: { origin: allowAnyOrigin ? "*" : config.corsOrigins, methods: ["GET", "POST"] },
    maxHttpBufferSize: config.maxMessageBytes,
    serveClient: false,
  });

  const matchmaker = new Matchmaker({
    interestWaitMs: config.interestWaitMs,
    rematchCooldownMs: config.rematchCooldownMs,
  });
  const moderation = new Moderation({
    banThreshold: config.reportBanThreshold,
    windowMs: config.reportWindowMs,
    banDurationMs: config.banDurationMs,
    ipHashSalt: config.ipHashSalt,
  });
  const ice = new IceServerProvider(config.ice, logger);
  if (!ice.hasTurn) {
    logger.warn("turn_not_configured", {
      hint: "Without TURN, a share of calls (often 10-25%, more on mobile) cannot connect. See backend/.env.example.",
    });
  }
  if (allowAnyOrigin && config.nodeEnv === "production") {
    logger.warn("cors_allows_any_origin", { hint: "Set CORS_ORIGINS to your frontend origin(s)." });
  }

  const sockets = new Map<string, AppSocket>();
  const connectionsPerIp = new Map<string, number>();
  /** Pairs made by the matchmaker whose `matched` event has not been sent yet (value = match token). */
  const unannounced = new Map<string, symbol>();

  const stats = () => ({ online: sockets.size, ...matchmaker.stats() });

  // ---------------------------------------------------------------- HTTP
  app.get("/", (_req, res) => {
    res.json({ name: "meshtalk-backend", status: "ok" });
  });
  app.get("/healthz", (_req, res) => {
    res.json({ status: "ok", uptimeSeconds: Math.round(process.uptime()) });
  });
  app.get("/api/stats", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(stats());
  });

  // ---------------------------------------------------------------- matching
  async function announce(match: Match): Promise<void> {
    const { caller, callee, commonInterests } = match;
    const token = Symbol("match");
    unannounced.set(caller, token);
    unannounced.set(callee, token);
    let iceServers: Awaited<ReturnType<IceServerProvider["get"]>> = [];
    try {
      iceServers = await ice.get();
    } catch (err) {
      logger.error("ice_servers_failed", { error: String(err) });
    }
    // The pair may have been broken (disconnect/cancel) or even re-made while we waited.
    if (unannounced.get(caller) !== token || unannounced.get(callee) !== token) return;
    unannounced.delete(caller);
    unannounced.delete(callee);

    const a = sockets.get(caller);
    const b = sockets.get(callee);
    if (!a || !b) return;

    const roomId = randomUUID();
    const now = Date.now();
    a.data.partner = { id: callee, ipHash: b.data.ipHash, at: now };
    b.data.partner = { id: caller, ipHash: a.data.ipHash, at: now };

    a.emit("matched", {
      roomId,
      role: "caller",
      partner: { username: b.data.profile?.username ?? "Stranger" },
      commonInterests,
      iceServers,
    });
    b.emit("matched", {
      roomId,
      role: "callee",
      partner: { username: a.data.profile?.username ?? "Stranger" },
      commonInterests,
      iceServers,
    });
    logger.info("matched", {
      chatType: a.data.profile?.chatType,
      common: commonInterests.length,
    });
  }

  function enqueue(socket: AppSocket): void {
    const profile = socket.data.profile;
    if (!profile) return;
    const match = matchmaker.enqueue(socket.id, profile);
    socket.emit("searching", {});
    if (match) void announce(match);
  }

  /** Ends `id`'s chat. The partner is told why, or silently re-queued if they never saw the match. */
  function breakPair(id: string, reason: "left" | "disconnected" | "reported"): void {
    const partnerId = matchmaker.endPair(id);
    const self = sockets.get(id);
    if (self?.data.partner) {
      self.data.lastPartner = self.data.partner;
      self.data.partner = undefined;
    }
    unannounced.delete(id);
    if (partnerId === undefined) return;

    const partner = sockets.get(partnerId);
    if (!partner) return;
    if (partner.data.partner) {
      partner.data.lastPartner = partner.data.partner;
      partner.data.partner = undefined;
    }
    if (unannounced.delete(partnerId)) {
      // They were still "searching" as far as they know: put them back in line.
      enqueue(partner);
    } else {
      partner.emit("partner-left", { reason });
    }
  }

  const sweepTimer = setInterval(() => {
    for (const match of matchmaker.sweep()) void announce(match);
  }, config.matchSweepMs);

  let lastStats = "";
  const statsTimer = setInterval(() => {
    const current = JSON.stringify(stats());
    if (current !== lastStats) {
      lastStats = current;
      io.emit("stats", JSON.parse(current));
    }
  }, config.statsIntervalMs);

  const pruneTimer = setInterval(() => moderation.prune(), 60_000);
  for (const t of [sweepTimer, statsTimer, pruneTimer]) t.unref();

  // ---------------------------------------------------------------- sockets
  io.use((socket, next) => {
    const ip = clientIp(socket.handshake.headers, socket.handshake.address, config.trustProxy);
    const ipHash = moderation.hashIp(ip);

    const until = moderation.bannedUntil(ipHash);
    if (until) {
      const err = new Error("banned") as Error & { data?: unknown };
      err.data = { until };
      return next(err);
    }
    if ((connectionsPerIp.get(ipHash) ?? 0) >= config.maxConnectionsPerIp) {
      return next(new Error("too_many_connections"));
    }

    socket.data = {
      ipHash,
      limits: {
        control: new TokenBucket(6, 1),
        signal: new TokenBucket(120, 30),
        report: new TokenBucket(3, 1 / 60),
      },
    } satisfies SocketData;
    next();
  });

  io.on("connection", (socket: AppSocket) => {
    const { ipHash } = socket.data;
    sockets.set(socket.id, socket);
    connectionsPerIp.set(ipHash, (connectionsPerIp.get(ipHash) ?? 0) + 1);
    socket.emit("stats", stats());
    logger.debug("connected", { online: sockets.size });

    /** Wraps a handler with rate limiting and error isolation. */
    const on = (
      event: string,
      bucket: keyof SocketData["limits"],
      handler: (payload: unknown) => void,
    ) => {
      socket.on(event, (payload: unknown) => {
        if (!socket.data.limits[bucket].take()) {
          socket.emit("rate-limited", { event });
          return;
        }
        try {
          handler(payload);
        } catch (err) {
          logger.error("handler_failed", { event, error: String(err) });
        }
      });
    };

    on("find", "control", (payload) => {
      const banned = moderation.bannedUntil(ipHash);
      if (banned) {
        socket.emit("banned", { until: banned });
        socket.disconnect(true);
        return;
      }
      breakPair(socket.id, "left");
      matchmaker.dequeue(socket.id);
      socket.data.profile = sanitizeProfile(payload);
      enqueue(socket);
    });

    on("cancel", "control", () => {
      matchmaker.dequeue(socket.id);
      breakPair(socket.id, "left"); // matched but not yet announced
    });

    on("leave", "control", () => {
      matchmaker.dequeue(socket.id);
      breakPair(socket.id, "left");
    });

    on("signal", "signal", (payload) => {
      const signal = parseSignal(payload);
      const partnerId = matchmaker.partnerOf(socket.id);
      if (!signal || !partnerId || unannounced.has(socket.id)) return;
      sockets.get(partnerId)?.emit("signal", signal);
    });

    on("report", "report", (payload) => {
      const reason = parseReportReason(payload);
      const recent =
        socket.data.lastPartner && Date.now() - socket.data.lastPartner.at < LAST_PARTNER_REPORT_WINDOW_MS
          ? socket.data.lastPartner
          : undefined;
      const target = socket.data.partner ?? recent;
      if (!target) return;

      matchmaker.block(socket.id, target.id);
      if (socket.data.partner?.id === target.id) breakPair(socket.id, "reported");

      const outcome = moderation.report(target.ipHash, ipHash, reason);
      logger.warn("user_reported", {
        reason,
        target: target.ipHash,
        reporter: ipHash,
        reportCount: outcome.reportCount,
        banned: outcome.banned,
      });
      socket.emit("reported", {});

      if (outcome.banned) {
        // Disconnect every connection from the banned network.
        for (const s of sockets.values()) {
          if (s.data.ipHash === target.ipHash) {
            s.emit("banned", { until: outcome.bannedUntil });
            s.disconnect(true);
          }
        }
      }
    });

    socket.on("disconnect", () => {
      matchmaker.dequeue(socket.id);
      breakPair(socket.id, "disconnected");
      matchmaker.remove(socket.id);
      sockets.delete(socket.id);
      const n = (connectionsPerIp.get(ipHash) ?? 1) - 1;
      if (n <= 0) connectionsPerIp.delete(ipHash);
      else connectionsPerIp.set(ipHash, n);
      logger.debug("disconnected", { online: sockets.size });
    });
  });

  return {
    httpServer,
    io,
    matchmaker,
    moderation,
    listen(port: number) {
      return new Promise<number>((resolve, reject) => {
        httpServer.once("error", reject);
        httpServer.listen(port, () => {
          httpServer.off("error", reject);
          const address = httpServer.address();
          resolve(typeof address === "object" && address ? address.port : port);
        });
      });
    },
    close() {
      clearInterval(sweepTimer);
      clearInterval(statsTimer);
      clearInterval(pruneTimer);
      return new Promise<void>((resolve) => {
        io.close(() => resolve()); // also closes the HTTP server
      });
    },
  };
}
