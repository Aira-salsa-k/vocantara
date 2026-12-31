import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Zap } from "lucide-react";
import {
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  ChatBubbleBottomCenterTextIcon,
  PencilIcon,
  QuestionMarkCircleIcon,
  SparklesIcon as SparklesOutline,
} from "@heroicons/react/24/outline";
import { SparklesIcon } from "@heroicons/react/24/solid";
import { HomeFooter } from "../components/home/HomeFooter";
import { HeroCards } from "../components/landing/HeroCards";
import { LandingFeatures } from "../components/landing/LandingFeatures";
import { LandingNav } from "../components/landing/LandingNav";
import { SampleWords } from "../components/landing/SampleWords";
import { WordFan } from "../components/landing/WordFan";
import { landingContent } from "../components/landing/content";
import { sampleWords } from "../components/landing/samples";
import { useLanguage } from "../hooks/useLanguage";

/** Icons for `t.stats`, in the same order. */
const statIcons = [SparklesOutline, ArrowPathIcon, AdjustmentsHorizontalIcon];

/** Look of each step in `t.journey`, getting stronger as the word sticks. */
const journeySteps = [
  { Icon: SparklesOutline, look: "bg-indigo-50 text-indigo-500 dark:bg-indigo-950 dark:text-indigo-300" },
  { Icon: PencilIcon, look: "bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-200" },
  { Icon: QuestionMarkCircleIcon, look: "bg-indigo-200 text-indigo-700 dark:bg-indigo-700 dark:text-white" },
  { Icon: ChatBubbleBottomCenterTextIcon, look: "bg-indigo-600 text-white dark:bg-indigo-500" },
];

/** Hairline between sections, with a small diamond where it meets the frame. */
const Divider = () => (
  <div className="relative z-10 h-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true">
    <span className="absolute -left-[3.5px] -top-[3px] w-[7px] h-[7px] rotate-45 bg-gray-300 dark:bg-neutral-600" />
    <span className="absolute -right-[3.5px] -top-[3px] w-[7px] h-[7px] rotate-45 bg-gray-300 dark:bg-neutral-600" />
  </div>
);

const StartButton: React.FC<{ label: string }> = ({ label }) => (
  <Link
    to="/app"
    className="relative overflow-hidden inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 hover:shadow-[0_0_18px_rgba(99,102,241,0.5)] transition-all duration-700 ease-in-out"
  >
    <span className="absolute inset-0 overflow-hidden pointer-events-none">
      <span className="shine"></span>
    </span>
    <SparklesIcon className="sparkle-icon w-5 h-5 transition-all duration-500 ease-in-out" />
    <span className="relative z-10">{label}</span>
  </Link>
);

export const Landing: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const t = landingContent[language];
  const [activeWord, setActiveWord] = useState(0);
  const nextWord = () => setActiveWord((i) => (i + 1) % sampleWords.length);

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-900 transition-colors">
      {/* Gray body with thin white strips left and right, like the app's main page. */}
      <div className="mx-2 sm:mx-4 lg:mx-0 border-x border-gray-200 dark:border-neutral-700 bg-gray-100 dark:bg-neutral-900">
        <LandingNav t={t} language={language} onLanguageChange={setLanguage} />
        <Divider />

        <section className="grid grid-cols-1 lg:grid-cols-2">
          <div className="min-w-0 flex flex-col px-6 sm:px-10 py-12 lg:py-16 bg-gray-50 dark:bg-neutral-900">
            <h1 className="max-w-lg text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.1] text-gray-900 dark:text-white">
              {t.heroTitle}
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-gray-600 dark:text-neutral-400">{t.heroDesc}</p>
            <div className="mt-8 mb-12 flex flex-wrap gap-3">
              <StartButton label={t.start} />
              <Link
                to="/my-words"
                className="relative overflow-hidden inline-flex items-center justify-center gap-2 h-11 px-6 rounded-md text-sm font-semibold border border-indigo-200 dark:border-indigo-400/40 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 hover:shadow-[0_0_18px_rgba(99,102,241,0.35)] transition-all duration-700 ease-in-out"
              >
                <span className="absolute inset-0 overflow-hidden pointer-events-none">
                  <span className="shine"></span>
                </span>
                <Zap className="sparkle-icon w-5 h-5 fill-current transition-all duration-500 ease-in-out" />
                <span className="relative z-10">{t.openMyWords}</span>
              </Link>
            </div>
            <div className="mt-auto">
              <SampleWords label={t.sampleLabel} active={activeWord} onSelect={setActiveWord} />
            </div>
          </div>
          <div className="min-w-0 flex items-center justify-center px-4 py-10 sm:p-6 bg-gray-100 dark:bg-neutral-950/60 border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-neutral-700">
            <HeroCards t={t} active={activeWord} onNext={nextWord} />
          </div>
        </section>
        <Divider />

        <section>
          <h2 className="sr-only">{t.statsLabel}</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 dark:divide-neutral-700 bg-white dark:bg-neutral-800">
            {t.stats.map(({ value, label }, i) => {
              const Icon = statIcons[i];
              return (
                <div key={value} className="grid grid-cols-[auto_1fr] items-center gap-x-4 px-6 sm:px-5 lg:px-10 py-6">
                  <dt className="col-start-2 row-start-2 font-mono text-[13px] text-gray-600 dark:text-neutral-400">
                    {label}
                  </dt>
                  <dd className="col-start-2 row-start-1 text-2xl font-medium tracking-tight text-indigo-600 dark:text-indigo-300">
                    {value}
                  </dd>
                  <dd
                    aria-hidden="true"
                    className="col-start-1 row-start-1 row-span-2 text-gray-400 dark:text-neutral-500 opacity-50"
                  >
                    <Icon className="w-8 h-8" strokeWidth={1.5} />
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
        <Divider />

        <section>
          <div className="grid lg:grid-cols-2 lg:items-center gap-6 lg:gap-0 px-6 sm:px-10 py-16 sm:py-24 bg-linear-to-b lg:bg-linear-to-r from-indigo-50 dark:from-indigo-950/20 to-indigo-100 dark:to-indigo-950/70">
            <h2 className="max-w-lg text-3xl sm:text-5xl font-medium tracking-tight leading-tight text-balance text-gray-900 dark:text-white">
              {t.featuresTitle}
            </h2>
            <div className="lg:pl-10">
              <p className="text-lg text-gray-600 dark:text-neutral-300">{t.featuresDesc}</p>
              <div className="relative mt-6 max-w-lg">
                {/* One empty card peeking out behind, for depth. */}
                <span
                  className="absolute inset-0 translate-x-3 translate-y-3 rounded-xl border border-indigo-200/50 dark:border-indigo-700"
                  aria-hidden="true"
                />
                <ol className="relative grid grid-cols-4 rounded-xl border border-gray-100 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-lg shadow-indigo-500/10 px-2 sm:px-4 py-6">
                  {t.journey.map((step, i) => {
                    const { Icon, look } = journeySteps[i];
                    return (
                      <li key={step} className="relative flex flex-col items-center px-1 text-center">
                        {i > 0 && (
                          <span
                            className="absolute right-1/2 top-[21px] w-full h-0.5 bg-indigo-100 dark:bg-indigo-900"
                            aria-hidden="true"
                          />
                        )}
                        <span className={`relative z-10 w-11 h-11 flex items-center justify-center rounded-full ${look}`} aria-hidden="true">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="mt-3 text-xs sm:text-sm font-medium leading-snug text-gray-700 dark:text-neutral-200">
                          {step}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
          <Divider />
          <LandingFeatures t={t} />
        </section>
        <Divider />

        {/* On wide screens the cards stick out above the section. */}
        <section className="relative bg-indigo-100 dark:bg-indigo-950 px-6 sm:px-10 py-12 text-center xl:text-left">
          <WordFan className="mb-14 xl:mb-0 xl:absolute xl:z-20 xl:right-14 xl:bottom-14" />
          <h2 className="mx-auto xl:mx-0 max-w-md text-3xl sm:text-4xl font-medium tracking-tight leading-tight text-balance text-gray-900 dark:text-white">
            {t.closingTitle}
          </h2>
          <p className="mt-3 mb-6 text-base sm:text-lg text-gray-700 dark:text-indigo-100">{t.closingDesc}</p>
          <StartButton label={t.start} />
        </section>
      </div>

      <div className="[&>footer]:mt-0">
        <HomeFooter />
      </div>
    </div>
  );
};
