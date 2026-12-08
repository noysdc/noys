import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Cloudflare Worker outbound fetches use supported redirect modes", async () => {
  for (const path of ["../worker.js", "../distribution.js"]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /redirect\s*:\s*["']error["']/,
      path + " must not use the unsupported redirect:error mode");
  }
});

test("Telegram forecast and distribution catalogue keep redirects disabled", async () => {
  for (const path of ["../worker.js", "../distribution.js"]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(source, /redirect\s*:\s*["']manual["']/,
      path + " must use manual redirects for fixed NOYS origin requests");
  }
});
