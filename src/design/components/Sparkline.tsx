import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

type SparklineProps = {
  data: number[];
  color?: string;
  height?: number;
  strokeWidth?: number;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Sparkline({
  data,
  color = '#0052FF',
  height = 54,
  strokeWidth = 2,
  fill = true,
  style,
}: SparklineProps) {
  const gradientId = `spark-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const width = 300;
  const chartHeight = 100;
  const padding = 5;

  if (data.length < 2) {
    return <View style={[{ height }, style]} />;
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((value, index) => ({
    x: (index / (data.length - 1)) * width,
    y: padding + (1 - (value - min) / range) * (chartHeight - padding * 2),
  }));

  let line = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    line += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }

  const area = `${line} L ${width} ${chartHeight} L 0 ${chartHeight} Z`;

  return (
    <View style={[{ height }, style]}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${chartHeight}`}
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.28" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {fill ? (
          <Path d={area} fill={`url(#${gradientId})`} stroke="none" />
        ) : null}
        <Path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
                                      vectorEffect="non-scaling-stroke"
        />
      </Svg>
    </View>
  );
}

export const sparklineStyles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
});
