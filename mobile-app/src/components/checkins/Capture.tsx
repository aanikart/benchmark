import * as ImagePicker from "expo-image-picker";
import { View } from "react-native";
import { PrimaryButton, SecondaryButton } from "../ui";
export function Capture({
  onVideo,
  onPhoto,
  onError,
}: {
  onVideo: (uri: string, duration?: number) => void;
  onPhoto: (uri: string) => void;
  onError: (s: string) => void;
}) {
  async function pick(camera: boolean, photo = false) {
    try {
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted)
          throw new Error(
            "Camera permission was denied. You can still import a recording.",
          );
      }
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: photo ? ["images"] : ["videos"],
        videoMaxDuration: 120,
        quality: 0.7,
      };
      const result = await (camera
        ? ImagePicker.launchCameraAsync(opts)
        : ImagePicker.launchImageLibraryAsync(opts));
      if (!result.canceled) {
        if (photo) onPhoto(result.assets[0].uri);
        else
          onVideo(
            result.assets[0].uri,
            result.assets[0].duration
              ? result.assets[0].duration / 1000
              : undefined,
          );
      }
    } catch (e) {
      onError(
        e instanceof Error
          ? e.message
          : "Could not open the camera or library.",
      );
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <PrimaryButton label="Record a walking clip" onPress={() => pick(true)} />
      <SecondaryButton label="Import a video" onPress={() => pick(false)} />
      <SecondaryButton
        label="Choose setup reference photo"
        onPress={() => pick(false, true)}
      />
    </View>
  );
}
