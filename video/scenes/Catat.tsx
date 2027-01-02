import { useCallback, useState } from "react";
import { HomeActions } from "../../src/components/home/HomeActions";
import { HomeProgressBar } from "../../src/components/home/HomeProgressBar";
import { VocabularyCard } from "../../src/components/home/VocabularyCard";
import { sampleWords } from "../../src/components/landing/samples";
import { AddWordForm } from "../../src/components/mywords/AddWordForm";
import { CustomWordCard } from "../../src/components/mywords/CustomWordCard";
import { $, anim, fadeIn, fadeOut, guide, INOUT, useScript } from "../actor";
import { Backdrop, MAC, MacRight, never, noop, NO_SPLIT, SPLIT, Title, WORD, type Box } from "../parts";

const ICON: Box = [740, 190, 1000, 450];
const Progress = () => <HomeProgressBar progressWords={12} progressLevel={1} progressPercent={40} levelThresholds={[0, 30, 60]} />;

/** Adegan 2 dan 3: klik ikon aplikasi, masuk ke Kata Saya, catat kata, lalu bergulir ke kartu latihannya. */
export const Catat = ({ offset }: { offset: number }) => {
  const [bg, setBg] = useState<{ split: number; box: Box | null }>({ split: NO_SPLIT, box: null });
  const [page, setPage] = useState<"home" | "words">("home");
  const [saved, setSaved] = useState(false);
  const save = useCallback(async () => setSaved(true), []);
  useScript(offset, async (a) => {
    $("#stage").getBoundingClientRect();
    await a.at(20);
    setBg({ split: SPLIT, box: ICON });
    fadeIn("#t1", 400);
    anim("#app", [{ opacity: 0, transform: "translateY(50px) scale(.8)" }, { opacity: 1, transform: "none" }], 500);
    a.sfx("pop", -8, 120);
    await a.at(700);
    a.move($("#app img"), 800);
    await a.at(1650);
    a.click();
    anim("#app", [{ transform: "scale(1)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }], 240, "ease-in-out");
    await a.at(1900);
    // Ikon membesar jadi jendela.
    setBg({ split: SPLIT, box: MAC });
    anim("#app", [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.9)" }], 380, INOUT);
    anim("#device", [{ opacity: 0, transform: "scale(.36)" }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: "none" }], 480, INOUT);
    a.sfx("whoosh", -9);
    await a.at(2080);
    fadeOut("#t1", 180);
    fadeIn("#t2", 320, undefined, 180);
    await a.at(2650);
    a.move($('a[href="/my-words"]'), 700);
    await a.at(3500);
    a.click();
    await a.at(3700);
    fadeOut("#page", 140, "none");
    await a.at(3850);
    setPage("words");
    await a.at(3870);
    fadeIn("#page", 300);
    await a.at(4350);
    a.move(guide("word"), 650, 0.5);
    await a.at(5200);
    a.click(() => a.focus("word"));
    fadeOut("#t2", 180);
    fadeIn("#t3", 320, undefined, 180);
    await a.at(5350);
    a.move(guide("word"), 300, 0.8, 0.9);
    const typed = await a.type("word", "resilient", 5600, 110);
    // Form asli: arti muncul 1300 ms setelah ketikan terakhir, tersimpan 2000 ms kemudian.
    await a.at(typed + 1300);
    a.focus("word", false);
    a.sfx("pop", -7);
    await a.at(typed + 3300);
    a.sfx("good", -11);
    await a.at(typed + 3900);
    anim("#words", [{ transform: "none" }, { transform: "translateY(-389px)" }], 700, INOUT);
    a.leave(450);
    a.sfx("whoosh", -16);
    await a.at(11700);
    // Hanya kartu latihan yang tersisa; adegan berikutnya membesarkannya dari posisi ini.
    document.querySelectorAll("#words > :not(#card)").forEach((el) => fadeOut(el, 260, "none"));
    fadeOut("#t3", 260);
  });
  return (
    <>
      <Backdrop {...bg} />
      <Title id="t1" wait>Catat di<br />Vocantara</Title>
      <Title id="t2" wait>Buka menu<br />Kata Saya</Title>
      <Title id="t3" wait>Catat. Artinya<br />terisi otomatis.</Title>
      <div className="[&>#device]:opacity-0">
        <MacRight path={page === "home" ? "/app" : "/my-words"}>
          <div id="page" className="absolute inset-0">
            {page === "home" ? (
              <div className="absolute left-0 top-0 origin-top-left" style={{ width: 838, transform: "scale(0.84)" }}>
                <HomeActions loading={false} onGenerate={noop} onClear={noop} />
                <Progress />
                <div className="grid grid-cols-3 gap-3 px-5">
                  {sampleWords.map((item) => (
                    <VocabularyCard key={item.id} item={item} filterInfo={null} onDelete={noop} onTranslatePart={noop} translating={{}} translations={{}} practiceInput="" onPracticeInputChange={noop} />
                  ))}
                </div>
              </div>
            ) : (
              <div id="words" className="absolute inset-x-0 top-0 flex flex-col items-center">
                <div className="w-full h-[120px]"><Progress /></div>
                <div className="w-[490px] h-[470px]">
                  <div className="origin-top" style={{ transform: "scale(1.24)" }}>
                    <AddWordForm demoTranslation="tangguh" isDuplicate={never} onAdd={save} />
                  </div>
                </div>
                {saved && (
                  <div id="card" className="pop-in w-[420px] origin-top" style={{ marginTop: 20 }}>
                    <div className="origin-top" style={{ transform: "scale(1.3)" }}>
                      <CustomWordCard demo item={WORD} onDelete={noop} onWriteCorrect={noop} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </MacRight>
      </div>
      <div id="app" className="absolute left-[740px] top-[190px] w-[260px] opacity-0">
        <img src="/web-app-manifest-512x512.png" alt="" className="w-[260px] h-[260px] rounded-[58px] shadow-[0_34px_60px_-14px_rgba(30,27,75,0.6)] ring-1 ring-black/10" />
        <p className="mt-7 text-center text-[30px] font-medium text-gray-900">Vocantara</p>
      </div>
    </>
  );
};
