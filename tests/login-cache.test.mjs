import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
async function request(path, options = {}) {
  const origin = "https://example.test";
  const listeners = {};
  const cached = [];
  let response;
  vm.runInNewContext(source, {
    URL,
    self: { location: { origin }, addEventListener: (key, cb) => { listeners[key] = cb; } },
    fetch: async () => ({ ok: true, headers: new Headers(options.headers), redirected: options.redirected, clone() { return {}; } }),
    caches: { open: async () => ({ put(req) { cached.push(req.url); } }) },
  });
  listeners.fetch({ request: { url: origin + path, method: "GET" }, respondWith(r) { response = r; } });
  assert.equal((await response).ok, true);
  return cached.length;
}

test("login, logout and authorization responses stay out of the application cache", async () => {
  assert.equal(await request("/login/portal?flow=start"), 0);
  assert.equal(await request("/logout?rd=/"), 0);
  assert.equal(await request("/private", { headers: { "Cache-Control": "private, no-store" } }), 0);
  assert.equal(await request("/", { redirected: true }), 0);
  assert.equal(await request("/styles.css"), 1);
});
