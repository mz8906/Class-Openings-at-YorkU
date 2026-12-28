import { WATCH } from "./config.js";
import { checkSeats } from "./vsb.js";

const BADGES = {
  open: ["OPEN", "#1a7f37"],
  full: ["", "#666666"],
  unknown: ["?", "#666666"],
  "signed-out": ["!", "#b42318"],
  error: ["!", "#b42318"],
};

async function runCheck() {
  const result = { ...(await checkSeats(WATCH)), checkedAt: Date.now() };
  await chrome.storage.local.set({ lastResult: result });
  const [text, color] = BADGES[result.status];
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  return result;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message !== "check") return;
  runCheck().then(sendResponse);
  return true; // keep the channel open for the reply
});
