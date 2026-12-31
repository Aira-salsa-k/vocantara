import React, { useRef } from "react";
import { useDemoPlayback } from "../../hooks/useDemoPlayback";
import { HeroPractice } from "./HeroPractice";
import { LiveVocabularyCard } from "./LiveVocabularyCard";
import type { LandingContent } from "./content";
import { sampleWords } from "./samples";

interface HeroCardsProps {
  t: LandingContent;
  active: number;
  onNext: () => void;
}

/** The app's own cards. The practice card plays by itself until a visitor starts using either card. */
export const HeroCards: React.FC<HeroCardsProps> = ({ t, active, onNext }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { playing, paused, toggle, takeOverProps } = useDemoPlayback(ref);
  const sample = sampleWords[active];

  return (
    <div
      ref={ref}
      {...takeOverProps}
      className="w-full flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center sm:items-start lg:items-center xl:items-start justify-center gap-5"
    >
      {/* Too narrow for two cards side by side on phones and small laptops. */}
      <div className="hidden sm:block lg:hidden xl:block w-[272px] shrink-0">
        <LiveVocabularyCard key={sample.id} sample={sample} onDismiss={onNext} />
      </div>
      <div className="w-full max-w-[320px] sm:w-[272px] lg:w-[320px] xl:w-[272px] sm:mt-20 lg:mt-0 xl:mt-20">
        <HeroPractice
          key={sample.id}
          t={t}
          sample={sample}
          playing={playing}
          paused={paused}
          onToggle={toggle}
          onNext={onNext}
        />
      </div>
    </div>
  );
};
