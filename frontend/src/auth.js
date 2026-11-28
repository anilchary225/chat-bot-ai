import { fetchWithFallback } from "./apiFailover.js";

// Session token for the signed-in user, attached to every request to the API.
const TOKEN = "zenoxi-token";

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
    const response = !apiBase && !(input instanceof Request)
      ? await fetchWithFallback(original, url, options)
      : await original(input, options);
    if (response.status === 401 && token && !url.pathname.startsWith("/api/auth/")) {
      setToken(null);
      window.dispatchEvent(new Event("zenoxi:signed-out"));
    }
    return response;
  };
}
