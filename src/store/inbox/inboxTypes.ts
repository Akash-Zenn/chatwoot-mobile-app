import type { Inbox } from '@/types/Inbox';

export interface InboxResponse {
  payload: Inbox[];
}

export interface AgentBotAPIResponse {
  agent_bot: { id?: number } | null;
}

export interface InboxAgentBot {
  inboxId: number;
  agentBotId: number | null;
}
