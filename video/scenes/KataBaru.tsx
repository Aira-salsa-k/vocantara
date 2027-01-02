import { useState } from "react";
import { VocabularyCard } from "../../src/components/home/VocabularyCard";
import { sampleWords } from "../../src/components/landing/samples";
import type { Vocabulary } from "../../src/types/vocabulary";
import { $, anim, fadeIn, fadeOut, useScript } from "../actor";
import { Backdrop, MAC, MacWindow, noop, NO_SPLIT, SPLIT, type Box } from "../parts";

const extra = (word: string, pronunciation: string, meaning: string, example: string) =>
  ({ id: word, word, partOfSpeech: "adjective", pronunciation, meaning, example }) as Vocabulary;
const FIVE: Vocabulary[] = [
  extra("kind", "/kaɪnd/", "Friendly and caring about other people.", "It was kind of you to help."),
  ...sampleWords,
  extra("curious", "/ˈkjʊəriəs/", "Wanting to know or learn about something.", "He is curious about the world."),
];
const WIDE: Box = [60, 178, 1220, 672];

/** Adegan 8: lima kartu kata muncul bergantian. */
export const KataBaru = ({ offset }: { offset: number }) => {
  const [bg, setBg] = useState<{ split: number; box: Box }>({ split: SPLIT, box: MAC });
  useScript(offset, async (a) => {
    $("#stage").getBoundingClientRect();
    setBg({ split: NO_SPLIT, box: WIDE });
    fadeIn("#title", 400);
    anim("#device", [{ opacity: 0, transform: "translateY(260px)" }, { opacity: 1, transform: "none" }], 550);
    await a.at(550);
    a.sfx("click", -4);
    for (const [i, el] of document.querySelectorAll("#five > *").entries()) {
      await a.at(650 + i * 120);
      anim(el, [{ opacity: 0, transform: "translateY(46px) scale(.94)" }, { opacity: 1, transform: "none" }], 420);
      a.sfx("pop", -9);
    }
    await a.at(3700);
    fadeOut("#title", 280);
    fadeOut("#device", 280, "translateY(40px)");
  });
  return (
    <>
      <Backdrop {...bg} />
      <h1 id="title" className="absolute inset-x-0 top-10 text-center text-[50px] leading-[1.12] font-medium tracking-tight text-gray-900 opacity-0">
        Butuh kata baru?<br />Sekali klik, dapat 5
      </h1>
      <div id="device" className="absolute left-[60px] top-[178px] opacity-0">
        <MacWindow width={1160} height={494} path="/app">
          <div id="five" className="absolute top-5 left-1/2 flex gap-3 w-[1318px] origin-top" style={{ transform: "translateX(-50%) scale(0.86)" }}>
            {FIVE.map((item) => (
              <div key={item.id} className="w-[254px] shrink-0 opacity-0">
                <VocabularyCard item={item} filterInfo={null} onDelete={noop} onTranslatePart={noop} translating={{}} translations={{}} practiceInput="" onPracticeInputChange={noop} />
              </div>
            ))}
          </div>
        </MacWindow>
      </div>
    </>
  );
};
