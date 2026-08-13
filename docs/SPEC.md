# agent-approval — Design Spec (v0.1)

> Design reference distilled from production experience running human-in-the-loop
> approval gates for AI coding agents. All implementation is original; nothing here
> is derived from any closed-source codebase.

## 1. Goal

A **generic human-approval pipe** between AI coding agents and team chat:

- An agent (Claude Code, Cursor, Codex, …) finishes a piece of work and wants to
  ship it, but a human must approve the **plan** first.
- The approval is rendered in the chat the team already lives in (Slack first).
- The human replies (approve / reject / comment). The agent picks up the result
  and continues accordingly.

Non-goals for v0.1: multi-tenant SaaS, billing, web console, Feishu/DingTalk/Teams
beyond an adapter seam.

## 2. Core loop

```
agent ──submit_approval(title, body)──▶ approval created (state: pending)
                                             │
                             ──render──▶ IM bot posts card to channel
                                             │
                             ◀─reply──── human (approve | reject | comment)
                                             │
             ──state updated: approved|rejected│
agent ◀─get_feedback(approvalId)──────────────┘
```

## 3. Components

| Component | Responsibility | Tech |
|---|---|---|
| `core` | Approval model, state machine, store | TypeScript, JSON-file store (SQLite later) |
| `mcp-server` | Agent-facing MCP server (stdio) | `@modelcontextprotocol/sdk` |
| `im-bot` | Chat-facing bot; renders cards, captures replies | Slack Socket Mode (v0.1) |

## 4. State machine

```
pending ──approve──▶ approved
pending ──reject──▶ rejected
pending ──comment──▶ pending (feedback recorded, still pending)
```

Any terminal state (`approved` | `rejected`) can be reopened by re-submission.

## 5. MCP tools (agent side)

| Tool | Params | Returns |
|---|---|---|
| `submit_approval` | `title`, `body` (markdown), `channel?` | `{ approvalId, state: "pending", url? }` |
| `check_status` | `approvalId` | `{ state, createdAt, decidedAt?, decision? }` |
| `get_feedback` | `approvalId` | `{ state, replies: [{ author, text, at }] }` |

## 6. IM bot behavior (Slack, v0.1)

- Listens via Socket Mode (no public endpoint needed).
- On `submit_approval`: posts a card → title + body + `:white_check_mark: Approve` /
  `:x: Reject` reactions (or buttons).
- On reaction/message reply: updates the approval state, records the reply text.
- Replies are matched to approvals by id embedded in the card.

## 7. Storage

- v0.1: JSON file per data dir (`data/approvals.json`), atomic write.
- Each record: `{ id, title, body, channel, state, createdAt, decidedAt, decision, replies[] }`.
- Data stays on the operator's infrastructure (self-hosted by default).

## 8. Platform adapter seam

`im-bot` exposes a narrow interface so Feishu / DingTalk / Teams can be added
without touching `core`:

```ts
interface ChatAdapter {
  postApproval(a: Approval): Promise<{ messageRef: string }>;
  onReply(cb: (a: ApprovalId, text: string, author: string) => void): void;
}
```

## 9. Design principles

1. **Review the plan, not the code.** The approval body is the *why* and *impact*,
   not a diff dump.
2. **Embed, don't invent.** No new tool for the human; the card lives in their chat.
3. **AI code is fine.** No AI-detection. The gate exists to make unreviewed changes
   impossible and reviewed changes cheap.
4. **Self-host first.** Approval/audit data never leaves the operator's infra.
