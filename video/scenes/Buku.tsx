import { useState } from "react";
import { $, anim, fadeOut, INOUT, OUT, useScript } from "../actor";
import { Backdrop, Lines, NO_SPLIT } from "../parts";

/** Pose buku 3D. Dibuat besar lalu dikecilkan supaya teksnya tetap tajam saat kamera mendekat. */
const POSES = {
  below: { book: "translate(210px,800px) scale3d(.4,.4,.4) rotateX(4deg) rotateY(-44deg) rotateZ(6deg)", cover: 0, hinge: 104, leaf: 0, thick: 100, edge: 1, ms: 0 },
  closed: { book: "translate(210px,178px) scale3d(.4,.4,.4) rotateX(4deg) rotateY(-28deg) rotateZ(2deg)", cover: 0, hinge: 104, leaf: 0, thick: 100, edge: 1, ms: 900 },
  open: { book: "translate(345px,178px) scale3d(.4,.4,.4) rotateX(4deg) rotateY(-12deg) rotateZ(0deg)", cover: -142, hinge: 50, leaf: -112, thick: 100, edge: 0, ms: 950 },
  close: { book: "translate(210px,170px) scale3d(1,1,1) rotateX(0deg) rotateY(0deg) rotateZ(0deg)", cover: -180, hinge: 0, leaf: -180, thick: 8, edge: 0, ms: 850 },
};

/** Adegan 1: buku masuk, membuka, kamera mendekat ke "resilient". */
export const Buku = ({ offset }: { offset: number }) => {
  const [pose, setPose] = useState<keyof typeof POSES>("below");
  const p = POSES[pose];
  const transition = `transform ${p.ms}ms ${pose === "closed" ? OUT : INOUT}`;
  const leafTransition = `transform ${p.ms}ms ${INOUT} ${pose === "open" ? 120 : 0}ms`;
  const face = "absolute inset-0 [backface-visibility:hidden]";
  useScript(offset, async (a) => {
    anim("#title", [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], 400);
    $("#book").getBoundingClientRect();
    await a.at(30);
    setPose("closed");
    a.sfx("whoosh", -8);
    a.sfx("place", -14, 620);
    await a.at(1100);
    setPose("open");
    a.sfx("cover", -6);
    a.sfx("flip", -5, 380);
    await a.at(2150);
    setPose("close");
    a.sfx("whoosh", -13);
    a.sfx("flip2", -8, 120);
    await a.at(3020);
    a.move($("#she"), 380, 0.3, 0.85);
    await a.at(3420);
    a.move($("#word"), 420, 0.75, 0.85);
    await a.at(3650);
    anim("#mark", [{ opacity: 1, transform: "rotate(-1deg) scaleX(0)" }, { opacity: 1, transform: "rotate(-1deg) scaleX(1)" }], 300, INOUT);
    a.sfx("mark", -6);
    await a.at(3950);
    anim("#ask", [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "scale(1.15)", offset: 0.7 }, { opacity: 1, transform: "scale(1)" }], 260);
    a.sfx("ask", -12);
    await a.at(4700);
    fadeOut("#title", 280);
    fadeOut("#book", 280, "translateY(140px)");
    a.leave(280);
  });
  return (
    <div className="h-full relative overflow-hidden">
      <Backdrop split={NO_SPLIT} box={null} />
      <h1 id="title" className="absolute z-10 top-[52px] inset-x-0 text-center text-[50px] leading-tight font-medium tracking-tight text-gray-900">Ketemu kata yang nggak kamu ngerti?</h1>
      <div id="book" className="absolute inset-0" style={{ perspective: 2200, perspectiveOrigin: "50% 50%" }}>
        <div className="absolute left-0 top-0 w-[860px] h-[1160px] [transform-style:preserve-3d]" style={{ transform: p.book, transformOrigin: "50% 0", transition }}>
          {/* sampul belakang dan bayangan */}
          <div className="absolute inset-0 rounded-r-[22px] bg-indigo-700" style={{ boxShadow: "50px 70px 110px rgba(30,27,75,.38)" }} />
          {/* tepi kertas di sisi kanan */}
          <div className="absolute top-[14px] bottom-[14px] right-[14px]" style={{ width: 100, opacity: p.edge, transition: "opacity 200ms", transformOrigin: "100% 50%", transform: "rotateY(90deg)", background: "repeating-linear-gradient(90deg,#f9fafb 0 5px,#d1d5db 5px 7px)" }} />
          {/* halaman kanan */}
          <div className="absolute top-[14px] bottom-[14px] left-0 right-[14px] rounded-r-[12px] bg-white" style={{ transform: `translateZ(${p.thick}px)`, transition, backgroundImage: "linear-gradient(90deg,#d1d5db 0,#f3f4f6 4%,#fff 13%)" }}>
            <div className="absolute left-[110px] right-[80px] top-[64px]">
              <p className="font-serif text-[25px] text-gray-400 mb-8">Chapter Seven</p>
              <Lines widths={[100, 62]} />
              <p className="font-serif text-[62px] leading-[1.4] text-gray-900 my-10 whitespace-nowrap">
                <span id="she">She</span> stayed{" "}
                <span id="word" className="relative inline-block">
                  <span id="mark" className="absolute -inset-x-2 top-[12px] bottom-[6px] rounded-[3px_9px_4px_8px] bg-yellow-300 origin-left opacity-0" />
                  <span className="relative">resilient</span>
                  <span id="ask" className="opacity-0 absolute -top-7 -right-12 w-14 h-14 rounded-full bg-indigo-600 text-white font-sans text-[32px] font-semibold flex items-center justify-center leading-none shadow-lg">?</span>
                </span>
                <br />through every storm.
              </p>
              <Lines widths={[100, 94, 98, 90, 97, 93, 99, 91, 96, 58, 100, 95, 92, 98, 90, 97, 94, 99, 72]} />
            </div>
          </div>
          {/* selembar halaman yang ikut membuka */}
            <div className="absolute top-[14px] bottom-[14px] left-0 right-[14px] [transform-style:preserve-3d]" style={{ transformOrigin: "0 50%", transform: `translateZ(${p.thick + 2}px) rotateY(${p.leaf}deg)`, transition: leafTransition }}>
              <div className={`${face} rounded-r-[12px]`} style={{ background: "linear-gradient(90deg,#d1d5db,#f9fafb 20%,#fff)" }} />
              <div className={`${face} rounded-l-[12px]`} style={{ transform: "rotateY(180deg)", background: "linear-gradient(270deg,#d1d5db,#f3f4f6 12%,#fff 45%,#f3f4f6)" }} />
            </div>
          {/* sampul depan */}
          <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transformOrigin: "0 50%", transform: `translateZ(${p.hinge}px) rotateY(${p.cover}deg)`, transition }}>
            <div className={`${face} rounded-r-[22px] rounded-l-[8px] bg-indigo-600 text-white`} style={{ backgroundImage: "linear-gradient(90deg,rgba(0,0,0,.28) 0,rgba(255,255,255,.12) 3.5%,rgba(0,0,0,.22) 6.5%,transparent 9%,rgba(255,255,255,.07) 60%,transparent)" }}>
              <div className="absolute left-[130px] right-[80px] top-[130px]">
                <p className="font-serif text-[118px] leading-[1.08] tracking-tight">Through<br />Every<br />Storm</p>
                <span className="block mt-16 w-[110px] h-[8px] rounded-full bg-yellow-300" />
              </div>
              <p className="absolute left-[130px] bottom-[110px] font-serif text-[44px] text-indigo-200">A novel</p>
            </div>
            <div className={`${face} rounded-l-[22px] bg-indigo-700`} style={{ transform: "rotateY(180deg)" }}>
              <div className="absolute inset-[18px] right-0 rounded-l-[10px] bg-indigo-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
