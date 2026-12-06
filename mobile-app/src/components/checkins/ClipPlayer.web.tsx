import { PoseFrame } from "./PoseFrame.web";
import { forwardRef, useImperativeHandle, useRef } from "react";
export interface ClipHandle {
  seek: (time: number) => void;
  play: () => void;
  pause: () => void;
}
export interface ClipProps {
  uri: string;
  allowPose?: boolean;
  onDuration?: (d: number) => void;
  onTime?: (t: number) => void;
  onError?: () => void;
  onEnd?: () => void;
}
export const ClipPlayer = forwardRef<ClipHandle, ClipProps>(
  ({ uri, onDuration, onTime, onError, onEnd, allowPose }, ref) => {
    const video = useRef<HTMLVideoElement>(null);
    useImperativeHandle(ref, () => ({
      seek: (t) => {
        if (video.current) video.current.currentTime = t;
      },
      play: () => {
        if (video.current) video.current.playbackRate = 1;
        void video.current?.play().catch(() => {});
      },
      pause: () => video.current?.pause(),
    }));
    return (
      <div style={{ position: "relative", width: "100%" }}>
        <video
          ref={video}
          src={uri}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => onDuration?.(e.currentTarget.duration)}
          onTimeUpdate={(e) => onTime?.(e.currentTarget.currentTime)}
          onError={onError}
          onEnded={onEnd}
          style={{
            position: "relative",
            zIndex: 1,
            width: "100%",
            height: 240,
            objectFit: "contain",
            background: "#263c30",
            borderRadius: 14,
          }}
        />
        {allowPose ? <PoseFrame key={uri} video={video} /> : null}
      </div>
    );
  },
);
