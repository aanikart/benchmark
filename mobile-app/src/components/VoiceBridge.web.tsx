import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { LIVE_BRIDGE_HTML } from "../features/voice/liveBridgeHtml";
import type { BridgeHandle, BridgeProps } from "./VoiceBridge";
export const VoiceBridge = forwardRef<BridgeHandle, BridgeProps>(function VoiceBridge({ onMessage }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  const callback = useRef(onMessage); callback.current = onMessage;
  useImperativeHandle(ref, () => ({ command(command) {
    frame.current?.contentWindow?.postMessage({ channel: "benchmark-command", command }, window.location.origin);
  } }), []);
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      try { const data = JSON.parse(e.data); if (data.channel === "benchmark-voice") callback.current(data.type, data.payload, data.callId); } catch {}
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  return createElement("iframe", { ref: frame, srcDoc: LIVE_BRIDGE_HTML, title: "Voice chat microphone",
    allow: "microphone; autoplay", style: { border: 0, height: 60, width: "100%", background: "transparent" } });
});
