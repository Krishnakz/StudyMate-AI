import { test } from "node:test";
import assert from "node:assert/strict";
import { createDocumentStore } from "./document-store.mjs";

test("separate uploads return different tokens and isolated text", () => {
  const store = createDocumentStore();
  const a = store.put("example A", "Synthetic A");
  const b = store.put("example B", "Synthetic B");
  assert.notEqual(a,b);
  assert.equal(store.get(a).text, "Synthetic A");
  assert.equal(store.get(b).text, "Synthetic B");
  assert.equal(store.get("incorrect-token"), undefined);
});
test("expiry", () => {
  let time = 0;
  const store = createDocumentStore({ ttlMs: 100, now: () => time });
  const id = store.put("example", "Synthetic text");
  time = 100;
  assert.equal(store.get(id), undefined);
});
test("manual removal", () => {
  const store = createDocumentStore();
  const id = store.put("example", "Synthetic text");
  assert.equal(store.remove(id), true);
  assert.equal(store.get(id), undefined);
});
test("bounded storage", () => {
  const store = createDocumentStore({ maxEntries: 1, maxChars: 20 });
  const first = store.put("a", "Example A");
  const next = store.put("b", "Example B");
  assert.equal(store.get(first), undefined);
  assert.equal(store.get(next).text, "Example B");
  assert.throws(() => store.put("empty", " "), /no readable/);
  assert.throws(() => store.put("large", "a".repeat(21)), /limit/);
});
