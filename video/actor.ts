import { useEffect } from "react";
import { ink, type Point } from "./hand";

export const $ = (sel: string) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`Tidak ada elemen ${sel}`);
  return el;
};
export const guide = (name: string) => $(`[data-guide="${name}"]`);

export const OUT = "cubic-bezier(.2,.8,.2,1)";
export const INOUT = "cubic-bezier(.45,0,.2,1)";
/** Animasi yang menahan posisi akhirnya. */
export const anim = (target: string | Element, frames: Keyframe[], duration: number, easing = OUT, delay = 0) =>
  (typeof target === "string" ? $(target) : target).animate(frames, { duration, easing, delay, fill: "both" });
export const fadeIn = (target: string | Element, ms = 300, from = "translateY(14px)", delay = 0) =>
  anim(target, [{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], ms, OUT, delay);
export const fadeOut = (target: string | Element, ms = 250, to = "translateY(-10px)") =>
  anim(target, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: to }], ms, INOUT);

type Cue = { t: number; name: string; gain: number; dur?: number };
const cues: Cue[] = ((window as unknown as { __cues: Cue[] }).__cues = []);

const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
const write = (input: HTMLInputElement, text: string) => {
  setValue.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

/** Semua waktu dalam ms sejak adegan mulai. Waktunya mutlak, jadi gambar dan suara tidak bergeser. */
export class Actor {
  private start = performance.now();
  private now = 0;
  get time() {
    return this.now;
  }
  constructor(private offset: number) {}

  async at(ms: number) {
    this.now = ms;
    const wait = this.start + ms - performance.now();
    // Sudah lewat: lanjut saat itu juga, supaya beberapa langkah bisa terjadi dalam satu gambar video.
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
  /** Catat suara pada waktu sekarang (ditambah `after`). Digabung ke video oleh render.mjs. */
  sfx(name: string, gain = 0, after = 0, dur?: number) {
    cues.push({ t: (this.offset + this.now + after) / 1000, name, gain, dur });
  }
  /** Gerakkan kursor ke titik di dalam elemen. Panggilan pertama: kursor masuk dari bawah layar. */
  move(target: HTMLElement | Point, ms = 600, fx = 0.6, fy = 0.6) {
    const cursor = $("#cursor");
    const b = Array.isArray(target) ? { left: target[0], top: target[1], width: 0, height: 0 } : target.getBoundingClientRect();
    const [x, y] = [b.left + b.width * fx, b.top + b.height * fy];
    if (cursor.style.visibility !== "visible") {
      cursor.style.cssText = `visibility:visible;transition:none;transform:translate(${x + 120}px,760px)`;
      cursor.getBoundingClientRect();
    }
    cursor.style.transition = `transform ${ms}ms ${INOUT}`;
    cursor.style.transform = `translate(${x}px,${y}px)`;
  }
  leave(ms = 350) {
    const cursor = $("#cursor");
    cursor.style.transition = `transform ${ms}ms cubic-bezier(.5,0,.9,.6)`;
    cursor.style.transform = `${cursor.style.transform} translate(60px,760px)`;
  }
  /** Klik di tempat kursor berada: riak, kursor menekan, suara, lalu aksinya. */
  click(action?: () => void) {
    const ripple = document.createElement("span");
    ripple.className = "guide-click absolute -left-7 -top-7 w-14 h-14 rounded-full bg-indigo-500";
    $("#cursor").prepend(ripple);
    setTimeout(() => ripple.remove(), 600);
    anim("#cursor svg", [{ transform: "scale(1)" }, { transform: "scale(.82)" }, { transform: "scale(1)" }], 220, "ease-in-out");
    this.sfx("click", -2);
    action?.();
  }
  focus(name: string, on = true) {
    guide(name).toggleAttribute("data-guide-focus", on);
  }
  /** Ketik huruf demi huruf mulai `from`; mengembalikan waktu huruf terakhir. */
  async type(name: string, text: string, from: number, step: number) {
    for (let i = 1; i <= text.length; i++) {
      await this.at(from + (i - 1) * step);
      write(guide(name) as HTMLInputElement, text.slice(0, i));
      this.sfx(`key${1 + ((i * 5 + text.length) % 6)}`, -7 - (i % 3));
    }
    return this.now;
  }
  async erase(name: string, from: number, step: number) {
    const input = guide(name) as HTMLInputElement;
    for (let left = input.value.length - 1, i = 0; left >= 0; left--, i++) {
      await this.at(from + i * step);
      write(input, input.value.slice(0, left));
      this.sfx(`key${1 + (i % 6)}`, -11);
    }
    return this.now;
  }
  /** Pen menulis "resilient" di HandwritingPad asli. `lift` = pen diangkat di akhir, lalu pad membaca tulisan. */
  async write(from: number, ms: number, lift = true) {
    const canvas = $("canvas");
    const box = canvas.getBoundingClientRect();
    const sx = box.width / canvas.offsetWidth;
    const sy = box.height / canvas.offsetHeight;
    const strokes = ink(62, 90, 1.22);
    const fire = (kind: string, [x, y]: Point) =>
      // Pad menggambar y tanpa skala induknya, jadi y dikirim dalam piksel lokal.
      canvas.dispatchEvent(new PointerEvent(kind, { bubbles: true, pointerId: 1, clientX: box.left + x * sx, clientY: box.top + y }));
    const pen = ([x, y]: Point, up = 0) => {
      $("#pen").style.transform = `translate(${box.left + x * sx + up}px,${box.top + y * sy - up}px)`;
    };
    // Waktu dibagi menurut panjang goresan; jeda antargoresan setara 14 titik.
    const gap = 14;
    const total = strokes.reduce((n, s) => n + s.length, 0) + gap * (strokes.length - 1);
    const unit = ms / total;
    let done = 0;
    $("#pen").style.transition = "none";
    for (const [k, stroke] of strokes.entries()) {
      await this.at(from + done * unit);
      this.sfx("pen", -4, 0, stroke.length * unit);
      fire("pointerdown", stroke[0]);
      for (let i = 1; i < stroke.length; i += 3) {
        await this.at(from + (done + i) * unit);
        stroke.slice(i, i + 3).forEach((p) => fire("pointermove", p));
        pen(stroke[Math.min(i + 2, stroke.length - 1)]);
      }
      done += stroke.length;
      const next = strokes[k + 1];
      if (next || lift) fire("pointerup", stroke[stroke.length - 1]);
      if (next) {
        const end = stroke[stroke.length - 1];
        for (let i = 1; i <= 3; i++) {
          await this.at(from + (done + (gap * i) / 4) * unit);
          pen([end[0] + ((next[0][0] - end[0]) * i) / 4, end[1] + ((next[0][1] - end[1]) * i) / 4], 5);
        }
        done += gap;
      }
    }
    return this.now;
  }
  /** Pen masuk menuju titik awal tulisan, atau keluar ke kanan bawah. */
  penIn(ms: number) {
    const box = $("canvas").getBoundingClientRect();
    const k = box.width / $("canvas").offsetWidth;
    const [x, y] = ink(62, 90, 1.22)[0][0];
    const el = $("#pen");
    el.style.cssText = "visibility:visible;transition:none;transform:translate(1300px,760px)";
    el.getBoundingClientRect();
    el.style.transition = `transform ${ms}ms ${OUT}`;
    el.style.transform = `translate(${box.left + x * k}px,${box.top + y * k}px)`;
  }
  penOut(ms: number, x = 1300, y = 800) {
    const el = $("#pen");
    el.style.transition = `transform ${ms}ms ${INOUT}`;
    el.style.transform = `translate(${x}px,${y}px)`;
  }
}

/** Jalankan skrip adegan satu kali saat adegan dipasang. */
export const useScript = (offset: number, script: (a: Actor) => Promise<void>) => {
  useEffect(() => {
    ["#cursor", "#pen"].forEach((s) => ($(s).style.cssText = "visibility:hidden"));
    script(new Actor(offset)).catch((e) => {
      console.error(e);
      (window as unknown as { __failed: string }).__failed = String(e);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
