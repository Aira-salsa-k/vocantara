import { useState } from "react";
import { WordQuiz } from "../../src/components/mywords/WordQuiz";
import { $, anim, fadeIn, fadeOut, guide, useScript } from "../actor";
import { Backdrop, MAC, MacRight, noop, Scale, SPLIT, Title, WORDS, type Box } from "../parts";

const TABLET: Box = [508, 65, 1232, 655];

/** Adegan 6 dan 7: balik kartu, lalu soal yang dibantu contekan petir. */
export const Quiz = ({ offset }: { offset: number }) => {
  const [box, setBox] = useState(TABLET);
  const [ring, setRing] = useState<{ x: number; y: number } | null>(null);
  useScript(offset, async (a) => {
    $("#stage").getBoundingClientRect();
    setBox(MAC);
    fadeIn("#t1", 400);
    anim("#device", [{ transform: "translateX(800px)" }, { transform: "none" }], 600);
    await a.at(600);
    a.move(guide("flip"), 600);
    await a.at(1300);
    a.click(() => guide("flip").click());
    a.sfx("flip2", -7, 60);
    await a.at(2300);
    a.move(guide("remember"), 600);
    await a.at(3250);
    a.click(() => guide("remember").click());
    await a.at(3900);
    fadeOut("#t1", 180);
    fadeIn("#t2", 320, undefined, 180);
    await a.at(4150);
    const zap = $('button[aria-label^="Lihat contekan"]');
    a.move(zap, 700, 0.5, 0.5);
    await a.at(4700);
    zap.style.cssText = "opacity:1;transition:opacity 200ms"; // sama dengan tampilan hover aslinya
    const b = zap.getBoundingClientRect();
    setRing({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
    await a.at(5700);
    a.click(() => zap.click());
    setRing(null);
    a.sfx("zap", -7, 40);
    await a.at(6350);
    a.move(guide("answer"), 450, 0.75);
    await a.at(6900);
    a.click(() => a.focus("answer"));
    const end = await a.type("answer", "resilient", 7050, 65);
    await a.at(end + 120);
    a.move(guide("check"), 420);
    await a.at(8220);
    a.focus("answer", false);
    a.click(() => guide("check").click());
    a.sfx("good", -11, 60);
    await a.at(9250);
    a.leave(350);
    await a.at(9650);
    fadeOut("#t2", 300);
    fadeOut("#device", 330, "translateX(-460px)");
    a.sfx("whoosh", -10);
  });
  return (
    <>
      <Backdrop split={SPLIT} box={box} />
      <Title id="t1" wait>Uji ingatanmu<br />lewat quiz</Title>
      <Title id="t2" wait>Lupa? Klik petir,<br />lihat contekan</Title>
      <MacRight>
        <Scale width={560} by={1.04}>
          <div className="relative h-[556px] [&>.fixed]:bg-transparent [&>.fixed]:backdrop-blur-none [&>.fixed]:p-0">
            <WordQuiz words={WORDS} onFinish={noop} onClose={noop} />
          </div>
        </Scale>
      </MacRight>
      {ring && <span className="pop-in absolute w-[84px] h-[84px] -ml-[42px] -mt-[42px] rounded-full border-[5px] border-yellow-400" style={{ left: ring.x, top: ring.y }} />}
    </>
  );
};
