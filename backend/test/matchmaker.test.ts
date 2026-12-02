import { test } from "node:test";
import assert from "node:assert/strict";
import { Matchmaker } from "../src/matchmaker.ts";
import type { Profile } from "../src/validation.ts";

const profile = (interests: string[] = [], chatType: Profile["chatType"] = "video"): Profile => ({
  username: "u",
  interests,
  chatType,
});

function setup(interestWaitMs = 8_000) {
  let now = 0;
  const mm = new Matchmaker({ interestWaitMs, now: () => now });
  return { mm, advance: (ms: number) => (now += ms) };
}

test("two people without interests match immediately", () => {
  const { mm } = setup();
  assert.equal(mm.enqueue("a", profile()), null);
  const match = mm.enqueue("b", profile());
  assert.deepEqual(match, { caller: "b", callee: "a", commonInterests: [] });
  assert.equal(mm.partnerOf("a"), "b");
  assert.equal(mm.partnerOf("b"), "a");
  assert.deepEqual(mm.stats(), { searching: 0, chatting: 2 });
});

test("shared interests match immediately and prefer the best overlap", () => {
  const { mm } = setup();
  mm.enqueue("one", profile(["music"]));
  mm.enqueue("two", profile(["anime", "coding"])); // no overlap with "one"
  const match = mm.enqueue("me", profile(["music", "anime", "coding"]));
  assert.equal(match?.callee, "two");
  assert.deepEqual(match?.commonInterests.sort(), ["anime", "coding"]);
  assert.ok(mm.isWaiting("one"));
});

test("ties go to whoever has waited longest", () => {
  const { mm, advance } = setup();
  mm.enqueue("old", profile(["x"]));
  advance(100);
  mm.enqueue("new", profile(["y"])); // no overlap with "old", both still in their interest window
  advance(100);
  // The seeker shares one interest with each: a tie, so the longer wait wins.
  const match = mm.enqueue("seeker", profile(["x", "y"]));
  assert.equal(match?.callee, "old");
  assert.ok(mm.isWaiting("new"));
});

test("disjoint interests wait, then fall back to random after interestWaitMs", () => {
  const { mm, advance } = setup(8_000);
  assert.equal(mm.enqueue("a", profile(["chess"])), null);
  assert.equal(mm.enqueue("b", profile(["surfing"])), null);
  assert.deepEqual(mm.sweep(), []);

  advance(7_999);
  assert.deepEqual(mm.sweep(), []);

  advance(1);
  const matches = mm.sweep();
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0]?.commonInterests, []);
  assert.equal(mm.partnerOf("a"), "b");
});

test("someone with interests is not grabbed by a no-interest user before their window ends", () => {
  const { mm, advance } = setup(8_000);
  mm.enqueue("picky", profile(["chess"]));
  assert.equal(mm.enqueue("easy", profile()), null);
  advance(8_000);
  assert.equal(mm.sweep().length, 1);
});

test("video and text users are never matched", () => {
  const { mm, advance } = setup(0);
  mm.enqueue("v", profile([], "video"));
  assert.equal(mm.enqueue("t", profile([], "text")), null);
  advance(60_000);
  assert.deepEqual(mm.sweep(), []);
  assert.equal(mm.countWaiting("video"), 1);
  assert.equal(mm.countWaiting("text"), 1);
});

test("blocked pairs never match again", () => {
  const { mm } = setup(0);
  mm.enqueue("a", profile());
  mm.enqueue("b", profile());
  mm.block("a", "b");
  mm.endPair("a");
  mm.enqueue("a", profile());
  assert.equal(mm.enqueue("b", profile()), null);
  assert.deepEqual(mm.sweep(), []);
  assert.equal(mm.enqueue("c", profile())?.callee, "a");
});

test("enqueue refuses someone who is still paired", () => {
  const { mm } = setup();
  mm.enqueue("a", profile());
  mm.enqueue("b", profile());
  assert.throws(() => mm.enqueue("a", profile()));
});

test("remove() clears queue, pairing and block lists", () => {
  const { mm } = setup();
  mm.enqueue("a", profile());
  mm.enqueue("b", profile());
  mm.block("a", "b");
  assert.equal(mm.remove("a"), "b");
  assert.equal(mm.partnerOf("b"), undefined);
  assert.deepEqual(mm.stats(), { searching: 0, chatting: 0 });
  mm.enqueue("waiting", profile());
  assert.equal(mm.remove("waiting"), undefined);
  assert.equal(mm.isWaiting("waiting"), false);
});
