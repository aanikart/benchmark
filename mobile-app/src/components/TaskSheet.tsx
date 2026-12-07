import { useRef, type ComponentRef, type ReactNode } from "react";
import {
  Modal,
  KeyboardAvoidingView,
  Platform,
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
  scrollToEnd = false,
}: {
  title: string;
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  scrollToEnd?: boolean;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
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
            ref={scroll}
            onContentSizeChange={() => { if (scrollToEnd) scroll.current?.scrollToEnd({ animated: false }); }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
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
    flexShrink: 1,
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
