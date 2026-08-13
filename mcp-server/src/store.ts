import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import type { Approval, ApprovalInput } from "./types.js";

/**
 * Approval store backed by a single JSON file.
 * v0.1 keeps it dead simple; swap for SQLite when we need concurrency/scale.
 * Data stays on the operator's infrastructure (self-hosted by default).
 */
export class ApprovalStore {
  private readonly file: string;
  private approvals: Approval[] = [];

  constructor(dataDir = process.env.AGENT_APPROVAL_DATA_DIR ?? "data") {
    this.file = join(dataDir, "approvals.json");
    this.load();
  }

  private load(): void {
    if (!existsSync(this.file)) return;
    try {
      this.approvals = JSON.parse(readFileSync(this.file, "utf8")) as Approval[];
    } catch {
      this.approvals = [];
    }
  }

  private persist(): void {
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.approvals, null, 2), "utf8");
  }

  create(input: ApprovalInput): Approval {
    const approval: Approval = {
      id: randomUUID(),
      title: input.title,
      body: input.body,
      channel: input.channel,
      state: "pending",
      createdAt: new Date().toISOString(),
      replies: [],
    };
    this.approvals.push(approval);
    this.persist();
    return approval;
  }

  get(id: string): Approval | undefined {
    return this.approvals.find((a) => a.id === id);
  }

  list(): Approval[] {
    return [...this.approvals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Record a human reply. "approved"/"rejected" (case-insensitive) flip the state. */
  reply(id: string, author: string, text: string): Approval | undefined {
    const a = this.get(id);
    if (!a) return undefined;

    a.replies.push({ author, text, at: new Date().toISOString() });

    // Decision keywords are short, lead-in phrases ("LGTM, ship it",
    // "no, this approach is wrong"). Prefix match so contextual replies
    // still flip the state; anything else is treated as a comment.
    const t = text.trim().toLowerCase();
    if (/^(approved|approve|yes|lgtm|looks good|ship it|ok)/.test(t)) {
      a.state = "approved";
      a.decision = text;
      a.decidedAt = a.replies[a.replies.length - 1].at;
    } else if (/^(rejected|reject|no|nope|wrong|not ok|this is bad)/.test(t)) {
      a.state = "rejected";
      a.decision = text;
      a.decidedAt = a.replies[a.replies.length - 1].at;
    }

    this.persist();
    return a;
  }
}
