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
  interestSet: Set<string>;
  joinedAt: number;
};

export type MatchmakerOptions = {
  /** After this long, a user with interests can be matched with anyone. */
  interestWaitMs: number;
  now?: () => number;
};

/**
 * In-memory matchmaking queue and pairing table.
 *
 * Matching rules, in priority order:
 *  1. Same chat type (video users never meet text users).
 *  2. Never pair two people where either has blocked/reported the other.
 *  3. Prefer the candidate with the most shared interests (ties: longest wait).
 *  4. With no shared interests, pair only when both are "open to anyone": they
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
  private readonly interestWaitMs: number;
  private readonly now: () => number;

  constructor(options: MatchmakerOptions) {
    this.interestWaitMs = options.interestWaitMs;
    this.now = options.now ?? Date.now;
  }

  /** Adds a user to the queue and returns a match if one is available right away. */
  enqueue(id: string, profile: Profile): Match | null {
    if (this.partners.has(id)) {
      throw new Error(`enqueue: ${id} is still paired; call endPair first`);
    }
    const entry: Waiting = {
      id,
      profile,
      interestSet: new Set(profile.interests),
      joinedAt: this.now(),
    };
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
    let best: Waiting | null = null;
    let bestCommon: string[] = [];

    for (const candidate of this.queue.values()) {
      if (!this.compatible(seeker, candidate)) continue;

      const common = this.commonInterests(seeker, candidate);
      if (common.length === 0 && !(this.isOpenToAnyone(seeker) && this.isOpenToAnyone(candidate))) {
        continue;
      }

      const better =
        best === null ||
        common.length > bestCommon.length ||
        (common.length === bestCommon.length && candidate.joinedAt < best.joinedAt);
      if (better) {
        best = candidate;
        bestCommon = common;
      }
    }

    if (!best) return null;

    this.queue.delete(seeker.id);
    this.queue.delete(best.id);
    this.partners.set(seeker.id, best.id);
    this.partners.set(best.id, seeker.id);
    return { caller: seeker.id, callee: best.id, commonInterests: bestCommon };
  }

  private compatible(a: Waiting, b: Waiting): boolean {
    return (
      a.id !== b.id &&
      a.profile.chatType === b.profile.chatType &&
      !this.blocked.get(a.id)?.has(b.id)
    );
  }

  private isOpenToAnyone(entry: Waiting): boolean {
    return entry.interestSet.size === 0 || this.now() - entry.joinedAt >= this.interestWaitMs;
  }

  private commonInterests(a: Waiting, b: Waiting): string[] {
    const [small, large] =
      a.interestSet.size <= b.interestSet.size ? [a, b] : [b, a];
    return small.profile.interests.filter((i) => large.interestSet.has(i));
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
