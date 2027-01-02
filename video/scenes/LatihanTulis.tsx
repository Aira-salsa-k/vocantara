import { useState } from "react";
import { CustomWordCard } from "../../src/components/mywords/CustomWordCard";
import { anim, fadeIn, fadeOut, guide, INOUT, useScript } from "../actor";
import { Backdrop, MAC, MacRight, noop, Scale, SPLIT, Title, WORD } from "../parts";

/** Posisi kartu di akhir adegan "Catat", relatif terhadap tengah jendela (1.3 : 1.48). */
const FROM = "translateY(102.25px) scale(.8784)";

/** Adegan 4: salah ketik, lalu benar 3 kali. */
export const LatihanTulis = ({ offset }: { offset: number }) => {
  const [item, setItem] = useState(WORD);
  useScript(offset, async (a) => {
    fadeIn("#title", 350);
    anim("#grow", [{ transform: FROM }, { transform: "none" }], 450, INOUT);
    await a.at(250);
    a.move(guide("write"), 650, 0.7);
    await a.at(950);
    a.click(() => a.focus("write"));
    const wrong = await a.type("write", "resiliant", 1150, 70);
    await a.at(wrong + 180);
    a.focus("write", false);
    (guide("write") as HTMLInputElement).form!.requestSubmit();
    a.sfx("bad", -9);
    anim("#grow", [0, -7, 7, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })), 320, "ease-in-out");
    await a.at(wrong + 1180);
    a.focus("write");
    let t = await a.erase("write", wrong + 1250, 40);
    for (let i = 1; i <= 3; i++) {
      t = await a.type("write", "resilient", t + (i === 1 ? 150 : 850), 65);
      a.focus("write", false);
      a.sfx(i < 3 ? "ok" : "good", i < 3 ? -12 : -7);
      if (i === 3) break;
      await a.at(t + 780);
      a.focus("write");
    }
    await a.at(7300);
    a.leave(350);
    await a.at(7650);
    fadeOut("#title", 300);
    fadeOut("#device", 330, "translateX(-460px)");
    a.sfx("whoosh", -10);
  });
  return (
    <>
      <Backdrop split={SPLIT} box={MAC} />
      <Title wait>Tulis ulang sampai<br />3 kali benar</Title>
      <MacRight>
        <div id="grow">
          <Scale width={420} by={1.48}>
            <CustomWordCard demo item={item} onDelete={noop} onWriteCorrect={() => setItem((p) => ({ ...p, writeCount: p.writeCount + 1 }))} />
          </Scale>
        </div>
      </MacRight>
    </>
  );
};
