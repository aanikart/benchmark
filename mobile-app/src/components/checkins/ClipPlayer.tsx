import { forwardRef, useEffect, useImperativeHandle } from "react";
import { useVideoPlayer, VideoView } from "expo-video";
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
  ({ uri, onDuration, onTime, onError, onEnd }, ref) => {
    const player = useVideoPlayer(uri, (p) => {
      p.timeUpdateEventInterval = 0.1;
    });
    useImperativeHandle(ref, () => ({
      seek: (t) => {
        player.currentTime = t;
      },
      play: () => {
        player.playbackRate = 1;
        player.play();
      },
      pause: () => player.pause(),
    }));
    useEffect(() => {
      const a = player.addListener("sourceLoad", (e) =>
        onDuration?.(e.duration),
      );
      const b = player.addListener("timeUpdate", (e) =>
        onTime?.(e.currentTime),
      );
      const c = player.addListener("statusChange", (e) => {
        if (e.status === "error") onError?.();
      });
      const d = player.addListener("playToEnd", () => onEnd?.());
      return () => {
        a.remove();
        b.remove();
        c.remove();
        d.remove();
      };
    }, [player, onDuration, onTime, onError, onEnd]);
    return (
      <VideoView
        player={player}
        nativeControls
        style={{ height: 240, width: "100%", borderRadius: 14 }}
      />
    );
  },
);
