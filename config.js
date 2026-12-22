// Tukar URL ini kepada URL Web App Google Apps Script anda selepas Deploy
window.APP_CONFIG = {
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycby-aZxVAp6RZ42KvfpCB__qED1Xoi4-zzfKtvp3jNEL2xo1lI8inwdzWQWThvgGGYT39A/exec",
  SYSTEM_NAME: "Sistem Permohonan Pergerakan / Pinjaman Aset Alih ICT",
  SESSION_TIMEOUT_MS: 30 * 60 * 1000
};

async function apiGet(params) {
  const url = new URL(window.APP_CONFIG.APPS_SCRIPT_URL);
  Object.keys(params || {}).forEach(k => {
    if (params[k] !== undefined && params[k] !== null) {
      url.searchParams.set(k, params[k]);
    }
  });
  const res = await fetch(url.toString(), { method: "GET" });
  const data = await res.json();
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
  const data = await res.json();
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
  const str = String(val).slice(0, 10);
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return str;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
