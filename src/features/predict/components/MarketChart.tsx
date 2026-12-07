import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

type MarketChartProps = {
  data: number[];
  color?: string;
  height?: number;
  lowLabel: string;
  highLabel: string;
};

export function MarketChart({
  data,
  color = palette.primary,
  height = 166,
  lowLabel,
  highLabel,
}: MarketChartProps) {
  const gradientId = `market-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const width = 340;
  const chartHeight = 136;
  const top = 14;
  const bottom = 8;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((value, index) => ({
    x: (index / (data.length - 1)) * width,
    y: top + (1 - (value - min) / range) * (chartHeight - top - bottom),
  }));

  let line = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    line += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }

  const area = `${line} L ${width} ${chartHeight} L 0 ${chartHeight} Z`;
  const last = points[points.length - 1];

  return (
    <View style={styles.wrap}>
      <View style={styles.axisTop}>
        <AppText style={styles.axisLabel}>{highLabel}</AppText>
        <AppText style={[styles.liveLabel, { color }]}>PROBABILITY</AppText>
      </View>

      <View style={{ height }}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${chartHeight}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.26" />
              <Stop offset="0.75" stopColor={color} stopOpacity="0.02" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {[0.22, 0.5, 0.78].map((ratio) => (
            <Line
              key={ratio}
              x1="0"
              x2={width}
              y1={chartHeight * ratio}
              y2={chartHeight * ratio}
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          ))}

          <Path d={area} fill={`url(#${gradientId})`} />
          <Path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <Circle cx={last.x} cy={last.y} r="4.5" fill={color} />
          <Circle cx={last.x} cy={last.y} r="9" fill={color} opacity="0.16" />
        </Svg>
      </View>

      <View style={styles.axisBottom}>
        <AppText style={styles.axisLabel}>{lowLabel}</AppText>
        <View style={styles.times}>
          <AppText style={styles.timeLabel}>09:00</AppText>
          <AppText style={styles.timeLabel}>13:00</AppText>
          <AppText style={styles.timeLabel}>17:00</AppText>
          <AppText style={styles.timeLabel}>Now</AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
  },
  axisTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  axisBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
    marginTop: 2,
  },
  axisLabel: {
    fontFamily: Fonts.displayMedium,
    fontSize: 10,
    lineHeight: 13,
    color: palette.textTertiary,
  },
  liveLabel: {
    fontFamily: Fonts.bold,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0.8,
  },
  times: {
    flexDirection: 'row',
    gap: 13,
  },
  timeLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 8,
    lineHeight: 11,
    color: palette.textFaint,
  },
});
