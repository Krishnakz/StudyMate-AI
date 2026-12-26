import { randomUUID } from "node:crypto";

// Ephemeral bearer-token store: only the client that receives an upload token
// can ask about that document. Entries are bounded, expiring, and deletable.
export function createDocumentStore({ ttlMs = 30 * 60 * 1000, maxEntries = 20, maxChars = 300000, now = Date.now } = {}) {
  const entries = new Map();
  function prune() {
    for (const [id, doc] of entries) if (doc.expiresAt <= now()) entries.delete(id);
  }
  return {
    put(name, text) {
      prune();
      if (typeof text !== "string" || !text.trim()) throw new Error("Document has no readable text.");
      if (text.length > maxChars) throw new Error("Document text exceeds the processing limit.");
      while (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
      const id = randomUUID();
      entries.set(id, { name: String(name), text, expiresAt: now() + ttlMs });
      return id;
    },
    get(id) {
      prune();
      return typeof id === "string" ? entries.get(id) : undefined;
    },
    remove(id) { return entries.delete(id); }
  };
}
