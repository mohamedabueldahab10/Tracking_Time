import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../../theme/theme';
import type { Segment } from './math';

const SIZE = 292;
const WIDTH = 18;
const CENTER = SIZE / 2;
const RADIUS = CENTER - WIDTH / 2 - 6;

const point = (share: number, radius: number) => {
  const angle = share * 2 * Math.PI - Math.PI / 2;
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
};

function arc(from: number, to: number): string {
  // A full circle has no direction, so it stops just before the start.
  const last = Math.min(to, from + 0.9999);
  const a = point(from, RADIUS);
  const b = point(last, RADIUS);
  return `M${a.x} ${a.y}A${RADIUS} ${RADIUS} 0 ${last - from > 0.5 ? 1 : 0} 1 ${b.x} ${b.y}`;
}

type Props = {
  segments: Segment[];
  /** Where the planned shift ended, when the work went on after it. */
  plannedEnd: number | null;
  label: string;
  children: ReactNode;
};

/** The shift as a circle: work in teal, breaks in amber, the rest still to come. */
export function Dial({ segments, plannedEnd, label, children }: Props) {
  const { colors } = useTheme();
  const mark = plannedEnd === null ? null : [RADIUS - 15, RADIUS + 15].map((r) => point(plannedEnd, r));

  return (
    <View accessible accessibilityLabel={label} style={styles.dial}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          stroke={colors.sunken}
          strokeWidth={WIDTH}
          fill="none"
        />
        {segments.map(({ kind, from, to }) => (
          <Path
            key={`${kind}${from}`}
            d={arc(from, to)}
            stroke={kind === 'work' ? colors.work : colors.pause}
            strokeWidth={WIDTH}
            fill="none"
          />
        ))}
        {mark?.[0] && mark[1] && (
          <Line
            x1={mark[0].x}
            y1={mark[0].y}
            x2={mark[1].x}
            y2={mark[1].y}
            stroke={colors.text}
            strokeWidth={3}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  dial: {
    width: SIZE,
    height: SIZE,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
