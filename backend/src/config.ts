import { randomBytes } from "node:crypto";

export type Config = {
  port: number;
  nodeEnv: string;
  /** Allowed browser origins. `["*"]` allows any origin. */
  corsOrigins: string[];
  /** Read the client IP from X-Forwarded-For (enable when behind a proxy such as Render, Fly, Nginx). */
  trustProxy: boolean;
  logLevel: "debug" | "info" | "warn" | "error";

  /** How long a user with interests waits for an interest match before being matched with anyone. */
  interestWaitMs: number;
  /** For this long after a chat ends, the same two people are only re-matched if nobody else is around. */
  rematchCooldownMs: number;
  /** How often waiting users are re-checked for a match. */
  matchSweepMs: number;
  /** How often the online count is pushed to clients (only sent when it changes). */
  statsIntervalMs: number;

  maxConnectionsPerIp: number;
  /** Max Socket.IO message size. SDP offers are ~5-15 KB. */
  maxMessageBytes: number;

  /** Distinct people who must report someone (within the window) before they are banned. */
  reportBanThreshold: number;
  reportWindowMs: number;
  banDurationMs: number;
  /** Salt for hashing IPs so raw IPs never appear in logs or memory dumps of reports. */
  ipHashSalt: string;

  ice: IceConfig;
};

export type IceConfig = {
  stunUrls: string[];
  turnUrls: string[];
  /** coturn `use-auth-secret` shared secret, for short-lived credentials (preferred for self-hosted TURN). */
  turnSecret?: string;
  turnUsername?: string;
  turnCredential?: string;
  turnTtlSeconds: number;
  /** Cloudflare Realtime TURN (1 TB/month free at the time of writing). */
  cloudflareTurnKeyId?: string;
  cloudflareTurnApiToken?: string;
};

function list(value: string | undefined, fallback: string[]): string[] {
  if (value === undefined || value.trim() === "") return fallback;
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function int(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function optional(value: string | undefined): string | undefined {
  return value && value.trim() !== "" ? value.trim() : undefined;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const nodeEnv = env.NODE_ENV ?? "development";
  const logLevel = (env.LOG_LEVEL ?? "info") as Config["logLevel"];

  return {
    port: int(env.PORT, 3000),
    nodeEnv,
    corsOrigins: list(env.CORS_ORIGINS, ["*"]),
    trustProxy: bool(env.TRUST_PROXY, nodeEnv === "production"),
    logLevel: ["debug", "info", "warn", "error"].includes(logLevel) ? logLevel : "info",

    interestWaitMs: int(env.INTEREST_WAIT_MS, 8_000),
    rematchCooldownMs: int(env.REMATCH_COOLDOWN_MS, 2 * 60 * 1000),
    matchSweepMs: int(env.MATCH_SWEEP_MS, 1_000),
    statsIntervalMs: int(env.STATS_INTERVAL_MS, 3_000),

    // Mobile carriers (CGNAT) put many real users behind one IP, so keep this generous.
    maxConnectionsPerIp: int(env.MAX_CONNECTIONS_PER_IP, 20),
    maxMessageBytes: int(env.MAX_MESSAGE_BYTES, 64 * 1024),

    reportBanThreshold: int(env.REPORT_BAN_THRESHOLD, 3),
    reportWindowMs: int(env.REPORT_WINDOW_MS, 60 * 60 * 1000),
    banDurationMs: int(env.BAN_DURATION_MS, 12 * 60 * 60 * 1000),
    ipHashSalt: optional(env.IP_HASH_SALT) ?? randomBytes(16).toString("hex"),

    ice: {
      stunUrls: list(env.STUN_URLS, [
        "stun:stun.l.google.com:19302",
        "stun:stun.cloudflare.com:3478",
      ]),
      turnUrls: list(env.TURN_URLS, []),
      turnSecret: optional(env.TURN_SECRET),
      turnUsername: optional(env.TURN_USERNAME),
      turnCredential: optional(env.TURN_CREDENTIAL),
      turnTtlSeconds: int(env.TURN_TTL_SECONDS, 6 * 60 * 60),
      cloudflareTurnKeyId: optional(env.CLOUDFLARE_TURN_KEY_ID),
      cloudflareTurnApiToken: optional(env.CLOUDFLARE_TURN_API_TOKEN),
    },
  };
}
