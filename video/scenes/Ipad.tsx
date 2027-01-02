import { useState } from "react";
import { CustomWordCard } from "../../src/components/mywords/CustomWordCard";
import { $, anim, fadeIn, fadeOut, useScript } from "../actor";
import { Backdrop, MAC, noop, Scale, SPLIT, Tablet, Title, WORD, type Box } from "../parts";

const TABLET: Box = [508, 65, 1232, 655];

/** Adegan 5: menulis dengan pen di tablet. */
export const Ipad = ({ offset }: { offset: number }) => {
  const [box, setBox] = useState(MAC);
  const [item, setItem] = useState({ ...WORD, writeCount: 2 });
  useScript(offset, async (a) => {
    $("#stage").getBoundingClientRect();
    $('button[title="Tulis dengan pen"]').click();
    setBox(TABLET);
    fadeIn("#title", 400);
    anim("#tablet", [{ opacity: 1, transform: "translateX(800px)" }, { opacity: 1, transform: "none" }], 600);
    await a.at(650);
    a.penIn(450);
    const end = await a.write(1150, 2100);
    a.penOut(700, 1120, 560);
    // Pad asli: 700 ms setelah pen diangkat tulisan dibaca, 600 ms kemudian hasilnya keluar.
    await a.at(end + 1310);
    a.sfx("good", -11);
    a.penOut(500);
    await a.at(5650);
    fadeOut("#title", 300);
    fadeOut("#tablet", 330, "translateX(-460px)");
    a.sfx("whoosh", -10);
  });
  return (
    <>
      <Backdrop split={SPLIT} box={box} />
      <Title wait>Pakai iPad?<br />Tulis pakai pen</Title>
      <div id="tablet" className="absolute left-[508px] top-[65px] opacity-0">
        <Tablet width={724} height={590}>
          <Scale width={450} by={1.36}>
            <CustomWordCard demo item={item} onDelete={noop} onWriteCorrect={() => setItem((p) => ({ ...p, writeCount: p.writeCount + 1 }))} />
          </Scale>
        </Tablet>
      </div>
    </>
  );
};
