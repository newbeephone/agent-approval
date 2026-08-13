import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { ApprovalStore } from "./store.js";

const store = new ApprovalStore();

const server = new McpServer({
  name: "agent-approval",
  version: "0.1.0",
});

server.tool(
  "submit_approval",
  "Submit a plan for human approval. Use before shipping work that a human must sign off on. Returns an approvalId to poll later.",
  {
    title: z.string().describe("Short, human-readable summary of what needs approval"),
    body: z
      .string()
      .describe("Markdown: what changed, why, impact/blast radius, risks. Review the PLAN, not the diff."),
    channel: z.string().optional().describe("Optional target chat channel; defaults to the configured one"),
  },
  async ({ title, body, channel }) => {
    const a = store.create({ title, body, channel });
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            { approvalId: a.id, state: a.state, createdAt: a.createdAt },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.tool(
  "check_status",
  "Check the current state of an approval (pending / approved / rejected).",
  { approvalId: z.string() },
  async ({ approvalId }) => {
    const a = store.get(approvalId);
    if (!a) {
      return { content: [{ type: "text" as const, text: `Unknown approval: ${approvalId}` }], isError: true };
    }
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              approvalId: a.id,
              state: a.state,
              createdAt: a.createdAt,
              decidedAt: a.decidedAt ?? null,
              decision: a.decision ?? null,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.tool(
  "get_feedback",
  "Get all human replies on an approval, including the decision if one was made.",
  { approvalId: z.string() },
  async ({ approvalId }) => {
    const a = store.get(approvalId);
    if (!a) {
      return { content: [{ type: "text" as const, text: `Unknown approval: ${approvalId}` }], isError: true };
    }
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ approvalId: a.id, state: a.state, replies: a.replies }, null, 2),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
