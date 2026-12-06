import type { PoseLandmarker } from "@mediapipe/tasks-vision";

// MediaPipe's WASM prints this informational initialization line to stderr.
// Expo otherwise displays it as a red error toast. Match only this exact INFO
// message; real inference/runtime errors continue through the normal LogBox.
if (__DEV__) {
  const LogBox = require("@expo/log-box/LogBox").default as {
    ignoreLogs: (patterns: RegExp[]) => void;
  };
  LogBox.ignoreLogs([
    /^INFO: Created TensorFlow Lite XNNPACK delegate for CPU\.\s*$/,
  ]);
}
type VisionNamespace = Pick<
  typeof import("@mediapipe/tasks-vision"),
  "FilesetResolver" | "PoseLandmarker"
>;
declare global {
  interface Window {
    __benchmarkPoseVision130?: VisionNamespace;
  }
}
let moduleLoading: Promise<VisionNamespace> | undefined;
function loadVisionModule(): Promise<VisionNamespace> {
  if (window.__benchmarkPoseVision130)
    return Promise.resolve(window.__benchmarkPoseVision130);
  if (!moduleLoading) {
    moduleLoading = new Promise<VisionNamespace>((resolve, reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src = "/mediapipe/tasks-vision-1.3.0/bootstrap.js";
      const timeout = setTimeout(() => {
        script.remove();
        reject(new Error("Vision module loading timed out"));
      }, 15000);
      script.onload = () => {
        clearTimeout(timeout);
        if (window.__benchmarkPoseVision130)
          resolve(window.__benchmarkPoseVision130);
        else reject(new Error("Vision module did not initialize"));
      };
      script.onerror = () => {
        clearTimeout(timeout);
        script.remove();
        reject(new Error("Vision module could not load"));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      moduleLoading = undefined;
      throw error;
    });
  }
  return moduleLoading;
}
let loading: Promise<PoseLandmarker> | undefined;
let instance: PoseLandmarker | undefined;
let generation = 0;
export async function getPoseLandmarker() {
  if (!loading) {
    const currentGeneration = generation;
    loading = (async () => {
      const { FilesetResolver, PoseLandmarker } = await loadVisionModule();
      const files = await FilesetResolver.forVisionTasks(
        "/mediapipe/tasks-vision-1.3.0/wasm",
      );
      const model = await PoseLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath:
            "/models/pose-landmarker-lite-v1/pose_landmarker_lite.task",
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        numPoses: 2,
        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        outputSegmentationMasks: false,
      });
      if (currentGeneration !== generation) {
        model.close();
        throw new Error("Page closed while model was loading");
      }
      instance = model;
      return model;
    })().catch((e) => {
      if (currentGeneration === generation) loading = undefined;
      throw e;
    });
  }
  return loading;
}
if (typeof window !== "undefined")
  window.addEventListener("pagehide", () => {
    generation++;
    instance?.close();
    instance = undefined;
    loading = undefined;
  });
