import test from "node:test";
import assert from "node:assert/strict";
import { fetchWithFallback } from "../src/apiFailover.js";

const url = new URL("https://example.test/api/resume/tailor-general");
const init = { method: "POST", body: new FormData() };

test("general tailoring does not repeat a generation after a 504", async () => {
  const calls = [];
  const response = await fetchWithFallback(async (input, options) => {
    calls.push(input);
    assert.ok(options.signal instanceof AbortSignal);
    return new Response("slow", { status: 504 });
  }, url, init);
  assert.equal(response.status, 504);
  assert.equal(calls.length, 1);
});

test("general tailoring does not replay an interrupted request", async () => {
  let calls = 0;
  await assert.rejects(fetchWithFallback(async () => {
    calls++;
    throw new DOMException("Aborted", "AbortError");
  }, url, init), { name: "AbortError" });
  assert.equal(calls, 1);
});
