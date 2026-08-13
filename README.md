# agent-approval

**A human approval gate for AI-generated code.** Connect coding agents (Claude Code, Cursor, Codex) to your team's chat (Slack, Feishu, DingTalk), so non-developers can ship with AI — and developers review the *plan*, not the code.

> Code review is dead. Long live plan review.

## The problem

- PRs used to be capped at 400 lines. Now they're thousands of lines of AI-generated code.
- Nobody reads them. Nobody *can* read them. Reviewers skim with an AI and merge.
- Meanwhile, non-developers (PMs, analysts, ops) are writing code with AI — it works, but the architecture decisions and hidden risks go unchecked.

The old quality gate is gone. **agent-approval replaces it with something a human can actually do: approve the plan, not the diff.**

## What it does

```
┌─ Agent side (submit approval) ────────┐   ┌─ Chat side (approve) ────────────┐
│  Claude Code / Cursor / Codex         │   │  Slack (out of the box)          │
│  writes code → submits a plan+approval│   │  approval card: approve/reject   │
└──────────────┬────────────────────────┘   └──────────────┬───────────────────┘
               │                                          │
               ▼  agent-approval core                     ▼
         plan summary · approval routing · gates · audit trail
               ▲                                          │
               └── approved → agent continues / rejected → agent fixes ─┘
```

- **Agent side** — an [MCP](https://modelcontextprotocol.io) server. Works with any MCP-compatible agent (Claude Code, Cursor, Codex, and more).
- **Chat side** — a bot that renders the approval as a card: what changed, why, what's at risk. Approve / reject with one click (or one message).
- **Core** — platform-agnostic: approval state machine, routing rules, gate checks (sensitive paths, dependency allowlists), and an audit trail your CTO can actually see.

## Design principles

1. **Review the plan, not the code.** No human will read a 5,000-line diff. The approval is built around a concise plan: architecture choice, blast radius, risks.
2. **Embed, don't invent.** No new tool to learn. It lives inside the chat your team already uses and the agents they already run.
3. **AI code is fine.** We don't detect or penalize AI-generated code. We gate who can ship *unreviewed* code, and make the review cheap enough that it actually happens.

## Getting started

> Workspace scaffolded — implementation in progress.

1. **Deploy core** — `docker compose up` (self-hosted; your data never leaves your infrastructure).
2. **Install the Slack bot** — OAuth app manifest, one command.
3. **Install the MCP server** — point your agent at the deployed instance.
4. **Ship.** PM writes code with AI → approval card in Slack → developer approves/rejects → agent continues or fixes.

## Platform support

| Platform | Status |
|---|---|
| **Slack** | ✅ Out of the box |
| **Feishu / DingTalk / Teams** | 🔒 Enterprise custom integration — [contact us](mailto:you@example.com) |

Need a custom approval flow, an agent framework adapter, SSO, or private deployment? [Contact us](mailto:you@example.com) — we provide enterprise integration services.

## License

[MIT](./LICENSE)
