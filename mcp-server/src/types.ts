export type ApprovalState = "pending" | "approved" | "rejected";

export interface ApprovalReply {
  author: string;
  text: string;
  at: string; // ISO timestamp
}

export interface Approval {
  id: string;
  title: string;
  body: string;
  channel?: string;
  state: ApprovalState;
  createdAt: string;
  decidedAt?: string;
  decision?: string;
  replies: ApprovalReply[];
}

export type ApprovalInput = Pick<Approval, "title" | "body" | "channel">;
