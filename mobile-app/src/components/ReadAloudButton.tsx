import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import * as Speech from "expo-speech";
import { View } from "react-native";
import { AppText } from "./Typography";
import { SecondaryButton } from "./ui";
import { colors, type } from "../theme/tokens";

/** Only reads the visible, app-authored explanation. Never opens a microphone. */
export function ReadAloudButton({
  text,
  label = "Read explanation",
}: {
  text: string;
  label?: string;
}) {
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const focused = useRef(true);
  const ownsSpeech = useRef(false);
  const stop = useCallback(() => {
    generation.current++;
    if (ownsSpeech.current) void Speech.stop();
    ownsSpeech.current = false;
    setSpeaking(false);
  }, []);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        stop();
      };
    }, [stop]),
  );
  useEffect(() => {
    stop();
  }, [text, stop]);
  async function read() {
    if (speaking) {
      stop();
      return;
    }
    const ticket = ++generation.current;
    setError("");
    setSpeaking(true);
    try {
      await Speech.stop();
      if (!focused.current || ticket !== generation.current) return;
      ownsSpeech.current = true;
      const finish = () => {
        if (ticket === generation.current) {
          ownsSpeech.current = false;
          setSpeaking(false);
        }
      };
      Speech.speak(text, {
        onDone: finish,
        onStopped: finish,
        onError: () => {
          if (ticket === generation.current) {
            finish();
            setError(
              "Audio is unavailable. The explanation is still on screen.",
            );
          }
        },
      });
    } catch {
      if (ticket === generation.current) {
        setSpeaking(false);
        setError("Audio is unavailable. You can read the explanation here.");
      }
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <SecondaryButton
        label={speaking ? "Stop reading" : label}
        icon={speaking ? "stop-circle-outline" : "volume-medium-outline"}
        onPress={read}
      />
      {error ? (
        <AppText
          accessibilityRole="alert"
          style={{ fontSize: type.support, color: colors.cautionText }}
        >
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
