import type { ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "./Typography";
import { useReducedMotion } from "./GuideProgress";
import { SecondaryButton } from "./ui";
import { colors, space, type } from "../theme/tokens";

/** A focused task surface with a scrollable body and an always reachable close action. */
export function TaskSheet({
  title,
  onClose,
  children,
  footer,
  closeLabel = "Close",
}: {
  title: string;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const compact = width < 600;
  return (
    <Modal
      transparent
      animationType={reduced ? "none" : "fade"}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: insets.top + 12,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          tabIndex={-1}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              maxHeight: height - insets.top - insets.bottom - 24,
              width: compact ? "100%" : 580,
            },
          ]}
        >
          <View style={styles.header}>
            <AppText accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            <SecondaryButton label={closeLabel} onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
    backgroundColor: "rgba(26, 39, 30, 0.42)",
  },
  sheet: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  title: {
    fontSize: type.cardTitle,
    color: colors.text,
    flex: 1,
    minWidth: 140,
  },
  content: { padding: space.xl, gap: space.lg },
  footer: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.hairline },
});
