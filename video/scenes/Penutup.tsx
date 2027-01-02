import { useState } from "react";
import { CustomWordCard } from "../../src/components/mywords/CustomWordCard";
import { Landing } from "../../src/pages/Landing";
import { $, anim, fadeIn, fadeOut, useScript } from "../actor";
import { Backdrop, MacWindow, noop, NO_SPLIT, Tablet, WORD, type Box } from "../parts";

const WIDE: Box = [60, 178, 1220, 672];
const LANDING: Box = [60, 44, 1220, 676];

/** Adegan 9: halaman awal asli, lalu judul, alamat, dan tablet. Diam 2 detik di akhir. */
export const Penutup = ({ offset }: { offset: number }) => {
  const [bg, setBg] = useState<{ split: number; box: Box | null }>({ split: NO_SPLIT, box: WIDE });
  const [landing, setLanding] = useState(true);
  useScript(offset, async (a) => {
    $("#stage").getBoundingClientRect();
    setBg({ split: NO_SPLIT, box: LANDING });
    anim("#device", [{ opacity: 0, transform: "translateY(260px)" }, { opacity: 1, transform: "none" }], 550);
    a.sfx("whoosh", -9);
    // Kartu di hero mengetik sendiri; bunyikan tombolnya saat isiannya berubah.
    let keys = 0;
    const started = performance.now();
    const onInput = () => a.sfx(`key${1 + (keys++ % 6)}`, -11, performance.now() - started - a.time);
    $("#device").addEventListener("input", onInput);
    await a.at(2250);
    fadeOut("#device", 280, "scale(.94)");
    await a.at(2500);
    setLanding(false);
    setBg({ split: 640, box: null });
    a.sfx("whoosh", -10);
    $('#tablet button[title="Tulis dengan pen"]').click();
    fadeIn("#brand", 350);
    fadeIn("#title", 400, undefined, 100);
    anim("#tablet", [{ opacity: 1, transform: "translateX(640px)" }, { opacity: 1, transform: "none" }], 550);
    await a.at(2950);
    a.penIn(300);
    await a.at(3250);
    fadeIn("#cta", 350);
    await a.write(3350, 1150, false);
    a.penOut(200, 1150, 420);
    a.sfx("end", -13);
  });
  return (
    <>
      <Backdrop {...bg} />
      {landing && (
        <div id="device" className="absolute left-[60px] top-11 opacity-0">
          <MacWindow width={1160} height={632} path="">
            <div className="absolute left-0 top-0 w-[1280px] origin-top-left" style={{ transform: "scale(0.90625)" }}><Landing /></div>
          </MacWindow>
        </div>
      )}
      <div className="absolute left-16 top-[104px] w-[560px]">
        <div id="brand" className="flex items-center gap-3 opacity-0">
          <img src="/vocantara_logo.png" alt="" className="h-12" />
          <span className="text-[30px] font-bold text-indigo-600">Vocantara</span>
        </div>
        <h1 id="title" className="mt-10 text-[64px] leading-[1.08] font-medium tracking-tight text-gray-900 opacity-0">Hafal kosakata<br />Inggris lewat<br />menulis</h1>
        <div id="cta" className="opacity-0">
          <div className="mt-10 inline-flex items-center h-[62px] px-7 rounded-lg bg-indigo-600 text-white text-[27px] font-semibold">vocantara-dev.vercel.app</div>
          <p className="mt-4 text-[23px] text-gray-600">Coba sekarang, tanpa login</p>
        </div>
      </div>
      <div className="absolute left-[641px] top-[21px] w-[619px] h-[679px] overflow-hidden">
        <div id="tablet" className="absolute left-[32px] top-[101px] opacity-0">
          <Tablet width={556} height={476}>
            <div className="w-[420px] shrink-0" style={{ transform: "scale(1.16)" }}>
              <CustomWordCard demo item={{ ...WORD, writeCount: 2 }} onDelete={noop} onWriteCorrect={noop} />
            </div>
          </Tablet>
        </div>
      </div>
    </>
  );
};
