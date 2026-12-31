import React, { useRef, useState } from "react";
import { useOnScreen } from "../../hooks/useOnScreen";
import { GuideDemo, type GuideStep } from "../mywords/GuideDemo";
import { FeatureCell } from "./FeatureCell";
import { PlayToggle } from "./PlayToggle";
import { WordsToSentence } from "./WordsToSentence";
import type { LandingContent } from "./content";

const noop = () => {};

/** A step of the "Cara pakai" demo, playing only while it is on screen. */
const LiveDemo: React.FC<{ step: GuideStep; t: LandingContent }> = ({ step, t }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const visible = useOnScreen(ref);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  return (
    <div
      ref={ref}
      className="relative flex-1 min-h-[420px] px-4 pt-2 pb-12 flex items-center justify-center [&>div]:bg-transparent!"
    >
      <GuideDemo
        key={run}
        step={step}
        paused={paused || !visible}
        onCaption={noop}
        onEnd={() => setRun((n) => n + 1)}
      />
      <PlayToggle
        t={t}
        paused={paused}
        onToggle={() => setPaused((p) => !p)}
        className="absolute bottom-3 right-3"
      />
    </div>
  );
};

export const LandingFeatures: React.FC<{ t: LandingContent }> = ({ t }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-gray-200 dark:bg-neutral-700">
    <WordsToSentence t={t} />
    <FeatureCell {...t.myWords} className="bg-gray-50 dark:bg-neutral-900">
      <LiveDemo step="add" t={t} />
    </FeatureCell>
    <FeatureCell {...t.quiz} className="bg-gray-100 dark:bg-[#0f0f0f]">
      <LiveDemo step="quiz" t={t} />
    </FeatureCell>
  </div>
);
