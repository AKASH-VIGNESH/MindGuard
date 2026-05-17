/**
 * MindGuard Popup Script
 * Handles login UI, status display, and logout.
 */

const API_BASE = "http://localhost:8000/api";

const loginView = document.getElementById("login-view");
const statusView = document.getElementById("status-view");
const errorMsg = document.getElementById("error-msg");
const totalScoreEl = document.getElementById("total-score");
const lastAnalysisBox = document.getElementById("last-analysis-box");

// ─── Initialize popup ────────────────────────────────────────────────────────
chrome.runtime.sendMessage({ type: "GET_STATUS" }, async ({ loggedIn, lastResult }) => {
  if (loggedIn) {
    showStatusView(lastResult);
    await refreshScore();
  } else {
    showLoginView();
  }
});

// ─── Login ───────────────────────────────────────────────────────────────────
document.getElementById("login-btn").addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  errorMsg.textContent = "";

  if (!email || !password) {
    errorMsg.textContent = "Please enter email and password.";
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      errorMsg.textContent = data.detail || "Login failed.";
      return;
    }

    const { access_token } = await res.json();
    await chrome.runtime.sendMessage({ type: "SET_TOKEN", token: access_token });
    showStatusView(null);
    await refreshScore();
  } catch (err) {
    errorMsg.textContent = "Could not reach server. Is the backend running?";
  }
});

// ─── Logout ──────────────────────────────────────────────────────────────────
document.getElementById("logout-btn").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "CLEAR_TOKEN" });
  showLoginView();
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
function showLoginView() {
  loginView.style.display = "block";
  statusView.style.display = "none";
}

function showStatusView(lastResult) {
  loginView.style.display = "none";
  statusView.style.display = "block";
  if (lastResult) renderLastResult(lastResult);
}

async function refreshScore() {
  try {
    const { authToken } = await chrome.storage.local.get("authToken");
    const res = await fetch(`${API_BASE}/user-score`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return;
    const score = await res.json();
    totalScoreEl.textContent = score.total_score ?? 0;
  } catch (_) {}
}

function renderLastResult(result) {
  if (!result?.classification) return;
  const { category, confidence, reason } = result.classification;
  const delta = result.score_delta;
  const catClass = `cat-${category.toLowerCase()}`;
  const deltaClass = delta >= 0 ? "pos" : "neg";
  const deltaStr = delta >= 0 ? `+${delta}` : String(delta);

  lastAnalysisBox.innerHTML = `
    <span class="cat ${catClass}">${category}</span>
    <div class="analysis-reason">${reason || ""}</div>
    <div class="delta ${deltaClass}">${deltaStr} pts &nbsp;·&nbsp; ${Math.round(confidence)}% confidence</div>
  `;
}
