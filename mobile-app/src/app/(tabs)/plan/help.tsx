import { useState } from "react";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { Screen } from "../../../components/Glass";
import { AppText as Text } from "../../../components/Typography";
import {
  Card,
  Icon,
  Notice,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../../../components/ui";
import { colors, space, type } from "../../../theme/tokens";
const lessons = [
  {
    title: "Choose your places",
    icon: "location-outline" as const,
    text: "Choose a starting point and destination. Search or browse categories; for a garden or building, choose a mapped arrival point.",
    example: "Example: Library → Sculpture garden",
  },
  {
    title: "Make room for a pause",
    icon: "options-outline" as const,
    text: "Your rest preference is the longest stretch you would like between rests. Backrest, armrest and picnic-table settings determine which mapped seats count.",
    example: "Example preference: 0.06 mi between planned rests",
  },
  {
    title: "Understand the tradeoff",
    icon: "git-compare-outline" as const,
    text: "A longer route may offer shorter stretches between planned rests. Review the longest stretch and the whole distance; open alternatives to compare.",
    example:
      "Illustration: 0.12 mi total, two 0.06 mi stretches, one planned rest",
  },
  {
    title: "Follow, save, and return",
    icon: "bookmark-outline" as const,
    text: "Open the walking guide for one instruction at a time. Advance it yourself with Next step. Save a walk to find it in My walks, and plan it again another day.",
    example:
      "Saving keeps a snapshot; refreshing does not confirm seating availability.",
  },
];
export default function Help() {
  const [step, setStep] = useState(0);
  const router = useRouter();
  const returnToPlan = () =>
    router.canGoBack() ? router.back() : router.replace("/plan");
  const lesson = lessons[step];
  return (
    <Screen mood="sand">
      <ScrollView contentContainerStyle={styles.content}>
        <PageIntro
          title="A little guidance"
          note="Try this example, or return to your own plan at any time."
        />
        <Notice>
          Demonstration only. The places and distances below are illustrative,
          not a live route. Your plan remains unchanged.
        </Notice>
        <Card style={{ gap: space.lg }}>
          <View style={styles.row}>
            <Icon name={lesson.icon} size={32} color={colors.accent} />
            <Text style={styles.support}>
              Step {step + 1} of {lessons.length}
            </Text>
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {lesson.title}
          </Text>
          <Text style={styles.body}>{lesson.text}</Text>
          <View style={styles.example}>
            <Text style={styles.body}>{lesson.example}</Text>
          </View>
        </Card>
        <PrimaryButton
          label={step === 3 ? "Return to my plan" : "Next example step"}
          onPress={() => (step === 3 ? returnToPlan() : setStep(step + 1))}
        />
        {step > 0 ? (
          <SecondaryButton
            label="Previous example step"
            onPress={() => setStep(step - 1)}
          />
        ) : null}
        <TextButton label="Skip example" onPress={() => returnToPlan()} />
        <Text style={styles.support}>
          Mapped seating may be unavailable or different in person. Benchmark
          compares a route with your chosen preference; it does not measure your
          capacity.
        </Text>
      </ScrollView>
    </Screen>
  );
}
const styles = StyleSheet.create({
  content: {
    padding: space.lg,
    gap: space.lg,
    maxWidth: 720,
    width: "100%",
    alignSelf: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  title: { fontSize: type.cardTitle, color: colors.text },
  body: { fontSize: type.body, color: colors.text },
  support: { fontSize: type.support, color: colors.secondary },
  example: {
    padding: space.md,
    backgroundColor: colors.accentSoft,
    borderRadius: 14,
  },
});
