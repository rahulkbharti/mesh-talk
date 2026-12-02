import { createHmac, randomBytes } from "node:crypto";
import type { IceConfig } from "./config.ts";
import type { Logger } from "./logger.ts";

export type IceServer = { urls: string[]; username?: string; credential?: string };

/**
 * Short-lived TURN credentials for coturn's `use-auth-secret` mode
 * (the "TURN REST API" scheme): username = "<expiry>:<id>",
 * credential = base64(HMAC-SHA1(secret, username)).
 */
export function turnRestCredentials(
  secret: string,
  ttlSeconds: number,
  nowMs: number = Date.now(),
): { username: string; credential: string } {
  const expiry = Math.floor(nowMs / 1000) + ttlSeconds;
  const username = `${expiry}:${randomBytes(6).toString("hex")}`;
  const credential = createHmac("sha1", secret).update(username).digest("base64");
  return { username, credential };
}

/**
 * Builds the ICE server list handed to each client when they are matched.
 *
 * Without TURN, roughly 10-25% of calls (more on mobile networks/CGNAT and
 * corporate Wi-Fi) cannot connect at all. Configure one of:
 *   - CLOUDFLARE_TURN_KEY_ID + CLOUDFLARE_TURN_API_TOKEN (managed, has a free tier)
 *   - TURN_URLS + TURN_SECRET (self-hosted coturn with use-auth-secret)
 *   - TURN_URLS + TURN_USERNAME + TURN_CREDENTIAL (static; simplest, least safe)
 */
export class IceServerProvider {
  private readonly config: IceConfig;
  private readonly logger: Logger;
  private cloudflareCache: { servers: IceServer[]; expiresAt: number } | null = null;
  private cloudflareInFlight: Promise<IceServer[]> | null = null;

  constructor(config: IceConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
  }

  get hasTurn(): boolean {
    const c = this.config;
    return Boolean(
      (c.cloudflareTurnKeyId && c.cloudflareTurnApiToken) ||
        (c.turnUrls.length && (c.turnSecret || (c.turnUsername && c.turnCredential))),
    );
  }

  async get(): Promise<IceServer[]> {
    const c = this.config;
    if (c.cloudflareTurnKeyId && c.cloudflareTurnApiToken) {
      try {
        return await this.cloudflare();
      } catch (err) {
        this.logger.warn("cloudflare_turn_failed", { error: String(err) });
        // Fall through to STUN-only (and any static TURN) so calls can still try.
      }
    }

    const servers: IceServer[] = [];
    if (c.stunUrls.length) servers.push({ urls: c.stunUrls });
    if (c.turnUrls.length) {
      if (c.turnSecret) {
        servers.push({ urls: c.turnUrls, ...turnRestCredentials(c.turnSecret, c.turnTtlSeconds) });
      } else if (c.turnUsername && c.turnCredential) {
        servers.push({ urls: c.turnUrls, username: c.turnUsername, credential: c.turnCredential });
      }
    }
    return servers;
  }

  /**
   * Cloudflare credentials are fetched with a TTL and reused until halfway
   * through it, so a burst of matches costs one API call rather than one each.
   */
  private async cloudflare(): Promise<IceServer[]> {
    const now = Date.now();
    if (this.cloudflareCache && this.cloudflareCache.expiresAt > now) {
      return this.cloudflareCache.servers;
    }
    if (this.cloudflareInFlight) return this.cloudflareInFlight;

    const ttl = this.config.turnTtlSeconds;
    this.cloudflareInFlight = (async () => {
      const res = await fetch(
        `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(
          this.config.cloudflareTurnKeyId!,
        )}/credentials/generate-ice-servers`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.config.cloudflareTurnApiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ttl }),
          signal: AbortSignal.timeout(5_000),
        },
      );
      if (!res.ok) throw new Error(`Cloudflare TURN responded ${res.status}`);
      const body = (await res.json()) as { iceServers?: unknown };
      if (!Array.isArray(body.iceServers)) throw new Error("Cloudflare TURN: unexpected response");
      const servers = body.iceServers as IceServer[];
      this.cloudflareCache = { servers, expiresAt: Date.now() + (ttl * 1000) / 2 };
      return servers;
    })();

    try {
      return await this.cloudflareInFlight;
    } finally {
      this.cloudflareInFlight = null;
    }
  }
}
