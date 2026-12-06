import { useState } from "react";
import { Pressable, View } from "react-native";
import { colors } from "../../theme/tokens";
export function Scrubber({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const [width, setWidth] = useState(1);
  return (
    <Pressable
      accessibilityRole="adjustable"
      accessibilityLabel="Shared comparison position"
      accessibilityValue={{
        min,
        max,
        now: Math.max(min, Math.min(max, value)),
        text: `${value.toFixed(1)} seconds`,
      }}
      accessibilityActions={[
        { name: "increment", label: "Forward a quarter second" },
        { name: "decrement", label: "Back a quarter second" },
      ]}
      onAccessibilityAction={(e) =>
        onChange(
          Math.max(
            min,
            Math.min(
              max,
              value + (e.nativeEvent.actionName === "increment" ? 0.25 : -0.25),
            ),
          ),
        )
      }
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPress={(e) =>
        onChange(
          min +
            (max - min) *
              Math.max(0, Math.min(1, e.nativeEvent.locationX / width)),
        )
      }
      style={{ minHeight: 48, justifyContent: "center" }}
    >
      <View
        style={{ height: 8, borderRadius: 4, backgroundColor: colors.border }}
      >
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.accent,
            width: `${Math.max(0, Math.min(100, (100 * (value - min)) / Math.max(0.01, max - min)))}%`,
          }}
        />
      </View>
    </Pressable>
  );
}
