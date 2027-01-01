"use strict";
const $ = id => document.getElementById(id);
let veri = { dersler: [], ogrenciler: [] };

// ---------- Yardımcılar ----------
const guvenli = m => String(m).replace(/[&<>"']/g, h => `&#${h.charCodeAt(0)};`);
const ortalama = d => d.length ? d.reduce((a, b) => a + b, 0) / d.length : null;
const yaz = s => s === null ? "–" : s.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
const sade = m => m.trim().toLocaleLowerCase("tr").replace(/[çğıöşü]/g, h => "cgiosu"["çğıöşü".indexOf(h)]).replace(/[^a-z0-9]+/g, " ").trim();

// ---------- CSV okuma ----------
// Türkçe Excel noktalı virgül, diğer programlar virgül kullanır; ikisi de desteklenir.
function satirlaraAyir(metin) {
  metin = metin.replace(/^\uFEFF/, "");
  const ilk = metin.split(/\r?\n/, 1)[0];
  const ayrac = [";", "\t", ","].reduce((a, b) => ilk.split(b).length > ilk.split(a).length ? b : a);
  const satirlar = [];
  let satir = [], hucre = "", tirnak = false;
  for (let i = 0; i < metin.length; i++) {
    const h = metin[i];
    if (tirnak) {
      if (h === '"' && metin[i + 1] === '"') { hucre += '"'; i++; }
      else if (h === '"') tirnak = false;
      else hucre += h;
    } else if (h === '"') tirnak = true;
    else if (h === ayrac) { satir.push(hucre); hucre = ""; }
    else if (h === "\n") { satir.push(hucre); satirlar.push(satir); satir = []; hucre = ""; }
    else if (h !== "\r") hucre += h;
  }
  satir.push(hucre); satirlar.push(satir);
  return satirlar.filter(s => s.some(h => h.trim()));
}

function csvOku(metin) {
  const [baslik, ...satirlar] = satirlaraAyir(metin);
  if (!baslik || !satirlar.length) throw Error("Dosyada okunacak öğrenci satırı yok.");
  const adlar = baslik.map(sade);
  const bul = liste => adlar.findIndex(a => liste.includes(a));
  const ad = bul(["ogrenci", "ad soyad", "adi soyadi", "ad", "isim"]);
  const sinif = bul(["sinif", "sube", "sinif sube"]);
  const dev = adlar.findIndex(a => a.startsWith("devamsizlik"));
  const no = bul(["no", "numara", "ogrenci no", "okul no"]);
  const eksik = [[ad, "ogrenci"], [sinif, "sinif"], [dev, "devamsizlik"]].filter(e => e[0] < 0).map(e => e[1]);
  if (eksik.length) throw Error(`Şu sütunlar bulunamadı: ${eksik.join(", ")}. Örnek CSV dosyasındaki başlıkları kullan.`);
  const dersler = baslik.map((b, i) => ({ ad: b.trim(), i })).filter(d => d.ad && ![ad, sinif, dev, no].includes(d.i));
  if (!dersler.length) throw Error("En az bir ders sütunu olmalı.");

  const sayi = (ham, ust, satirNo, sutun) => {
    const m = (ham || "").trim();
    if (!m) return null;
    const s = Number(m.replace(",", "."));
    if (!Number.isFinite(s) || s < 0 || s > ust) throw Error(`${satirNo}. satırda ${sutun} değeri geçersiz: "${m}". 0 ile ${ust} arasında bir sayı olmalı.`);
    return s;
  };
  const ogrenciler = satirlar.map((s, k) => {
    const notlar = dersler.map(d => sayi(s[d.i], 100, k + 2, d.ad));
    return {
      ad: (s[ad] || "").trim() || `${k + 2}. satır`, sinif: (s[sinif] || "").trim() || "Belirtilmemiş",
      notlar, ort: ortalama(notlar.filter(n => n !== null)), dev: sayi(s[dev], 365, k + 2, "devamsızlık")
    };
  });
  return { dersler: dersler.map(d => d.ad), ogrenciler };
}

// ---------- Hesaplar ----------
function korelasyon(c) {
  if (c.length < 5) return null;
  const ox = ortalama(c.map(p => p[0])), oy = ortalama(c.map(p => p[1]));
  let xy = 0, xx = 0, yy = 0;
  for (const [x, y] of c) { xy += (x - ox) * (y - oy); xx += (x - ox) ** 2; yy += (y - oy) ** 2; }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null;
}
function iliskiCumlesi(r) {
  if (r === null) return "İlişkiyi yorumlamak için yeterli veri yok.";
  const k = ` (korelasyon: ${r.toLocaleString("tr-TR", { maximumFractionDigits: 2 })})`;
  if (Math.abs(r) < 0.3) return `Devamsızlıkla not arasında belirgin bir ilişki görünmüyor${k}.`;
  return `Devamsızlığı fazla olan öğrencilerin notu genelde daha ${r < 0 ? "düşük" : "yüksek"}${k}. Bu, birinin diğerine sebep olduğunu tek başına göstermez.`;
}
function nedenler(o, ns, ds) {
  const n = [];
  if (o.ort !== null && o.ort < ns) n.push("Not düşük");
  if (o.dev !== null && o.dev >= ds) n.push("Devamsızlık yüksek");
  return n;
}

// ---------- Çizim ----------
const cubuklar = liste => liste.map(([ad, d, soluk]) =>
  `<div class="satir" tabindex="0" data-ip="${guvenli(ad)}\nOrtalama: ${yaz(d)}"><span>${guvenli(ad)}</span><div class="ray"><i class="${soluk ? "soluk" : ""}" style="width:${d || 0}%"></i></div><b>${yaz(d)}</b></div>`).join("");

const tablo = (basliklar, satirlar, sayisal) => `<table><thead><tr>${basliklar.map((b, i) => `<th scope="col" class="${sayisal.includes(i) ? "sayi" : ""}">${guvenli(b)}</th>`).join("")}</tr></thead><tbody>${
  satirlar.map(s => `<tr>${s.map((h, i) => `<td class="${sayisal.includes(i) ? "sayi" : ""}">${guvenli(h)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

function dagilimCiz(liste, ns, ds) {
  const dar = innerWidth < 720, G = dar ? 360 : 1000, Y = dar ? 320 : 380, sol = 40, alt = 48, ust = 16, sag = 16;
  const enCok = Math.max(5, ds, ...liste.map(o => o.dev));
  const adim = [1, 2, 5, 10, 20, 50, 100].find(a => enCok / a <= 8), son = Math.ceil((enCok + .01) / adim) * adim;
  const x = d => sol + d / son * (G - sol - sag), y = n => ust + (100 - n) / 100 * (Y - ust - alt);
  let s = "";
  for (let n = 0; n <= 100; n += 25) s += `<line class="izgara" x1="${sol}" x2="${G - sag}" y1="${y(n)}" y2="${y(n)}"/><text x="${sol - 8}" y="${y(n) + 4}" text-anchor="end">${n}</text>`;
  for (let d = 0; d <= son; d += adim) s += `<text x="${x(d)}" y="${Y - alt + 20}" text-anchor="middle">${d}</text>`;
  s += `<line class="sinir" x1="${sol}" x2="${G - sag}" y1="${y(ns)}" y2="${y(ns)}"/><line class="sinir" x1="${x(ds)}" x2="${x(ds)}" y1="${ust}" y2="${Y - alt}"/>`;
  s += `<text x="${(G + sol) / 2}" y="${Y - 6}" text-anchor="middle">Devamsızlık (gün)</text><text x="${sol + 6}" y="${ust + 14}">Not ortalaması</text>`;
  for (const o of liste) {
    const X = x(o.dev), N = y(o.ort), d = nedenler(o, ns, ds).length;
    s += `<g tabindex="0" role="img" aria-label="${guvenli(o.ad)}, not ${yaz(o.ort)}, devamsızlık ${yaz(o.dev)} gün" data-ip="${guvenli(o.ad)} (${guvenli(o.sinif)})\nNot: ${yaz(o.ort)}\nDevamsızlık: ${yaz(o.dev)} gün"><circle class="hedef" cx="${X}" cy="${N}" r="12"/>${
      d ? `<path class="nokta destek" d="M${X} ${N - 7}L${X + 7} ${N + 5}H${X - 7}Z"/>` : `<circle class="nokta" cx="${X}" cy="${N}" r="5.5"/>`}</g>`;
  }
  return `<svg viewBox="0 0 ${G} ${Y}" role="group" aria-label="Devamsızlık ve not dağılımı">${s}</svg>`;
}

function ciz() {
  const secili = $("sinif").value;
  const sinirOku = (id, v) => { const s = $(id).valueAsNumber; return Number.isFinite(s) ? Math.min(Math.max(s, 0), +$(id).max) : v; };
  const ns = sinirOku("notSiniri", 50), ds = sinirOku("devSiniri", 10);
  const liste = veri.ogrenciler.filter(o => !secili || o.sinif === secili);
  const ortlar = l => l.map(o => o.ort).filter(n => n !== null);
  const destek = liste.map(o => ({ ...o, neden: nedenler(o, ns, ds) })).filter(o => o.neden.length)
    .sort((a, b) => b.neden.length - a.neden.length || (a.ort ?? 101) - (b.ort ?? 101));

  $("ozet").innerHTML = [
    ["Öğrenci", liste.length], ["Not ortalaması", yaz(ortalama(ortlar(liste)))],
    ["Ortalama devamsızlık", yaz(ortalama(liste.map(o => o.dev).filter(d => d !== null))) + " gün"],
    ["Destek gerekebilir", destek.length + " öğrenci"]
  ].map(([e, d]) => `<div><span>${e}</span><strong>${d}</strong></div>`).join("");

  $("dersAlt").textContent = `${secili || "Bütün sınıflar"}, 100 üzerinden`;
  $("dersler").innerHTML = cubuklar(veri.dersler.map((d, i) => [d, ortalama(liste.map(o => o.notlar[i]).filter(n => n !== null))]).sort((a, b) => (b[1] ?? -1) - (a[1] ?? -1)));
  $("siniflar").innerHTML = cubuklar(siniflar().map(s => [s, ortalama(ortlar(veri.ogrenciler.filter(o => o.sinif === s))), secili && s !== secili]));

  const noktalar = liste.filter(o => o.ort !== null && o.dev !== null);
  $("iliski").textContent = iliskiCumlesi(korelasyon(noktalar.map(o => [o.dev, o.ort])));
  $("dagilim").innerHTML = dagilimCiz(noktalar, ns, ds);
  $("destek").innerHTML = destek.length
    ? tablo(["Öğrenci", "Sınıf", "Not ortalaması", "Devamsızlık (gün)", "Neden listede"], destek.map(o => [o.ad, o.sinif, yaz(o.ort), yaz(o.dev), o.neden.join(", ")]), [2, 3])
    : "<p>Bu sınırlara göre listede öğrenci yok.</p>";
  $("tumu").innerHTML = tablo(["Öğrenci", "Sınıf", ...veri.dersler, "Ortalama", "Devamsızlık"], liste.map(o => [o.ad, o.sinif, ...o.notlar.map(yaz), yaz(o.ort), yaz(o.dev)]),
    Array.from({ length: veri.dersler.length + 2 }, (_, i) => i + 2));
}

const siniflar = () => [...new Set(veri.ogrenciler.map(o => o.sinif))].sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));

function yukle(metin, mesaj) {
  veri = csvOku(metin);
  $("sinif").innerHTML = `<option value="">Bütün sınıflar</option>` + siniflar().map(s => `<option>${guvenli(s)}</option>`).join("");
  $("durum").className = ""; $("durum").textContent = mesaj;
  ciz();
}

// ---------- Olaylar ----------
for (const id of ["sinif", "notSiniri", "devSiniri"]) $(id).addEventListener("input", ciz);
$("ornek").addEventListener("click", () => yukle(ORNEK_VERI, "Şu an uydurma örnek veriyi görüyorsun."));
$("dosya").addEventListener("change", async e => {
  const dosya = e.target.files[0];
  if (!dosya) return;
  try {
    const bayt = await dosya.arrayBuffer();
    let metin;
    try { metin = new TextDecoder("utf-8", { fatal: true }).decode(bayt); }
    catch { metin = new TextDecoder("windows-1254").decode(bayt); } // Türkçe Excel'in eski kayıt biçimi
    yukle(metin, `${dosya.name} yüklendi.`);
  } catch (h) {
    $("durum").className = "hata";
    $("durum").textContent = `Dosya yüklenemedi, önceki veri ekranda duruyor. ${h.message}`;
  }
  e.target.value = "";
});
let darMi = innerWidth < 720;
addEventListener("resize", () => { if (darMi !== innerWidth < 720) { darMi = !darMi; ciz(); } });

function ipucu(e) {
  const h = e.target.closest?.("[data-ip]"), k = $("ipucu");
  k.hidden = !h;
  if (!h) return;
  k.textContent = h.dataset.ip;
  const r = h.getBoundingClientRect(), X = e.clientX ?? r.left + r.width / 2, Y = e.clientY ?? r.top;
  k.style.left = Math.max(8, Math.min(X + 14, innerWidth - k.offsetWidth - 8)) + "px";
  k.style.top = Math.max(8, Y - k.offsetHeight - 12) + "px";
}
document.addEventListener("pointermove", ipucu);
document.addEventListener("pointerdown", ipucu);
document.addEventListener("focusin", ipucu);
document.addEventListener("focusout", () => { $("ipucu").hidden = true; });

yukle(ORNEK_VERI, "Şu an uydurma örnek veriyi görüyorsun.");
