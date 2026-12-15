import { apiService } from '@/services/APIService';
import type { RootState } from '@/store';
import { inboxActions } from '../inboxActions';
import { selectInboxHasAgentBot } from '../inboxSelectors';
import { InboxService } from '../inboxService';
import reducer from '../inboxSlice';

jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/services/APIService', () => ({ apiService: { get: jest.fn() } }));

const stateWith = (agentBotId: number | null) =>
  ({
    inboxes: reducer(
      undefined,
      inboxActions.fetchAgentBot.fulfilled({ inboxId: 2, agentBotId }, '', 2),
    ),
  }) as unknown as RootState;

describe('inbox agent bot', () => {
  it('reads the bot id, and null for an inbox without a bot', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { agent_bot: { id: 7 } } });
    expect(await InboxService.getAgentBot(2)).toEqual({ inboxId: 2, agentBotId: 7 });
    expect(apiService.get).toHaveBeenCalledWith('inboxes/2/agent_bot');

    (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { agent_bot: {} } });
    expect(await InboxService.getAgentBot(3)).toEqual({ inboxId: 3, agentBotId: null });
  });

  it('knows which inboxes have a bot', () => {
    expect(selectInboxHasAgentBot(stateWith(7), 2)).toBe(true);
    expect(selectInboxHasAgentBot(stateWith(null), 2)).toBe(false);
    expect(selectInboxHasAgentBot(stateWith(7), 3)).toBe(false);
  });

  it('handles a cached state from before bots were stored', () => {
    const state = { inboxes: { ids: [], entities: {}, isLoading: false } } as unknown as RootState;
    expect(selectInboxHasAgentBot(state, 2)).toBe(false);
  });
});
