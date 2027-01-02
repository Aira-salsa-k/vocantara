/**
 * "resilient" dalam huruf cetak lepas, tiap huruf digambar sendiri (dua e dan dua i sengaja beda),
 * supaya terlihat seperti tulisan orang. Garis dasar y = 0. Isi: [goresan, x, geser y, putaran derajat].
 */
const HAND: [string[], number, number, number][] = [
  [["M1,-31 C2,-21 3,-10 3,1", "M3,-17 C6,-26 13,-33 21,-29"], 0, 0, -2],
  [["M2,-15 C9,-15 18,-17 23,-20 C23,-30 14,-34 7,-28 C-1,-21 0,-3 10,0 C16,2 22,-2 25,-6"], 25, 1, 1],
  [["M20,-28 C14,-34 4,-31 4,-24 C4,-16 19,-17 19,-8 C19,1 7,3 0,-3"], 56, 0, 3],
  [["M2,-29 C3,-19 2,-9 4,1", "M3,-42 C4,-43 5,-42 4,-40"], 84, -1, 0],
  [["M4,-63 C2,-43 2,-20 4,-4 C5,1 8,1 11,-1"], 97, 1, 2],
  [["M3,-28 C2,-18 3,-8 3,0", "M4,-40 C6,-42 7,-40 5,-38"], 115, 0, 3],
  [["M1,-14 C8,-13 17,-15 21,-19 C21,-29 11,-32 5,-26 C-2,-18 1,-1 11,0 C16,1 20,-1 24,-5"], 127, -1, -2],
  [["M2,-29 C4,-19 3,-9 4,1", "M4,-16 C8,-25 15,-31 20,-28 C26,-24 22,-9 25,0"], 158, 0, 0],
  [["M9,-50 C7,-34 7,-17 9,-5 C10,1 16,1 20,-3", "M-3,-31 C5,-32 13,-34 22,-34"], 190, 1, 2],
];
export type Point = [number, number];
/** Goresan dengan garis dasar di (x0, y0) dan skala k. */
export const ink = (x0: number, y0: number, k: number): Point[][] => {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  return HAND.flatMap(([strokes, dx, dy, deg]) =>
    strokes.map((d) => {
      path.setAttribute("d", d);
      const len = path.getTotalLength();
      const steps = Math.max(2, Math.ceil(len / 1.5));
      const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      return Array.from({ length: steps + 1 }, (_, i): Point => {
        const p = path.getPointAtLength((len * i) / steps);
        const [x, y] = [dx + p.x * cos - p.y * sin, dy + p.x * sin + p.y * cos];
        return [x0 + (x - y * 0.06) * k, y0 + (y - x * 0.012) * k];
      });
    }),
  );
};
