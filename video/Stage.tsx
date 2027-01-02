import { useEffect, useState } from "react";
import { MousePointer2 } from "lucide-react";
import { Pen } from "./parts";
import { Buku } from "./scenes/Buku";
import { Catat } from "./scenes/Catat";
import { Ipad } from "./scenes/Ipad";
import { KataBaru } from "./scenes/KataBaru";
import { LatihanTulis } from "./scenes/LatihanTulis";
import { Penutup } from "./scenes/Penutup";
import { Quiz } from "./scenes/Quiz";

/** Urutan dan durasi (ms). render.mjs membaca daftar ini lewat window.__scenes. */
const SCENES = [
  { View: Buku, ms: 5000 },
  { View: Catat, ms: 12000 },
  { View: LatihanTulis, ms: 8000 },
  { View: Ipad, ms: 6000 },
  { View: Quiz, ms: 10000 },
  { View: KataBaru, ms: 4000 },
  { View: Penutup, ms: 7000 },
];
const only = Number(new URLSearchParams(location.search).get("scene")); // ?scene=1..7 = satu bagian saja
const flags = window as unknown as { __videoDone: boolean; __scenes: number[] };
flags.__scenes = SCENES.map((s) => s.ms);

export const Stage = () => {
  const [index, setIndex] = useState(only ? only - 1 : 0);
  const { View, ms } = SCENES[index];
  useEffect(() => {
    document.getElementById("stage")!.inert = true;
    const timer = setTimeout(() => {
      if (only || index === SCENES.length - 1) flags.__videoDone = true;
      else setIndex(index + 1);
    }, ms);
    return () => clearTimeout(timer);
  }, [index, ms]);
  return (
    <div id="stage" className="relative w-[1280px] h-[720px] overflow-hidden">
      <View key={index} offset={SCENES.slice(0, index).reduce((n, s) => n + s.ms, 0)} />
      <div id="pen" className="absolute left-0 top-0 z-20" style={{ visibility: "hidden" }}><Pen /></div>
      <div id="cursor" className="absolute left-0 top-0 z-30" style={{ visibility: "hidden" }}>
        <MousePointer2 size={38} className="relative -left-[3px] -top-[3px] fill-gray-900 text-white drop-shadow-md origin-top-left" />
      </div>
    </div>
  );
};
