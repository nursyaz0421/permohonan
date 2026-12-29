window.APP_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbypyiRwP4jCyPDtINaX2EovmhLTVrE0NW8m--gH2PhdPmv6vFEMpBnGjqRocgmIwjaaaw/exec",
  SYSTEM_NAME: "Sistem Permohonan Pergerakan / Pinjaman Aset Alih ICT",
  SESSION_TIMEOUT_MS: 30 * 60 * 1000
};

function getAppsScriptUrl_() {
  const raw = String(window.APP_CONFIG?.APPS_SCRIPT_URL || "").trim();
  if (!raw) {
    throw new Error("APPS_SCRIPT_URL belum dikonfigurasi dalam config.js.");
  }
  return new URL(raw);
}

async function parseJsonResponse_(res) {
  if (!res.ok) {
    throw new Error(`Ralat HTTP ${res.status}`);
  }
  return res.json();
}

async function apiGet(params) {
  const url = getAppsScriptUrl_();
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

async function apiPost(payload, options = {}) {
  const url = getAppsScriptUrl_();
  const bodyStr = JSON.stringify(payload);
  const hasLargeAttachment = Boolean(payload && payload.lampiran_base64 && payload.lampiran_base64.length > 30000);
  const useKeepalive = options.keepalive !== undefined ? Boolean(options.keepalive) : !hasLargeAttachment;

  const fetchOpts = {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: bodyStr
  };
  if (useKeepalive && bodyStr.length <= 60000) {
    fetchOpts.keepalive = true;
  }

  const res = await fetch(url.toString(), fetchOpts);
  const data = await parseJsonResponse_(res);
  if (data && data.unauthorized) {
    if (!options.silentAuth) {
      clearAdminSession();
      window.location.href = "login.html?timeout=1";
    }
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
    const d = String(val.getDate()).padStart(2, "0");
    const m = String(val.getMonth() + 1).padStart(2, "0");
    return `${d}-${m}-${val.getFullYear()}`;
  }

  const raw = String(val).trim();
  const isoMatch = raw.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (isoMatch) {
    const d = String(Number(isoMatch[3])).padStart(2, "0");
    const m = String(Number(isoMatch[2])).padStart(2, "0");
    return `${d}-${m}-${isoMatch[1]}`;
  }

  const dmyMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const d = String(Number(dmyMatch[1])).padStart(2, "0");
    const m = String(Number(dmyMatch[2])).padStart(2, "0");
    return `${d}-${m}-${dmyMatch[3]}`;
  }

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
