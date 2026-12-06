import { useRouter } from "expo-router";
import { View } from "react-native";
import { AppText as Text } from "../Typography";
import { SecondaryButton } from "../ui";
import { colors } from "../../theme/tokens";
export function CloudLink() {
  const router = useRouter();
  return (
    <View style={{ gap: 8 }}>
      <SecondaryButton
        label="Back up walk notes"
        icon="cloud-outline"
        onPress={() => router.push("/account")}
      />
      <Text style={{ fontSize: 14, color: colors.secondary }}>
        Your journal works locally. Back up selected notes; videos and photos
        stay on this device.
      </Text>
    </View>
  );
}
