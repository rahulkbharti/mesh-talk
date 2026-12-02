export function icebreakers(commonInterests = []) {
  const list = [];
  if (commonInterests[0]) list.push(`So you're into ${commonInterests[0]} too? 👀`);
  list.push("Hey! Where are you from? 🌍", "Recommend me a song 🎧", "Best thing that happened to you this week?");
  return list.slice(0, 3);
}

export const formatElapsed = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
