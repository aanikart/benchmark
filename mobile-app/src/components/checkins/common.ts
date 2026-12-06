import { StyleSheet } from "react-native";
import { colors, fonts } from "../../theme/tokens";
export const cs = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 32,
    gap: 18,
    maxWidth: 920,
    width: "100%",
    alignSelf: "center",
  },
  title: { fontSize: 30, color: colors.text },
  body: { fontSize: 18, color: colors.text },
  small: { fontSize: 16, color: colors.secondary },
  card: { gap: 12 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    color: colors.text,
    backgroundColor: colors.surface,
    fontFamily: fonts.body,
    minHeight: 52,
  },
  label: { fontSize: 16, color: colors.text, fontWeight: "600" },
  error: { color: "#963827", fontSize: 17 },
  photo: { height: 160, borderRadius: 12, width: "100%" },
  pill: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 48,
  },
  selected: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
});
