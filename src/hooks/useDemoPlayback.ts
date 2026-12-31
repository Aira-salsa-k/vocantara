import { useEffect, useState, type RefObject, type SyntheticEvent } from "react";
import { useOnScreen } from "./useOnScreen";

/**
 * Playback of a self-playing demo that visitors can also use themselves.
 * It runs while `ref` is on screen, and stops when a field or button in it is used
 * (spread `takeOverProps` on the usable area). It starts again after scrolling away and back,
 * unless it was paused with the pause button.
 */
export const useDemoPlayback = (ref: RefObject<HTMLElement | null>) => {
  const visible = useOnScreen(ref);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [takenOver, setTakenOver] = useState(false);
  const stopped = paused || takenOver;

  useEffect(() => {
    if (!visible) setTakenOver(false);
  }, [visible]);

  const takeOver = (e: SyntheticEvent) => {
    const control = (e.target as HTMLElement).closest("button, input, textarea");
    if (control && !control.hasAttribute("data-play-toggle")) setTakenOver(true);
  };

  return {
    playing: visible && !stopped,
    paused: stopped,
    toggle: () => {
      setPaused(!stopped);
      setTakenOver(false);
    },
    // Clicks and focus only: touching a card to scroll must not stop the demo.
    takeOverProps: { onClick: takeOver, onFocus: takeOver },
  };
};
