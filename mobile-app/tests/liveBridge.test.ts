/** @jest-environment node */
import { runInNewContext } from "node:vm";
import { LIVE_BRIDGE_HTML } from "../src/features/voice/liveBridgeHtml";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}
function harness() {
  const messages: any[] = [], connections: any[] = [];
  const track = { enabled: true, readyState: "live", onended: null, stop: jest.fn(function () { track.readyState = "ended"; }) };
  const media = { getTracks: () => [track], getAudioTracks: () => [track] };
  const button: any = { disabled: false }, audio: any = { pause: jest.fn(), play: jest.fn().mockResolvedValue(undefined) };
  const listeners: Record<string, Function> = {};
  const getUserMedia = jest.fn().mockResolvedValue(media);
  const fetch = jest.fn().mockResolvedValue({ ok: true, text: async () => "answer" });
  class Peer {
    connectionState = "new";
    onconnectionstatechange?: Function;
    channel: any = { readyState: "open", send: jest.fn(), close: jest.fn() };
    constructor() { connections.push(this); }
    addTrack = jest.fn(); close = jest.fn();
    createDataChannel() { return this.channel; }
    async createOffer() { return { sdp: "offer" }; }
    async setLocalDescription() {}
    async setRemoteDescription() { this.channel.onopen?.(); }
  }
  const window: any = { RTCPeerConnection: Peer, ReactNativeWebView: { postMessage: (s: string) => messages.push(JSON.parse(s)) },
    addEventListener: (name: string, fn: Function) => { listeners[name] = fn; } };
  const document = { hidden: false, getElementById: (id: string) => id === "start" ? button : audio,
    addEventListener: (name: string, fn: Function) => { listeners[name] = fn; } };
  runInNewContext(LIVE_BRIDGE_HTML.match(/<script>([\s\S]*?)<\/script>/)![1], {
    window, document, navigator: { mediaDevices: { getUserMedia } }, RTCPeerConnection: Peer,
    AbortController, fetch, setTimeout, clearTimeout,
  });
  return { messages, connections, track, media, button, audio, getUserMedia, fetch, document, listeners,
    start: () => button.onclick(), command: (value: object) => window.benchmarkVoiceCommand(value) };
}
const flush = async () => { await jest.advanceTimersByTimeAsync(0); };
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test("closing while microphone permission is pending stops the late track without connecting", async () => {
  const h = harness(), permission = deferred<any>();
  h.getUserMedia.mockReturnValue(permission.promise);
  const starting = h.start(); h.command({ type: "close" }); permission.resolve(h.media); await starting;
  expect(h.track.readyState).toBe("ended");
  expect(h.messages.map(m => m.type)).toEqual(["starting"]);
  expect(h.fetch).not.toHaveBeenCalled();
});
test("audio stays disabled until context is seeded; stale credentials cannot connect a newer call", async () => {
  const h = harness(); await h.start(); const old = h.messages[0].callId;
  expect(h.track.enabled).toBe(false);
  h.command({ type: "close" }); await h.start();
  const id = h.messages.at(-1).callId;
  h.command({ type: "connect", secret: "obsolete", callId: old }); await flush();
  expect(h.fetch).not.toHaveBeenCalled();
  h.command({ type: "connect", secret: "short-lived", callId: id }); await flush();
  expect(h.messages.at(-1).type).toBe("open");
  expect(h.track.enabled).toBe(false);
  h.command({ type: "ready", callId: id }); expect(h.track.enabled).toBe(true);
  h.command({ type: "mute", muted: true, callId: id }); expect(h.track.enabled).toBe(false);
  h.command({ type: "close" }); expect(h.connections[0].close).toHaveBeenCalled();
  expect(h.track.readyState).toBe("ended");
});
test("permission denial and backgrounding release resources and keep the start control usable", async () => {
  const h = harness(); h.getUserMedia.mockRejectedValueOnce(new Error("denied"));
  await h.start(); expect(h.messages.at(-1).type).toBe("error"); expect(h.button.disabled).toBe(false);
  await h.start(); h.document.hidden = true; h.listeners.visibilitychange();
  expect(h.messages.at(-1).type).toBe("ended"); expect(h.track.readyState).toBe("ended");
  expect(h.button.disabled).toBe(false);
});
test("a recovered brief disconnect stays connected; a sustained disconnect cleans up", async () => {
  const h = harness(); await h.start(); h.command({ type: "connect", secret: "short-lived" }); await flush();
  const pc = h.connections[0]; pc.connectionState = "disconnected"; pc.onconnectionstatechange();
  jest.advanceTimersByTime(2000); pc.connectionState = "connected"; pc.onconnectionstatechange();
  jest.advanceTimersByTime(5000); expect(pc.close).not.toHaveBeenCalled();
  pc.connectionState = "disconnected"; pc.onconnectionstatechange(); jest.advanceTimersByTime(5000);
  expect(pc.close).toHaveBeenCalled(); expect(h.track.readyState).toBe("ended");
  expect(h.messages.at(-1).type).toBe("error");
});
test("closing during an SDP request aborts it and cannot resurrect its connection", async () => {
  const h = harness(), pending = deferred<any>(); h.fetch.mockReturnValue(pending.promise);
  await h.start(); h.command({ type: "connect", secret: "short-lived" }); await flush();
  const signal = h.fetch.mock.calls[0][1].signal;
  h.command({ type: "close" }); expect(signal.aborted).toBe(true);
  pending.resolve({ ok: true, text: async () => "late answer" }); await flush();
  expect(h.messages.some(m => m.type === "open")).toBe(false);
  expect(h.track.readyState).toBe("ended");
});
