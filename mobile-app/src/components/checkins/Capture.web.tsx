import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { PrimaryButton, SecondaryButton } from "../ui";
import { AppText } from "../Typography";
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
  const videoInput = useRef<HTMLInputElement>(null),
    photoInput = useRef<HTMLInputElement>(null),
    preview = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    recorder = useRef<MediaRecorder | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(false),
    [recording, setRecording] = useState(false),
    [count, setCount] = useState(0);
  const alive = useRef(true),
    focused = useRef(false),
    generation = useRef(0),
    pending = useRef(false);
  const [opening, setOpening] = useState(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setActive(false);
    setRecording(false);
    setCount(0);
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      generation.current++;
      if (timer.current) clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
        generation.current++;
        if (timer.current) clearTimeout(timer.current);
        if (recorder.current?.state === "recording") recorder.current.stop();
        stream.current?.getTracks().forEach((t) => t.stop());
        stream.current = null;
        setActive(false);
        setRecording(false);
        setCount(0);
      };
    }, []),
  );
  useEffect(() => {
    if (active && preview.current) preview.current.srcObject = stream.current;
  }, [active]);
  async function open() {
    if (pending.current) return;
    pending.current = true;
    const ticket = ++generation.current;
    setOpening(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
        throw new Error(
          "Camera recording needs a supported browser on HTTPS or localhost. You can import a video instead.",
        );
      const opened = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (!alive.current || !focused.current || ticket !== generation.current) {
        opened.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = opened;
      setActive(true);
    } catch (e) {
      if (!alive.current || !focused.current || ticket !== generation.current)
        return;
      onError(
        e instanceof Error
          ? e.message
          : "Could not open the camera. Import a video instead.",
      );
    } finally {
      pending.current = false;
      if (alive.current) setOpening(false);
    }
  }
  function record() {
    setCount(5);
    let n = 5;
    const tick = () => {
      if (!alive.current || !stream.current) return;
      n--;
      setCount(n);
      if (n > 0) {
        timer.current = setTimeout(tick, 1000);
        return;
      }
      const chunks: Blob[] = [];
      try {
        const r = new MediaRecorder(stream.current);
        const started = performance.now(),
          ticket = generation.current;
        recorder.current = r;
        r.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        r.onstop = () => {
          if (
            alive.current &&
            focused.current &&
            ticket === generation.current &&
            chunks.length
          )
            onVideo(
              URL.createObjectURL(new Blob(chunks, { type: r.mimeType })),
              Math.max(0.1, (performance.now() - started) / 1000),
            );
        };
        r.onerror = () => {
          generation.current++;
          onError("Recording failed. Please import a clip or try again.");
          stop();
        };
        r.start();
        setRecording(true);
        timer.current = setTimeout(stop, 120000);
      } catch (e) {
        onError(
          "This browser cannot record this camera. Try importing a clip.",
        );
        stop();
      }
    };
    timer.current = setTimeout(tick, 1000);
  }
  function chosen(file: File | undefined, photo = false) {
    if (!file) return;
    if (!file.type.startsWith(photo ? "image/" : "video/")) {
      onError("Choose a supported " + (photo ? "image" : "video") + " file.");
      return;
    }
    if (file.size > 200 * 1024 * 1024) {
      onError("Choose a clip under 200 MB. Short clips save more reliably.");
      return;
    }
    (photo ? onPhoto : onVideo)(URL.createObjectURL(file));
  }
  return (
    <View style={{ gap: 12 }}>
      {active ? (
        <>
          <video
            ref={preview}
            autoPlay
            muted
            playsInline
            style={{
              position: "relative",
              zIndex: 1,
              width: "100%",
              height: 240,
              background: "#263c30",
              borderRadius: 14,
            }}
          />
          <AppText>
            {count
              ? `Recording starts in ${count}…`
              : recording
                ? "Recording quietly. Return to the phone to stop. Ends after 2 minutes."
                : "Check that your full body and feet stay in view."}
          </AppText>
          {!recording && !count ? (
            <PrimaryButton
              label="Start with 5-second countdown"
              onPress={record}
            />
          ) : null}
          <SecondaryButton
            label={recording ? "Stop and review" : "Close camera"}
            onPress={stop}
          />
        </>
      ) : (
        <PrimaryButton
          label={opening ? "Opening camera…" : "Record a walking clip"}
          busy={opening}
          onPress={open}
        />
      )}
      <input
        hidden
        ref={videoInput}
        type="file"
        accept="video/*"
        onChange={(e) => {
          chosen(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        hidden
        ref={photoInput}
        type="file"
        accept="image/*"
        onChange={(e) => {
          chosen(e.target.files?.[0], true);
          e.target.value = "";
        }}
      />
      <SecondaryButton
        label="Import a video"
        disabled={active || opening}
        onPress={() => videoInput.current?.click()}
      />
      {showPhoto ? (
        <SecondaryButton
          label="Choose setup reference photo"
          disabled={active || opening}
          onPress={() => photoInput.current?.click()}
        />
      ) : null}
    </View>
  );
}
