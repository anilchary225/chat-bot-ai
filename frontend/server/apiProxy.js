import { createHmac } from "node:crypto";
import { isIP } from "node:net";

const defaultRenderOrigin = "https://chat-bot-ai-ouc2.onrender.com";
const forwardedHeaders = [
  "accept", "authorization", "content-type", "origin",
  "x-api-key", "x-provider", "x-model", "x-base-url",
  "x-chat-key", "x-chat-keys", "access-control-request-method",
  "access-control-request-headers", "if-none-match", "if-modified-since",
];
const responseHeaders = [
  "content-type", "content-disposition", "retry-after", "www-authenticate",
  "access-control-allow-origin", "access-control-allow-methods",
  "access-control-allow-headers", "access-control-allow-credentials",
  "access-control-max-age", "access-control-expose-headers", "vary", "etag", "x-resume-pages",
];

function failure(status, detail) {
  return Response.json({ detail }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function proxyApi(request, target) {
  const renderOrigin = process.env.RENDER_API_ORIGIN || defaultRenderOrigin;
  const origin = target === "primary" ? process.env.EC2_API_ORIGIN || renderOrigin : renderOrigin;
  const secret = process.env.API_PROXY_SECRET;
  if (!secret || !origin.startsWith("https://")) return failure(503, "API proxy is not configured.");

  const url = new URL(request.url);
  const paths = url.searchParams.getAll("__zenoxi_api_path");
  const path = paths[0];
  if (paths.length !== 1 || !/^[\w.-]+(?:\/[\w.-]+)*\/?$/.test(path)
      || path.split("/").some((segment) => segment === "." || segment === "..")) {
    return failure(400, "Invalid API path.");
  }
  const upstream = new URL("/api/" + path, origin);
  url.searchParams.delete("__zenoxi_api_path");
  upstream.search = url.searchParams.toString();

  const ip = request.headers.get("x-forwarded-for")?.trim() ?? "";
  if (!isIP(ip)) return failure(503, "Client network identity unavailable.");
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = [timestamp, ip, request.method, upstream.pathname].join("\n");
  const headers = new Headers();
  for (const name of forwardedHeaders) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  // Browsers omit Origin on same-origin GETs. The public Zenoxi assistant uses
  // Origin as its site allowlist check, so preserve external origins and fill
  // the same-origin case from the Vercel request URL.
  if (!headers.has("origin")) headers.set("origin", url.origin);
  headers.set("x-zenoxi-client-ip", ip);
  headers.set("x-zenoxi-proxy-time", timestamp);
  headers.set("x-zenoxi-proxy-signature", createHmac("sha256", secret).update(signed).digest("hex"));

  const timeout = AbortSignal.timeout(115_000);
  const signal = AbortSignal.any([timeout, request.signal]);
  const options = { method: request.method, headers, signal, redirect: "manual" };
  if (request.body && request.method !== "GET" && request.method !== "HEAD") {
    options.body = request.body;
    options.duplex = "half";
  }

  try {
    const response = await fetch(upstream, options);
    if (response.status >= 300 && response.status < 400 && response.status !== 304) {
      await response.body?.cancel().catch(() => {});
      return failure(502, "Unexpected API upstream redirect.");
    }
    const resultHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const name of responseHeaders) {
      const value = response.headers.get(name);
      if (value !== null) resultHeaders.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: resultHeaders });
  } catch {
    return failure(timeout.aborted ? 504 : 502, "API upstream is unavailable.");
  }
}
