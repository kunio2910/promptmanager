import assert from "node:assert/strict";
import test from "node:test";
import "./prompts.test.mjs";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("serves a Vietnamese Promptspace page before browser storage opens", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html\b[^>]*\blang="vi"/i);
  assert.match(html, /<title>Promptspace[^<]*<\/title>/i);
  assert.match(html, /role="status"/);
  assert.match(html, /Đang mở thư viện/);
});
