import { configureStore } from "@reduxjs/toolkit";
import userReducer, { PREFERENCES_KEY } from "../modules/intrest/intrestSlice";
import { writeJSON } from "../utils/storage";

const store = configureStore({
  reducer: {
    userData: userReducer,
  },
});

// Remember interests and chat mode between visits.
let lastSaved = "";
store.subscribe(() => {
  const { interests, chatType } = store.getState().userData;
  const serialized = JSON.stringify({ interests, chatType });
  if (serialized !== lastSaved) {
    lastSaved = serialized;
    writeJSON(PREFERENCES_KEY, { interests, chatType });
  }
});

export default store;
