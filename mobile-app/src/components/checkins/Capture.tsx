import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { View } from "react-native";
import { PrimaryButton, SecondaryButton } from "../ui";
export function Capture({
  onVideo,
  onPhoto,
  onError,
  showPhoto = true,
}: {
  onVideo: (uri: string, duration?: number) => void;
  onPhoto: (uri: string) => void;
  onError: (s: string) => void;
  showPhoto?: boolean;
}) {
  const pending = useRef(false),
    focused = useRef(false),
    generation = useRef(0);
  const [busy, setBusy] = useState(false);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      if (!pending.current) setBusy(false);
      return () => {
        focused.current = false;
        generation.current++;
      };
    }, []),
  );
  async function pick(camera: boolean, photo = false) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    const ticket = ++generation.current;
    try {
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted)
          throw new Error(
            "Camera permission was denied. You can still import a recording.",
          );
      }
      if (!focused.current || ticket !== generation.current) return;
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: photo ? ["images"] : ["videos"],
        videoMaxDuration: 120,
        quality: 0.7,
      };
      const result = await (camera
        ? ImagePicker.launchCameraAsync(opts)
        : ImagePicker.launchImageLibraryAsync(opts));
      if (
        !result.canceled &&
        focused.current &&
        ticket === generation.current
      ) {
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
      if (!focused.current || ticket !== generation.current) return;
      onError(
        e instanceof Error
          ? e.message
          : "Could not open the camera or library.",
      );
    } finally {
      pending.current = false;
      if (focused.current) setBusy(false);
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <PrimaryButton
        label="Record a walking clip"
        disabled={busy}
        onPress={() => pick(true)}
      />
      <SecondaryButton
        label="Import a video"
        disabled={busy}
        onPress={() => pick(false)}
      />
      {showPhoto ? (
        <SecondaryButton
          label="Choose setup reference photo"
          onPress={() => pick(false, true)}
        />
      ) : null}
    </View>
  );
}
