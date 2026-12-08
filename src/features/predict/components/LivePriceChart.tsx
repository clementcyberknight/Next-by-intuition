import { useCallback, useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { AppText } from '@/design/components/AppText';
import { palette } from '@/design/foundations/colors';
import { Fonts } from '@/design/foundations/fonts';

export type LivePricePoint = {
  price: number;
  timeLabel: string;
};

type LivePriceChartProps = {
  points: LivePricePoint[];
  targetPrice: number;
  accentColor?: string;
  height?: number;
};

const Y_AXIS_WIDTH = 66;
const TOP_PAD = 16;
const BOTTOM_PAD = 14;
const GRID_STEPS = 7;

function formatPriceAxis(value: number): string {
  if (!Number.isFinite(value)) return '$0';
  if (value >= 1000) return `$${Math.round(value).toLocaleString('en-US')}`;
  if (value >= 10) return `$${value.toFixed(2)}`;
  if (value >= 1) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(4)}`;
}

export function LivePriceChart({
  points,
  targetPrice,
  accentColor = palette.primary,
  height = 280,
}: LivePriceChartProps) {
  const gradientId = `live-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [chartWidth, setChartWidth] = useState(260);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.max(120, Math.floor(e.nativeEvent.layout.width - Y_AXIS_WIDTH));
    setChartWidth(w);
  }, []);

  const geometry = useMemo(() => {
    const safePoints =
      points.length >= 2
        ? points
        : [
            { price: targetPrice, timeLabel: '00:00' },
            { price: targetPrice, timeLabel: 'Now' },
          ];

    const values = [...safePoints.map((p) => p.price), targetPrice];
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin;
    const minPad = Math.max(Math.abs(rawMax) * 0.0005, 0.0001);
    const pad = Math.max(span * 0.18, minPad);
    const min = rawMin - pad;
    const max = rawMax + pad;
    const range = max - min || 1;
    const innerH = height - TOP_PAD - BOTTOM_PAD;

    const toY = (val: number) => TOP_PAD + (1 - (val - min) / range) * innerH;
    const toX = (idx: number) =>
      safePoints.length <= 1 ? chartWidth : (idx / (safePoints.length - 1)) * chartWidth;

    const coords = safePoints.map((p, idx) => ({
      x: toX(idx),
      y: toY(p.price),
      price: p.price,
      timeLabel: p.timeLabel,
    }));

    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i += 1) {
      linePath += ` L ${coords[i].x} ${coords[i].y}`;
    }
    const last = coords[coords.length - 1];
    const areaPath = `${linePath} L ${last.x} ${height} L ${coords[0].x} ${height} Z`;
    const targetY = toY(targetPrice);

    const yTicks: { y: number; label: string }[] = [];
    for (let i = 0; i < GRID_STEPS; i += 1) {
      const ratio = i / (GRID_STEPS - 1);
      const val = max - ratio * range;
      yTicks.push({
        y: TOP_PAD + ratio * innerH,
        label: formatPriceAxis(val),
      });
    }

    const midIndex = Math.floor(safePoints.length / 2);
    const xTicks = [
      safePoints[Math.max(0, Math.floor(safePoints.length * 0.25))]?.timeLabel ?? '',
      safePoints[midIndex]?.timeLabel ?? '',
      safePoints[Math.min(safePoints.length - 1, Math.floor(safePoints.length * 0.78))]?.timeLabel ?? '',
    ];

    return { coords, linePath, areaPath, last, targetY, yTicks, xTicks };
  }, [chartWidth, height, points, targetPrice]);

  const updateScrub = useCallback(
    (x: number) => {
      if (geometry.coords.length === 0) return;
      const clamped = Math.max(0, Math.min(chartWidth, x));
      const idx = Math.round((clamped / chartWidth) * (geometry.coords.length - 1));
      setScrubIndex(idx);
    },
    [chartWidth, geometry.coords.length],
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

  const activePoint =
    scrubIndex !== null && geometry.coords[scrubIndex]
      ? geometry.coords[scrubIndex]
      : geometry.last;

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {/* Top-left live/scrub readout matching screenshot 1 */}
      <View style={styles.readoutRow}>
        <AppText style={styles.readoutPrice}>
          {formatPriceAxis(activePoint.price)}
        </AppText>
        <AppText style={styles.readoutDot}>·</AppText>
        <AppText style={styles.readoutTime}>{activePoint.timeLabel}</AppText>
      </View>

      <View style={styles.chartRow}>
        <GestureDetector gesture={panGesture}>
          <View style={[styles.svgWrap, { height }]}>
            <Svg width={chartWidth} height={height}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={accentColor} stopOpacity="0.22" />
                  <Stop offset="0.85" stopColor={accentColor} stopOpacity="0.02" />
                  <Stop offset="1" stopColor={accentColor} stopOpacity="0" />
                </LinearGradient>
              </Defs>

              {/* Dotted horizontal gridlines */}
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

              {/* Target line (Price to beat) */}
              <Line
                x1={0}
                x2={chartWidth}
                y1={geometry.targetY}
                y2={geometry.targetY}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={1}
              />

              {/* Dashed current price horizontal line */}
              <Line
                x1={0}
                x2={chartWidth}
                y1={geometry.last.y}
                y2={geometry.last.y}
                stroke={accentColor}
                strokeOpacity={0.35}
                strokeWidth={1}
                strokeDasharray="4 4"
              />

              {/* Area fill + Price line */}
              <Path d={geometry.areaPath} fill={`url(#${gradientId})`} />
              <Path
                d={geometry.linePath}
                fill="none"
                stroke={accentColor}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Scrub crosshair */}
              {scrubIndex !== null ? (
                <>
                  <Line
                    x1={activePoint.x}
                    x2={activePoint.x}
                    y1={0}
                    y2={height}
                    stroke="rgba(255,255,255,0.24)"
                    strokeWidth={1}
                  />
                  <Circle cx={activePoint.x} cy={activePoint.y} r={5} fill={accentColor} />
                </>
              ) : null}

              {/* Live glowing tip dot */}
              <Circle cx={geometry.last.x} cy={geometry.last.y} r={8} fill={accentColor} opacity={0.22} />
              <Circle cx={geometry.last.x} cy={geometry.last.y} r={4} fill={accentColor} />
            </Svg>

            {/* Centered "Target" label on the target line */}
            <View
              pointerEvents="none"
              style={[
                styles.targetBadge,
                { top: Math.max(4, Math.min(height - 20, geometry.targetY - 9)) },
              ]}
            >
              <AppText style={styles.targetText}>Target</AppText>
            </View>
          </View>
        </GestureDetector>

        {/* Right-aligned Y-axis price labels */}
        <View style={[styles.yAxis, { height }]}>
          {geometry.yTicks.map((tick, idx) => (
            <AppText key={idx} style={styles.yLabel}>
              {tick.label}
            </AppText>
          ))}
        </View>
      </View>

      {/* Bottom X-axis timestamps */}
      <View style={[styles.xAxis, { width: chartWidth }]}>
        {geometry.xTicks.map((label, idx) => (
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
    gap: 6,
  },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },
  readoutPrice: {
    fontFamily: Fonts.displaySemibold,
    fontSize: 13,
    lineHeight: 16,
    color: palette.white,
  },
  readoutDot: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: palette.textTertiary,
  },
  readoutTime: {
    fontFamily: Fonts.displayRegular,
    fontSize: 13,
    lineHeight: 16,
    color: palette.textTertiary,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  svgWrap: {
    flex: 1,
    position: 'relative',
  },
  targetBadge: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: palette.black,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  targetText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textTertiary,
  },
  yAxis: {
    width: Y_AXIS_WIDTH,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingVertical: 10,
    paddingLeft: 8,
  },
  yLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textTertiary,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  xLabel: {
    fontFamily: Fonts.displayRegular,
    fontSize: 11,
    lineHeight: 14,
    color: palette.textTertiary,
  },
});
