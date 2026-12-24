import React, { useEffect, useState } from 'react';
import { Animated, Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components-next';
import { tailwind } from '@/theme';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectBaseUrl } from '@/store/settings/settingsSelectors';
import { serverActions } from '@/store/settings/serverActions';
import {
  CAN_USE_DEV_SERVERS,
  SERVER_PRESETS,
  presetForHost,
  type ServerPresetId,
} from '@/constants/servers';

type Choice = ServerPresetId | 'custom';

/**
 * Picks the Chatwoot server to sign in to: the presets, plus a custom URL in
 * debug builds. Release builds have only Production, so nothing is shown there.
 */
export const ServerPicker = () => {
  const dispatch = useAppDispatch();
  const baseUrl = useAppSelector(selectBaseUrl);
  const activePreset = presetForHost(baseUrl);

  const [choice, setChoice] = useState<Choice>(activePreset?.id ?? 'custom');
  const [customUrl, setCustomUrl] = useState(activePreset ? '' : baseUrl);
  const [isSwitching, setIsSwitching] = useState(false);

  // Follow the saved server, e.g. after a switch made elsewhere.
  useEffect(() => {
    const preset = presetForHost(baseUrl);
    setChoice(preset?.id ?? 'custom');
    if (!preset) setCustomUrl(baseUrl);
  }, [baseUrl]);

  if (!CAN_USE_DEV_SERVERS) {
    return null;
  }

  const switchTo = async (url: string) => {
    setIsSwitching(true);
    try {
      await dispatch(serverActions.switchServer(url)).unwrap();
    } catch {
      // switchServer shows the error; the previous server stays selected.
      const preset = presetForHost(baseUrl);
      setChoice(preset?.id ?? 'custom');
    } finally {
      setIsSwitching(false);
    }
  };

  const onPick = (next: Choice) => {
    if (isSwitching) return;
    setChoice(next);
    const preset = SERVER_PRESETS.find(server => server.id === next);
    if (preset && preset.host !== baseUrl?.toLowerCase()) {
      switchTo(preset.url);
    }
  };

  const choices: { id: Choice; label: string }[] = [
    ...SERVER_PRESETS.map(({ id, label }) => ({ id, label })),
    { id: 'custom', label: 'Custom' },
  ];

  return (
    <View style={tailwind.style('pt-6 pb-4 gap-2')}>
      <Animated.Text style={tailwind.style('font-inter-420-20 text-gray-950')}>
        Server
      </Animated.Text>
      <View
        accessibilityRole="radiogroup"
        style={tailwind.style('flex-row p-0.5 rounded-xl bg-blackA-A4')}>
        {choices.map(({ id, label }) => {
          const isSelected = choice === id;
          return (
            <Pressable
              key={id}
              testID={`server-picker-${id}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled: isSwitching }}
              disabled={isSwitching}
              onPress={() => onPick(id)}
              style={tailwind.style(
                'flex-1 items-center py-2 rounded-[10px]',
                isSelected ? 'bg-white' : '',
              )}>
              <Animated.Text
                style={tailwind.style(
                  'text-sm',
                  isSelected ? 'font-inter-medium-24 text-gray-950' : 'text-gray-900',
                )}>
                {label}
              </Animated.Text>
            </Pressable>
          );
        })}
      </View>

      {choice === 'custom' && (
        <View style={tailwind.style('pt-2 gap-3')}>
          <TextInput
            testID="server-picker-custom-url"
            style={tailwind.style(
              'text-base font-inter-normal-20 tracking-[0.24px] leading-[20px] android:leading-[18px]',
              'py-2 px-3 rounded-xl text-gray-950 bg-blackA-A4 h-10',
            )}
            value={customUrl}
            onChangeText={setCustomUrl}
            placeholder="chat.example.com or localhost:3000"
            placeholderTextColor={tailwind.color('text-gray-700')}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isSwitching}
            onSubmitEditing={() => customUrl.trim() && switchTo(customUrl)}
          />
          <Button
            variant="secondary"
            text="Connect"
            isLoading={isSwitching}
            disabled={isSwitching || !customUrl.trim()}
            handlePress={() => switchTo(customUrl)}
          />
        </View>
      )}
    </View>
  );
};
