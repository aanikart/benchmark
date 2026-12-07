import { forwardRef, useImperativeHandle, useRef } from "react";
import { WebView } from "react-native-webview";
import { View } from "react-native";
import { LIVE_BRIDGE_HTML } from "../features/voice/liveBridgeHtml";
export type BridgeHandle = { command: (value: object) => void };
export type BridgeProps = { onMessage: (type: string, payload?: any, callId?: number) => void };
// A bundled, secure-origin WebView uses WebRTC on iOS/Android, including Expo Go.
// No website is fetched at this reserved origin. The only network destination is OpenAI.
export const VoiceBridge = forwardRef<BridgeHandle, BridgeProps>(function VoiceBridge({ onMessage }, ref) {
  const view = useRef<WebView<{}>>(null);
  useImperativeHandle(ref, () => ({ command(value) {
    view.current?.injectJavaScript(`window.benchmarkVoiceCommand(${JSON.stringify(value)}); true;`);
  } }), []);
  return <View style={{ height: 60, width: "100%" }}><WebView<{}> ref={view} source={{ html: LIVE_BRIDGE_HTML, baseUrl: "https://benchmark.local" }}
    style={{ flex: 1, backgroundColor: "transparent" }} containerStyle={{ flex: 1 }} scrollEnabled={false}
    webviewDebuggingEnabled={__DEV__}
    originWhitelist={["https://benchmark.local", "about:blank"]}
    onShouldStartLoadWithRequest={r => r.url === "about:blank" || r.url === "https://benchmark.local/" || r.url === "https://benchmark.local"}
    allowsInlineMediaPlayback mediaPlaybackRequiresUserAction={false}
    mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
    onContentProcessDidTerminate={() => onMessage("error", "Voice was stopped by the device. Close and reopen the guide.")}
    onError={() => onMessage("error", "Voice audio could not load. Close and reopen the guide.")}
    onMessage={e => { try { const data = JSON.parse(e.nativeEvent.data); if (data.channel === "benchmark-voice") onMessage(data.type, data.payload, data.callId); } catch {} }} /></View>;
});
