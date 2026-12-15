import { apiService } from '@/services/APIService';
import type { AgentBotAPIResponse, InboxAgentBot, InboxResponse } from './inboxTypes';
import { transformInbox } from '@/utils/camelCaseKeys';

export class InboxService {
  static async index(): Promise<InboxResponse> {
    const response = await apiService.get<InboxResponse>('inboxes');
    const inboxes = response.data.payload.map(transformInbox);
    return {
      payload: inboxes,
    };
  }

  static async getAgentBot(inboxId: number): Promise<InboxAgentBot> {
    const response = await apiService.get<AgentBotAPIResponse>(`inboxes/${inboxId}/agent_bot`);
    return { inboxId, agentBotId: response.data.agent_bot?.id ?? null };
  }
}
