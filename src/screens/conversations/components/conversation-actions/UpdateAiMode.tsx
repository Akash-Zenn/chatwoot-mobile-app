import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BottomSheetHeader, Icon } from '@/components-next';
import { useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import {
  AI_MODE_ATTRIBUTE_KEY,
  useAiMode,
} from '@/screens/chat-screen/conversation-actions/useAiMode';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectSelectedConversation } from '@/store/conversation/conversationSelectedSlice';
import { TickIcon } from '@/svg-icons/common';
import { useHaptic } from '@/utils';
import { showToast } from '@/utils/toastUtils';

export const UpdateAiMode = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const hapticSelection = useHaptic();
  const { actionsModalSheetRef } = useRefsContext();
  const conversation = useAppSelector(selectSelectedConversation);
  const { modes, currentMode } = useAiMode(conversation);

  const setMode = async (mode: string) => {
    hapticSelection?.();
    actionsModalSheetRef.current?.dismiss();
    if (!conversation || mode === currentMode) return;
    try {
      await dispatch(
        conversationActions.updateCustomAttributes({
          conversationId: conversation.id,
          customAttributes: { [AI_MODE_ATTRIBUTE_KEY]: mode },
        }),
      ).unwrap();
      showToast({ message: i18n.t('CONVERSATION.AI_MODE.SUCCESS', { mode }) });
    } catch {
      showToast({ message: i18n.t('CONVERSATION.AI_MODE.ERROR') });
    }
  };

  return (
    <View>
      <BottomSheetHeader headerText={i18n.t('CONVERSATION.AI_MODE.TITLE')} />
      <Animated.View style={tailwind.style('py-1 pl-3')}>
        {modes.map((mode, index) => (
          <Pressable
            key={mode}
            onPress={() => setMode(mode)}
            accessibilityRole="radio"
            accessibilityState={{ checked: mode === currentMode }}>
            <Animated.View
              style={tailwind.style(
                'ml-3 flex-row justify-between py-[11px] pr-3',
                index === modes.length - 1 ? '' : 'border-b-[1px] border-blackA-A3',
              )}>
              <Animated.Text
                style={tailwind.style(
                  'text-base text-gray-950 font-inter-420-20 leading-[21px] tracking-[0.16px]',
                )}>
                {mode}
              </Animated.Text>
              {mode === currentMode ? <Icon icon={<TickIcon />} size={20} /> : null}
            </Animated.View>
          </Pressable>
        ))}
      </Animated.View>
    </View>
  );
};
