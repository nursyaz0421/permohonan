window.APP_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyCwORDn7wCeC2jtQ6XCTMalDdIPKsMPU33ezqg4lIHvS_4lTNfhoMNPvF5Im2jHXG8nw/exec",
  SYSTEM_NAME: "Sistem Permohonan Pergerakan / Pinjaman Aset Alih ICT",
  SESSION_TIMEOUT_MS: 30 * 60 * 1000
};

async function parseJsonResponse_(res) {
  if (!res.ok) {
    throw new Error(`Ralat HTTP ${res.status}`);
  }
  return res.json();
}

async function apiGet(params) {
  const url = new URL(window.APP_CONFIG.APPS_SCRIPT_URL);
  Object.keys(params || {}).forEach(k => {
    if (params[k] !== undefined && params[k] !== null) {
      url.searchParams.set(k, params[k]);
    }
  });
  const res = await fetch(url.toString(), { method: "GET" });
  const data = await parseJsonResponse_(res);
  if (data && data.unauthorized) {
    clearAdminSession();
    window.location.href = "login.html?timeout=1";
    throw new Error("Sesi tamat tempoh");
  }
  return data;
}

async function apiPost(payload) {
  const res = await fetch(window.APP_CONFIG.APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  const data = await parseJsonResponse_(res);
  if (data && data.unauthorized) {
    clearAdminSession();
    window.location.href = "login.html?timeout=1";
    throw new Error("Sesi tamat tempoh");
  }
  return data;
}

function getAdminSession() {
  try {
    const raw = sessionStorage.getItem("ict_admin_session");
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s.token || !s.exp || Date.now() > s.exp) {
      clearAdminSession();
      return null;
    }
    return s;
  } catch (e) {
    return null;
  }
}

function setAdminSession(token, adminObj) {
  const s = {
    token,
    admin: adminObj,
    exp: Date.now() + window.APP_CONFIG.SESSION_TIMEOUT_MS
  };
  sessionStorage.setItem("ict_admin_session", JSON.stringify(s));
}

function clearAdminSession() {
  sessionStorage.removeItem("ict_admin_session");
}

function requireAdminOrRedirect() {
  const s = getAdminSession();
  if (!s) {
    window.location.href = "login.html";
    return null;
  }
  return s;
}

function formatTarikhMY(val) {
  if (!val) return "-";

  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${d}-${m}-${y}`;
  }

  const raw = String(val).trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;

  const dmyMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) return `${dmyMatch[1]}-${dmyMatch[2]}-${dmyMatch[3]}`;

  return raw;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
