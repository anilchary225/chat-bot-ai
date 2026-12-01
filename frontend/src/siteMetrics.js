import { API } from "./config";

// Visits and public totals use an anonymous request even when an account is signed in.
const publicFetch = window.fetch.bind(window);
const VISIT_KEY = "zenoxi:site-visit";
let pendingVisit;
let visitId;

export function trackSiteVisit() {
  if (pendingVisit) return pendingVisit;
  try { visitId ||= sessionStorage.getItem(VISIT_KEY); } catch { /* use tab memory */ }
  visitId ||= globalThis.crypto?.randomUUID?.();
  if (!visitId) return Promise.resolve();
  try { sessionStorage.setItem(VISIT_KEY, visitId); } catch { /* use tab memory */ }
  pendingVisit = publicFetch(`${API}/api/site-visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visit_id: visitId }),
    keepalive: true,
    signal: AbortSignal.timeout(3000),
  }).then((response) => {
    if (!response.ok) pendingVisit = undefined;
  }).catch(() => {
    pendingVisit = undefined;
  });
  return pendingVisit;
}

export async function readSiteStats(signal) {
  await trackSiteVisit();
  const response = await publicFetch(`${API}/api/site-stats`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Site stats unavailable");
  return response.json();
}
