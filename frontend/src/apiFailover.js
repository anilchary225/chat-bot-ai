const fallbackStatuses = new Set([502, 503, 504]);
const safeResumeActions = new Set(["analyze", "roles", "tailor", "pdf", "docx"]);

function canRetry(path, method) {
  if (method === "GET" || method === "HEAD") {
    return !/^\/api\/public\/unsubscribe\/?$/.test(path);
  }
  if (method !== "POST") return false;
  return (path.startsWith("/api/resume/") && safeResumeActions.has(path.slice("/api/resume/".length)))
    || /^\/api\/agents\/[^/]+\/profile\/generate$/.test(path);
}

async function withDeadline(fetcher, input, init, milliseconds) {
  const timeout = AbortSignal.timeout(milliseconds);
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetcher(input, { ...init, signal });
}

async function wakeRender(fetcher, signal) {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    try {
      const response = await withDeadline(fetcher, "/render-api/health", { signal, cache: "no-store" }, Math.max(1, Math.min(15_000, deadline - Date.now())));
      if (response.ok && response.headers.get("content-type")?.includes("application/json")) {
        if ((await response.json()).status === "ok") return true;
      } else {
        await response.body?.cancel().catch(() => {});
      }
    } catch {
      signal?.throwIfAborted();
    }
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    signal?.throwIfAborted();
  }
  return false;
}

export async function fetchWithFallback(fetcher, url, init, directFallback) {
  const method = (init.method || "GET").toUpperCase();
  // A generation can finish upstream after the connection is lost. Avoid
  // repeating a billable general-tailor request on the fallback server.
  if (method === "POST" && /^\/api\/resume\/tailor-general\/?$/.test(url.pathname)) {
    return withDeadline(fetcher, url, init, 100_000);
  }
  if (new Headers(init.headers).has("X-API-Key") || !canRetry(url.pathname, method)) return fetcher(url, init);

  const primaryTimeout = url.pathname.endsWith("/profile/generate") || /^\/api\/resume\/tailor/.test(url.pathname)
    ? 100_000 : 20_000;
  let response;
  let failure;
  try {
    response = await withDeadline(fetcher, url, init, primaryTimeout);
    if (!fallbackStatuses.has(response.status)) return response;
  } catch (error) {
    init.signal?.throwIfAborted();
    if (!(error instanceof TypeError) && error.name !== "TimeoutError") throw error;
    failure = error;
  }

  if (await wakeRender(fetcher, init.signal)) {
    await response?.body?.cancel().catch(() => {});
    const fallback = directFallback || new URL(url);
    if (!directFallback) fallback.pathname = "/render-api" + url.pathname.slice(4);
    return withDeadline(fetcher, fallback, init, 110_000);
  }
  if (response) return response;
  throw failure;
}
