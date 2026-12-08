import { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

export type OutcomeSeries = {
  id: string;
  label: string;
  color: string;
  currentPercent: number;
  points: number[];
};

type MultiOutcomeChartProps = {
  series: OutcomeSeries[];
  xLabels: string[];
  height?: number;
};

const Y_AXIS_WIDTH = 40;
const TOP_PAD = 12;
const BOTTOM_PAD = 12;

export function MultiOutcomeChart({
  series,
  xLabels,
  height = 178,
}: MultiOutcomeChartProps) {
  const [chartWidth, setChartWidth] = useState(280);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.max(140, Math.floor(e.nativeEvent.layout.width - Y_AXIS_WIDTH));
    setChartWidth(w);
  }, []);

  const geometry = useMemo(() => {
    const allVals = series.flatMap((s) => s.points);
    const maxVal = Math.max(20, ...allVals);
    const niceMax = Math.min(100, Math.ceil(maxVal / 5) * 5);
    const minVal = 0;
    const range = niceMax - minVal || 1;
    const innerH = height - TOP_PAD - BOTTOM_PAD;

    const toY = (val: number) => TOP_PAD + (1 - (val - minVal) / range) * innerH;

    const paths = series.map((s) => {
      const pts = s.points.length >= 2 ? s.points : [s.currentPercent, s.currentPercent];
      const coords = pts.map((v, idx) => ({
        x: (idx / (pts.length - 1)) * chartWidth,
        y: toY(v),
        val: v,
      }));
      let d = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 1; i < coords.length; i += 1) {
        const prev = coords[i - 1];
        const curr = coords[i];
        const midX = (prev.x + curr.x) / 2;
        d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
      }
      return { ...s, d, coords };
    });

    const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
      y: TOP_PAD + (1 - ratio) * innerH,
      label: `${Math.round(ratio * niceMax)}%`,
    }));

    const maxLen = Math.max(2, ...paths.map((p) => p.coords.length));
    return { paths, yTicks, maxLen };
  }, [chartWidth, height, series]);

  const updateScrub = useCallback(
    (x: number) => {
      const clamped = Math.max(0, Math.min(chartWidth, x));
      const idx = Math.round((clamped / chartWidth) * (geometry.maxLen - 1));
      setScrubIndex(idx);
    },
    [chartWidth, geometry.maxLen],
  );

  const clearScrub = useCallback(() => {
    setScrubIndex(null);
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(0)
        .onBegin((e) => {
          runOnJS(updateScrub)(e.x);
        })
        .onUpdate((e) => {
          runOnJS(updateScrub)(e.x);
        })
        .onFinalize(() => {
          runOnJS(clearScrub)();
        }),
    [clearScrub, updateScrub],
  );

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {/* Multi-outcome colored dot legend (Screenshot 2) */}
      <View style={styles.legend}>
        {geometry.paths.slice(0, 3).map((item) => {
          const displayed =
            scrubIndex !== null && item.coords[scrubIndex]
              ? Math.round(item.coords[scrubIndex].val)
              : Math.round(item.currentPercent);
          return (
            <View key={item.id} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <AppText style={styles.legendText} numberOfLines={1}>
                {item.label}{' '}
                <AppText style={styles.legendPct}>{displayed}%</AppText>
              </AppText>
            </View>
          );
        })}
      </View>

      <View style={styles.chartRow}>
        <GestureDetector gesture={panGesture}>
          <View style={[styles.svgWrap, { height }]}>
            <Svg width={chartWidth} height={height}>
              {geometry.yTicks.map((tick, idx) => (
                <Line
                  key={idx}
                  x1={0}
                  x2={chartWidth}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth={1}
                  strokeDasharray="2 5"
                />
              ))}

              {geometry.paths.map((line) => (
                <Path
                  key={line.id}
                  d={line.d}
                  fill="none"
                  stroke={line.color}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {scrubIndex !== null ? (
                <>
                  <Line
                    x1={geometry.paths[0]?.coords[scrubIndex]?.x ?? 0}
                    x2={geometry.paths[0]?.coords[scrubIndex]?.x ?? 0}
                    y1={TOP_PAD}
                    y2={height - BOTTOM_PAD}
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth={1}
                  />
                  {geometry.paths.map((line) => {
                    const pt = line.coords[scrubIndex];
                    if (!pt) return null;
                    return (
                      <Circle
                        key={line.id}
                        cx={pt.x}
                        cy={pt.y}
                        r={4}
                        fill={line.color}
                      />
                    );
                  })}
                </>
              ) : null}
            </Svg>
          </View>
        </GestureDetector>

        <View style={[styles.yAxis, { height }]}>
          {geometry.yTicks.map((tick, idx) => (
            <AppText key={idx} style={styles.yLabel}>
              {tick.label}
            </AppText>
          ))}
        </View>
      </View>

      <View style={[styles.xAxis, { width: chartWidth }]}>
        {xLabels.map((label, idx) => (
          <AppText key={idx} style={styles.xLabel}>
            {label}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 10,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    rowGap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: palette.textSecondary,
  },
  legendPct: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 12,
    lineHeight: 16,
    color: palette.white,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  svgWrap: {
    flex: 1,
  },
  yAxis: {
    width: Y_AXIS_WIDTH,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingVertical: 6,
    paddingLeft: 6,
  },
  yLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textTertiary,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  xLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textTertiary,
  },
});
