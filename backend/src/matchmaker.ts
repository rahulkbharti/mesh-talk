import { interestKey } from "./interests.ts";
import type { ChatType, Profile } from "./validation.ts";

export type Match = {
  /** Creates the WebRTC offer. */
  caller: string;
  /** Waits for the offer. */
  callee: string;
  commonInterests: string[];
};

type Waiting = {
  id: string;
  profile: Profile;
  /** Match key (see `interestKey`) -> the wording the user typed. */
  interests: Map<string, string>;
  joinedAt: number;
};

export type MatchmakerOptions = {
  /** After this long, a user with interests can be matched with anyone. */
  interestWaitMs: number;
  /** For this long after a chat ends, the two people are only re-matched if nobody else is around. */
  rematchCooldownMs?: number;
  now?: () => number;
};

const DEFAULT_REMATCH_COOLDOWN_MS = 2 * 60 * 1000;

type Candidate = {
  entry: Waiting;
  common: string[];
  /** When this pair's last chat ended, or -Infinity if they haven't met recently. */
  metAt: number;
};

/** Someone new beats a recent partner, then more shared interests, then the longest wait. */
function isBetter(a: Candidate, b: Candidate): boolean {
  if (a.metAt !== b.metAt) return a.metAt < b.metAt;
  if (a.common.length !== b.common.length) return a.common.length > b.common.length;
  return a.entry.joinedAt < b.entry.joinedAt;
}

/**
 * In-memory matchmaking queue and pairing table.
 *
 * Matching rules, in priority order:
 *  1. Same chat type (video users never meet text users).
 *  2. Never pair two people where either has blocked/reported the other.
 *  3. Two people whose chat ended less than `rematchCooldownMs` ago are only
 *     paired again once both have waited `interestWaitMs` and nobody else fits.
 *     Otherwise pressing "Next" keeps landing you on the same person.
 *  4. Prefer the candidate with the most shared interests (ties: longest wait).
 *     Interests are compared by `interestKey`, so "K-Pop" matches "kpop" and
 *     "movies" matches "films".
 *  5. With no shared interests, pair only when both are "open to anyone": they
 *     either listed no interests or have waited at least `interestWaitMs`.
 *     This is the Omegle-style fallback that stops people with niche interests
 *     from waiting forever.
 *
 * State lives in one process. Running several backend instances needs a shared
 * store (e.g. Redis) and the Socket.IO Redis adapter.
 */
export class Matchmaker {
  private readonly queue = new Map<string, Waiting>();
  private readonly partners = new Map<string, string>();
  private readonly blocked = new Map<string, Set<string>>();
  /** id -> (former partner id -> when their chat ended). */
  private readonly recentlyMet = new Map<string, Map<string, number>>();
  private readonly interestWaitMs: number;
  private readonly rematchCooldownMs: number;
  private readonly now: () => number;

  constructor(options: MatchmakerOptions) {
    this.interestWaitMs = options.interestWaitMs;
    this.rematchCooldownMs = options.rematchCooldownMs ?? DEFAULT_REMATCH_COOLDOWN_MS;
    this.now = options.now ?? Date.now;
  }

  /** Adds a user to the queue and returns a match if one is available right away. */
  enqueue(id: string, profile: Profile): Match | null {
    if (this.partners.has(id)) {
      throw new Error(`enqueue: ${id} is still paired; call endPair first`);
    }
    const interests = new Map<string, string>();
    for (const label of profile.interests) {
      const key = interestKey(label);
      if (!interests.has(key)) interests.set(key, label); // "movie" + "movies" count once
    }
    const entry: Waiting = { id, profile, interests, joinedAt: this.now() };
    this.queue.set(id, entry);
    return this.tryMatch(entry);
  }

  /** Removes a user from the queue. Returns true if they were waiting. */
  dequeue(id: string): boolean {
    return this.queue.delete(id);
  }

  isWaiting(id: string): boolean {
    return this.queue.has(id);
  }

  partnerOf(id: string): string | undefined {
    return this.partners.get(id);
  }

  /** Ends the pairing that `id` is part of. Returns the former partner's id. */
  endPair(id: string): string | undefined {
    const partner = this.partners.get(id);
    if (partner === undefined) return undefined;
    this.partners.delete(id);
    this.partners.delete(partner);
    this.rememberMeeting(id, partner);
    return partner;
  }

  /** Ensures `a` and `b` are never matched again. */
  block(a: string, b: string): void {
    this.blockedSet(a).add(b);
    this.blockedSet(b).add(a);
  }

  /** Forget everything about a disconnected user. Returns their partner, if any. */
  remove(id: string): string | undefined {
    this.queue.delete(id);
    const partner = this.endPair(id);
    // Socket ids are never reused, so block lists of disconnected users are dead
    // weight. Drop theirs, and their entry from anyone else's.
    const theirBlocks = this.blocked.get(id);
    if (theirBlocks) {
      for (const other of theirBlocks) this.blocked.get(other)?.delete(id);
      this.blocked.delete(id);
    }
    const theirMeetings = this.recentlyMet.get(id);
    if (theirMeetings) {
      for (const other of theirMeetings.keys()) this.recentlyMet.get(other)?.delete(id);
      this.recentlyMet.delete(id);
    }
    return partner;
  }

  /**
   * Re-checks waiting users whose interest-only window has passed.
   * Call periodically; returns every match made.
   */
  sweep(): Match[] {
    const matches: Match[] = [];
    // Oldest first, so the people who have waited longest get served first.
    const waiting = [...this.queue.values()].sort((a, b) => a.joinedAt - b.joinedAt);
    for (const entry of waiting) {
      if (!this.queue.has(entry.id)) continue; // matched earlier in this sweep
      if (!this.isOpenToAnyone(entry)) continue;
      const match = this.tryMatch(entry);
      if (match) matches.push(match);
    }
    return matches;
  }

  stats(): { searching: number; chatting: number } {
    return { searching: this.queue.size, chatting: this.partners.size };
  }

  countWaiting(chatType: ChatType): number {
    let n = 0;
    for (const entry of this.queue.values()) if (entry.profile.chatType === chatType) n++;
    return n;
  }

  private tryMatch(seeker: Waiting): Match | null {
    let best: Candidate | null = null;

    for (const entry of this.queue.values()) {
      if (!this.compatible(seeker, entry)) continue;

      const metAt = this.metRecentlyAt(seeker.id, entry.id);
      if (metAt !== undefined && !(this.waitedOut(seeker) && this.waitedOut(entry))) continue;

      const common = this.commonInterests(seeker, entry);
      if (common.length === 0 && !(this.isOpenToAnyone(seeker) && this.isOpenToAnyone(entry))) {
        continue;
      }

      const candidate: Candidate = { entry, common, metAt: metAt ?? -Infinity };
      if (best === null || isBetter(candidate, best)) best = candidate;
    }

    if (!best) return null;

    const partner = best.entry;
    this.queue.delete(seeker.id);
    this.queue.delete(partner.id);
    this.partners.set(seeker.id, partner.id);
    this.partners.set(partner.id, seeker.id);
    return { caller: seeker.id, callee: partner.id, commonInterests: best.common };
  }

  private compatible(a: Waiting, b: Waiting): boolean {
    return (
      a.id !== b.id &&
      a.profile.chatType === b.profile.chatType &&
      !this.blocked.get(a.id)?.has(b.id)
    );
  }

  private waitedOut(entry: Waiting): boolean {
    return this.now() - entry.joinedAt >= this.interestWaitMs;
  }

  private isOpenToAnyone(entry: Waiting): boolean {
    return entry.interests.size === 0 || this.waitedOut(entry);
  }

  /** Shared interests, in the seeker's order and wording. */
  private commonInterests(seeker: Waiting, other: Waiting): string[] {
    const common: string[] = [];
    for (const [key, label] of seeker.interests) if (other.interests.has(key)) common.push(label);
    return common;
  }

  /** When `a` and `b` last finished a chat, if that was within the cooldown. */
  private metRecentlyAt(a: string, b: string): number | undefined {
    const at = this.recentlyMet.get(a)?.get(b);
    return at !== undefined && this.now() - at < this.rematchCooldownMs ? at : undefined;
  }

  private rememberMeeting(a: string, b: string): void {
    const at = this.now();
    for (const [self, other] of [
      [a, b],
      [b, a],
    ] as const) {
      let met = this.recentlyMet.get(self);
      if (!met) {
        met = new Map();
        this.recentlyMet.set(self, met);
      }
      for (const [id, when] of met) if (at - when >= this.rematchCooldownMs) met.delete(id);
      met.set(other, at);
    }
  }

  private blockedSet(id: string): Set<string> {
    let set = this.blocked.get(id);
    if (!set) {
      set = new Set();
      this.blocked.set(id, set);
    }
    return set;
  }
}
