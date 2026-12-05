// Fx: lớp hiệu ứng dùng chung cho mọi trò chơi và bài luyện.
// - Âm thanh tổng hợp bằng WebAudio (đúng: nốt đi lên theo chuỗi, sai: tiếng rè, chém, nổ, rơi, lật bài...)
// - Linh vật Tôn Ngộ Không đổi nét mặt: vui, reo hò khi liên hoàn, buồn khi sai
// - Hạt lấp lánh khi đúng, bụi khi sai, và rung nhẹ phần tử bị chọn sai
// Ghi đè Core.sfx(ok) nên mọi trò đang gọi Core.sfx đều được nâng cấp mà không phải sửa từng trò.
const Fx = (() => {
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let AC = null, combo = 0, lastT = 0, lastOk = false, px = innerWidth / 2, py = innerHeight / 2, mascotT = 0;
  const muted = () => !!(Core.S.ui && Core.S.ui.mute);
  const ctx = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
  // Âm thanh dịu tai: mọi tiếng đi qua một bộ lọc cắt tiếng chói (trên ~5 kHz) và một bộ nén nhẹ để không tiếng nào quá to.
  // Mỗi nốt có "đầu mềm" (tăng âm lượng trong 6–12 ms thay vì bật ngay, nên không có tiếng "tách"),
  // sóng vuông / răng cưa (nghe rè, chói) được lọc bớt và giảm âm lượng.
  let OUT = null;
  const out = () => {
    if (OUT) return OUT; const a = ctx();
    try {
      const lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200; lp.Q.value = 0.5;
      const cp = a.createDynamicsCompressor(); cp.threshold.value = -20; cp.knee.value = 18; cp.ratio.value = 4; cp.attack.value = 0.004; cp.release.value = 0.2;
      const mg = a.createGain(); mg.gain.value = 0.75;
      lp.connect(cp); cp.connect(mg); mg.connect(a.destination); OUT = lp;
    } catch (e) { OUT = a.destination; }
    return OUT;
  };
  const HARSH = { square: [0.75, 2400], sawtooth: [0.6, 1800] };
  const tone = (type, f0, f1, dur, vol, at = 0) => { try {
    const a = ctx(), t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(), h = HARSH[type];
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const v = Math.min(0.22, vol * (h ? h[0] : 1)), atk = Math.min(0.012, Math.max(0.006, dur * 0.08)), end = t + dur + 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, end);
    let last = o; if (h) { const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = h[1]; f.Q.value = 0.3; o.connect(f); last = f; }
    last.connect(g); g.connect(out()); o.start(t); o.stop(end + 0.02);
  } catch (e) {} };
  const noise = (dur, vol, at = 0, flt) => { try { const a = ctx(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = vol; let last = s; if (flt) { const f = a.createBiquadFilter(), t = a.currentTime + at; f.type = flt[0]; f.frequency.setValueAtTime(flt[1], t); f.frequency.exponentialRampToValueAtTime(flt[2], t + dur); s.connect(f); last = f; } g.gain.value = Math.min(0.18, vol * 0.55); last.connect(g); g.connect(out()); s.start(a.currentTime + at); } catch (e) {} };
  let packOv = null, bladeOv = null;
  const pack = () => packOv || (Core.S.ui.shop || {}).sound || "classic";
  const st = (r, s) => r * Math.pow(2, s / 12);
  const SX = {};   // gói âm thanh bổ sung (đăng ký bằng Fx.addPack, xem js/shopx.js)
  const snd = {
    ok: (c) => { const p = pack(), r0 = 523.25 * Math.pow(2, Math.min(c, 9) / 12); if (SX[p] && SX[p].ok) return SX[p].ok(c, tone, noise, st, r0);
      if (p === "chuong") return [0, 7, 12].forEach((s, i) => tone("sine", st(r0 * 2, s), st(r0 * 2, s), 0.55, 0.09, i * 0.07));
      if (p === "trong") { tone("triangle", 170, 85, 0.14, 0.55); tone("triangle", 230, 115, 0.14, 0.55, 0.09); return noise(0.05, 0.2); }
      if (p === "8bit") return [0, 4, 7, 12].forEach((s, i) => tone("square", st(r0, s), st(r0, s), 0.07, 0.06, i * 0.05));
      return snd.okClassic(c); },
    // Mặc định: hai nốt "ting ting" mềm (sóng sin + một chút bồi âm), cao dần khi trả lời đúng liên tiếp
    okClassic: (c) => { const r = 659.25 * Math.pow(2, Math.min(c, 7) / 12); [[0, 0], [4, 0.085]].forEach(([s, d]) => { const f = st(r, s); tone("sine", f, f, 0.32, 0.13, d); tone("triangle", f * 2, f * 2, 0.12, 0.025, d); }); },
    bad: () => { const p = pack(); if (SX[p] && SX[p].bad) return SX[p].bad(tone, noise, st);
      if (p === "chuong") { tone("sine", 392, 370, 0.5, 0.09); return tone("sine", 294, 277, 0.7, 0.09, 0.12); }
      if (p === "trong") { tone("triangle", 120, 70, 0.3, 0.3); return noise(0.06, 0.12, 0, ["lowpass", 900, 300]); }
      if (p === "8bit") return [392, 330, 262].forEach((f, i) => tone("square", f, f, 0.08, 0.07, i * 0.08));
      tone("sine", 330, 300, 0.2, 0.1); tone("sine", 262, 233, 0.32, 0.1, 0.12); },   // hai nốt trầm đi xuống, nhẹ nhàng như "ồ ồ"
    fanfare: () => { const X = SX[pack()]; if (X && X.win) return X.win(tone, noise, st); [0, 4, 7, 12].forEach((s2, i) => { const f = st(523.25, s2); tone("sine", f, f, i === 3 ? 0.6 : 0.25, 0.12, i * 0.09); tone("triangle", f * 2, f * 2, 0.15, 0.02, i * 0.09); }); },
    tick: () => { const p = pack(); if (SX[p] && SX[p].tick) return SX[p].tick(tone, noise, st); if (p === "8bit") return tone("square", 1200, 1200, 0.03, 0.04); if (p === "trong") return tone("triangle", 220, 130, 0.05, 0.2); if (p === "chuong") return tone("sine", 1500, 1500, 0.08, 0.05); tone("sine", 1046, 990, 0.05, 0.04); },
    swish: () => noise(0.12, 0.1, 0, ["bandpass", 700, 2600]),
    chop: (arg) => {
      const b = bladeOv || (Core.S.ui.shop || {}).blade || "thep";
      noise(0.06, 0.4, 0, ["highpass", 3000, 9000]); tone("triangle", 2600, 3600, 0.08, 0.1);          // tiếng dao "xoẹt"
      noise(0.14, 0.45, 0.03, ["lowpass", 1100, 180]); tone("sine", 190, 70, 0.11, 0.4, 0.03);          // tiếng quả bị cắt
      if (b === "lua") [0.02, 0.06, 0.1, 0.15].forEach((t) => noise(0.03, 0.25, t, ["highpass", 2500, 6000]));
      else if (b === "bang") { tone("sine", 3200, 4800, 0.28, 0.07, 0.02); tone("sine", 2400, 3600, 0.35, 0.05, 0.08); }
      else if (b === "set") { tone("sawtooth", 1100, 120, 0.16, 0.14); noise(0.1, 0.3, 0, ["bandpass", 3000, 800]); }
      else if (b === "cau") [0, 4, 7, 12].forEach((s, i) => tone("sine", 880 * Math.pow(2, s / 12), 880 * Math.pow(2, s / 12), 0.16, 0.06, 0.03 + i * 0.05));
      else if (b === "vang") { tone("sine", 1318, 1318, 0.45, 0.1, 0.02); tone("sine", 1760, 1760, 0.4, 0.07, 0.07); }
    },
    slash: () => { noise(0.14, 0.35, 0, ["highpass", 1800, 7000]); tone("sine", 900, 300, 0.08, 0.08); },
    pop: () => { tone("sine", 320, 980, 0.09, 0.2); noise(0.04, 0.2); },
    splat: () => { noise(0.18, 0.35, 0, ["lowpass", 1800, 200]); tone("sine", 160, 60, 0.18, 0.2); },
    flip: () => tone("triangle", 520, 740, 0.06, 0.1),
    match: () => { tone("sine", 660, 660, 0.1, 0.12); tone("sine", 990, 990, 0.14, 0.12, 0.08); },
    whoosh: () => noise(0.22, 0.25, 0, ["bandpass", 500, 2600]),
    bop: () => { noise(0.07, 0.5, 0, ["lowpass", 1600, 300]); tone("sine", 240, 55, 0.16, 0.6); },
    laugh: () => [0, 0.11, 0.22].forEach((t, i) => tone("square", 520 - i * 40, 440 - i * 40, 0.08, 0.07, t)),
    boil: () => [0, 0.09, 0.19].forEach((t) => tone("sine", 220 + Math.random() * 160, 420, 0.07, 0.07, t)),
  };
  const play = (name, arg) => { if (!muted() && snd[name]) snd[name](arg); };

  // ---- Hạt hiệu ứng ----
  const COLORS = ["var(--red)", "var(--gold)", "var(--ok, #3b9a5b)", "#4f98a3"];
  function burst(x, y, kind, n = 10, color) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 26 + Math.random() * 54;
      s.className = "fxp " + kind;
      s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 18}px;--r:${Math.floor(Math.random() * 360)}deg;${kind === "conf" ? `background:${COLORS[i % 4]};` : color ? `background:${color};` : ""}`;
      document.body.appendChild(s); setTimeout(() => s.remove(), 850);
    }
  }
  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ---- Linh vật Tôn Ngộ Không ----
  const FACE = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="11" cy="40" r="10" fill="#9a6a35" stroke="#4a2c12" stroke-width="2"/><circle cx="69" cy="40" r="10" fill="#9a6a35" stroke="#4a2c12" stroke-width="2"/><circle cx="11" cy="40" r="5" fill="#f0c9a0"/><circle cx="69" cy="40" r="5" fill="#f0c9a0"/><circle cx="40" cy="42" r="29" fill="#b07a3c" stroke="#4a2c12" stroke-width="2.5"/><path d="M21 46 Q21 30 40 36 Q59 30 59 46 Q59 68 40 70 Q21 68 21 46Z" fill="#f6d3a8" stroke="#4a2c12" stroke-width="1.5"/><path d="M12 28 Q40 12 68 28 L68 35 Q40 20 12 35Z" fill="#f2c230" stroke="#7a5a00" stroke-width="2"/><circle cx="40" cy="19" r="3.6" fill="#fff3a0" stroke="#7a5a00" stroke-width="1.5"/>'
    + '<g class="f-ok"><path d="M27 46 Q31 40 35 46 M45 46 Q49 40 53 46" fill="none" stroke="#2a1810" stroke-width="3" stroke-linecap="round"/><path d="M30 56 Q40 66 50 56" fill="none" stroke="#2a1810" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="54" r="3.5" fill="#f08a7a" opacity=".7"/><circle cx="54" cy="54" r="3.5" fill="#f08a7a" opacity=".7"/></g>'
    + '<g class="f-cheer"><path d="M31 38 l1.6 4 4.2.3 -3.3 2.7 1.1 4.2 -3.6-2.4 -3.6 2.4 1.1-4.2 -3.3-2.7 4.2-.3z M49 38 l1.6 4 4.2.3 -3.3 2.7 1.1 4.2 -3.6-2.4 -3.6 2.4 1.1-4.2 -3.3-2.7 4.2-.3z" fill="#ffd84d" stroke="#7a5a00" stroke-width="1"/><path d="M28 54 Q40 72 52 54Z" fill="#3a1010" stroke="#2a1810" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 62 Q40 68 47 62 Q40 58 33 62Z" fill="#e8737f"/></g>'
    + '<g class="f-bad"><path d="M27 41 l9 9 M36 41 l-9 9 M44 41 l9 9 M53 41 l-9 9" stroke="#2a1810" stroke-width="3.5" stroke-linecap="round"/><path d="M30 62 Q40 53 50 62" fill="none" stroke="#2a1810" stroke-width="3" stroke-linecap="round"/><path d="M62 36 q4 7 0 11 q-4-4 0-11z" fill="#7fd1ff" stroke="#3a7fa8" stroke-width="1"/></g></svg>';
  // Các linh vật mua được ở cửa hàng: đổi màu lông/mặt/mũ và thêm phụ kiện
  const SKINS = {
    wukong: { fur: "#b07a3c", ear: "#9a6a35", earIn: "#f0c9a0", mask: "#f6d3a8", band: "#f2c230", bandS: "#7a5a00", extra: "" },
    bajie: { fur: "#e9a3ae", ear: "#d9808e", earIn: "#f7c9cc", mask: "#f7c9cc", band: "#b9b9b9", bandS: "#6a6a6a", extra: '<ellipse cx="40" cy="53" rx="9" ry="6" fill="#f08a9a" stroke="#7a3a44" stroke-width="1.5"/><circle cx="37" cy="53" r="1.7" fill="#7a3a44"/><circle cx="43" cy="53" r="1.7" fill="#7a3a44"/>' },
    shatang: { fur: "#7a9fbf", ear: "#6a8aa8", earIn: "#b8d0e4", mask: "#d3e3ef", band: "#8a7a5a", bandS: "#4a3f2a", extra: '<path d="M22 62q18 10 36 0" fill="none" stroke="#e8d9a8" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>' },
    honghai: { fur: "#d9573f", ear: "#c0432e", earIn: "#f2a58f", mask: "#f4c1ab", band: "#f2c230", bandS: "#7a5a00", extra: '<circle cx="40" cy="12" r="6" fill="#2a1410"/><path d="M34 22 Q40 10 46 22Z" fill="#2a1410"/>' },
    tangseng: { fur: "#f0cfa0", ear: "#e0b27e", earIn: "#f6d3a8", mask: "#f8e3c6", band: "#d9a21b", bandS: "#7a5a00", extra: '<circle cx="40" cy="30" r="2.6" fill="#c0392b"/>' },
  };
  // Các nhân vật khác (không phải khỉ): dùng chung bộ nét mặt đúng, liên hoàn, sai
  const EXPR = FACE.slice(FACE.indexOf('<g class="f-ok">'));
  const ST = (c) => `fill="${c}" stroke="#4a2c12" stroke-width="2.5" stroke-linejoin="round"`;
  const CHARS = {
    meo: { fur: "#e8a84a", mask: "#fbe3c0", back: `<path d="M10 34 L14 6 L34 18Z" ${ST("#e8a84a")}/><path d="M70 34 L66 6 L46 18Z" ${ST("#e8a84a")}/><path d="M15 24 L17 12 L26 19Z" fill="#f5b9b9"/><path d="M65 24 L63 12 L54 19Z" fill="#f5b9b9"/>`, front: '<path d="M40 14 V22 M32 15 L34 22 M48 15 L46 22" stroke="#b9722a" stroke-width="2.5" stroke-linecap="round"/><path d="M37 51 h6 l-3 4z" fill="#e57a8a"/><path d="M18 52 l-12 -3 M18 56 l-12 3 M62 52 l12 -3 M62 56 l12 3" stroke="#4a2c12" stroke-width="1.6" stroke-linecap="round"/>' },
    gautruc: { fur: "#fafafa", mask: "#ffffff", back: `<circle cx="14" cy="20" r="10" ${ST("#2d2d38")}/><circle cx="66" cy="20" r="10" ${ST("#2d2d38")}/>`, front: '<ellipse cx="29" cy="45" rx="8.5" ry="10" transform="rotate(-18 29 45)" fill="#8a8a98"/><ellipse cx="51" cy="45" rx="8.5" ry="10" transform="rotate(18 51 45)" fill="#8a8a98"/><ellipse cx="40" cy="52" rx="4" ry="3" fill="#2d2d38"/>' },
    tho: { fur: "#fdfdfd", mask: "#fff0f3", back: `<ellipse cx="28" cy="12" rx="7" ry="15" ${ST("#fdfdfd")}/><ellipse cx="52" cy="12" rx="7" ry="15" ${ST("#fdfdfd")}/><ellipse cx="28" cy="13" rx="3.4" ry="10" fill="#f7c4cf"/><ellipse cx="52" cy="13" rx="3.4" ry="10" fill="#f7c4cf"/>`, front: '<path d="M37 51 h6 l-3 4z" fill="#e57a8a"/>' },
    rong: { fur: "#3fa98a", mask: "#bff0d8", back: `<path d="M12 44 L1 38 L4 51Z" ${ST("#2c8a70")}/><path d="M68 44 L79 38 L76 51Z" ${ST("#2c8a70")}/><path d="M20 22 L13 3 L31 15Z" ${ST("#f2c230")}/><path d="M60 22 L67 3 L49 15Z" ${ST("#f2c230")}/>`, front: '<path d="M32 15 L36 8 L40 14 L44 8 L48 15" fill="#f2c230" stroke="#7a5a00" stroke-width="1.5" stroke-linejoin="round"/><circle cx="36" cy="52" r="1.6" fill="#17594a"/><circle cx="44" cy="52" r="1.6" fill="#17594a"/>' },
    cao: { fur: "#e8743a", mask: "#fff4e6", back: `<path d="M10 36 L12 4 L34 18Z" ${ST("#e8743a")}/><path d="M70 36 L68 4 L46 18Z" ${ST("#e8743a")}/><path d="M15 26 L16 12 L26 19Z" fill="#2a1810"/><path d="M65 26 L64 12 L54 19Z" fill="#2a1810"/>`, front: '<path d="M12 50 L24 56 L14 63Z M68 50 L56 56 L66 63Z" fill="#fff" stroke="#4a2c12" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="40" cy="51" rx="3" ry="2.2" fill="#2a1810"/>' },
    ngua: { fur: "#f4f4f4", mask: "#fde9e0", back: `<path d="M18 30 L20 5 L33 20Z" ${ST("#f4f4f4")}/><path d="M62 30 L60 5 L47 20Z" ${ST("#f4f4f4")}/>`, front: '<path d="M28 15 Q40 3 52 15 L49 28 Q40 19 31 28Z" fill="#6aa9d8" stroke="#2e6a9c" stroke-width="1.5" stroke-linejoin="round"/><circle cx="36" cy="52" r="1.4" fill="#a86a5a"/><circle cx="44" cy="52" r="1.4" fill="#a86a5a"/>' },
    thusinh: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="40" cy="9" r="6" ${ST("#2a1a14")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q58 24 40 29 Q22 24 12 42Z" fill="#2a1a14" stroke="#1a0e0a" stroke-width="2" stroke-linejoin="round"/><path d="M33 14 h14" stroke="#c0392b" stroke-width="3"/>' },
    tieuthu: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="14" cy="22" r="10" ${ST("#2a1a14")}/><circle cx="66" cy="22" r="10" ${ST("#2a1a14")}/><circle cx="12" cy="48" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="48" r="6" ${ST("#f6d3a8")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q58 26 40 30 Q22 26 12 42Z" fill="#2a1a14" stroke="#1a0e0a" stroke-width="2" stroke-linejoin="round"/><path d="M8 20 l12 6 -12 6z M72 20 l-12 6 12 6z" fill="#e8452c" stroke="#7a1f16" stroke-width="1.4" stroke-linejoin="round"/>' },
    hoathuong: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="11" cy="46" r="7" ${ST("#f6d3a8")}/><circle cx="69" cy="46" r="7" ${ST("#f6d3a8")}/>`, front: '<circle cx="40" cy="22" r="2" fill="#b9885a"/><circle cx="33" cy="25" r="1.6" fill="#b9885a"/><circle cx="47" cy="25" r="1.6" fill="#b9885a"/><path d="M26 18 Q40 10 54 18" fill="none" stroke="#fff" opacity=".5" stroke-width="3" stroke-linecap="round"/>' },
    tienu: { fur: "#fbdcc0", nomask: 1, back: `<path d="M6 40 Q6 6 40 6 Q74 6 74 40 L77 72 Q64 68 60 60 L20 60 Q16 68 3 72Z" ${ST("#8b5cf6")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q56 24 40 29 Q24 24 12 42Z" fill="#8b5cf6" stroke="#4c2b9e" stroke-width="2" stroke-linejoin="round"/><g fill="#ffb3c8" stroke="#d6607f" stroke-width="1"><circle cx="58" cy="16" r="4"/><circle cx="64" cy="21" r="4"/><circle cx="57" cy="23" r="4"/></g><circle cx="59" cy="20" r="2" fill="#ffd84d"/>' },
    vosi: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="46" r="6" ${ST("#f6d3a8")}/>`, front: '<path d="M12 40 Q10 14 22 12 L26 3 L32 12 L40 2 L48 12 L54 3 L58 12 Q70 14 68 40 Q58 26 40 30 Q22 26 12 40Z" fill="#6b3a1a" stroke="#3a1e0c" stroke-width="2" stroke-linejoin="round"/><path d="M14 31 Q40 23 66 31" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' },
    hiepkhach: { fur: "#e8c08a", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#e8c08a")}/><circle cx="68" cy="46" r="6" ${ST("#e8c08a")}/><path d="M56 16 Q82 28 76 70 Q70 50 60 38Z" ${ST("#1c1c24")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q56 24 40 29 Q24 24 12 42Z" fill="#1c1c24" stroke="#0a0a10" stroke-width="2" stroke-linejoin="round"/><path d="M11 26 Q40 14 69 26 L69 32 Q40 20 11 32Z" fill="#c0392b" stroke="#7a1f16" stroke-width="1.6" stroke-linejoin="round"/>' },
    bacdau: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="46" r="6" ${ST("#f6d3a8")}/>`, front: '<path d="M12 42 Q12 10 40 10 Q68 10 68 42 Q62 26 46 24 Q50 32 36 30 Q22 28 12 42Z" fill="#dfe3ec" stroke="#8a90a2" stroke-width="2" stroke-linejoin="round"/>' },
    hoangtu: { fur: "#fbdcc0", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#fbdcc0")}/><circle cx="68" cy="46" r="6" ${ST("#fbdcc0")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q58 24 42 28 Q28 26 12 42Z" fill="#f2c230" stroke="#9a7410" stroke-width="2" stroke-linejoin="round"/><path d="M22 15 L26 5 L33 12 L40 3 L47 12 L54 5 L58 15Z" fill="#ffd84d" stroke="#7a5a00" stroke-width="1.6" stroke-linejoin="round"/><circle cx="40" cy="10" r="2.2" fill="#c0392b"/>' },
    congchua: { fur: "#fbdcc0", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#fbdcc0")}/><circle cx="68" cy="46" r="6" ${ST("#fbdcc0")}/><path d="M10 38 Q2 60 10 80 Q20 68 16 44Z M70 38 Q78 60 70 80 Q60 68 64 44Z" ${ST("#f2c230")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q56 26 40 30 Q24 26 12 42Z" fill="#f2c230" stroke="#9a7410" stroke-width="2" stroke-linejoin="round"/><path d="M26 14 L30 6 L35 12 L40 4 L45 12 L50 6 L54 14Z" fill="#fff3a0" stroke="#9a7410" stroke-width="1.4" stroke-linejoin="round"/><path d="M60 18 l8 -4 0 10z" fill="#ff7aa8"/>' },
    nuhiep: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="46" r="6" ${ST("#f6d3a8")}/><path d="M44 9 Q74 0 78 30 Q66 16 50 14Z" ${ST("#1c1c24")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q56 24 40 29 Q24 24 12 42Z" fill="#1c1c24" stroke="#0a0a10" stroke-width="2" stroke-linejoin="round"/><path d="M40 12 q14-2 20 4" fill="none" stroke="#e8452c" stroke-width="3.4" stroke-linecap="round"/>' },
    bobnau: { fur: "#fbdcc0", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#fbdcc0")}/><circle cx="68" cy="46" r="6" ${ST("#fbdcc0")}/><path d="M8 40 Q8 8 40 8 Q72 8 72 40 L72 64 Q60 58 58 48 L22 48 Q20 58 8 64Z" ${ST("#7a4a2a")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 L68 28 Q40 20 12 28Z" fill="#7a4a2a" stroke="#3a1e0c" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="20" r="4" fill="#ff7aa8" stroke="#a02a58"/>' },
    tocxanh: { fur: "#f6d3a8", nomask: 1, back: `<circle cx="12" cy="46" r="6" ${ST("#f6d3a8")}/><circle cx="68" cy="46" r="6" ${ST("#f6d3a8")}/><path d="M6 40 Q6 6 40 6 Q74 6 74 40 L76 78 Q64 72 60 62 L20 62 Q16 72 4 78Z" ${ST("#2fa58b")}/>`, front: '<path d="M12 42 Q12 12 40 12 Q68 12 68 42 Q56 24 40 29 Q24 24 12 42Z" fill="#2fa58b" stroke="#17594a" stroke-width="2" stroke-linejoin="round"/><path d="M14 30 l-8 -4 0 10z" fill="#fff3a0" stroke="#9a7410" stroke-width="1.2"/>' },
  };
  // Bản chibi cho 4 linh vật Tây Du còn lại (tai, mõm, tóc riêng), cùng nét viền nâu mềm với khỉ
  const SL = (c) => `fill="${c}" stroke="#5a3a22" stroke-width="2.4" stroke-linejoin="round"`;
  const SKIN2 = {
    bajie: { fur: "#f4b3bd", mask: "#fcd9de", back: `<path d="M12 30 L8 6 L32 18Z" ${SL("#f08a9a")}/><path d="M68 30 L72 6 L48 18Z" ${SL("#f08a9a")}/><path d="M14 24 L12 12 L25 19Z" fill="#fcd0d6"/><path d="M66 24 L68 12 L55 19Z" fill="#fcd0d6"/>`, nomask: 1, front: `<ellipse cx="40" cy="57" rx="10" ry="7" ${SL("#f08a9a")}/><ellipse cx="36.5" cy="57" rx="1.9" ry="2.6" fill="#7a3a44"/><ellipse cx="43.5" cy="57" rx="1.9" ry="2.6" fill="#7a3a44"/>`, noMouth: 1 },
    shatang: { fur: "#8fb0cc", mask: "#dce9f3", back: `<circle cx="12" cy="44" r="8" ${SL("#7a9fbf")}/><circle cx="68" cy="44" r="8" ${SL("#7a9fbf")}/>`, front: `<path d="M24 18 Q40 8 56 18" fill="none" stroke="#5a7a98" stroke-width="3" stroke-linecap="round"/><g ${SL("#f2c230")}><circle cx="18" cy="68" r="3.6"/><circle cx="26" cy="72" r="3.6"/><circle cx="34" cy="74.5" r="3.6"/><circle cx="46" cy="74.5" r="3.6"/><circle cx="54" cy="72" r="3.6"/><circle cx="62" cy="68" r="3.6"/></g><circle cx="40" cy="75" r="4.4" fill="#c0392b" stroke="#5a3a22" stroke-width="2"/>` },
    honghai: { fur: "#ffd9b8", nomask: 1, back: `<circle cx="12" cy="46" r="7" ${SL("#ffd9b8")}/><circle cx="68" cy="46" r="7" ${SL("#ffd9b8")}/><circle cx="22" cy="14" r="9" ${SL("#2a1a14")}/><circle cx="58" cy="14" r="9" ${SL("#2a1a14")}/>`, front: `<path d="M12 40 Q12 14 40 14 Q68 14 68 40 Q58 26 44 30 L40 24 L36 30 Q22 26 12 40Z" ${SL("#2a1a14")}/><path d="M22 14 h0 M58 14 h0" stroke="#e8452c" stroke-width="5" stroke-linecap="round"/><path d="M34 21 Q40 15 46 21" fill="none" stroke="#e8452c" stroke-width="3" stroke-linecap="round"/><path d="M20 70 Q40 82 60 70 L58 78 Q40 86 22 78Z" ${SL("#e8452c")}/>` },
    tangseng: { fur: "#ffe0c2", nomask: 1, back: `<circle cx="12" cy="46" r="7" ${SL("#ffe0c2")}/><circle cx="68" cy="46" r="7" ${SL("#ffe0c2")}/><path d="M12 38 L4 12 L18 24 L26 4 L34 20 L40 0 L46 20 L54 4 L62 24 L76 12 L68 38Z" ${SL("#f2c230")}/><circle cx="40" cy="12" r="3.2" fill="#e8365d"/><circle cx="26" cy="16" r="2.2" fill="#3b82d6"/><circle cx="54" cy="16" r="2.2" fill="#3b82d6"/>`, front: `<path d="M16 28 Q40 18 64 28" fill="none" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/><circle cx="40" cy="31" r="2.6" fill="#e8365d"/>` },
  };
  const buildChar = (k) => `<svg viewBox="0 0 80 80" aria-hidden="true">${k.back}<ellipse cx="40" cy="42" rx="30" ry="28.5" fill="${k.fur}" stroke="#5a3a22" stroke-width="2.4"/>${k.nomask ? "" : `<path d="M21 46 Q21 30 40 36 Q59 30 59 46 Q59 68 40 70 Q21 68 21 46Z" fill="${k.mask}" stroke="#4a2c12" stroke-width="1.5"/>`}<ellipse cx="22" cy="55" rx="4.6" ry="3" fill="#ff8f8f" opacity=".55"/><ellipse cx="58" cy="55" rx="4.6" ry="3" fill="#ff8f8f" opacity=".55"/>${k.front}${EXPR}`;
  // ---- Biểu cảm: mỗi biểu cảm là một nhóm nét mặt thay cho mắt và miệng ----
  const EK = 'fill="none" stroke="#2a1810" stroke-width="3" stroke-linecap="round"';
  const CH = '<circle cx="26" cy="54" r="3.5" fill="#f08a7a" opacity=".7"/><circle cx="54" cy="54" r="3.5" fill="#f08a7a" opacity=".7"/>';
  const grp = (n) => { const m = FACE.match(new RegExp('<g class="f-' + n + '">(.*?)</g>')); return m ? m[1] : ""; };
  const EMO = {
    ok: grp("ok"), cheer: grp("cheer"), bad: grp("bad"),
    wink: `<path d="M27 46 Q31 40 35 46" ${EK}/><path d="M45 44 H53" ${EK}/><path d="M30 56 Q40 66 50 56" ${EK}/>${CH}<path class="spk" d="M60 36 l1.5 3 3 .5-2.2 2 .6 3-2.9-1.6-2.9 1.6.6-3-2.2-2 3-.5z" fill="#ffd84d"/>`,
    blush: `<path d="M27 46 Q31 40 35 46 M45 46 Q49 40 53 46" ${EK}/><path d="M34 57 Q40 62 46 57" ${EK}/><ellipse cx="24" cy="54" rx="6" ry="4" fill="#ff8aa0" opacity=".75"/><ellipse cx="56" cy="54" rx="6" ry="4" fill="#ff8aa0" opacity=".75"/>`,
    laugh: `<path d="M26 46 Q31 39 36 46 M44 46 Q49 39 54 46" ${EK}/><path d="M27 54 Q40 76 53 54Z" fill="#3a1010" stroke="#2a1810" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 64 Q40 70 47 64 Q40 59 33 64Z" fill="#e8737f"/>${CH}`,
    cry: `<path d="M27 44 Q31 49 35 44 M45 44 Q49 49 53 44" ${EK}/><path class="tear" d="M30 49 q3 7 0 10 q-3-3 0-10z" fill="#7fd1ff" stroke="#3a7fa8"/><path class="tear" d="M50 49 q3 7 0 10 q-3-3 0-10z" fill="#7fd1ff" stroke="#3a7fa8"/><path d="M31 63 Q40 55 49 63" ${EK}/>`,
    shock: `<circle cx="31" cy="45" r="7" fill="#fff" stroke="#2a1810" stroke-width="2.2"/><circle cx="49" cy="45" r="7" fill="#fff" stroke="#2a1810" stroke-width="2.2"/><circle class="eye" cx="31" cy="45" r="2.6" fill="#2a1810"/><circle class="eye" cx="49" cy="45" r="2.6" fill="#2a1810"/><ellipse cx="40" cy="62" rx="4.5" ry="6" fill="#3a1010" stroke="#2a1810" stroke-width="2.4"/><path d="M24 35 Q31 30 38 35 M42 35 Q49 30 56 35" ${EK}/>`,
    love: `<path class="hb" d="M31 50 C24 45 25 38 31 42 C37 38 38 45 31 50Z" fill="#e8365d"/><path class="hb" d="M49 50 C42 45 43 38 49 42 C55 38 56 45 49 50Z" fill="#e8365d"/><path d="M30 57 Q40 67 50 57" ${EK}/>${CH}`,
    cool: `<rect x="23" y="40" width="34" height="11" rx="4" fill="#16161e"/><path class="glint" d="M26 43 h8" stroke="#fff" opacity=".5" stroke-width="2"/><path d="M33 60 Q42 66 51 57" ${EK}/>`,
    angry: `<path d="M24 37 L37 42 M56 37 L43 42" stroke="#2a1810" stroke-width="3.5" stroke-linecap="round"/><circle class="eye" cx="31" cy="47" r="3" fill="#2a1810"/><circle class="eye" cx="49" cy="47" r="3" fill="#2a1810"/><path d="M31 63 Q40 55 49 63" ${EK}/><path class="spk" d="M60 28 q4-1 4 3 M60 28 q-1-4 3-4" stroke="#d9362b" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    smug: `<circle class="eye" cx="33" cy="47" r="2.4" fill="#2a1810"/><circle class="eye" cx="51" cy="47" r="2.4" fill="#2a1810"/><path d="M26 42 H37 M44 42 H55" ${EK}/><path d="M32 59 Q44 66 52 55" ${EK}/>`,
    sleepy: `<path d="M27 46 H35 M45 46 H53" ${EK}/><ellipse cx="40" cy="60" rx="4" ry="3.2" fill="#3a1010" stroke="#2a1810" stroke-width="2"/><g class="zz" fill="#4a6fa8" font-family="serif" font-weight="700"><text x="58" y="30" font-size="11">Z</text><text x="64" y="21" font-size="8">z</text></g>`,
    dizzy: `<g class="spin"><circle cx="31" cy="45" r="6" fill="none" stroke="#2a1810" stroke-width="2"/><circle cx="31" cy="45" r="2.4" fill="#2a1810"/></g><g class="spin"><circle cx="49" cy="45" r="6" fill="none" stroke="#2a1810" stroke-width="2"/><circle cx="49" cy="45" r="2.4" fill="#2a1810"/></g><path d="M30 62 q2.5-4 5 0 t5 0 t5 0" ${EK}/>`,
  };

  // ---- Linh vật mới (2026-11-23): khỉ chibi Tôn Ngộ Không, vẽ trên lưới 140 rồi thu vào lưới 80 cho khớp phụ kiện của Avatar ----
  const WK_T = "translate(40,42) scale(.63) translate(-70,-62)";
  const WK_SKULL = '<circle cx="22" cy="62" r="15" fill="#a8743d" stroke="#5a3a22" stroke-width="2.6"/><circle cx="118" cy="62" r="15" fill="#a8743d" stroke="#5a3a22" stroke-width="2.6"/><circle cx="23" cy="62" r="8.5" fill="#ffd9b8"/><circle cx="117" cy="62" r="8.5" fill="#ffd9b8"/><ellipse cx="70" cy="62" rx="48" ry="44" fill="#b98049" stroke="#5a3a22" stroke-width="2.8"/><path d="M58 22 Q63 10 70 19 Q76 8 82 22" fill="#b98049" stroke="#5a3a22" stroke-width="2.6" stroke-linejoin="round"/><path d="M70 47 Q84 32 100 44 Q114 56 106 78 Q98 100 70 101 Q42 100 34 78 Q26 56 40 44 Q56 32 70 47Z" fill="#ffe3c6" stroke="#5a3a22" stroke-width="2.2"/><path d="M26 42 Q70 18 114 42 L112 51 Q70 29 28 51Z" fill="#ffc94d" stroke="#a06a10" stroke-width="2.4"/><path d="M34 42 Q70 24 106 42" fill="none" stroke="#fff1b8" stroke-width="2" stroke-linecap="round" opacity=".9"/><circle cx="70" cy="30" r="5.5" fill="#ff7a6b" stroke="#a06a10" stroke-width="2"/><circle cx="68.4" cy="28.4" r="1.6" fill="#fff"/><ellipse cx="40" cy="80" rx="7" ry="4.5" fill="#ff8f8f" opacity=".6"/><ellipse cx="100" cy="80" rx="7" ry="4.5" fill="#ff8f8f" opacity=".6"/><ellipse cx="70" cy="79" rx="3.6" ry="2.6" fill="#7a4a2a"/>';
  const WK_EYES = '<g class="kblink"><ellipse cx="53" cy="66" rx="9.5" ry="11" fill="#2a1a14"/><ellipse cx="87" cy="66" rx="9.5" ry="11" fill="#2a1a14"/><circle cx="50" cy="61" r="4" fill="#fff"/><circle cx="84" cy="61" r="4" fill="#fff"/><circle cx="57" cy="71" r="2" fill="#fff"/><circle cx="91" cy="71" r="2" fill="#fff"/></g>';
  const WK_SMILE = '<path d="M60 85 Q70 99 80 85 Z" fill="#5a2020" stroke="#5a3a22" stroke-width="1.8" stroke-linejoin="round"/><path d="M64 91 Q70 97 76 91 Q70 88 64 91Z" fill="#ff8a8a"/>';
  const WK_HAPPY = '<path d="M43 68 Q53 58 63 68 M77 68 Q87 58 97 68" fill="none" stroke="#2a1a14" stroke-width="4.5" stroke-linecap="round"/>';
  const WK_JOY = WK_HAPPY + '<path d="M56 84 Q70 104 84 84 Z" fill="#5a2020" stroke="#5a3a22" stroke-width="1.8" stroke-linejoin="round"/><path d="M62 93 Q70 100 78 93 Q70 89 62 93Z" fill="#ff8a8a"/><path d="M118 24 l2 5 5.4.4 -4.2 3.4 1.4 5.2 -4.6-3 -4.6 3 1.4-5.2 -4.2-3.4 5.4-.4z" fill="#ffd84d" stroke="#a06a10"/>';
  const WK_SAD = '<ellipse cx="53" cy="68" rx="8.5" ry="9.5" fill="#2a1a14"/><ellipse cx="87" cy="68" rx="8.5" ry="9.5" fill="#2a1a14"/><circle cx="50" cy="64" r="3.4" fill="#fff"/><circle cx="84" cy="64" r="3.4" fill="#fff"/><path d="M42 59 L60 53 M98 59 L80 53" stroke="#5a3a22" stroke-width="2.6" stroke-linecap="round"/><path d="M62 92 Q70 85 78 92" fill="none" stroke="#5a2020" stroke-width="2.6" stroke-linecap="round"/><path class="tear" d="M96 76 q4 7 0 10 q-4-3 0-10z" fill="#7fd1ff" stroke="#3a7fa8"/>';
  const wkg = (x) => `<g transform="${WK_T}">${x}</g>`;
  const WKE = { ok: wkg(WK_EYES + WK_SMILE), cheer: wkg(WK_JOY), bad: wkg(WK_SAD) };
  const isWk = (id) => !window.KEEP_TAYDU_MASCOT && !CHARS[id] && (!id || id === "wukong" || !SKINS[id]);
  const emoOf = (id, k, d) => WKE[k] || EMO[k] || EMO[d];   // mọi nhân vật dùng chung bộ mắt to long lanh của khỉ chibi cho 3 nét mặt chính
  // Mặt linh vật cho nút trợ lý: cười híp mắt, gật gù
  const brand = () => `<svg viewBox="2 4 136 104" aria-hidden="true" class="kbrand"><g class="knod">${WK_SKULL}${WK_HAPPY}${WK_SMILE}</g></svg>`;
  // Ló đầu lên mép nút / thẻ (đầu + 2 tay bám)
  const peek = () => `<svg viewBox="0 0 140 124" class="kpeek" aria-hidden="true"><g class="kpk">${WK_SKULL}${WK_EYES}${WK_SMILE}<ellipse class="kpaw" cx="44" cy="112" rx="14" ry="10" fill="#b98049" stroke="#5a3a22" stroke-width="2.6"/><ellipse class="kpaw k2" cx="96" cy="112" rx="14" ry="10" fill="#b98049" stroke="#5a3a22" stroke-width="2.6"/></g></svg>`;
  // Cả người (màn chào): kind = "wave" | "jump" | "stand"
  const ARM = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="10" fill="#b98049" stroke="#5a3a22" stroke-width="2.4"/>`;
  const LIMB = (a, b, c, d) => `<path d="M${a} ${b} L${c} ${d}" stroke="#5a3a22" stroke-width="11" stroke-linecap="round"/><path d="M${a} ${b} L${c} ${d}" stroke="#b98049" stroke-width="7" stroke-linecap="round"/>`;
  const monkey = (kind = "stand") => {
    const tail = '<g class="ktail"><path d="M102 134 Q134 134 130 104 Q127 86 114 90" fill="none" stroke="#5a3a22" stroke-width="8" stroke-linecap="round"/><path d="M102 134 Q134 134 130 104 Q127 86 114 90" fill="none" stroke="#b98049" stroke-width="4.6" stroke-linecap="round"/></g>';
    const robe = '<path d="M38 156 Q34 102 70 98 Q106 102 102 156Z" fill="#f0952e" stroke="#5a3a22" stroke-width="2.6"/><path d="M54 104 Q70 118 86 104" fill="none" stroke="#ffc94d" stroke-width="5" stroke-linecap="round"/><ellipse cx="56" cy="157" rx="12" ry="7" fill="#a8743d" stroke="#5a3a22" stroke-width="2.4"/><ellipse cx="84" cy="157" rx="12" ry="7" fill="#a8743d" stroke="#5a3a22" stroke-width="2.4"/>';
    const arms = kind === "jump" ? `<g class="karmL">${LIMB(42, 122, 30, 94)}${ARM(28, 88)}</g><g class="karmR">${LIMB(98, 122, 110, 94)}${ARM(112, 88)}</g>`
      : kind === "wave" ? `${ARM(40, 124)}<g class="kwave">${LIMB(100, 120, 116, 96)}${ARM(118, 90)}</g>` : `${ARM(40, 124)}${ARM(100, 124)}`;
    const face = kind === "jump" ? WK_JOY : WK_EYES + WK_SMILE;
    const body = kind === "wave" ? `${tail}${robe}${WK_SKULL}${face}${arms}` : `${tail}${robe}${kind === "jump" ? "" : arms}${WK_SKULL}${face}${kind === "jump" ? arms : ""}`;
    return `<svg viewBox="0 -14 140 180" class="kfull k-${kind}" aria-hidden="true"><g class="kbody">${body}</g></svg>`;
  };
  // [mã, tên, giá vàng]
  const EMOTES = [["ok", "Cười hiền", 0], ["cheer", "Hớn hở", 0], ["bad", "Choáng", 0], ["wink", "Nháy mắt", 60], ["blush", "Ngượng ngùng", 60], ["laugh", "Cười lớn", 80], ["cry", "Khóc nhè", 80], ["shock", "Sửng sốt", 80], ["love", "Mê tít", 100], ["cool", "Ngầu lòi", 100], ["angry", "Giận dữ", 100], ["smug", "Đắc ý", 100], ["sleepy", "Buồn ngủ", 100], ["dizzy", "Xoay mòng mòng", 120]];
  const faceCut = (id) => { const s = faceRaw(id); return [s.slice(0, s.indexOf('<g class="f-ok">')), "</svg>"]; };
  // Một biểu cảm cố định (ảnh đại diện)
  const faceEmo = (id, emo) => { const [h, t] = faceCut(id); return h + `<g class="f-ok">${emoOf(id, emo, "ok")}</g>` + t; };
  // Ba trạng thái của linh vật: bình thường, thắng, thua, theo biểu cảm người chơi đã chọn
  const face = (id) => { const s = (Core.S.ui && Core.S.ui.shop) || {}, [h, t] = faceCut(id); return h + `<g class="f-ok">${emoOf(id, s.emo, "ok")}</g><g class="f-cheer">${emoOf(id, s.emoWin, "cheer")}</g><g class="f-bad">${emoOf(id, s.emoLose, "bad")}</g>` + t; };  const faceRaw = (id) => { if (CHARS[id]) return buildChar(CHARS[id]); if (isWk(id)) return `<svg viewBox="0 0 80 80" aria-hidden="true">${wkg(WK_SKULL)}${EXPR}`; const k = SKINS[id] || SKINS.wukong; if (!window.KEEP_TAYDU_MASCOT) return buildChar(SKIN2[id] || { fur: k.fur, nomask: 1, back: "", front: "" }); return FACE.replace(/#b07a3c/g, k.fur).replace(/#9a6a35/g, k.ear).replace(/#f0c9a0/g, k.earIn).replace("#f6d3a8", k.mask).replace(/#f2c230/g, k.band).replace(/#7a5a00/g, k.bandS).replace('<g class="f-ok">', k.extra + '<g class="f-ok">'); };
  const OK_TXT = ["Tuyệt!", "Giỏi lắm!", "Chuẩn!", "Hay quá!", "Đúng rồi!"], BAD_TXT = ["Úi!", "Tiếc quá!", "Chưa đúng!", "Thử lại nhé!", "Suýt nữa!"];
  const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
  function mascot(mood, text) {
    let m = document.getElementById("mascot");
    if (!m) { m = document.createElement("div"); m.id = "mascot"; m.innerHTML = `<div class="mtxt"></div>${face((Core.S.ui.shop || {}).mascot)}`; document.body.appendChild(m); }
    m.style.bottom = document.querySelector(".tabbar") ? "96px" : "18px"; m.className = "mascot " + mood; m.querySelector(".mtxt").textContent = text;
    m.style.animation = "none"; void m.offsetWidth; m.style.animation = "";
    clearTimeout(mascotT); mascotT = setTimeout(() => m.remove(), 1500);
  }

  // ---- Phản ứng đúng/sai ----
  function react(ok) {
    const now = Date.now();
    if (now - lastT > 9000) combo = 0;
    lastT = now; lastOk = !!ok;
    if (ok) combo++; else combo = 0;
    if (ok) { play("ok", combo); if (combo === 5 || combo === 10 || combo === 15) setTimeout(() => play("fanfare"), 260); }
    else play("bad");
    { const h = document.querySelector(".hud"); if (h) { h.classList.remove("hok", "hbad"); void h.offsetWidth; h.classList.add(ok ? "hok" : "hbad"); } }
    mascot(ok ? (combo >= 3 ? "cheer" : "happy") : "sad", ok ? (combo >= 3 ? `Liên hoàn x${combo}!` : pickOf(OK_TXT)) : pickOf(BAD_TXT));
    const fxk = FXK[(Core.S.ui.shop || {}).fx] || "spark";
    burst(px, py, ok ? (combo >= 5 && fxk === "spark" ? "conf" : fxk) : "dirt", ok ? (combo >= 5 ? 16 : 9) : 6);
  }
  document.addEventListener("pointerdown", (e) => { px = e.clientX; py = e.clientY; }, true);
  // tiếng "tách" khi chạm các nút trả lời, quân bài, ô chữ
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".opt,.tk,.mcard,.dmt,.sc,.pbtn,.bub,.house")) play("tick"); }, true);

  // ---- Theo dõi class: chém đào, chữ nổ/rơi, lật bài, tô sáng đáp án ----
  const had = (old, c) => (old || "").split(/\s+/).includes(c);
  function watch() {
    const app = document.getElementById("app"); if (!app || !window.MutationObserver) return;
    new MutationObserver((muts) => {
      for (const m of muts) {
        const t = m.target, o = m.oldValue, add = (c) => t.classList.contains(c) && !had(o, c);
        if (!t.classList) continue;
        if (t.matches(".peach") && add("cut")) { play("chop"); const [x, y] = center(t); burst(x, y, "juice", 14, t.dataset.fc || "#ff9ab0"); }
        else if (t.matches(".drop") && add("pop")) { play("pop"); const [x, y] = center(t); burst(x, y, "spark", 9); }
        else if (t.matches(".drop") && add("splash")) { play("splat"); const [x, y] = center(t); burst(x, y, "dirt", 8); }
        else if (t.matches(".mcard") && add("up")) play("flip");
        else if (t.matches(".mcard") && add("done")) { play("match"); const [x, y] = center(t); burst(x, y, "spark", 8); }
        else if (t.matches(".opt,.house,.dmt,.pbtn,.sc") && add("right") && lastOk && Date.now() - lastT < 600) { const [x, y] = center(t); burst(x, y, "spark", 8); }
        else if (t.matches(".opt,.house,.dmt,.pbtn") && add("wrong") && !reduce) { t.classList.add("shake"); setTimeout(() => t.classList.remove("shake"), 420); }
        else if (t.matches(".dash,.boost,.fly") && (add("dash") || add("boost") || add("fly"))) play("whoosh");
        else if (t.matches(".bub") && add("popok")) { play("pop"); const [x, y] = center(t); burst(x, y, "spark", 10); }
        else if (t.matches(".bub") && add("popbad")) { play("splat"); const [x, y] = center(t); burst(x, y, "dirt", 8); }
        else if (t.matches(".amon") && add("hurt")) { play("bop"); const [x, y] = center(t); burst(x, y, "spark", 8); }
        else if (t.matches(".amon") && add("laugh")) play("laugh");
        else if (add("boil")) play("boil");
      }
    }).observe(app, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  }
  // Khung cảnh trang trí động phía sau mọi trò chơi (mua ở cửa hàng, mặc định là mây trôi)
  const SCENE_N = { may: 4, dao: 16, truc: 14, thuy: 14, dem: 30, thien: 18, bien: 14, tuyet: 24, lua: 18, samac: 12, thu: 16, cuc: 22, sao: 5, hoi: 14 };
  // Dựng lớp trang trí của một khung cảnh (dùng cả cho trò chơi và bản xem trước trong cửa hàng)
  function sceneEl(sc) {
    const d = document.createElement("div"); d.className = "gdecor sc-" + sc; d.setAttribute("aria-hidden", "true");
    const n = SCENE_N[sc] || 4;
    for (let i = 0; i < n; i++) { const s = document.createElement("i"), dur = 5 + Math.random() * 9; s.style.cssText = `left:${Math.random() * 96}%;top:${Math.random() * 90}%;animation-duration:${dur}s;animation-delay:${-Math.random() * dur}s;--s:${0.6 + Math.random() * 0.9}`; d.appendChild(s); }
    return d;
  }
  function decorate(g) {
    const sc = (Core.S.ui.shop || {}).scene || "may";
    g.dataset.sc = sc;
    const sh = Core.S.ui.shop || {};
    if (sh.btn && sh.btn !== "mac-dinh") g.dataset.btn = sh.btn;
    if (sh.card && sh.card !== "mac-dinh") g.dataset.card = sh.card;
    if (sh.gbg && sh.gbg !== "khong" && typeof Skins !== "undefined" && Skins.ARTS[sh.gbg]) { g.dataset.gbg = "1"; g.style.setProperty("--gbg", Skins.artUrl(sh.gbg)); }
    const d = document.createElement("div"); d.className = "gdecor sc-" + sc; d.setAttribute("aria-hidden", "true");
    const n = SCENE_N[sc] || 4;
    for (let i = 0; i < n; i++) { const s = document.createElement("i"), dur = 5 + Math.random() * 9; s.style.cssText = `left:${Math.random() * 96}%;top:${Math.random() * 90}%;animation-duration:${dur}s;animation-delay:${-Math.random() * dur}s;--s:${0.6 + Math.random() * 0.9}`; d.appendChild(s); }
    g.prepend(d);
  }
  function watchScene() {
    const app = document.getElementById("app"); if (!app || !window.MutationObserver) return;
    new MutationObserver(() => { const g = app.querySelector("#gm:not([data-sc])"); if (g) decorate(g); }).observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchScene); else watchScene();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();

  Core.sfx = (ok) => react(!!ok && ok !== "no" && ok !== "bad");   // vài trò gọi sfx("no"): chuỗi "no" từng bị tính là đúng
  // Nghe thử một gói âm thanh mà chưa mua
  // ---- Vệt chém kéo dài theo ngón tay (Chém Hoa Quả) ----
  const BLADES = {
    thep: { c: ["rgba(180,225,255,0)", "#dff3ff", "#ffffff"], glow: "#8fd3ff", w: 9 },
    lua: { c: ["rgba(255,80,0,0)", "#ff7a1a", "#fff1a8"], glow: "#ff5a00", w: 12, spark: "#ffb347" },
    bang: { c: ["rgba(120,200,255,0)", "#9be0ff", "#ffffff"], glow: "#5cc4ff", w: 10, spark: "#e4f8ff" },
    set: { c: ["rgba(255,233,74,0)", "#ffe94a", "#ffffff"], glow: "#ffe94a", w: 6, jitter: 7 },
    cau: { c: [], glow: "#ffffff", w: 11, rainbow: true },
    vang: { c: ["rgba(255,200,40,0)", "#ffd84d", "#fffbe0"], glow: "#f2b134", w: 11, spark: "#fff3a0" },
  };
  function blade(container, styleOv) {
    const cv = document.createElement("canvas"); cv.className = "bladecv"; container.appendChild(cv);
    const g = cv.getContext("2d"); let pts = [], parts = [], iv = null, lastSw = 0, lx = 0, ly = 0, hue = 0;
    const size = () => { cv.width = container.clientWidth || 300; cv.height = container.clientHeight || 300; }; size();
    const st = () => BLADES[styleOv || (Core.S.ui.shop || {}).blade] || BLADES.thep;
    function draw() {
      const now = Date.now(), s = st(); pts = pts.filter((p) => now - p.t < 240);
      g.clearRect(0, 0, cv.width, cv.height);
      if (pts.length > 1) {
        hue = (hue + 6) % 360;
        for (let i = 1; i < pts.length; i++) {
          const k = i / pts.length, a = pts[i - 1], b = pts[i], j = s.jitter || 0;
          g.beginPath(); g.moveTo(a.x + (j ? (Math.random() - 0.5) * j : 0), a.y + (j ? (Math.random() - 0.5) * j : 0)); g.lineTo(b.x + (j ? (Math.random() - 0.5) * j : 0), b.y + (j ? (Math.random() - 0.5) * j : 0));
          g.lineCap = "round"; g.lineWidth = Math.max(1, s.w * k); g.globalAlpha = Math.min(1, k * 1.2);
          g.shadowColor = s.glow; g.shadowBlur = 14;
          g.strokeStyle = s.rainbow ? `hsl(${(hue + i * 22) % 360} 95% 62%)` : k > 0.85 ? s.c[2] : k > 0.3 ? s.c[1] : s.c[0];
          g.stroke();
        }
        g.globalAlpha = 1; g.shadowBlur = 0;
        if (s.spark) { const h = pts[pts.length - 1]; if (parts.length < 40 && Math.random() < 0.7) parts.push({ x: h.x, y: h.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3 - 0.5, life: 1 }); }
      }
      const s2 = st();
      parts = parts.filter((p) => p.life > 0);
      parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.life -= 0.07; g.globalAlpha = Math.max(0, p.life); g.fillStyle = s2.spark || "#fff"; g.beginPath(); g.arc(p.x, p.y, 2.2 * p.life + 0.6, 0, 6.3); g.fill(); });
      g.globalAlpha = 1;
      if (!pts.length && !parts.length) { clearInterval(iv); iv = null; g.clearRect(0, 0, cv.width, cv.height); }
    }
    const ensure = () => { if (!iv) iv = setInterval(draw, 30); };
    const api = {
      start(x, y) { pts = [{ x, y, t: Date.now() }]; lx = x; ly = y; ensure(); },
      move(x, y) {
        const now = Date.now(); pts.push({ x, y, t: now }); ensure(); draw();
        if (Math.hypot(x - lx, y - ly) > 46 && now - lastSw > 150) { lastSw = now; lx = x; ly = y; play("swish"); }
      },
      resize: size,
      destroy() { clearInterval(iv); cv.remove(); },
    };
    return api;
  }
  // Vẽ thử một đường chém mẫu trong ô xem trước ở cửa hàng
  function bladeDemo(stage, style, done) {
    bladeOv = style; const b = blade(stage, style), w = stage.clientWidth || 300, h = stage.clientHeight || 150; let i = 0; const N = 16;
    const iv = setInterval(() => {
      const t = i / N, x = w * (0.12 + 0.76 * t), y = h * (0.78 - 0.55 * t + 0.18 * Math.sin(t * 3.14));
      if (i === 0) b.start(x, y); else b.move(x, y);
      if (i === Math.floor(N * 0.55)) { play("chop"); if (done) done(); }
      if (++i > N) { clearInterval(iv); setTimeout(() => { b.destroy(); bladeOv = null; }, 500); }
    }, 28);
  }
  const demoSound = (p, name, arg) => { packOv = p; try { if (snd[name]) snd[name](arg); } finally { setTimeout(() => { packOv = null; }, 80); } };
  const FXK = { spark: "spark", canh: "petal", phao: "conf", vang: "coin" };
  return { brand, monkey, peek, CHARS, ST, addPack: (id, def) => { SX[id] = def; }, play, burst, react, mascot, face, faceEmo, EMOTES, sceneEl, demoSound, FXK, blade, bladeDemo, BLADES, toggleMute: () => { Core.S.ui.mute = !Core.S.ui.mute; Core.save(); return !!Core.S.ui.mute; }, get muted() { return muted(); } };
})();
