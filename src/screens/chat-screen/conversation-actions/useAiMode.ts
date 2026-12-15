import { useEffect } from 'react';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { getConversationCustomAttributes } from '@/store/custom-attribute/customAttributeSlice';
import { inboxActions } from '@/store/inbox/inboxActions';
import { selectInboxHasAgentBot } from '@/store/inbox/inboxSelectors';
import type { Conversation } from '@/types';
import { toCustomAttributeKey } from '@/utils/camelCaseKeys';

// The list conversation attribute the inbox's Agent Bot reads to decide how it takes part.
export const AI_MODE_ATTRIBUTE_KEY = 'ai_mode';

/**
 * How the inbox's Agent Bot takes part in a conversation. Available only when the
 * inbox has an Agent Bot and the account defines the `ai_mode` attribute.
 */
export const useAiMode = (conversation?: Conversation | null) => {
  const dispatch = useAppDispatch();
  const inboxId = conversation?.inboxId;
  const hasAgentBot = useAppSelector(state => selectInboxHasAgentBot(state, inboxId));
  const attributes = useAppSelector(getConversationCustomAttributes);

  useEffect(() => {
    if (inboxId) {
      dispatch(inboxActions.fetchAgentBot(inboxId));
    }
  }, [dispatch, inboxId]);

  const modes =
    attributes.find(attribute => attribute.attributeKey === AI_MODE_ATTRIBUTE_KEY)
      ?.attributeValues ?? [];

  return {
    modes,
    currentMode: conversation?.customAttributes?.[toCustomAttributeKey(AI_MODE_ATTRIBUTE_KEY)],
    isAvailable: hasAgentBot && modes.length > 0,
  };
};
