/**
 * MindGuard Background Service Worker
 *
 * Responsibilities:
 * - Manage per-tab time tracking
 * - Periodically send content to backend for classification
 * - Store auth token in chrome.storage
 */

const API_BASE = "http://localhost:8000/api";
const ANALYZE_INTERVAL_SECONDS = 30; // analyze every 30 seconds

// Per-tab tracking: { tabId: { url, startTime, lastSent } }
const tabData = {};

// ─── Alarm: periodic content analysis ───────────────────────────────────────
chrome.alarms.create("analyze-page", { periodInMinutes: 0.5 }); // every 30s

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "analyze-page") return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || tab.url.startsWith("chrome://")) return;

  const token = await getAuthToken();
  if (!token) return; // not logged in, skip

  // Ask content script to extract page content
  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_CONTENT" });
    if (!response?.content) return;

    const timeSpent = getTimeSpentSeconds(tab.id, tab.url);

    await sendToBackend({
      token,
      url: tab.url,
      page_title: tab.title || "",
      content: response.content,
      time_spent_seconds: timeSpent,
    });

    // Reset timer after successful send
    if (tabData[tab.id]) {
      tabData[tab.id].lastSent = Date.now();
    }
  } catch (err) {
    // Content script might not be injected on some pages — fail silently
    console.debug("[MindGuard] Could not extract content:", err.message);
  }
});

// ─── Tab tracking ────────────────────────────────────────────────────────────
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId);
  trackTab(tabId, tab.url);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url) {
    trackTab(tabId, tab.url);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabData[tabId];
});

function trackTab(tabId, url) {
  if (!url || url.startsWith("chrome://")) return;
  if (tabData[tabId]?.url !== url) {
    tabData[tabId] = { url, startTime: Date.now(), lastSent: Date.now() };
  }
}

function getTimeSpentSeconds(tabId, url) {
  const data = tabData[tabId];
  if (!data || data.url !== url) return 0;
  return Math.floor((Date.now() - data.startTime) / 1000);
}

// ─── API communication ───────────────────────────────────────────────────────
async function sendToBackend({ token, url, page_title, content, time_spent_seconds }) {
  try {
    const res = await fetch(`${API_BASE}/analyze-content`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url, page_title, content, time_spent_seconds }),
    });

    if (!res.ok) {
      console.warn("[MindGuard] API error:", res.status);
      return null;
    }

    const data = await res.json();

    // Persist latest result so popup can display it
    await chrome.storage.local.set({ lastResult: data, lastResultTime: Date.now() });

    // Badge color feedback
    const colors = { Educational: "#22c55e", Entertainment: "#f59e0b", Toxic: "#ef4444" };
    chrome.action.setBadgeText({ text: data.score_delta > 0 ? `+${data.score_delta}` : String(data.score_delta) });
    chrome.action.setBadgeBackgroundColor({ color: colors[data.classification?.category] || "#6b7280" });

    return data;
  } catch (err) {
    console.error("[MindGuard] Failed to reach backend:", err.message);
    return null;
  }
}

// ─── Auth helpers ────────────────────────────────────────────────────────────
async function getAuthToken() {
  return new Promise((resolve) => {
    chrome.storage.local.get("authToken", (result) => resolve(result.authToken || null));
  });
}

// Message listener for popup communications
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SET_TOKEN") {
    chrome.storage.local.set({ authToken: message.token });
    sendResponse({ ok: true });
  }
  if (message.type === "CLEAR_TOKEN") {
    chrome.storage.local.remove(["authToken", "lastResult"]);
    sendResponse({ ok: true });
  }
  if (message.type === "GET_STATUS") {
    chrome.storage.local.get(["lastResult", "authToken"], (data) => {
      sendResponse({ loggedIn: !!data.authToken, lastResult: data.lastResult });
    });
    return true; // keep channel open for async
  }
});
