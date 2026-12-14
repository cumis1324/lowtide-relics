// Test logic LOWTIDE RELICS — ekstrak blok LOGIC dari game/index.html (sumber sama, bukan salinan).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "game", "index.html"), "utf8");
const m = html.match(/\/\/ === LOGIC START ===([\s\S]*?)\/\/ === LOGIC END ===/);
if (!m) { console.error("FAIL: blok LOGIC tidak ditemukan"); process.exit(1); }
const L = new Function(m[1] + "\nreturn {mulberry32,SPECIES,BAITS,TIDES,clamp,castLanding,pickSpecies,comboMult,scoreCatch,biteWindow,updateTension,biteDelay};")();

let pass = 0, fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log((ok ? "PASS" : "FAIL") + " " + name + " got=" + JSON.stringify(got) + (ok ? "" : " want=" + JSON.stringify(want)));
  ok ? pass++ : fail++;
}
function ok(name, cond, info) {
  console.log((cond ? "PASS" : "FAIL") + " " + name + (info ? " " + info : ""));
  cond ? pass++ : fail++;
}

// 1-3 castLanding zona + clamp sudut/power
eq("cast lemah sudut rendah = Dangkal", L.castLanding(25, 10).zone, "Dangkal");
eq("cast sedang = Tengah", L.castLanding(46, 55).zone, "Tengah");
eq("cast penuh sudut 45 = Dalam", L.castLanding(45, 100).zone, "Dalam");
ok("castLanding clamp sudut 999 & power 999 tetap di layar", L.castLanding(999, 999).x <= 960, "x=" + L.castLanding(999, 999).x);
ok("power naik = jarak naik monoton", L.castLanding(45, 80).x > L.castLanding(45, 40).x && L.castLanding(45, 40).x > L.castLanding(45, 5).x);

// 4-6 jendela gigitan AC4
eq("bite 450ms = perfect", L.biteWindow(450), "perfect");
eq("bite 451ms = normal", L.biteWindow(451), "normal");
eq("bite 900ms = normal", L.biteWindow(900), "normal");
eq("bite 901ms = miss", L.biteWindow(901), "miss");

// 7-9 skor rumus AC8 (3 kasus persis)
eq("skor dasar 10, 0kg, streak1", L.scoreCatch(10, 0, false, 1), 10);
eq("skor 30, 2.0kg, perfect, streak2 = 30*1.2*1.5*1.2", L.scoreCatch(30, 2.0, true, 2), 65);
eq("skor 160, 5.0kg, streak4 = 160*1.5*1.6", L.scoreCatch(160, 5.0, false, 4), 384);
eq("comboMult urutan", [1, 2, 3, 4, 9].map(L.comboMult), [1.0, 1.2, 1.4, 1.6, 1.6]);

// 10-12 tension AC5
ok("tahan menaikkan tension", L.updateTension(50, true, false, 1) === 80);
ok("lepas menurunkan tension", L.updateTension(50, false, false, 1) === 12);
ok("surge menambah +18/dtk saat ditahan", L.updateTension(50, true, true, 1) === 98);
ok("lepas saat surge tetap turun bersih", L.updateTension(80, false, true, 1) === 60);
ok("tension clamp 0..100", L.updateTension(95, true, true, 5) === 100 && L.updateTension(5, false, false, 5) === 0);
// simulasi putus: tahan terus dari 48 -> >90 dalam <2 dtk; lepas terus -> <15
{
  let t = 48, over = 0, broke = false;
  for (let i = 0; i < 600 && !broke; i++) { t = L.updateTension(t, true, false, 1 / 60); if (t > 90) over += 1 / 60; if (over >= 0.6) broke = true; }
  ok("tahan terus = tali putus (over>90 0.6dtk)", broke);
  t = 48; let under = 0, slipped = false;
  for (let i = 0; i < 600 && !slipped; i++) { t = L.updateTension(t, false, false, 1 / 60); if (t < 15) under += 1 / 60; if (under >= 1.2) slipped = true; }
  ok("lepas terus = ikan lepas (under<15 1.2dtk)", slipped);
  // strategi benar: jaga hijau 35-75 -> tidak putus/lepas 10 dtk
  t = 45; let bad = false;
  for (let i = 0; i < 600; i++) { const hold = t < 55; t = L.updateTension(t, hold, i % 180 > 150, 1 / 60); if (t > 90 || t < 15) bad = true; }
  ok("strategi jaga hijau + lepas saat surge aman 10dtk", !bad, "tension akhir=" + t.toFixed(1));
}

// 13 distribusi spesies AC6: 10.000 pick seeded per zona
{
  const rng = L.mulberry32(20261213);
  const counts = {};
  for (let i = 0; i < 10000; i++) { const s = L.pickSpecies("Dalam", "cacing", false, rng, 0); counts[s.id] = (counts[s.id] || 0) + 1; }
  const nagaPct = (counts.naga || 0) / 100, relicPct = ((counts.kunci || 0) + (counts.lonceng || 0) + (counts.peta || 0)) / 100;
  console.log("  distribusi Dalam:", JSON.stringify(counts), "naga=" + nagaPct.toFixed(2) + "% relik=" + relicPct.toFixed(2) + "%");
  ok("Naga Air Mini ~3% dari non-relik (±1.5%)", Math.abs(nagaPct - 2.85) <= 1.5);
  ok("Relik ~5% (±1.5%)", Math.abs(relicPct - 5) <= 1.5);
  const rng2 = L.mulberry32(42); const c2 = {};
  for (let i = 0; i < 10000; i++) { const s = L.pickSpecies("Dangkal", "besi", true, rng2, 3); c2[s.id] = (c2[s.id] || 0) + 1; }
  console.log("  distribusi Dangkal besi+perfect:", JSON.stringify(c2));
  ok("perfect+besi menggeser ke Koi (tier atas) > lentera", (c2.koi || 0) > (c2.lentera || 0));
  const rng3 = L.mulberry32(42); const c3 = {};
  for (let i = 0; i < 10000; i++) { const s = L.pickSpecies("Dangkal", "kunang", false, rng3, 0); c3[s.id] = (c3[s.id] || 0) + 1; }
  ok("kunang menggeser ke ikan kecil (lentera terbanyak)", (c3.lentera || 0) > (c3.koi || 0), JSON.stringify(c3));
}

// 14 determinisme AC11: seed sama = urutan identik; seed beda = beda
{
  const seq = (seed) => { const r = L.mulberry32(seed); return Array.from({ length: 12 }, () => L.pickSpecies("Tengah", "cacing", false, r, 0).id).join(","); };
  eq("seed sama urutan identik", seq(20261213), seq(20261213));
  ok("seed beda urutan beda", seq(20261213) !== seq(7), seq(20261213));
}

// 15 biteDelay per umpan + rentang
{
  const r = L.mulberry32(99); let mn = 9, mx = 0;
  for (let i = 0; i < 1000; i++) { const d = L.biteDelay("cacing", r); mn = Math.min(mn, d); mx = Math.max(mx, d); }
  ok("biteDelay cacing 0.8-2.5dtk", mn >= 0.8 && mx <= 2.5, mn.toFixed(2) + "-" + mx.toFixed(2));
  const r2 = L.mulberry32(99); const fast = L.biteDelay("kunang", r2);
  const r3 = L.mulberry32(99); const slow = L.biteDelay("besi", r3);
  ok("kunang lebih cepat dari besi (seed sama)", fast < slow, fast.toFixed(2) + " < " + slow.toFixed(2));
}

// 16 katalog: 8 spesies zona + 3 relik, pasang 4 tingkat
eq("total katalog 11", L.SPECIES.length, 11);
eq("relik 3", L.SPECIES.filter(s => s.zone === "Relik").length, 3);
eq("pasang 4 tingkat", L.TIDES, ["Surut", "Naik", "Pasang", "Purnama"]);

// 17 file: ukuran + nol eksternal
ok("index.html < 300KB", html.length < 300 * 1024, html.length + " byte");
ok("nol network/CDN", !/https?:\/\/|src=|@import|url\(/i.test(html));
ok("tanpa Math.random", !html.includes("Math.random"));
ok("expose window.__game + forceBite", html.includes("window.__game") && html.includes("forceBite"));

console.log("\nHASIL: " + pass + " PASS, " + fail + " FAIL");
process.exit(fail ? 1 : 0);
