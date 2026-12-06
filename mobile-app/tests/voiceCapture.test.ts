import { startQuestion } from "../src/features/voice/capture";

let mockAppState = "active";
const mockWatchAppState = jest.fn();
jest.mock("react-native", () => ({
  AppState: { get currentState() { return mockAppState; }, addEventListener: (...args: unknown[]) => mockWatchAppState(...args) },
}));

const mockPermission = jest.fn();
const mockStart = jest.fn();
const mockStop = jest.fn();
const mockRelease = jest.fn();
const mockRemove = jest.fn();

jest.mock("expo-audio", () => ({
  requestRecordingPermissionsAsync: () => mockPermission(),
  AudioModule: { AudioStream: class {
    addListener() { return { remove: mockRemove }; }
    start() { return mockStart(); }
    stop() { mockStop(); }
    release() { mockRelease(); }
  } },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockAppState = "active";
  mockPermission.mockResolvedValue({ granted: true });
  mockStart.mockResolvedValue(undefined);
});

test("denied permission leaves the native stream closed and permits a retry", async () => {
  mockPermission.mockResolvedValueOnce({ granted: false });
  await expect(startQuestion(new AbortController().signal)).rejects.toThrow(/Microphone access/);
  expect(mockStart).not.toHaveBeenCalled();
  expect(mockStop).not.toHaveBeenCalled();
  const next = await startQuestion(new AbortController().signal);
  next.cancel();
  next.cancel();
  expect(mockStop).toHaveBeenCalledTimes(1);
  expect(mockRelease).toHaveBeenCalledTimes(1);
});

test("a cancelled native startup releases the microphone before a rapid retry starts", async () => {
  let announceStart!: () => void;
  let finishStart!: () => void;
  const starting = new Promise<void>(resolve => { announceStart = resolve; });
  const pendingStart = new Promise<void>(resolve => { finishStart = resolve; });
  mockStart.mockImplementationOnce(() => { announceStart(); return pendingStart; });
  const first = new AbortController();
  const abandoned = startQuestion(first.signal);
  await starting;
  first.abort();
  const retry = startQuestion(new AbortController().signal);
  expect(mockStart).toHaveBeenCalledTimes(1);
  finishStart();
  await expect(abandoned).rejects.toThrow(/Cancelled/);
  const second = await retry;
  expect(mockRelease.mock.invocationCallOrder[0]).toBeLessThan(mockStart.mock.invocationCallOrder[1]);
  second.cancel();
  expect(mockRelease).toHaveBeenCalledTimes(2);
  expect(mockRemove).toHaveBeenCalledTimes(2);
});

test("granting the Android permission dialog waits for the foreground before opening the stream", async () => {
  mockAppState = "background";
  const notifyDialog = jest.fn();
  let resume!: (state: string) => void;
  let subscribed!: () => void;
  const observing = new Promise<void>(resolve => { subscribed = resolve; });
  mockWatchAppState.mockImplementationOnce((_, cb) => {
    resume = cb;
    subscribed();
    return { remove: jest.fn() };
  });
  const mic = startQuestion(new AbortController().signal, notifyDialog);
  await observing;
  expect(mockStart).not.toHaveBeenCalled();
  expect(notifyDialog.mock.calls).toEqual([[true]]);
  mockAppState = "active";
  resume("active");
  const recording = await mic;
  expect(notifyDialog.mock.calls).toEqual([[true], [false]]);
  expect(mockStart).toHaveBeenCalledTimes(1);
  recording.cancel();
});
