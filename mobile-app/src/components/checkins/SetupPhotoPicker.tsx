import * as ImagePicker from "expo-image-picker";
import { SecondaryButton } from "../ui";
export function SetupPhotoPicker({
  onPhoto,
  onError,
}: {
  onPhoto: (uri: string) => void;
  onError: (message: string) => void;
}) {
  return (
    <SecondaryButton
      label="Choose setup reference photo"
      onPress={async () => {
        try {
          const r = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.7,
          });
          if (!r.canceled) onPhoto(r.assets[0].uri);
        } catch {
          onError(
            "Could not open your photos. You can continue with a placement note.",
          );
        }
      }}
    />
  );
}
