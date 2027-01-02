// Dijalankan sebelum komponen mana pun dipakai: tema, bahasa, dan jaringan tiruan.
const DARK_INDIGO = { 400: "#6366f1", 500: "#4338ca", 600: "#312e81", 700: "#2a2770", 800: "#1e1b4b" };
Object.entries(DARK_INDIGO).forEach(([shade, hex]) => document.documentElement.style.setProperty(`--color-indigo-${shade}`, hex));
localStorage.setItem("theme", "light"); // jangan ikut mode gelap komputer
localStorage.setItem("vocantaraLanguage", "id");
Math.random = () => 0.9; // soal quiz pertama selalu "tangguh" -> "resilient"
// Tanpa jaringan: pengenal tulisan tangan dijawab dengan data contoh setelah 600 ms.
window.fetch = async () => {
  await new Promise((r) => setTimeout(r, 600));
  return new Response(JSON.stringify(["SUCCESS", [["x", ["resilient"]]]]));
};
Element.prototype.setPointerCapture = () => {}; // pointer buatan tidak bisa di-capture
