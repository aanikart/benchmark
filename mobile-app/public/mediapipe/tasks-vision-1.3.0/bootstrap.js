// Same-origin browser module entry. Metro must not transform MediaPipe's runtime imports.
import { FilesetResolver, PoseLandmarker } from './vision_bundle.mjs';
// A versioned, narrowly scoped namespace consumed by services/checkins/pose.web.ts.
window.__benchmarkPoseVision130 = Object.freeze({ FilesetResolver, PoseLandmarker });
