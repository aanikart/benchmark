import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText as Text } from "../Typography";
import { SecondaryButton } from "../ui";
import { useWalkEntries } from "../../services/journal/hooks";
import { dateLabel } from "../../services/journal/types";
import { colors } from "../../theme/tokens";
export function LinkedWalks({ checkInId }: { checkInId: string }) {
  const { entries, error } = useWalkEntries();
  const router = useRouter();
  const linked = entries.filter((e) => e.checkInIds.includes(checkInId));
  if (!linked.length && !error) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 16, color: colors.text }}>
        Walk context linked by you
      </Text>
      {error ? (
        <Text style={{ color: colors.cautionText }}>
          Walk context could not be loaded.
        </Text>
      ) : (
        linked.map((e) => (
          <SecondaryButton
            key={e.id}
            label={`${e.title} · ${dateLabel(e.walkDate)}`}
            onPress={() =>
              router.push({ pathname: "/walks/[id]", params: { id: e.id } })
            }
          />
        ))
      )}
      <Text style={{ fontSize: 14, color: colors.secondary }}>
        These links are your context, not evidence that a route caused a
        movement difference.
      </Text>
    </View>
  );
}
