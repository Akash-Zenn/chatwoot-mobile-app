import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { IconProps } from '../../types';

export const BotIcon = ({ stroke = '#858585', strokeWidth = 1.5 }: IconProps): JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Rect x="4" y="8" width="16" height="12" rx="2.5" stroke={stroke} strokeWidth={strokeWidth} />
    <Path
      d="M12 8V4H8.5M2 14H4M20 14H22M9 13V15M15 13V15"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
