import { WATCH } from "./config.js";

const $ = (id) => document.getElementById(id);

const MESSAGES = {
  open: "A seat is open.",
  full: "Full.",
  unknown: "VSB isn't showing seat counts right now.",
  "signed-out": "Sign in to VSB in Chrome, then check again.",
};

function describe({ name, section, seats }) {
  const count = seats === null ? "unknown" : seats === 0 ? "full" : `${seats} open`;
  return `${section} ${name}: ${count}`;
}

function show(result) {
  $("status").textContent = MESSAGES[result.status] ?? result.message;
  $("status").className = result.status;
  $("options").replaceChildren(
    ...(result.options ?? []).map((option) => {
      const li = document.createElement("li");
      li.textContent = option.blocks.map(describe).join(", ");
      return li;
    })
  );
  $("time").textContent = `Last checked ${new Date(result.checkedAt).toLocaleString()}`;
}

$("course").textContent = WATCH.label;

$("check").addEventListener("click", async () => {
  $("check").disabled = true;
  $("status").textContent = "Checking…";
  $("status").className = "";
  try {
    show(await chrome.runtime.sendMessage("check"));
  } catch {
    $("status").textContent = "The check failed. Try again.";
  } finally {
    $("check").disabled = false;
  }
});

$("open").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://schedulebuilder.yorku.ca/vsb/" });
});

const { lastResult } = await chrome.storage.local.get("lastResult");
if (lastResult) show(lastResult);
