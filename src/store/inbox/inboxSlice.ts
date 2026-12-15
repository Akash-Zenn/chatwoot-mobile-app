import { createSlice, createEntityAdapter } from '@reduxjs/toolkit';
import type { Inbox } from '@/types/Inbox';
import { inboxActions } from './inboxActions';

export const inboxAdapter = createEntityAdapter<Inbox>();

export interface InboxState {
  isLoading: boolean;
  // Inbox id to the id of its Agent Bot, or null for an inbox without one.
  // Absent in a cache persisted before the field was added.
  agentBotIds?: Record<number, number | null>;
}

const initialState = inboxAdapter.getInitialState<InboxState>({
  isLoading: false,
});

const inboxSlice = createSlice({
  name: 'inbox',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(inboxActions.fetchInboxes.pending, state => {
        state.isLoading = true;
      })
      .addCase(inboxActions.fetchInboxes.fulfilled, (state, action) => {
        const { payload: inboxes } = action.payload;
        inboxAdapter.setAll(state, inboxes);
        state.isLoading = false;
      })
      .addCase(inboxActions.fetchInboxes.rejected, (state, { error }) => {
        state.isLoading = false;
      })
      .addCase(inboxActions.fetchAgentBot.fulfilled, (state, { payload }) => {
        state.agentBotIds = { ...state.agentBotIds, [payload.inboxId]: payload.agentBotId };
      });
  },
});

export default inboxSlice.reducer;
