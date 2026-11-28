import React from 'react';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

type Props = { size?: number };

export default function KharchaLogo({ size = 32 }: Props) {
    return (
        <Svg width={size} height={size} viewBox="0 0 512 512">
            <Rect width={512} height={512} rx={112} fill={colors.accentStrong} />
            <G
                transform="translate(0,-20)"
                fill="none"
                strokeWidth={34}
                strokeLinecap="round"
                strokeLinejoin="round">
                <Path d="M160 150 H352" stroke={colors.textPrimary} />
                <Path d="M160 222 H352" stroke={colors.accent} />
                <Path
                    d="M190 150 H250 C310 150 336 186 336 222 C336 258 310 294 250 294 H190 L330 410"
                    stroke={colors.textPrimary}
                />
            </G>
        </Svg>
    );
}