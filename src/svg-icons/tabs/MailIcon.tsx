import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { TabIconProps, tabIconCanvas } from './frame';

// A 24px envelope centred on the tab canvas like the other tab icons.
const FLAP =
  'M2.5 7.5L10.6 12.9C11.4 13.4 11.8 13.7 12.3 13.8C12.6 13.9 13 13.9 13.3 13.8C13.8 13.7 14.2 13.4 15 12.9L23 7.5';

export const MailIconOutline = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  const color = tailwind.color('text-gray-950');
  return (
    <Svg {...tabIconCanvas(compact, 48)} fill="none">
      <G transform="translate(11.25 2)">
        <Rect x="1.75" y="4" width="22" height="16" rx="3.5" stroke={color} strokeWidth="1.5" />
        <Path
          d={FLAP}
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
};

export const MailIconFilled = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  return (
    <Svg {...tabIconCanvas(compact, 48)} fill="none">
      <G transform="translate(11.25 2)">
        <Rect
          x="1"
          y="3.25"
          width="23.5"
          height="17.5"
          rx="4"
          fill={tailwind.color('text-gray-950')}
        />
        <Path
          d={FLAP}
          stroke={tailwind.color('bg-white')}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
};
