// Bốn game ôn tập Unit "ít giống bài vở" (cat "all"): Đào Vàng (file này), Cân Đẩu Vân chạy đua (can.js),
// Đoán Thành Ngữ qua gợi ý (thanhngu.js), Vòng Quay May Mắn (quay.js).
// File này chứa phần dùng chung G4 (nguồn câu hỏi có lọc, icon SVG, CSS) và game Đào Vàng.
// Nạp sau tongon.js và boss.js (dùng TongOn.makers, GQ.play).
const G4 = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const css = (id, t) => { if (document.getElementById(id)) return; const s = document.createElement("style"); s.id = id; s.textContent = t; document.head.appendChild(s); };
  const play = (n) => { try { if (typeof Fx !== "undefined" && Fx.play) Fx.play(n); } catch (e) {} };

  const SYM = `<symbol id="i-dv-hook" viewBox="0 0 24 24"><circle cx="12" cy="3" r="1.2"/><path d="M12 4.2V12"/><path d="M12 12c-5 0-7 3-7 6 0 1.7 1 3 2.6 3M12 12c5 0 7 3 7 6 0 1.7-1 3-2.6 3"/></symbol>
<symbol id="i-dv-lane" viewBox="0 0 24 24"><path d="M9 3 3 21M15 3l6 18M12 3v18"/><path d="M5 8h14"/></symbol>
<symbol id="i-dv-picture" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></symbol>
<symbol id="i-dv-wheel" viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="8"/><path d="M12 5.5v16M4 13.5h16M6.3 7.8l11.4 11.4M17.7 7.8 6.3 19.2"/><path d="M12 1.5l-2.2 4h4.4z"/></symbol>`;
  const sprite = document.createElement("div");
  sprite.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  sprite.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute">${SYM}</svg>`;
  document.body.prepend(sprite);

  css("g4css", `.dv{max-width:min(100%,980px);margin:0 auto}
.dv>svg,.dv .dv-svg{display:block;width:100%;height:auto;border-radius:14px;touch-action:manipulation;user-select:none;-webkit-user-select:none}
.dv-svg.fit{width:min(100%,max(340px,calc((100vh - 230px) * 1.333)));margin:0 auto}
.dv-hud{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0 6px;font-weight:700;font-size:clamp(1rem,.9rem + .6vw,1.35rem)}
.dv-hud .ic{width:1.2em;height:1.2em}
.dv-cap{text-align:center;font-weight:700;margin:6px 0 2px;line-height:1.35;font-size:clamp(1rem,.9rem + .5vw,1.3rem)}
.dv-q{text-align:center;margin:0 0 6px;font-size:clamp(1rem,.9rem + .4vw,1.2rem)}
.dv-q .big,.dv-q .bigvi,.dv-q .zhline{font-size:clamp(1.5rem,1.1rem + 1.6vw,2.3rem);line-height:1.25}
.dv-go{width:100%;margin-top:8px}
.dv .msg{min-height:1.5em;text-align:center;margin-top:6px}
.dv-gold{display:inline-flex;align-items:center;gap:4px}
.dv .tbar{margin:4px 0}`);

  // Nguồn câu hỏi có lọc (accept(q) => bool), KHÔNG lặp trong một lượt. Dùng bộ sinh chung TongOn.makers (+ dạng chọn pinyin).
  function source(words, ctx, accept) {
    const mk = TongOn.makers(words, ctx).slice(), pool = Core.poolFor(words);
    if (words.length >= 4 && words.some((w) => w.p)) {
      mk.push(() => {
        const w = Core.fresh(words.filter((x) => x.p), 1, (x) => x.k)[0]; if (!w) return null;
        const ds = Core.distractors(w, pool, 5).filter((x) => x.p && x.p !== w.p), seen = new Set([w.p]), o = [w.p];
        for (const d of ds) { if (!seen.has(d.p) && o.length < 4) { seen.add(d.p); o.push(d.p); } }
        if (o.length < 3) return null;
        return { kind: "Pinyin", q: `<div class="big">${esc(w.z)}</div>`, opts: Core.shuffle(o), ans: w.p, say: w.z, why: `${w.z} (${w.p}) = ${w.sv}`, rec: w };
      });
    }
    const used = new Set(), usedAns = new Set(); let last = -1;
    return {
      size: mk.length,
      next() {
        if (!mk.length) return null;
        for (let t = 0; t < 160; t++) {
          const i = Math.floor(Math.random() * mk.length); if (mk.length > 1 && i === last && t < 40) continue;
          let q = null; try { q = mk[i](); } catch (e) { q = null; }
          if (!q || !q.opts || q.opts.length < 2 || !q.opts.includes(q.ans)) continue;
          if (accept && !accept(q)) continue;
          const key = "s" + (q.say || q.ans);
          if (used.has(key) || (q.opts.length > 2 && usedAns.has(q.kind + q.ans))) continue;
          used.add(key); usedAns.add(q.kind + q.ans); last = i; return q;
        }
        return null;
      },
    };
  }
  // Mô tả ngắn việc phải làm theo loại câu
  const captionOf = (q, verb) => {
    if (q.kind === "Pinyin") return `${verb} pinyin của chữ`;
    if (q.kind === "Từ vựng") return q.zh ? `${verb} chữ Hán có nghĩa là` : `${verb} nghĩa của chữ`;
    if (q.kind === "Nghe") return `${verb} đáp án theo tiếng đọc`;
    if (q.kind === "Ngữ pháp" || q.kind === "Bài đọc") return `${verb} mảnh điền vào chỗ trống`;
    return `${verb} đáp án đúng`;
  };
  const wid = (s, fs) => { let w = 0; for (const c of String(s)) w += (c.charCodeAt(0) > 255 ? 1 : 0.56) * fs; return w; };
  return { esc, reduce, css, play, source, captionOf, wid };
})();

// ---------- Đào Vàng ----------
Games.daovang = {
  diff: true,
  diffNote: ["75 giây, cần 6 vàng, móc đưa chậm.", "60 giây, cần 8 vàng.", "48 giây, cần 10 vàng, móc đưa nhanh."],
  id: "daovang", name: "Đào Vàng Linh Sơn", icon: "", cat: "all",
  desc: "Móc đu đưa, chạm để thả: gắp đúng chữ trong đống đá, rương và túi vàng. Gắp sai mất giờ.",
  how: "Câu hỏi trộn từ vựng, pinyin, ngữ pháp và bài khóa hiện phía trên. Móc của Ngộ Không đu đưa qua lại; chạm vào khung (hoặc bấm Thả móc, phím Cách) để thả móc, móc chạm vật nào sẽ kéo vật đó về. Gắp đúng đáp án được vàng và thêm giờ. Gắp nhầm đáp án sai thì mất giờ và móc bị khựng; gắp đá nặng cũng mất giờ. Sai hai lần thì câu bị bỏ. Hết giờ thì tính kết quả; gắp đúng càng nhiều thì càng nhiều sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = G4.esc;
    const okq = (q) => q.opts.length >= 3 && !q.listen && !q.long && q.opts.every((o) => String(o).length <= (q.zh ? 6 : 14));
    const src = G4.source(words, ctx, okq);
    const T0 = Core.dpick([75, 60, 48]), TARGET = Core.dpick([6, 8, 10]), CAP = 16, SW = Core.dpick([1.25, 1.5, 1.8]);
    const W = 560, H = 420, PX = 280, PY = 92, LMIN = 22, K = 1.5;
    const STROKE = 'stroke="#3a2412" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
    const miner = `<g transform="translate(226,92) scale(1.25)"><ellipse cx="0" cy="0" rx="24" ry="4" fill="rgba(0,0,0,.22)"/>
      <path d="M-9-2-11-22H11L9-2z" fill="#d9482f" ${STROKE}/><circle cx="0" cy="-31" r="11.5" fill="#c98a3d" ${STROKE}/><ellipse cx="0" cy="-29" rx="7.5" ry="6.8" fill="#f2cf9a"/>
      <circle cx="-3" cy="-30" r="1.4" fill="#2a1410"/><circle cx="3" cy="-30" r="1.4" fill="#2a1410"/><path d="M-3-26q3 2.4 6 0" fill="none" stroke="#2a1410" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-11.5-35Q0-46 11.5-35" fill="none" stroke="#e0b93a" stroke-width="3.2" stroke-linecap="round"/><path d="M9-22 20-10" stroke="#3a2412" stroke-width="3.5" stroke-linecap="round"/></g>`;
    root.innerHTML = `<div class="dv"><div class="dv-hud"><span id="tt">${Math.round(T0)}s</span><span class="dv-gold" id="gd"></span><span id="qn"></span></div>
      <div class="tbar"><i id="tb"></i></div>
      <div class="dv-cap" id="cap"></div><div class="dv-q" id="q"></div>
      <svg class="dv-svg fit" id="sv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Khu đào vàng">
        <rect width="${W}" height="${PY + 2}" fill="#bfe4f2"/><path d="M0 70q70-18 140 0t140 0 140 0 140-6V94H0z" fill="#9fcf9a"/>
        <rect y="${PY}" width="${W}" height="${H - PY}" fill="#7a5632"/><rect y="${PY}" width="${W}" height="6" fill="#4f8a4a"/>
        <path d="M0 128q70 10 140 0t140 4 140-4 140 2v6H0zM0 214q80 8 160 0t160 4 160-4 80 2v6H0zM0 300q90 8 180 0t180 4 200-2v6H0z" fill="#6a4828" opacity=".55"/>
        ${miner}
        <g id="items"></g>
        <line id="rope" x1="${PX}" y1="${PY}" x2="${PX}" y2="${PY + LMIN}" stroke="#3a2412" stroke-width="2.6" stroke-linecap="round"/>
        <g id="claw"><path d="M0 0v5M0 5q-11 1-11 14M0 5q11 1 11 14" fill="none" ${STROKE} stroke-width="3.2"/></g>
        <circle cx="${PX}" cy="${PY}" r="6.5" fill="#e0b93a" ${STROKE}/>
      </svg>
      <button type="button" class="primary big dv-go" id="go">Thả móc</button>
      <div class="msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s);
    const sv = $("#sv"), itemsG = $("#items"), rope = $("#rope"), claw = $("#claw");
    let time = T0, gold = 0, correct = 0, total = 0, qn = 0, wrongs = 0, cur = null, items = [];
    let mode = "swing", ph = Math.random() * 6, ang = 0, len = LMIN, grab = null, backSp = 0, stun = 0, over = false, raf = 0, last = 0, pauseT = null;
    const SPEED = { bag: 270, chest: 165, stone: 120, rock: 100, nug: 300 };

    const shape = (it) => {
      const r = it.r;
      if (it.kind === "nug") return `<path d="M-9 4-5-6 3-8 9 0 5 8z" fill="#f2c230" ${STROKE}/><path d="M-3-2 2-3" stroke="#fff3b0" stroke-width="2" stroke-linecap="round"/>`;
      if (it.kind === "bag") return `<path d="M-20 0Q-26 24 0 26T20 0Q12-14 0-14T-20 0z" fill="#d9a82a" ${STROKE}/><path d="M-7-14 0-22 7-14" fill="#c0392b" ${STROKE}/><path d="M-9-12h18" stroke="#8a2a1a" stroke-width="3" stroke-linecap="round"/>`;
      if (it.kind === "chest") return `<rect x="-24" y="-12" width="48" height="30" rx="4" fill="#a8672d" ${STROKE}/><path d="M-24 0h48" stroke="#3a2412" stroke-width="2.4"/><rect x="-24" y="-12" width="48" height="10" rx="4" fill="#c27c38" ${STROKE}/><rect x="-4" y="-4" width="8" height="9" rx="1.5" fill="#e0b93a" ${STROKE} stroke-width="2"/>`;
      const pts = [[-1, 0.25], [-0.7, -0.7], [-0.1, -1], [0.6, -0.8], [1, 0.15], [0.55, 0.8], [-0.3, 0.85]].map((p) => `${(p[0] * r).toFixed(1)},${(p[1] * r).toFixed(1)}`).join(" ");
      return `<polygon points="${pts}" fill="${it.kind === "rock" ? "#7f786c" : "#968f82"}" ${STROKE}/><path d="M${(-r * 0.5).toFixed(1)} ${(-r * 0.25).toFixed(1)}L${(-r * 0.1).toFixed(1)} ${(-r * 0.6).toFixed(1)}" stroke="#bdb6a8" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
    };
    const label = (it) => {
      if (!it.text) return "";
      let fs = /[^\x00-\x7f]/.test(it.text) && it.text.charCodeAt(0) > 255 ? 24 : 15;
      const w = G4.wid(it.text, fs), maxW = 112; if (w > maxW) fs = fs * maxW / w;
      return `<text x="0" y="${it.kind === "chest" ? 12 : it.kind === "bag" ? 14 : 5}" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="700" fill="#2a1410" stroke="#fff6dc" stroke-width="3.4" paint-order="stroke" style="stroke-linejoin:round">${esc(it.text)}</text>`;
    };
    const place = (it) => { const g = it.el; g.setAttribute("transform", `translate(${it.x.toFixed(1)},${it.y.toFixed(1)}) scale(${K})`); };

    function newRound() {
      if (qn >= CAP) return end();
      const q = src.next(); if (!q) return end();
      cur = q; qn++; wrongs = 0; mode = "swing";
      $("#cap").textContent = G4.captionOf(q, "Gắp"); $("#q").innerHTML = q.q; $("#qn").textContent = `Câu ${qn}`;
      // 9 ô lưới: 4 vật có chữ (một đáp án đúng), 3 đá thường, 2 cục vàng nhỏ
      const cells = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push([95 + c * 185, 160 + r * 84]);
      Core.shuffle(cells);
      const shapes = ["bag", "chest", "stone", "bag", "chest", "stone"];
      const opts = q.opts.slice(0, 4), kinds = Core.shuffle(shapes.slice());
      items = [];
      opts.forEach((o, i) => items.push({ kind: kinds[i], text: o, ok: o === q.ans, r: 25 }));
      for (let i = 0; i < 3; i++) items.push({ kind: "rock", text: "", r: 21 + Math.floor(Math.random() * 6) });
      for (let i = 0; i < 2; i++) items.push({ kind: "nug", text: "", r: 12 });
      items.forEach((it, i) => { const c = cells[i]; it.x = c[0] + (Math.random() - 0.5) * 36; it.y = c[1] + (Math.random() - 0.5) * 26; });
      itemsG.innerHTML = items.map((it, i) => `<g id="it${i}">${shape(it)}${label(it)}</g>`).join("");
      items.forEach((it, i) => { it.el = itemsG.querySelector("#it" + i); place(it); });
      $("#mg").innerHTML = "&nbsp;";
    }

    const tipOf = () => ({ x: PX + Math.sin(ang) * len, y: PY + Math.cos(ang) * len });
    function drawHook() {
      const t = tipOf();
      rope.setAttribute("x2", t.x.toFixed(1)); rope.setAttribute("y2", t.y.toFixed(1));
      claw.setAttribute("transform", `translate(${t.x.toFixed(1)},${t.y.toFixed(1)}) rotate(${(-ang * 180 / Math.PI).toFixed(1)})`);
      claw.style.opacity = stun > 0 ? ".45" : "1";
      if (grab) { grab.x = t.x + Math.sin(ang) * grab.r * 0.7; grab.y = t.y + Math.cos(ang) * grab.r * 0.7; place(grab); }
    }
    const hud = () => { $("#gd").innerHTML = `${ic("coins")} ${gold}`; $("#tt").textContent = Math.max(0, Math.ceil(time)) + "s"; $("#tb").style.width = Math.max(0, Math.min(100, time / T0 * 100)) + "%"; $("#tb").classList.toggle("low", time < 10); };
    function release() { if (over || mode !== "swing" || stun > 0) return; mode = "out"; G4.play("whoosh"); }
    function resolve(it) {
      it.el.remove(); items = items.filter((x) => x !== it); grab = null; mode = "swing"; len = LMIN;
      if (it.kind === "nug") { gold += 25; G4.play("pop"); $("#mg").textContent = "Cục vàng nhỏ: +25 vàng"; }
      else if (!it.text) { time -= 2; G4.play("bop"); stun = 0.6; $("#mg").textContent = "Đá nặng quá, mất 2 giây."; }
      else if (it.ok) {
        total++; correct++; time = Math.min(T0 * 1.4, time + 3); gold += 120 + (wrongs ? 0 : 40);
        Core.sfx(true); if (cur.rec) Core.record(cur.rec, !wrongs);
        $("#mg").textContent = "Gắp đúng! +3 giây · " + cur.why; Core.speak(cur.say || "");
        mode = "pause"; const g = ++gen; pauseT = setTimeout(() => { if (g === gen && !over) newRound(); }, 1100);
      } else {
        wrongs++; time -= 4; stun = 0.9; Core.sfx(false); if (cur.rec) Core.record(cur.rec, false);
        if (wrongs >= 2) {
          total++; $("#mg").textContent = "Sai hai lần, bỏ câu này: " + cur.why; Core.speak(cur.say || "");
          mode = "pause"; const g = ++gen; pauseT = setTimeout(() => { if (g === gen && !over) newRound(); }, 1500);
        } else $("#mg").textContent = "Nhầm rồi, mất 4 giây. Thử lại nhé.";
      }
      hud();
    }
    let gen = 0;
    function frame(now) {
      if (over) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (mode !== "pause" && !Core.teach()) time -= dt;
      if (stun > 0) stun -= dt;
      if (mode === "swing" || mode === "pause") { ph += SW * dt * (1 + Math.min(correct, 10) * 0.03); ang = 1.2 * Math.sin(ph); len = LMIN; }
      else if (mode === "out") {
        len += 400 * dt; const t = tipOf();
        const hit = items.find((it) => Math.hypot(it.x - t.x, it.y - t.y) < it.r * K + 5);
        if (hit) { grab = hit; backSp = SPEED[hit.kind] || 120; mode = "back"; }
        else if (t.x < 8 || t.x > W - 8 || t.y > H - 10) { mode = "back"; backSp = 260; }
      } else if (mode === "back") {
        len -= backSp * dt;
        if (len <= LMIN) { len = LMIN; if (grab) resolve(grab); else mode = "swing"; }
      }
      drawHook(); hud();
      if (time <= 0) return end();
      raf = requestAnimationFrame(frame);
    }
    function end() {
      if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(pauseT);
      if (cur && wrongs > 0 && !(mode === "pause")) total++;   // câu đang dở đã nhầm thì tính là một câu sai
      const stars = correct >= TARGET ? 3 : correct >= Math.ceil(TARGET * 0.6) ? 2 : correct >= 1 ? 1 : 0;
      $("#mg").textContent = time <= 0 ? "Hết giờ!" : "Hết câu hỏi!";
      setTimeout(() => done({ correct, total: Math.max(total, correct), stars, win: stars > 0 }), 700);
    }
    const onKey = (e) => { if (e.code === "Space" && !e.repeat && root.isConnected) { e.preventDefault(); release(); } };
    document.addEventListener("keydown", onKey);
    sv.addEventListener("pointerdown", (e) => { e.preventDefault(); release(); });
    $("#go").onclick = release;
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); clearTimeout(pauseT); document.removeEventListener("keydown", onKey); Core.stopSpeak(); };
    newRound(); hud();
    if (!over) { last = performance.now(); raf = requestAnimationFrame(frame); }
  },
};
