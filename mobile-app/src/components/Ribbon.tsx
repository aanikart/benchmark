import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { colors } from "../theme/tokens";

/** Decorative rest profile. The adjacent text gives exact displayed distances. */
export function Ribbon({ legMetres, counted, height = 32, preferenceM }: {
  legMetres: readonly number[];
  counted: readonly boolean[];
  height?: number;
  preferenceM?: number;
}) {
  const [width, setWidth] = useState(0);
  const pad = 10, y = height / 2;
  const total = legMetres.reduce((a, b) => a + b, 0) || 1;
  const gap = Math.min(20, Math.max(0, width - 2 * pad) / legMetres.length);
  let accumulated = 0;
  const xs = [pad];
  for (let i = 0; i < legMetres.length; i++) {
    accumulated += legMetres[i];
    const proportional = pad + accumulated / total * (width - 2 * pad);
    xs.push(Math.min(width - pad - gap * (legMetres.length - 1 - i), Math.max(xs[i] + gap, proportional)));
  }
  const stretches = [];
  let first = 0, metres = 0;
  for (let i = 0; i < legMetres.length; i++) {
    metres += legMetres[i];
    if (counted[i] || i === legMetres.length - 1) {
      stretches.push({ start: xs[first], end: xs[i + 1], over: preferenceM != null && metres > preferenceM });
      first = i + 1;
      metres = 0;
    }
  }
  return <View style={{ width: "100%", height }} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {width > 2 * pad && <Svg width={width} height={height}>
      {stretches.map((s, i) => <Line key={i} x1={s.start} x2={s.end} y1={y} y2={y}
        stroke={s.over ? colors.cautionStrong : colors.accentSoft} strokeWidth={5} />)}
      <Circle cx={pad} cy={y} r={6} fill={colors.accentDark} />
      {counted.map((isRest, i) => isRest
        ? <Rect key={i} x={xs[i + 1] - 6} y={y - 6} width={12} height={12} rx={3} fill={colors.accent} />
        : <Circle key={i} cx={xs[i + 1]} cy={y} r={6} fill={colors.surface} stroke={colors.secondary} strokeWidth={1.5} strokeDasharray="3 2" />)}
      <Circle cx={width - pad} cy={y} r={6} fill={colors.accentDark} />
    </Svg>}
  </View>;
}
