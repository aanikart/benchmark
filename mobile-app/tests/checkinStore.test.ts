import AsyncStorage from "@react-native-async-storage/async-storage";
import { listCheckIns, updateCheckIn } from "../src/services/checkins/store";
import { type CheckIn } from "../src/services/checkins/types";
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));
jest.mock("expo-file-system/legacy", () => ({
  documentDirectory: "file:///documents/",
}));
test("reading and updating a legacy recording preserves saved choices and unknown capture date", async () => {
  const legacy: CheckIn = {
    id: "legacy",
    title: "Old reference",
    createdAt: "2025-01-05T00:00:00Z",
    videoUri: "file:///video.mov",
    photoUri: null,
    duration: 20,
    start: 0,
    end: 20,
    referenceId: null,
    setup: {
      placement: "Shelf",
      direction: "Right to left",
      orientation: "Portrait",
      context: "Usual shoes",
    },
    note: "Before",
    bookmark: 7,
  };
  let stored = JSON.stringify([legacy]);
  (AsyncStorage.getItem as jest.Mock).mockImplementation(async () => stored);
  (AsyncStorage.setItem as jest.Mock).mockImplementation(
    async (_key, value) => {
      stored = value;
    },
  );
  const [read] = await listCheckIns();
  expect(read.setup).toEqual(legacy.setup);
  expect(read.setupNotesConfirmed).toBe(false);
  expect(read.recordedOn).toBeNull();
  await updateCheckIn({ ...read, schemaVersion: 2, note: "New note" });
  const [updated] = await listCheckIns();
  expect(updated.setup).toEqual(legacy.setup);
  expect(updated.setupNotesConfirmed).toBe(false);
  expect(updated.createdAt).toBe(legacy.createdAt);
  expect(updated.recordedOn).toBeNull();
  expect(updated.note).toBe("New note");
  expect(updated.bookmark).toBe(7);
});
