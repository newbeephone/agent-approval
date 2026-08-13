// Smoke test: core store logic (state machine) — run with tsx from mcp-server/
import { ApprovalStore } from "../src/store.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "aa-test-"));
const store = new ApprovalStore(dir);

const a = store.create({ title: "Add invitation API", body: "Plan: new endpoints...", channel: "#dev" });
console.assert(a.state === "pending", "fresh approval is pending");

const rejected = store.reply(a.id, "alice", "no, this approach is wrong");
console.assert(rejected?.state === "rejected", "reply 'no' rejects");
console.assert(rejected?.replies.length === 1, "reply recorded");

const b = store.create({ title: "Second", body: "Plan 2" });
store.reply(b.id, "bob", "LGTM, ship it");
console.assert(store.get(b.id)?.state === "approved", "lgtm approves");

const c = store.create({ title: "Third", body: "Plan 3" });
store.reply(c.id, "carol", "can you add a test for the edge case?");
console.assert(store.get(c.id)?.state === "pending", "comment keeps pending");
console.assert(store.get(c.id)?.replies[0].text.includes("test"), "comment text stored");

console.log("STORE OK:", store.list().length, "approvals, states:",
  store.list().map((x) => x.state).join(","));

rmSync(dir, { recursive: true, force: true });
