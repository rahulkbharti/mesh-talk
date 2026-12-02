import { createHash } from "node:crypto";
import type { ReportReason } from "./validation.ts";

export type ModerationOptions = {
  banThreshold: number;
  windowMs: number;
  banDurationMs: number;
  ipHashSalt: string;
  now?: () => number;
};

export type ReportOutcome = { banned: boolean; bannedUntil?: number; reportCount: number };

/**
 * Report-driven temporary bans, keyed by a salted hash of the client IP.
 *
 * Someone is banned once `banThreshold` *different* people (by IP) report
 * them within `windowMs`. Requiring distinct reporters stops one person from
 * getting someone banned by reporting them repeatedly.
 *
 * In-memory only. Bans reset on restart, and state is not shared between
 * instances. Move it to Redis or a database before scaling out.
 */
export class Moderation {
  private readonly reports = new Map<string, Map<string, number>>(); // target -> reporter -> time
  private readonly bans = new Map<string, number>(); // ipHash -> bannedUntil
  private readonly opts: Required<ModerationOptions>;

  constructor(options: ModerationOptions) {
    this.opts = { now: Date.now, ...options };
  }

  hashIp(ip: string): string {
    return createHash("sha256").update(this.opts.ipHashSalt).update(ip).digest("hex").slice(0, 16);
  }

  /** Returns the ban expiry time if this IP hash is banned, otherwise undefined. */
  bannedUntil(ipHash: string): number | undefined {
    const until = this.bans.get(ipHash);
    if (until === undefined) return undefined;
    if (until <= this.opts.now()) {
      this.bans.delete(ipHash);
      return undefined;
    }
    return until;
  }

  report(targetIpHash: string, reporterIpHash: string, _reason: ReportReason): ReportOutcome {
    // Reporting someone on your own network (same IP) cannot count towards a ban.
    if (targetIpHash === reporterIpHash) return { banned: false, reportCount: 0 };

    const now = this.opts.now();
    let byReporter = this.reports.get(targetIpHash);
    if (!byReporter) {
      byReporter = new Map();
      this.reports.set(targetIpHash, byReporter);
    }
    byReporter.set(reporterIpHash, now);
    for (const [reporter, at] of byReporter) {
      if (now - at > this.opts.windowMs) byReporter.delete(reporter);
    }

    const reportCount = byReporter.size;
    if (reportCount >= this.opts.banThreshold) {
      const bannedUntil = now + this.opts.banDurationMs;
      this.bans.set(targetIpHash, bannedUntil);
      this.reports.delete(targetIpHash);
      return { banned: true, bannedUntil, reportCount };
    }
    return { banned: false, reportCount };
  }

  /** Drops expired reports and bans. Call periodically to bound memory use. */
  prune(): void {
    const now = this.opts.now();
    for (const [ipHash, until] of this.bans) if (until <= now) this.bans.delete(ipHash);
    for (const [target, byReporter] of this.reports) {
      for (const [reporter, at] of byReporter) {
        if (now - at > this.opts.windowMs) byReporter.delete(reporter);
      }
      if (byReporter.size === 0) this.reports.delete(target);
    }
  }
}
