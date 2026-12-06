import { isLoaded } from "expo-font";
import { createContext, useContext } from "react";
import { Text as NativeText, TextInput as NativeInput, StyleSheet } from "react-native";
import type { TextProps, TextInputProps } from "react-native";
import { colors, fonts, type } from "../theme/tokens";

const TextSize = createContext<number>(type.body);

/** Serif headings and humanist sans text, with explicit files for genuine font weights.
 * Nested text inherits its parent's size. Dynamic Type is never capped.
 */
export function AppText({ style, children, ...props }: TextProps) {
  const inheritedSize = useContext(TextSize);
  const flat = StyleSheet.flatten(style) ?? {};
  const size = flat.fontSize ?? inheritedSize;
  const display = flat.fontFamily ? flat.fontFamily === fonts.display : size >= type.cardTitle;
  const family = flat.fontFamily ?? (display ? fonts.display : Number(flat.fontWeight ?? 400) >= 600 ? fonts.strong : fonts.body);
  const loaded = isLoaded(family);
  return (
    <TextSize.Provider value={size}>
      <NativeText {...props} style={[
        { color: colors.text, fontSize: size }, style,
        { fontFamily: loaded ? family : undefined, fontWeight: loaded ? "normal" : flat.fontWeight,
          fontStyle: "normal", letterSpacing: 0,
          lineHeight: Math.max(flat.lineHeight ?? 0, Math.ceil(size * (display ? 1.2 : 1.5))) },
      ]}>{children}</NativeText>
    </TextSize.Provider>
  );
}

export function AppTextInput({ style, ...props }: TextInputProps) {
  return <NativeInput {...props} style={[style, {
    fontFamily: isLoaded(fonts.body) ? fonts.body : undefined,
    fontWeight: "normal", lineHeight: 28,
  }]} />;
}
