import { createSlice } from "@reduxjs/toolkit";
import { generateUsername } from "../../utils/randomUserNameGenerator";
import { readJSON } from "../../utils/storage";

export const PREFERENCES_KEY = "meshtalk.preferences";
export const MAX_INTERESTS = 10;
export const MAX_INTEREST_LENGTH = 30;

/** Same normalization as the server, so what you see is what gets matched. */
export const normalizeInterest = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_INTEREST_LENGTH)
    .toLowerCase();

function loadPreferences() {
  const saved = readJSON(PREFERENCES_KEY, {});
  const interests = Array.isArray(saved?.interests)
    ? [...new Set(saved.interests.map(normalizeInterest).filter(Boolean))].slice(0, MAX_INTERESTS)
    : [];
  return { interests, chatType: saved?.chatType === "text" ? "text" : "video" };
}

const userSlice = createSlice({
  name: "user",
  initialState: {
    username: generateUsername(),
    ...loadPreferences(),
  },
  reducers: {
    addInterest: (state, action) => {
      const interest = normalizeInterest(action.payload);
      if (!interest || state.interests.includes(interest)) return;
      if (state.interests.length >= MAX_INTERESTS) return;
      state.interests.push(interest);
    },
    removeInterest: (state, action) => {
      state.interests = state.interests.filter((interest) => interest !== action.payload);
    },
    removeAllInterests: (state) => {
      state.interests = [];
    },
    setChatType: (state, action) => {
      state.chatType = action.payload === "text" ? "text" : "video";
    },
  },
});

export const { addInterest, removeInterest, removeAllInterests, setChatType } = userSlice.actions;
export default userSlice.reducer;
