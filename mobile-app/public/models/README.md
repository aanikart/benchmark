# Local assets for optional browser joint previews

The browser serves these versioned assets from this app's own origin. It does not download a model or WASM from a CDN at runtime. Native video check-ins do not load these browser files.

- JavaScript package: `@mediapipe/tasks-vision` **1.3.0**, pinned in package/lock files. Its unchanged ES-module bundle is served from `../mediapipe/tasks-vision-1.3.0/vision_bundle.mjs`. A same-origin `bootstrap.js` imports it in the browser and exposes only `FilesetResolver` and `PoseLandmarker` on `window.__benchmarkPoseVision130`. This avoids Metro rewriting MediaPipe's variable runtime imports; no eval or remote script is used. Application imports of the npm package are type-only.
- WASM and loaders: copied unchanged from that package into `../mediapipe/tasks-vision-1.3.0/wasm/`; Apache-2.0 LICENSE and NOTICE accompany them. Both module/standard loaders are preserved for package compatibility (about 29 MB total).
- Model: **Pose Landmarker Lite, float16, version 1**, about 5.6 MB, from [Google's official model artifact](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task).
- Model SHA-256: `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`.
- The [BlazePose GHUM model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf) states Apache License 2.0 and describes limitations, including occluded-point prediction and unsuitable metric-depth uses. The Apache license is retained in `../mediapipe/tasks-vision-1.3.0/LICENSE`.

## Behavior and limits

Check-in review on the web offers **Show estimated joints**, a Knee/Hip/Upper body focus, and **Estimate this paused frame**. Inference is opt-in, local, and frame-by-frame using IMAGE mode, which permits arbitrary scrubbing without pretending to track a gait cycle. Each input retains the source aspect ratio and is resized to at most 640 pixels wide. The app draws normalized image coordinates over the corresponding letterboxed video image.

Playback or seeking clears stale dots. A user must estimate the next paused frame explicitly. There is no continuous inference, stride alignment, angle calculation, gait score, or improvement assessment. Visibility/presence filtering at 0.75 is a display heuristic, not validated measurement accuracy. Out-of-frame/non-finite points are omitted; edges require both endpoints. No-person, multiple-person, insufficient-visible-joint, loading, and unavailable states preserve ordinary video replay. Inference failure never prevents saving or reviewing a clip.

The first overlay use loads same-origin assets. This does not make a fresh, disconnected browser visit available offline: the app and assets must be reachable or already cached by the browser. Saved clips remain in IndexedDB independently of model availability. Native Expo check-ins currently use video-only replay; native MediaPipe integration is not claimed.

## References

- [Google Pose Landmarker documentation](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker): IMAGE mode, local models, single-frame detection, confidence options.
- [Google's pose test](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/python/solutions/pose_test.py): official positive-fixture provenance. Temporary QA uses `https://storage.googleapis.com/mediapipe-assets/pose.jpg`; it is not user data and is not shipped as a personal recording.

Keep model/pipeline changes explicit. The current estimates are transient visual annotations and are not saved or exported as longitudinal measurements. Validation with representative users and gait-specific reference measurements remains outstanding.
