import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { Icon } from '@/components-next';
import { BotIcon, CaretRight } from '@/svg-icons';
import i18n from '@/i18n';

type AiModePanelProps = {
  mode?: string;
  onPress: () => void;
};

const AiModePanel = ({ mode, onPress }: AiModePanelProps) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={i18n.t('CONVERSATION.AI_MODE.TITLE')}
      accessibilityValue={{ text: mode }}
      style={({ pressed }) => [tailwind.style(pressed ? 'bg-gray-100' : '', 'rounded-b-[13px]')]}>
      <Animated.View style={tailwind.style('flex-row items-center justify-between pl-3')}>
        <Icon icon={<BotIcon stroke={tailwind.color('text-gray-900')} />} size={24} />
        <Animated.View
          style={tailwind.style(
            'flex-1 flex-row items-center justify-between py-[11px] ml-[10px] border-t-[1px] border-t-blackA-A3',
          )}>
          <Animated.Text
            numberOfLines={1}
            style={tailwind.style(
              'flex-shrink text-base font-inter-420-20 leading-[22.4px] tracking-[0.16px] text-gray-950',
            )}>
            {mode
              ? i18n.t('CONVERSATION.ACTIONS.AI_MODE.CURRENT', { mode })
              : i18n.t('CONVERSATION.ACTIONS.AI_MODE.EMPTY')}
          </Animated.Text>
          <Animated.View style={tailwind.style('flex-row items-center pr-3')}>
            <Animated.Text
              style={tailwind.style(
                'text-base font-inter-normal-20 leading-[22px] tracking-[0.16px] text-gray-900',
              )}>
              {i18n.t('CONVERSATION.ACTIONS.AI_MODE.EDIT')}
            </Animated.Text>
            <Icon icon={<CaretRight />} size={20} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

export default AiModePanel;
