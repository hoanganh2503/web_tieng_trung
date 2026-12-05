// Ba game ôn tập Unit mới (cat "all"): Đấu Boss, Bay Qua Cột (fly.js), Bản Đồ 81 Kiếp Nạn (map.js).
// File này chứa phần dùng chung (GQ: nguồn câu hỏi không lặp, icon SVG, hình boss) và game Đấu Boss.
// Phải nạp sau tongon.js (dùng TongOn.makers) và trước fly.js, map.js.
const GQ = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hash = (s) => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; };

  // Icon nét riêng (cùng bộ ic("ten") của web)
  const SYM = `<symbol id="i-boss-oni" viewBox="0 0 24 24"><path d="M6 8 3 2l6 3M18 8l3-6-6 3"/><path d="M5 9c0-2.5 3-4 7-4s7 1.5 7 4v4c0 4-3 8-7 8s-7-4-7-8z"/><path d="M8 11l3 1.5M16 11l-3 1.5"/><path d="M9 17l1.5-2 1.5 2 1.5-2 1.5 2"/></symbol>
<symbol id="i-map-route" viewBox="0 0 24 24"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></symbol>
<symbol id="i-fly-cloud" viewBox="0 0 24 24"><path d="M7 16h9a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6 10.5 2.8 2.8 0 0 0 7 16z"/><path d="M3 20h6M12 20h9"/></symbol>
<symbol id="i-eye-fire" viewBox="0 0 24 24"><path d="M2 13s4-7 10-7 10 7 10 7-4 6-10 6S2 13 2 13z"/><circle cx="12" cy="13" r="3"/><path d="M12 1v2.5M5 3.5l1.4 1.6M19 3.5l-1.4 1.6"/></symbol>
<symbol id="i-clone" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 21c0-4 2.7-6.5 6-6.5s6 2.5 6 6.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.6.2 4.5 1.9 4.5 5.3"/></symbol>
<symbol id="i-dash-cloud" viewBox="0 0 24 24"><path d="M17.5 15H9a4.5 4.5 0 1 1 4.3-5.8h.7a3.4 3.4 0 0 1 3.5 3.4 2.4 2.4 0 0 1-.0 2.4z"/><path d="M3 19h9M15 19h6"/></symbol>
<symbol id="i-chest" viewBox="0 0 24 24"><path d="M3 11V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3"/><rect x="3" y="11" width="18" height="9" rx="1.5"/><path d="M10.5 11v3h3v-3"/></symbol>
<symbol id="i-inn" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></symbol>`;
  const sprite = document.createElement("div");
  sprite.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  sprite.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0" style="position:absolute">${SYM}</svg>`;
  document.body.prepend(sprite);

  // Nguồn câu hỏi trộn của Unit: dùng bộ sinh chung TongOn.makers (+ dạng chọn pinyin), KHÔNG lặp trong một lượt.
  function source(words, ctx) {
    const mk = TongOn.makers(words, ctx).slice(), pool = Core.poolFor(words);
    if (words.length >= 4 && words.some((w) => w.p)) {
      mk.push(() => {
        const w = Core.fresh(words.filter((x) => x.p), 1, (x) => x.k)[0]; if (!w) return null;
        const ds = Core.distractors(w, pool, 5).filter((x) => x.p && x.p !== w.p), seen = new Set([w.p]), o = [w.p];
        for (const d of ds) { if (!seen.has(d.p) && o.length < 4) { seen.add(d.p); o.push(d.p); } }
        if (o.length < 3) return null;
        return { kind: "Pinyin", q: `<div class="big">${esc(w.z)}</div><div class="py">Chọn pinyin đúng</div>`, opts: Core.shuffle(o), ans: w.p, say: w.z, why: `${w.z} (${w.p}) = ${w.sv}`, rec: w };
      });
    }
    const used = new Set(), usedAns = new Set(); let last = -1;
    return {
      size: mk.length,
      // Trả một câu chưa dùng, hoặc null khi cạn câu.
      next() {
        if (!mk.length) return null;
        for (let t = 0; t < 90; t++) {
          let i = Math.floor(Math.random() * mk.length); if (mk.length > 1 && i === last && t < 30) continue;
          let q = null; try { q = mk[i](); } catch (e) { q = null; }
          if (!q || !q.opts || q.opts.length < 2 || !q.opts.includes(q.ans)) continue;
          const key = "s" + (q.say || q.ans);
          if (used.has(key) || (q.opts.length > 2 && usedAns.has(q.kind + q.ans))) continue;
          used.add(key); usedAns.add(q.kind + q.ans); last = i; return q;
        }
        return null;
      },
    };
  }

  // Gợi ý "Hỏa Nhãn Kim Tinh": pinyin/nghĩa của từ gốc (nếu có) và chữ đầu của đáp án
  const hintOf = (q) => {
    const a = String(q.ans), first = a[0];
    if (q.rec) return `${q.rec.z} · ${q.rec.p} — đáp án bắt đầu bằng «${first}»`;
    return `Đáp án bắt đầu bằng «${first}», dài ${a.length} ký tự`;
  };
  // Sao theo tỉ lệ tim còn lại
  const starsByLives = (lives, max) => (lives >= max * 0.75 ? 3 : lives >= max * 0.4 ? 2 : lives > 0 ? 1 : 0);
  // Dịch Core.sfx / hiệu ứng nhẹ, tôn trọng tắt tiếng của Fx
  const play = (n) => { try { if (typeof Fx !== "undefined" && Fx.play) Fx.play(n); } catch (e) {} };
  return { esc, hash, source, hintOf, starsByLives, play };
})();

// ---------- Hình boss: 8 yêu quái, mỗi Unit một boss (theo mã Unit) ----------
const BossArt = (() => {
  const L = 'stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const BODY = "M14 74C14 38 32 22 60 22s46 16 46 52q0 34-46 34T14 74z";
  // [tên, màu thân, trang trí phía sau, trang trí phía trước]
  const B = [
    ["Ngưu Ma Vương", "#4f6483",
      `<path d="M26 42Q2 38 8 8 18 26 38 32z M94 42Q118 38 112 8 102 26 82 32z" fill="#f4ead0" ${L}/>`,
      `<ellipse cx="60" cy="88" rx="22" ry="14" fill="#7b8ba8" ${L}/><circle cx="60" cy="96" r="6" fill="none" stroke="#e0b93a" stroke-width="3"/><circle cx="52" cy="86" r="2.4" fill="#2a1410"/><circle cx="68" cy="86" r="2.4" fill="#2a1410"/>`],
    ["Bạch Cốt Tinh", "#ece7d8",
      `<path d="M30 30l-6-14 14 6 8-14 10 14 10-14 8 14 14-6-6 14z" fill="#d9d2bd" ${L}/>`,
      `<path d="M72 26l-5 9 6 5-4 8M26 78l9-2 3 6" fill="none" stroke="#9a917a" stroke-width="2.2" stroke-linecap="round"/><path d="M44 96h32M48 96v8M56 96v8M64 96v8M72 96v8" stroke="#3a2412" stroke-width="2.4" stroke-linecap="round" fill="none"/>`],
    ["Hồng Hài Nhi", "#d9482f",
      `<path d="M44 26Q60 -2 76 26z" fill="#2a1410" ${L}/><circle cx="60" cy="8" r="9" fill="#c0392b" ${L}/><path d="M10 52q-8-14 2-24 0 12 14 14zM110 52q8-14-2-24 0 12-14 14z" fill="#f7b32a" ${L}/>`,
      `<path d="M38 96q22 14 44 0l-4 14H42z" fill="#f2c230" ${L}/><circle cx="60" cy="104" r="3.5" fill="#c0392b"/>`],
    ["Hoàng Phong Quái", "#d9a82a",
      `<path d="M8 50q-4-12 6-18M112 50q4-12-6-18" fill="none" stroke="#bfe4f2" stroke-width="4" stroke-linecap="round"/><path d="M4 66q-3-10 4-16M116 66q3-10-4-16" fill="none" stroke="#bfe4f2" stroke-width="3" stroke-linecap="round"/>`,
      `<path d="M10 40L60 4l50 36q-50-12-100 0z" fill="#8a6a2e" ${L}/><path d="M24 36q36-8 72 0" fill="none" stroke="#3a2412" stroke-width="2"/><path d="M44 88q16 8 32 0" fill="none" stroke="#7a4a1a" stroke-width="3" stroke-linecap="round"/>`],
    ["Kim Giác Đại Vương", "#c8962e",
      `<path d="M36 34L26 0l20 26zM84 34L94 0 74 26z" fill="#ffe28a" ${L}/><path d="M26 0l6 12M94 0l-6 12" stroke="#a9781f" stroke-width="2" fill="none"/>`,
      `<circle cx="60" cy="34" r="7" fill="#ffe28a" ${L}/><path d="M36 100h48" stroke="#ffe28a" stroke-width="5" stroke-linecap="round"/>`],
    ["Thanh Sư Tinh", "#4f9a6b",
      `<path d="M60 -2l8 12 12-8 4 14 14-4-2 14 14 4-8 12 10 10-12 8 4 14-14 0-2 14-12-6-8 12-8-12-12 6-2-14-14 0 4-14-12-8 10-10-8-12 14-4-2-14 14 4 4-14 12 8z" fill="#2f6b4a" ${L}/>`,
      `<path d="M48 80l12 8 12-8" fill="none" stroke="#2a1410" stroke-width="3" stroke-linecap="round"/><ellipse cx="60" cy="82" rx="7" ry="5" fill="#2a1410"/>`],
    ["Hắc Hùng Tinh", "#4a4552",
      `<circle cx="26" cy="30" r="14" fill="#4a4552" ${L}/><circle cx="94" cy="30" r="14" fill="#4a4552" ${L}/><circle cx="26" cy="30" r="6" fill="#a89fb4"/><circle cx="94" cy="30" r="6" fill="#a89fb4"/>`,
      `<ellipse cx="60" cy="88" rx="20" ry="14" fill="#a89fb4" ${L}/><ellipse cx="60" cy="82" rx="6" ry="4.5" fill="#2a1410"/>`],
    ["Bạch Tượng Tinh", "#b3b9c6",
      `<path d="M16 44Q-8 40 -2 76 8 100 24 84zM104 44q24-4 18 32-10 24-26 8z" fill="#9ea5b4" ${L}/>`,
      `<path d="M52 82q-4 28 6 34 4-8 4-14 4 6 8 14 12-10 4-34z" fill="#b3b9c6" ${L}/><path d="M40 92q-14 4-12 20 6-8 14-8zM80 92q14 4 12 20-6-8-14-8z" fill="#fffaf0" ${L}/>`],
  ];
  const NAMES = B.map((b) => b[0]);
  // pose (css): .hurt mắt X, .atk há miệng, .rage mắt đỏ
  const svg = (i) => {
    const b = B[((i % B.length) + B.length) % B.length];
    return `<svg viewBox="-8 -6 136 124" class="bs-svg" aria-hidden="true"><ellipse cx="60" cy="112" rx="38" ry="5" fill="rgba(0,0,0,.18)"/>${b[2]}
      <path d="${BODY}" fill="${b[1]}" ${L}/>${b[3]}
      <g class="e-n"><ellipse cx="42" cy="58" rx="10" ry="11" fill="#fff" ${L}/><ellipse cx="78" cy="58" rx="10" ry="11" fill="#fff" ${L}/><circle class="pu" cx="44" cy="60" r="4.8" fill="#2a1410"/><circle class="pu" cx="76" cy="60" r="4.8" fill="#2a1410"/><path d="M28 45l20 8M92 45l-20 8" stroke="#3a2412" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="e-h"><path d="M33 50l18 16M51 50L33 66M69 50l18 16M87 50L69 66" stroke="#2a1410" stroke-width="5" stroke-linecap="round"/></g>
      <g class="m-n"><path d="M42 98q18-8 36 0" fill="none" stroke="#2a1410" stroke-width="4" stroke-linecap="round"/></g>
      <g class="m-a"><path d="M40 94q20 20 40 0z" fill="#3a1010" stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"/><path d="M47 95l4 7 4-6zM73 95l-4 7-4-6z" fill="#fff"/></g>
      <g class="m-h"><path d="M42 100q5-8 9 0t9 0 9 0" fill="none" stroke="#2a1410" stroke-width="4" stroke-linecap="round"/><path d="M98 62q4 9 0 13-4-4 0-13z" fill="#7fd1ff"/></g></svg>`;
  };
  return { svg, NAMES, count: B.length };
})();

// ---------- Đấu Boss ----------
Games.dauboss = {
  diff: true,
  diffNote: ["5 tim, 20 giây mỗi câu, boss ít máu.", "4 tim, 15 giây mỗi câu.", "3 tim, 11 giây mỗi câu, boss nhiều máu."],
  id: "dauboss", name: "Đấu Boss", icon: "", cat: "all",
  desc: "Mỗi Unit một yêu quái riêng. Trả lời đúng để ra đòn, chuỗi đúng tăng sát thương; sai thì boss đánh. Có 3 kỹ năng Tôn Ngộ Không.",
  how: "Mỗi lượt một câu hỏi trộn từ vựng, pinyin, ngữ pháp và bài khóa của Unit, có đồng hồ. Đúng thì chém boss (đúng liên tiếp đòn mạnh hơn), sai hoặc hết giờ thì mất tim. Boss yếu dần sẽ dùng chiêu: che pinyin, đảo vị trí đáp án, rút ngắn thời gian. Ba kỹ năng, mỗi trận dùng một lần: Hỏa Nhãn Kim Tinh (gợi ý), Phân Thân (loại hai đáp án sai), Cân Đẩu Vân (bỏ qua câu). Hạ boss trước khi hết tim để thắng; càng nhiều tim còn lại càng nhiều sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const src = GQ.source(words, ctx), esc = GQ.esc;
    const bi = GQ.hash(u && u.key != null ? u.key : "x") % BossArt.count;
    const TIME = Core.dpick([20, 15, 11]), L0 = Core.dpick([5, 4, 3]), BASE = Core.dpick([10, 8, 7]), CAP = 32;
    const maxHp = 100;
    let hp = maxHp, lives = L0, combo = 0, qi = 0, correct = 0, total = 0, locked = true, cur = null, tm = null, swapT = null, gen = 0;
    const used = { eye: false, clone: false, cloud: false };
    root.innerHTML = `<div class="bs">
      <div class="bs-top"><b class="bs-name">${esc(BossArt.NAMES[bi])}</b><span id="hr"></span></div>
      <div class="bs-hp"><i id="hpf"></i><u style="left:70%"></u><u style="left:50%"></u><u style="left:30%"></u></div>
      <div class="bs-stage"><div class="bs-boss" id="bo">${BossArt.svg(bi)}<span class="bs-dmg" id="dm"></span></div><span class="bs-combo" id="cb"></span><span class="bs-sp" id="sp">&nbsp;</span></div>
      <div class="tbar"><i id="tb"></i></div>
      <div class="kind" id="kd"></div><div class="qbox bs-q" id="q"></div><div class="opts" id="opts"></div>
      <div class="bs-skills" id="sk">
        <button type="button" data-s="eye">${ic("eye-fire")}<b>Hỏa Nhãn</b><small>gợi ý</small></button>
        <button type="button" data-s="clone">${ic("clone")}<b>Phân Thân</b><small>bỏ 2 sai</small></button>
        <button type="button" data-s="cloud">${ic("dash-cloud")}<b>Cân Đẩu Vân</b><small>bỏ câu</small></button>
      </div>
      <div class="msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s), bo = $("#bo");
    const pose = (c, ms) => { bo.classList.remove("hurt", "atk", "crit"); void bo.offsetWidth; if (c) bo.classList.add(c); if (c && ms) setTimeout(() => bo.classList.remove(c), ms); };
    const phase = () => (hp > 70 ? 0 : hp > 50 ? 1 : hp > 30 ? 2 : 3);
    const draw = () => {
      $("#hpf").style.width = Math.max(0, hp) + "%"; $("#hr").innerHTML = hearts(lives, L0);
      $("#cb").textContent = combo >= 2 ? `Chuỗi x${combo}` : "";
      root.querySelectorAll("#sk button").forEach((b) => { b.disabled = locked || used[b.dataset.s]; b.classList.toggle("used", !!used[b.dataset.s]); });
      bo.classList.toggle("rage", phase() === 3);
    };
    const clearT = () => { clearTimeout(tm); clearTimeout(swapT); };
    function next() {
      clearT(); gen++;
      if (hp <= 0) return end(true);
      if (lives <= 0) return end(false);
      if (qi >= CAP) return end(hp <= 35);
      const q = src.next(); if (!q) return end(hp <= 35);
      cur = q; locked = false;
      const ph = phase(), g = gen;
      $("#kd").textContent = q.kind + ` · lượt ${qi + 1}`;
      const qb = $("#q"); qb.innerHTML = q.q; qb.classList.remove("fog");
      const sp = [];
      if (ph >= 1) { qb.classList.add("fog"); sp.push("Sương mù: che pinyin"); }
      if (ph >= 3) sp.push("Cuồng nộ: ít thời gian");
      const box = $("#opts"); box.innerHTML = "";
      q.opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt" + (q.zh ? " zh" : "") + (q.long ? " long" : ""); b.textContent = o;
        b.onclick = () => pick(b, o === q.ans);
        box.appendChild(b);
      });
      if (q.listen) {
        const s = document.createElement("button"); s.className = "spk"; s.type = "button"; s.innerHTML = ic("volume-2"); s.onclick = () => Core.speak(q.listen);
        qb.insertBefore(s, qb.firstChild); setTimeout(() => Core.speak(q.listen), 30);
      }
      if (ph >= 2) {   // Đảo vị: đáp án đổi chỗ một lần sau 1,6 giây
        sp.push("Đảo vị: đáp án sẽ đổi chỗ");
        swapT = setTimeout(() => {
          if (g !== gen || locked) return;
          const kids = Core.shuffle([...box.children]); box.classList.add("swap"); kids.forEach((k) => box.appendChild(k));
          setTimeout(() => box.classList.remove("swap"), 400);
        }, 1600);
      }
      $("#sp").textContent = sp.length ? sp[sp.length - 1] : " "; $("#sp").classList.toggle("on", sp.length > 0);
      $("#mg").innerHTML = "&nbsp;";
      // đồng hồ: thanh chạy bằng CSS transition, không nhấp nháy
      const T = TIME * (ph >= 3 ? 0.6 : 1), tb = $("#tb");
      tb.style.transition = "none"; tb.style.width = "100%"; tb.classList.remove("low"); void tb.offsetWidth;
      if (!Core.teach()) {
        tb.style.transition = `width ${T}s linear`; tb.style.width = "0%";
        tm = setTimeout(() => { if (g === gen && !locked) pick(null, false, true); }, T * 1000);
      }
      draw();
    }
    function float(t, cls) { const d = $("#dm"); d.textContent = t; d.className = "bs-dmg " + (cls || ""); void d.offsetWidth; d.classList.add("go"); }
    function pick(b, ok, timeout) {
      if (locked) return; locked = true; total++; qi++; clearT();
      const tb = $("#tb"); tb.style.transition = "none"; tb.style.width = getComputedStyle(tb).width;
      Core.sfx(ok);
      if (cur.rec) Core.record(cur.rec, ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === cur.ans) x.classList.add("right"); });
      if (ok) {
        correct++; const dmg = BASE + 2 * Math.min(combo, 5); combo++; hp = Math.max(0, hp - dmg);
        if (b) b.classList.add("right");
        pose("hurt", 700); GQ.play("slash"); float("-" + dmg, combo >= 4 ? "crit" : "");
        $("#mg").textContent = combo >= 3 ? `Chí mạng! Chuỗi ${combo} câu` : "Trúng đòn!";
      } else {
        combo = 0; lives--; if (b) b.classList.add("wrong");
        pose("atk", 800); GQ.play("whoosh");
        root.querySelector(".bs").classList.remove("flash"); void root.offsetWidth; root.querySelector(".bs").classList.add("flash");
        $("#mg").innerHTML = (timeout ? "Hết giờ! " : "Boss đánh trả! ") + esc(cur.why);
      }
      draw(); Core.speak(cur.say || "");
      if (ok) { const g = gen; setTimeout(() => { if (g === gen) next(); }, 1000); }
      else Core.proceed(root, next);
    }
    root.querySelector("#sk").onclick = (e) => {
      const b = e.target.closest("button[data-s]"); if (!b || locked || used[b.dataset.s]) return;
      const s = b.dataset.s;
      if (s === "eye") {
        used.eye = true; root.querySelector("#q .py") && (root.querySelector("#q").classList.remove("fog"));
        $("#mg").textContent = "Hỏa Nhãn Kim Tinh: " + GQ.hintOf(cur);
      } else if (s === "clone") {
        const wrong = [...$("#opts").children].filter((x) => x.textContent !== cur.ans && !x.disabled);
        if (wrong.length < 3) { $("#mg").textContent = "Câu này ít đáp án, chưa dùng Phân Thân."; return; }
        used.clone = true; Core.shuffle(wrong).slice(0, 2).forEach((x) => { x.disabled = true; x.classList.add("gone"); });
        $("#mg").textContent = "Phân Thân: đã loại hai đáp án sai.";
      } else {
        used.cloud = true; locked = true; clearT(); gen++;
        const tb = $("#tb"); tb.style.transition = "none"; tb.style.width = "100%";
        $("#mg").textContent = "Cân Đẩu Vân: bay qua câu này."; draw();
        const g = gen; setTimeout(() => { if (g === gen) next(); }, 650);
        return;
      }
      GQ.play("whoosh"); draw();
    };
    function end(win) {
      clearT(); locked = true; draw();
      if (win) { bo.classList.remove("hurt"); bo.classList.add("dead"); GQ.play("slash"); }
      else { pose("atk"); }
      const stars = win ? Math.max(1, GQ.starsByLives(lives, L0)) : 0;
      setTimeout(() => done({ correct, total, stars, win }), 1100);
    }
    root._cleanup = () => { clearT(); gen++; Core.stopSpeak(); };
    draw(); next();
  },
};
