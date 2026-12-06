import { useEffect, useRef, useState, type RefObject } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "../Typography";
import { PrimaryButton, SecondaryButton } from "../ui";
import { cs } from "./common";
import { getPoseLandmarker } from "../../services/checkins/pose.web";
import {
  visibleEdges,
  type EstimatedPoint,
  type JointFocus,
} from "../../services/checkins/landmarks";
export function PoseFrame({
  video,
}: {
  video: RefObject<HTMLVideoElement | null>;
}) {
  const [enabled, setEnabled] = useState(false),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("Pause at a clear frame, then estimate."),
    [focus, setFocus] = useState<JointFocus>("Knee"),
    [points, setPoints] = useState<EstimatedPoint[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null),
    epoch = useRef(0),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const el = video.current;
    const clear = () => {
      epoch.current++;
      setPoints([]);
      setStatus("Frame changed. Pause and estimate this frame.");
    };
    el?.addEventListener("play", clear);
    el?.addEventListener("seeking", clear);
    return () => {
      alive.current = false;
      epoch.current++;
      el?.removeEventListener("play", clear);
      el?.removeEventListener("seeking", clear);
    };
  }, [video]);
  useEffect(() => {
    const el = video.current,
      c = canvas.current;
    if (!el || !c) return;
    c.width = el.videoWidth || 640;
    c.height = el.videoHeight || 360;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!enabled) return;
    const edges = visibleEdges(points, focus);
    ctx.strokeStyle = "#F4D482";
    ctx.lineWidth = Math.max(3, c.width / 160);
    ctx.fillStyle = "#F4D482";
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(points[a].x * c.width, points[a].y * c.height);
      ctx.lineTo(points[b].x * c.width, points[b].y * c.height);
      ctx.stroke();
    }
    for (const i of new Set(edges.flat())) {
      ctx.beginPath();
      ctx.arc(
        points[i].x * c.width,
        points[i].y * c.height,
        Math.max(5, c.width / 95),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.strokeStyle = "#263C30";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "#F4D482";
    }
  }, [points, focus, enabled, video]);
  function supportsJointPreview() {
    try {
      const probe = document.createElement("canvas");
      const context = probe.getContext("webgl2") || probe.getContext("webgl");
      if (!context) return false;
      context.getExtension("WEBGL_lose_context")?.loseContext();
      return true;
    } catch {
      return false;
    }
  }
  async function estimate() {
    const el = video.current;
    if (!el || el.readyState < 2) {
      setStatus(
        "The video frame is not ready. Try another frame or keep using video replay.",
      );
      return;
    }
    if (!supportsJointPreview()) {
      setPoints([]);
      setStatus(
        "This browser cannot run joint previews. Enable graphics acceleration or try another browser. Your original video still works.",
      );
      return;
    }
    el.pause();
    const frameTime = el.currentTime;
    const ticket = ++epoch.current;
    const input = document.createElement("canvas");
    input.width = Math.min(640, el.videoWidth);
    input.height = Math.round((input.width * el.videoHeight) / el.videoWidth);
    input.getContext("2d")?.drawImage(el, 0, 0, input.width, input.height);
    setBusy(true);
    setPoints([]);
    setStatus("Preparing your joint preview…");
    try {
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const model = await Promise.race([
        getPoseLandmarker(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error("Model loading timed out")),
            20000,
          );
        }),
      ]).finally(() => {
        if (timeout) clearTimeout(timeout);
      });
      if (!alive.current || ticket !== epoch.current) return;
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (!alive.current || ticket !== epoch.current) return;
      const result = model.detect(input);
      try {
        if (
          !alive.current ||
          ticket !== epoch.current ||
          Math.abs(el.currentTime - frameTime) > 0.05 ||
          !el.paused
        )
          return;
        if (result.landmarks.length !== 1) {
          setStatus(
            result.landmarks.length
              ? "More than one person detected. Use a frame showing only you."
              : "No person found in this frame. Try a clearer full-body view.",
          );
          return;
        }
        const p = result.landmarks[0];
        setPoints(p);
        setStatus(
          visibleEdges(p, focus).length
            ? "Estimated joints shown. Low-visibility points are hidden; visible points may still be inaccurate."
            : "The selected joints are not clear enough to show. Try another frame or joint group.",
        );
      } finally {
        result.close();
      }
    } catch {
      if (alive.current)
        setStatus(
          "Joint estimates are unavailable. Try again or use another browser. Your original video still works.",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        style={{
          position: "absolute",
          zIndex: 2,
          top: 0,
          left: 0,
          width: "100%",
          height: 240,
          objectFit: "contain",
          pointerEvents: "none",
        }}
      />
      <View style={{ gap: 10, marginTop: 10 }}>
        <SecondaryButton
          label={enabled ? "Hide estimated joints" : "Show estimated joints"}
          onPress={() => {
            epoch.current++;
            setEnabled(!enabled);
            setPoints([]);
          }}
        />
        {enabled ? (
          <>
            <AppText style={cs.small}>
              Optional browser preview. A paused frame is processed on this
              device; no video is uploaded. Joint dots are estimates, not
              measurements.
            </AppText>
            <View style={cs.row}>
              {(["Knee", "Hip", "Upper body"] as JointFocus[]).map((name) => (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: focus === name }}
                  onPress={() => setFocus(name)}
                  style={[cs.pill, focus === name && cs.selected]}
                >
                  <AppText>{name}</AppText>
                </Pressable>
              ))}
            </View>
            <PrimaryButton
              label="Estimate this paused frame"
              busy={busy}
              onPress={estimate}
            />
            <AppText accessibilityLiveRegion="polite" style={cs.small}>
              {points.length
                ? visibleEdges(points, focus).length
                  ? "Estimated joints shown. Low-visibility points are hidden; visible points may still be inaccurate."
                  : "The selected joints are not clear enough to show. Try another frame or joint group."
                : status}
            </AppText>
          </>
        ) : null}
      </View>
    </>
  );
}
