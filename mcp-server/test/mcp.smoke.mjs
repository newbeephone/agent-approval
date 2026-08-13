// MCP protocol smoke test: spawns the built server and talks JSON-RPC over stdio.
// Run with: node test/mcp.smoke.mjs  (after npm run build)
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dataDir = mkdtempSync(join(tmpdir(), "aa-mcp-"));
const child = spawn("node", ["dist/index.js"], {
  cwd: new URL("..", import.meta.url).pathname,
  env: { ...process.env, AGENT_APPROVAL_DATA_DIR: dataDir },
  stdio: ["pipe", "pipe", "inherit"],
});

const pending = new Map();
let buf = "";
child.stdout.on("data", (d) => {
  buf += d.toString();
  let idx;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  }
});

function rpc(id, method, params) {
  return new Promise((resolve, reject) => {
    pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    setTimeout(() => reject(new Error(`timeout on ${method}`)), 5000);
  });
}

const init = await rpc(1, "initialize", {
  protocolVersion: "2024-11-05",
  capabilities: {},
  clientInfo: { name: "smoke", version: "0.0.1" },
});
console.assert(init.result.serverInfo.name === "agent-approval", "server identifies as agent-approval");
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

const tools = await rpc(2, "tools/list", {});
const names = tools.result.tools.map((t) => t.name);
console.assert(names.includes("submit_approval"), "has submit_approval");
console.assert(names.includes("check_status"), "has check_status");
console.assert(names.includes("get_feedback"), "has get_feedback");

const sub = await rpc(3, "tools/call", {
  name: "submit_approval",
  arguments: { title: "Add invite API", body: "Plan: endpoints + permission gate", channel: "#dev" },
});
const approvalId = JSON.parse(sub.result.content[0].text).approvalId;
console.assert(approvalId, "submit returns approvalId");

const status = await rpc(4, "tools/call", { name: "check_status", arguments: { approvalId } });
const statusData = JSON.parse(status.result.content[0].text);
console.assert(statusData.state === "pending", "fresh approval pending");

console.log("MCP OK: tools =", names.join(","), "| approval", statusData.state);
child.kill();
