import { fetchWithFallback } from "./apiFailover.js";

// Session token for the signed-in user, attached to every request to the API.
const TOKEN = "zenoxi-token";
const DIRECT_UPLOAD_PATH = /^\/api\/(?:chats\/[0-9a-f]{24}\/documents|agents\/[0-9a-f]{24}\/sources\/file|resume\/(?:analyze|roles|tailor-general|builder\/import))\/?$/;
const DIRECT_UPLOAD_THRESHOLD = 4 * 1024 * 1024;
const ec2UploadOrigin = import.meta.env.VITE_EC2_UPLOAD_ORIGIN;
const renderUploadOrigin = import.meta.env.VITE_RENDER_UPLOAD_ORIGIN || "https://chat-bot-ai-ouc2.onrender.com";

export function getToken() {
  try { return localStorage.getItem(TOKEN); } catch { return null; }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN, token);
    else localStorage.removeItem(TOKEN);
  } catch { /* storage blocked: session lasts for this tab only */ }
}

let installed = false;

/**
 * Wrap window.fetch so every call to our API carries the bearer token, and a
 * 401 (expired session) signs the user out everywhere in the app.
 */
export function installAuthFetch(apiBase) {
  if (installed) return;
  installed = true;
  // Legacy keys have no owner. Never import them into the next signed-in account.
  for (const scope of ["chat", "agents", "resume"]) {
    try { localStorage.removeItem("zenoxi_api_cfg_" + scope); } catch { /* Storage disabled */ }
  }
  const original = window.fetch.bind(window);
  const apiOrigin = new URL(apiBase || window.location.origin).origin;
  window.fetch = async (input, init = {}) => {
    const url = new URL(input instanceof Request ? input.url : input, window.location.origin);
    if (url.origin !== apiOrigin || !url.pathname.startsWith("/api/")) return original(input, init);
    const token = getToken();
    const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined));
    if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
    const options = { ...init, headers };
    // Existing API calls pass URL strings. Preserve native Request semantics for other callers.
    let response;
    if (!apiBase && !(input instanceof Request)) {
      const file = init.body instanceof FormData ? init.body.get("file") : null;
      if (ec2UploadOrigin && (init.method || "GET").toUpperCase() === "POST"
          && DIRECT_UPLOAD_PATH.test(url.pathname) && file?.size >= DIRECT_UPLOAD_THRESHOLD) {
        const path = url.pathname + url.search;
        response = await fetchWithFallback(
          original, new URL(path, ec2UploadOrigin), options, new URL(path, renderUploadOrigin),
        );
      } else {
        response = await fetchWithFallback(original, url, options);
      }
    } else {
      response = await original(input, options);
    }
    if (response.status === 401 && token && !url.pathname.startsWith("/api/auth/")) {
      setToken(null);
      window.dispatchEvent(new Event("zenoxi:signed-out"));
    }
    return response;
  };
}
