// Ôn tập tổng hợp cả Unit: trộn từ vựng, ngữ pháp và bài khóa trong cùng một game.
// ctx = { g: ngữ cảnh ngữ pháp, r: ngữ cảnh bài khóa }
const TongOn = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Câu có chứa một từ của Unit: ưu tiên dòng bài khóa thật, sau đó câu ví dụ của từ.
  function sentences(words, ctx) {
    const base = (ctx && ctx.r && ctx.r.real) ? Core.readingSents(words, ctx.r) : [];
    const ex = Core.sentences(words).filter((s) => s.zh.includes(s.w.z));
    return base.concat(ex).filter((s) => s.zh.length >= 4);
  }
  const gsents = (ctx) => ((ctx && ctx.g && ctx.g.sents) || []).filter((s) => (s.f || []).some((f) => s.zh.includes(f)));

  // Mỗi bộ sinh trả về một câu hỏi { kind, q (html), opts[], ans, say, why } hoặc null.
  function makers(words, ctx) {
    const pool = Core.poolFor(words);
    const ss = sentences(words, ctx), gs = gsents(ctx);
    const L = [];
    const vocab = (mode) => () => {
      const w = Core.fresh(words, 1, (w) => w.k)[0];
      const o = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
      if (mode === "zh2vi") return { kind: "Từ vựng", q: `<div class="big">${esc(w.z)}</div><div class="py">${Core.noPy(words) ? "" : esc(w.p)}</div>`, opts: o.map((x) => x.sv), ans: w.sv, say: w.z, why: `${w.z} (${w.p}) = ${w.sv}`, rec: w };
      return { kind: "Từ vựng", q: `<div class="bigvi">${esc(w.sv)}</div><div class="py">Chọn chữ Hán đúng</div>`, opts: o.map((x) => x.z), zh: true, ans: w.z, say: w.z, why: `${w.sv} = ${w.z} (${w.p})`, rec: w };
    };
    if (words.length >= 4) { L.push(vocab("zh2vi"), vocab("vi2zh")); }
    if (ss.length >= 3 && words.length >= 4) {
      L.push(() => {
        const s = Core.fresh(ss, 1)[0], w = s.w;
        const o = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
        return { kind: "Bài đọc", q: `<div class="zhline">${esc(s.zh).replace(esc(w.z), '<span class="blank">　　</span>')}</div><div class="py">${esc(s.vi || "")}</div>`, opts: o.map((x) => x.z), zh: true, ans: w.z, say: s.zh, why: `${s.zh}${s.py ? " · " + s.py : ""}`, rec: w };
      });
    }
    if (ss.length >= 4) {
      L.push(() => {
        const s = Core.fresh(ss.filter((x) => x.vi), 1)[0]; if (!s) return null;
        const others = Core.shuffle(ss.filter((x) => x.vi && x.vi !== s.vi)).slice(0, 3);
        if (others.length < 2) return null;
        const o = Core.shuffle([s, ...others]);
        return { kind: "Bài đọc", q: `<div class="zhline">${esc(s.zh)}</div><div class="py">Câu này nghĩa là gì?</div>`, opts: o.map((x) => x.vi), ans: s.vi, say: s.zh, why: `${s.zh} = ${s.vi}`, rec: s.w || null };
      });
    }
    if (gs.length >= 3) {
      const allF = [...new Set(gs.flatMap((s) => s.f || []))];
      L.push(() => {
        const s = Core.fresh(gs, 1)[0], ans = s.f.filter((f) => s.zh.includes(f)).sort((a, b) => b.length - a.length)[0];
        const wrong = Core.shuffle([...(s.a || []), ...allF].filter((x) => x !== ans && !s.zh.includes(x)));
        const o = Core.shuffle([ans, ...[...new Set(wrong)].slice(0, 3)]);
        return { kind: "Ngữ pháp", q: `<div class="zhline">${esc(s.zh).replace(esc(ans), '<span class="blank">　　</span>')}</div><div class="py">${esc(s.vi)}</div>`, opts: o, zh: true, ans, say: s.zh, why: `${s.zh}${s.py ? " · " + s.py : ""}` };
      });
      L.push(() => {
        const s = Core.fresh(gs.filter((x) => Core.segment(x.zh).length >= 3), 1)[0]; if (!s) return null;
        const toks = Core.segment(s.zh), k = Math.floor(Math.random() * (toks.length - 1));
        if (toks[k] === toks[k + 1]) return null;
        const bad = toks.slice(); [bad[k], bad[k + 1]] = [bad[k + 1], bad[k]];
        const good = toks.join("");
        return { kind: "Ngữ pháp", q: `<div class="py big-vi">${esc(s.vi)}</div><div class="py">Chọn câu đúng trật tự</div>`, opts: Core.shuffle([good, bad.join("")]), zh: true, long: true, ans: good, say: s.zh, why: s.zh };
      });
    }
    // Thêm nhiều dạng câu hỏi: nghe, đúng/sai, dịch câu, câu mới ngoài bài khóa, sắp xếp câu bài khóa.
    const fresh = Core.knownExamples(words).filter((s) => s.vi && !ss.some((x) => x.zh === s.zh));
    const pool2 = ss.filter((s) => s.vi).concat(fresh);
    if (words.length >= 4) {
      const listen = (toZh) => () => {
        if (!Core.hasVoice()) return null;
        const w = Core.fresh(words, 1, (w) => w.k)[0], o = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
        return { kind: "Nghe", listen: w.z, q: `<div class="py">${toZh ? "Nghe và chọn chữ Hán đúng" : "Nghe và chọn nghĩa đúng"}</div>`, opts: o.map((x) => (toZh ? x.z : x.sv)), zh: toZh, ans: toZh ? w.z : w.sv, say: w.z, why: `${w.z} (${w.p}) = ${w.sv}`, rec: w };
      };
      L.push(listen(false), listen(true));
      L.push(() => {
        const w = Core.fresh(words, 1, (w) => w.k)[0], same = Math.random() < 0.5, o = same ? w : Core.distractors(w, pool, 1)[0];
        if (!o) return null;
        return { kind: "Đúng hay sai", q: `<div class="big">${esc(w.z)}</div><div class="bigvi">= ${esc(o.sv)}</div>`, opts: ["Đúng", "Sai"], ans: same ? "Đúng" : "Sai", say: w.z, why: `${w.z} (${w.p}) = ${w.sv}`, rec: w };
      });
    }
    if (pool2.length >= 4) {
      L.push(() => {
        const s = Core.fresh(pool2, 1)[0];
        const others = Core.shuffle(pool2.filter((x) => x.zh !== s.zh && Math.abs(x.zh.length - s.zh.length) <= 5)).slice(0, 3);
        if (others.length < 2) return null;
        return { kind: "Dịch câu", q: `<div class="py big-vi">${esc(s.vi)}</div><div class="py">Chọn câu tiếng Trung đúng</div>`, opts: Core.shuffle([s, ...others]).map((x) => x.zh), zh: true, long: true, ans: s.zh, say: s.zh, why: `${s.zh}${s.py ? " · " + s.py : ""}`, rec: s.w || null };
      });
    }
    if (fresh.length >= 4) {
      L.push(() => {
        const s = Core.fresh(fresh, 1)[0], others = Core.shuffle(fresh.filter((x) => x.vi !== s.vi)).slice(0, 3);
        if (others.length < 2) return null;
        return { kind: "Câu mới", q: `<div class="zhline">${esc(s.zh)}</div><div class="py">Câu này nghĩa là gì?</div>`, opts: Core.shuffle([s, ...others]).map((x) => x.vi), ans: s.vi, say: s.zh, why: `${s.zh} = ${s.vi}`, rec: s.w || null };
      });
    }
    if (ss.length >= 3) {
      L.push(() => {
        const s = Core.fresh(ss.filter((x) => x.vi && Core.segment(x.zh).length >= 3), 1)[0]; if (!s) return null;
        const toks = Core.segment(s.zh), k = Math.floor(Math.random() * (toks.length - 1));
        if (toks[k] === toks[k + 1]) return null;
        const bad = toks.slice(); [bad[k], bad[k + 1]] = [bad[k + 1], bad[k]];
        const good = toks.join("");
        return { kind: "Bài đọc", q: `<div class="py big-vi">${esc(s.vi)}</div><div class="py">Chọn câu đúng trật tự</div>`, opts: Core.shuffle([good, bad.join("")]), zh: true, long: true, ans: good, say: s.zh, why: s.zh, rec: s.w || null };
      });
    }
    return L;
  }
  return { makers, esc, sentences, gsents };
})();

// ---------- Thử Thách Cuối Unit: đánh boss bằng câu hỏi trộn ----------
Games.tongon = {
  diff: true,
  diffNote: ["5 tim, ít chặng phụ.", "4 tim.", "3 tim, boss khó đỡ hơn."],
  id: "tongon", name: "Thử Thách Cuối Unit", icon: "🐉", cat: "all",
  desc: "Boss cuối Unit: câu hỏi trộn từ vựng, ngữ pháp và bài khóa. Đúng thì chém boss, sai thì mất tim.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const mk = TongOn.makers(words, ctx), esc = TongOn.esc;
    const N = 15, maxHp = N;
    const L0 = Core.dpick([5, 4, 3]); let hp = maxHp, lives = L0, qi = 0, correct = 0, total = 0, combo = 0, locked = false, kinds = {};
    const bk = Math.floor(Math.random() * 4);
    root.innerHTML = `<div class="arena"><div class="bars"><div class="hp"><i id="bh"></i></div><div id="ht"></div></div>
      <div class="monster" id="bo">${Art.monster(bk, "big")}<small class="mname">${Art.NAMES[bk]} · boss cuối</small></div><div class="msg" id="mg">&nbsp;</div></div>
      <div class="kind" id="kd"></div><div class="qbox" id="q"></div><div class="opts" id="opts"></div>`;
    const $ = (s) => root.querySelector(s);
    const draw = () => { $("#bh").style.width = Math.max(0, (hp / maxHp) * 100) + "%"; $("#ht").innerHTML = hearts(lives, L0); };
    const shake = (c) => {
      const m = $("#bo"); m.classList.remove("hit", "crit", "atk"); void m.offsetWidth; m.classList.add(c);
      const a = m.querySelector(".amon"); a.classList.remove("hurt", "laugh"); a.classList.add(c === "atk" ? "laugh" : "hurt");
      setTimeout(() => a.classList.remove("hurt", "laugh"), c === "atk" ? 1000 : 750);
      if (typeof Fx !== "undefined") Fx.play(c === "atk" ? "whoosh" : "slash");
    };
    const used = new Set();   // mỗi từ/câu chỉ hỏi một lần (hết cách mới hỏi lại), tránh một câu lặp nhiều lần
    function make() {
      let any = null;
      for (let t = 0; t < 60; t++) { const q = mk[Math.floor(Math.random() * mk.length)](); if (!q) continue; any = any || q; if (!used.has(q.say)) { used.add(q.say); return q; } }
      if (any) { used.clear(); used.add(any.say); }
      return any;
    }

    function next() {
      if (hp <= 0) return end(true);
      if (lives <= 0) return end(false);
      if (qi >= N + 6) return end(hp <= maxHp / 3);
      const q = make(); if (!q) return end(hp <= 0);
      locked = false; draw();
      $("#kd").textContent = q.kind + ` · câu ${qi + 1}`;
      $("#q").innerHTML = q.q;
      const box = $("#opts"); box.innerHTML = "";
      q.opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt" + (q.zh ? " zh" : "") + (q.long ? " long" : "");
        b.textContent = o;
        b.onclick = () => pick(b, o === q.ans, q);
        box.appendChild(b);
      });
      if (q.listen) {
        const sp = document.createElement("button"); sp.className = "spk"; sp.innerHTML = ic("volume-2"); sp.onclick = () => Core.speak(q.listen);
        $("#q").insertBefore(sp, $("#q").firstChild); setTimeout(() => Core.speak(q.listen), 30);
      }
    }
    function pick(b, ok, q) {
      if (locked) return; locked = true; total++; qi++; Core.sfx(ok);
      if (q.rec) Core.record(q.rec, ok);
      kinds[q.kind] = kinds[q.kind] || { ok: 0, n: 0 }; kinds[q.kind].n++; if (ok) kinds[q.kind].ok++;
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === q.ans) x.classList.add("right"); });
      if (ok) { correct++; combo++; const crit = combo >= 3; hp -= crit ? 2 : 1; b.classList.add("right"); $("#mg").textContent = crit ? `Chí mạng! x${combo}` : "✓ Trúng đòn!"; shake(crit ? "crit" : "hit"); }
      else { combo = 0; lives--; b.classList.add("wrong"); $("#mg").textContent = "✗ " + q.why; shake("atk"); }
      draw();
      Core.speak(q.say || "");
      Core.proceed(root, next);
    }
    function end(win) {
      const stars = win ? (lives >= 3 ? 3 : lives >= 2 ? 2 : 1) : 0;
      const a = $(".amon"); if (a) { a.classList.remove("hurt", "laugh"); a.classList.add(win ? "hurt" : "laugh"); if (win) a.classList.add("dead"); }
      setTimeout(() => done({ correct, total, stars, win }), 900);
    }
    root._cleanup = () => Core.stopSpeak();
    draw(); next();
  },
};

// ---------- Nối Tổng Hợp: nối cặp từ – nghĩa, ngữ pháp – tên, câu – dịch ----------
Games.noitong = {
  diff: true,
  diffNote: ["4 cặp để nối mỗi lượt.", "6 cặp để nối mỗi lượt.", "8 cặp để nối mỗi lượt."],
  id: "noitong", name: "Nối Tổng Hợp", icon: "🧲", cat: "all",
  desc: "Nối các cặp trộn: từ – nghĩa, điểm ngữ pháp – giải thích, câu – bản dịch. Cả Unit trong một bảng.",
  available: (u, ctx) => (u.words.length >= 3) && ((u.grammar || []).some((g) => g.vi) || TongOn.sentences(u.words, ctx).some((s) => s.vi)),
  start(root, words, done, u, ctx) {
    const esc = TongOn.esc;
    const rounds = 2;
    const pairsFor = () => {
      const P = [];
      Core.fresh(words, 4, (w) => w.k).forEach((w) => P.push({ l: `${w.z}`, ls: w.p, r: w.sv, rec: w }));
      Core.fresh((u.grammar || []).filter((g) => g.vi), 2, (g) => g.zh).forEach((g) => P.push({ l: g.zh, r: g.vi, g: true }));
      Core.fresh(TongOn.sentences(words, ctx).filter((s) => s.vi && s.zh.length <= 22), 2).forEach((s) => P.push({ l: s.zh, r: s.vi, rec: s.w }));
      return Core.shuffle(P).slice(0, Core.dpick([4, 6, 8]));
    };
    let round = 0, wrong = 0, matched = 0, correct = 0, total = 0, pickL = null, items = [];
    root.innerHTML = `<div class="hud"><span id="m"></span><span id="w"></span></div><div class="pairs"><div class="col" id="cl"></div><div class="col" id="cr"></div></div><div class="py">Chạm một ô, rồi chạm ô tương ứng ở cột bên kia (cột nào trước cũng được).</div>`;
    const $ = (s) => root.querySelector(s);
    function load() {
      items = pairsFor(); matched = 0; pickL = null;
      const L = Core.shuffle(items.map((p, i) => ({ p, i }))), R = Core.shuffle(items.map((p, i) => ({ p, i })));
      $("#cl").innerHTML = ""; $("#cr").innerHTML = "";
      L.forEach((o) => { const b = document.createElement("button"); b.className = "pbtn l"; b.dataset.i = o.i; b.innerHTML = `${esc(o.p.l)}${!Core.noPy(words) && o.p.ls ? `<small class="spy"> ${esc(o.p.ls)}</small>` : ""}`; $("#cl").appendChild(b); });
      R.forEach((o) => { const b = document.createElement("button"); b.className = "pbtn r"; b.dataset.i = o.i; b.textContent = o.p.r; $("#cr").appendChild(b); });
      $("#m").textContent = `Bảng ${round + 1}/${rounds} · nối 0/${items.length}`;
    }
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".pbtn");
      if (!b || b.classList.contains("done")) return;
      // chạm cột nào trước cũng được: chọn một ô, rồi chạm ô ở cột còn lại
      if (!pickL || pickL === b || pickL.classList.contains("l") === b.classList.contains("l")) {
        root.querySelectorAll(".pbtn.sel").forEach((x) => x.classList.remove("sel"));
        if (pickL === b) { pickL = null; return; }
        b.classList.add("sel"); pickL = b; return;
      }
      const li = +pickL.dataset.i, ri = +b.dataset.i; total++;
      if (li === ri) {
        correct++; Core.sfx(true); if (items[li].rec) Core.record(items[li].rec, true);
        pickL.classList.remove("sel"); pickL.classList.add("done"); b.classList.add("done"); pickL = null; matched++;
        $("#m").textContent = `Bảng ${round + 1}/${rounds} · nối ${matched}/${items.length}`;
        if (matched === items.length) {
          round++;
          if (round >= rounds) return setTimeout(() => done({ correct, total, stars: wrong <= 2 ? 3 : wrong <= 5 ? 2 : 1, win: true }), 700);
          setTimeout(load, 900);
        }
      } else {
        wrong++; Core.sfx(false); if (items[li].rec) Core.record(items[li].rec, false);
        $("#w").textContent = `Sai: ${wrong}`;
        b.classList.add("shake"); pickL.classList.add("shake");
        setTimeout(() => { b.classList.remove("shake"); pickL && pickL.classList.remove("shake"); }, 450);
      }
    });
    load();
  },
};
