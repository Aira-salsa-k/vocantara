import React from "react";
import { Pause, Play } from "lucide-react";
import type { LandingContent } from "./content";

interface PlayToggleProps {
  t: LandingContent;
  paused: boolean;
  onToggle: () => void;
  className?: string;
}

export const PlayToggle: React.FC<PlayToggleProps> = ({ t, paused, onToggle, className = "" }) => {
  const label = paused ? t.play : t.pause;
  return (
    <button
      type="button"
      data-play-toggle
      onClick={onToggle}
      aria-label={label}
      title={label}
      className={`w-9 h-9 inline-flex items-center justify-center rounded-full bg-white dark:bg-neutral-800 text-indigo-600 dark:text-indigo-300 border border-gray-200 dark:border-neutral-700 ${className}`}
    >
      {paused ? <Play size={16} /> : <Pause size={16} />}
    </button>
  );
};
