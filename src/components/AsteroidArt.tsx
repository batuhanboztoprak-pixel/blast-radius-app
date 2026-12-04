import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { View } from 'react-native';

import type { Composition } from '../physics/impact';
import { CompositionIcon } from './CompositionIcon';

/** A fixed scatter of stars (fractions of the width and height), so the art never changes between renders. */
const STARS: [number, number, number][] = [
  [0.08, 0.14, 1.2], [0.19, 0.42, 0.8], [0.27, 0.1, 1], [0.36, 0.3, 0.7], [0.44, 0.08, 1.1],
  [0.58, 0.2, 0.8], [0.66, 0.06, 1.3], [0.74, 0.34, 0.7], [0.83, 0.12, 1], [0.92, 0.28, 0.9],
  [0.12, 0.62, 0.7], [0.5, 0.55, 0.6], [0.88, 0.6, 0.8],
];

/** Glow colour behind each material, so the three read as different cards at a glance. */
const GLOW: Record<Composition, string> = { rock: '#FF8A4A', iron: '#8FB4FF', comet: '#6FE3FF' };

/**
 * The picture window of the share card: the impactor drawn large over a night
 * sky and the curve of the Earth. Original art, drawn from the same pieces as the
 * material icons.
 */
export function AsteroidArt({ kind, width, height, accent }: { kind: Composition; width: number; height: number; accent: string }) {
  const body = Math.round(height * 0.78);
  const glow = GLOW[kind];
  return (
    <View style={{ width, height, borderRadius: 14, overflow: 'hidden' }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#05031F" />
            <Stop offset="1" stopColor="#1B1450" />
          </LinearGradient>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={glow} stopOpacity="0.55" />
            <Stop offset="1" stopColor={glow} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#sky)" />
        {STARS.map(([x, y, r], i) => (
          <Circle key={i} cx={x * width} cy={y * height} r={r} fill="#FFFFFF" opacity={0.75} />
        ))}
        <Circle cx={width / 2} cy={height * 0.5} r={body * 0.85} fill="url(#halo)" />
        {/* The curve of the Earth along the bottom, lit along its edge in the card's colour. */}
        <Path
          d={`M ${-width * 0.2} ${height + 8} Q ${width / 2} ${height * 0.68} ${width * 1.2} ${height + 8} Z`}
          fill="#0B0838"
        />
        <Path
          d={`M ${-width * 0.2} ${height + 8} Q ${width / 2} ${height * 0.68} ${width * 1.2} ${height + 8}`}
          fill="none"
          stroke={accent}
          strokeWidth={2}
          opacity={0.9}
        />
      </Svg>
      <View style={{ position: 'absolute', left: (width - body) / 2, top: (height - body) / 2 - height * 0.04 }}>
        <CompositionIcon kind={kind} size={body} />
      </View>
    </View>
  );
}
