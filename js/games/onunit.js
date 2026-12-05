// Ba game ôn tập cuối Unit (cat "all"): Vượt Ải Tây Du, Ghép Cặp Tốc Độ, Ôn Đến Khi Thuộc.
// Dùng chung bộ sinh câu hỏi TongOn.makers (tongon.js phải nạp trước file này).
const OnUnit = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const starsBy = (ratio) => (ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : ratio > 0.25 ? 1 : 0);
  // Lấy một câu hỏi từ danh sách bộ sinh, có thể lọc theo loại; thử nhiều lần vì có bộ trả null.
  function draw(makers, kindPrefix, seen) {
    const kindOf = (m) => { for (let t = 0; t < 4 && !m._k; t++) { const q = m(); if (q) m._k = q.kind; } return m._k || ""; };
    const list = kindPrefix ? makers.filter((m) => kindOf(m).indexOf(kindPrefix) === 0) : makers;
    if (!list.length) return null;
    for (let t = 0; t < 14; t++) {
      const q = list[Math.floor(Math.random() * list.length)]();
      if (q && !(seen && seen.has(q.ans + q.q))) { if (seen) seen.add(q.ans + q.q); return q; }
    }
    return null;
  }
  return { esc, starsBy, draw };
})();

// ---------- 1. Vượt Ải Tây Du: ba ải liên tiếp, có đồng hồ, tim và lá bùa ----------
Games.vuotai = {
  diff: true,
  diffNote: ["20 giây mỗi câu, 4 tim, 3 bùa trợ giúp.", "14 giây mỗi câu, 3 tim, 2 bùa.", "9 giây mỗi câu, 2 tim, 1 bùa."],
  id: "vuotai", name: "Vượt Ải Tây Du", icon: "🏯", cat: "all",
  desc: "Ba ải: Từ vựng → Ngữ pháp → Bài khóa. Mỗi câu có đồng hồ, 3 tim, 2 lá bùa loại bớt đáp án sai.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const mk = TongOn.makers(words, ctx), esc = OnUnit.esc;
    const defs = [["Từ", "Ải 1 · Từ vựng", "1"], ["Ngữ pháp", "Ải 2 · Ngữ pháp", "2"], ["Bài khóa", "Ải 3 · Bài khóa", "3"]];
    const seen = new Set();
    // chỉ giữ những ải có câu hỏi; nếu thiếu thì ải còn lại gánh thêm
    let stages = defs.filter((d) => OnUnit.draw(mk, d[0].trim()));
    if (!stages.length) stages = [["", "Ải duy nhất", "1"]];
    const PER = stages.length === 1 ? 12 : stages.length === 2 ? 7 : 5, TIME = Core.dpick([20, 14, 9]), L0 = Core.dpick([4, 3, 2]);
    let st = 0, qi = 0, lives = L0, charms = Core.dpick([3, 2, 1]), correct = 0, total = 0, combo = 0, locked = false, left = TIME, timer = null, cur = null;
    root.innerHTML = `<div class="hud"><span id="vs"></span><span id="vh"></span></div>
      <div class="vmap" id="vm"></div><div class="tbar"><i id="tb"></i></div>
      <div class="kind" id="kd"></div><div class="qbox" id="q"></div><div class="opts" id="opts"></div>
      <div class="row"><button id="charm">Bùa loại 2 đáp án sai (<span id="cc"></span>)</button></div><div class="msg" id="mg">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const hud = () => { $("#vh").innerHTML = hearts(lives, L0) + `  x${combo}`; $("#vs").textContent = `${stages[st][1]} · câu ${Math.min(qi + 1, PER)}/${PER}`; $("#cc").textContent = charms; };
    const map = () => { $("#vm").innerHTML = stages.map((s, i) => `<span class="vst ${i < st ? "ok" : i === st ? "now" : ""}">${Art.monster(i, "sm" + (i < st ? " hurt" : ""))}<b>${s[2]}</b><small>${i < st ? "đã hạ" : i === st ? "đang đánh" : "chưa tới"}</small></span>`).join('<i>›</i>'); };
    function next() {
      if (lives <= 0) return end(false);
      if (qi >= PER) {
        st++; qi = 0;
        if (st >= stages.length) return end(true);
        $("#mg").textContent = `Qua ${stages[st - 1][1]}! Tiến vào ${stages[st][1]}`;
        map();
      }
      const q = OnUnit.draw(mk, stages[st][0].trim(), seen) || OnUnit.draw(mk, "", null);
      if (!q) return end(correct > 0);
      cur = q; locked = false; left = TIME; hud();
      $("#kd").textContent = q.kind;
      $("#q").innerHTML = q.q;
      const box = $("#opts"); box.innerHTML = "";
      q.opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt" + (q.zh ? " zh" : "") + (q.long ? " long" : "");
        b.textContent = o; b.onclick = () => pick(b, o === q.ans);
        box.appendChild(b);
      });
      clearInterval(timer);
      timer = setInterval(() => {
        if (locked) return;
        if (Core.teach()) { left = TIME; $("#tb").style.width = "100%"; return; }
        left -= 0.1; $("#tb").style.width = Math.max(0, left / TIME * 100) + "%";
        $("#tb").classList.toggle("low", left < 4);
        if (left <= 0) pick(null, false, true);
      }, 100);
    }
    function pick(b, ok, timeout) {
      if (locked) return; locked = true; total++; qi++; clearInterval(timer); Core.sfx(ok);
      if (cur.rec) Core.record(cur.rec, ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === cur.ans) x.classList.add("right"); });
      if (ok) { correct++; combo++; $("#mg").textContent = combo >= 3 ? `Liên tiếp ${combo} câu!` : "✓ Chính xác!"; if (combo > 0 && combo % 5 === 0 && lives < 3) { lives++; $("#mg").textContent += " +1 tim"; } }
      else { combo = 0; lives--; if (b) b.classList.add("wrong"); $("#mg").innerHTML = (timeout ? "Hết giờ! " : "✗ ") + esc(cur.why); }
      hud(); Core.speak(cur.say || "");
      Core.proceed(root, next);
    }
    $("#charm").onclick = () => {
      if (locked || charms <= 0) return;
      const wrong = [...$("#opts").children].filter((x) => x.textContent !== cur.ans && !x.disabled);
      if (wrong.length < 2) return;
      charms--; Core.shuffle(wrong).slice(0, 2).forEach((x) => { x.disabled = true; x.classList.add("gone"); });
      hud();
    };
    function end(win) {
      clearInterval(timer);
      const r = total ? correct / total : 0;
      done({ correct, total, stars: win ? Math.max(1, lives >= 3 && r >= 0.85 ? 3 : lives >= 2 && r >= 0.65 ? 2 : 1) : 0, win });
    }
    root._cleanup = () => { clearInterval(timer); Core.stopSpeak(); };
    map(); next();
  },
};

// ---------- 2. Ghép Cặp Tốc Độ: 60 giây, ghép càng nhiều cặp càng tốt ----------
Games.capnhanh = {
  diff: true,
  diffNote: ["Có 75 giây để ghép.", "Có 60 giây để ghép.", "Chỉ có 45 giây để ghép."],
  id: "capnhanh", name: "Ghép Cặp Tốc Độ", icon: "⚡", cat: "all",
  desc: "60 giây ghép từ – nghĩa, ngữ pháp, câu – dịch. Cặp nào ghép xong sẽ được thay bằng cặp mới, ghép liên tiếp để nhân điểm.",
  available: (u, ctx) => u.words.length >= 4,
  start(root, words, done, u, ctx) {
    const esc = OnUnit.esc, TOTAL = Core.dpick([75, 60, 45]);
    const bank = [];
    words.forEach((w) => bank.push({ l: w.z, ls: w.p, r: w.sv, rec: w }));
    (u.grammar || []).filter((g) => g.vi).forEach((g) => bank.push({ l: g.zh, r: g.vi }));
    TongOn.sentences(words, ctx).filter((s) => s.vi && s.zh.length <= 20).forEach((s) => bank.push({ l: s.zh, r: s.vi, rec: s.w }));
    // loại các cặp trùng vế phải để không có hai đáp án giống nhau trên bảng
    const queue = Core.shuffle(bank);
    let left = TOTAL, score = 0, combo = 0, matched = 0, wrong = 0, pickedSide = null, picked = null, over = false, uid = 0;
    const slots = [null, null, null, null], perm = Core.shuffle([0, 1, 2, 3]);   // 4 ô cố định; cặp mới thay đúng chỗ cặp vừa ghép, các ô còn lại không xáo trộn
    root.innerHTML = `<div class="hud"><span id="ts">⏱ ${TOTAL}s</span><span id="sc">Điểm: 0</span></div>
      <div class="tbar"><i id="tb"></i></div>
      <div class="pairs"><div class="col" id="cl"></div><div class="col" id="cr"></div></div>
      <div class="msg" id="mg">Ghép thật nhanh nào!</div>`;
    const $ = (s) => root.querySelector(s);
    const used = () => new Set(slots.filter(Boolean).map((s) => s.p.r));
    function refill() {
      for (let k = 0; k < 4; k++) {
        if (slots[k]) continue;
        const i = queue.findIndex((p) => !used().has(p.r));
        if (i < 0) break;
        slots[k] = { id: ++uid, p: queue.splice(i, 1)[0] };
      }
      if (!slots.some(Boolean)) return finish();
      render();
    }
    function render() {
      const hole = (c) => `<button class="pbtn ${c}" disabled style="visibility:hidden">·</button>`;
      const L = slots, R = perm.map((k) => slots[k]);
      $("#cl").innerHTML = L.map((s) => !s ? hole("l") : `<button class="pbtn l ${picked === s.id ? "sel" : ""}" data-id="${s.id}">${esc(s.p.l)}${s.p.ls && !Core.noPy(words) ? `<small class="spy"> ${esc(s.p.ls)}</small>` : ""}</button>`).join("");
      $("#cr").innerHTML = R.map((s) => !s ? hole("r") : `<button class="pbtn r" data-id="${s.id}">${esc(s.p.r)}</button>`).join("");
    }
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".pbtn"); if (!b || over) return;
      const id = +b.dataset.id;
      const side = b.classList.contains("l") ? "l" : "r";
      if (picked == null || pickedSide === side) {
        // chạm cột nào trước cũng được: chọn một ô, rồi chạm ô ở cột còn lại (chạm lại ô đã chọn để bỏ chọn)
        const same = picked === id && pickedSide === side;
        picked = same ? null : id; pickedSide = same ? null : side;
        root.querySelectorAll(".pbtn").forEach((x) => x.classList.toggle("sel", picked != null && +x.dataset.id === picked && x.classList.contains(pickedSide)));
        return;
      }
      const s = slots.find((x) => x && x.id === picked);
      pickedSide = null;
      if (picked === id) {
        combo++; matched++; const gain = 10 + Math.min(combo - 1, 5) * 2; score += gain; Core.sfx(true);
        if (s.p.rec) Core.record(s.p.rec, true);
        $("#mg").textContent = combo >= 3 ? `Combo x${combo}! +${gain}` : `+${gain}`;
        slots[slots.indexOf(s)] = null; picked = null; refill();
      } else {
        combo = 0; wrong++; score = Math.max(0, score - 5); left = Math.max(0, left - 2); Core.sfx(false);
        if (s.p.rec) Core.record(s.p.rec, false);
        $("#mg").textContent = "✗ Sai, −5 điểm, −2 giây";
        b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400);
        picked = null; root.querySelectorAll(".pbtn.sel").forEach((x) => x.classList.remove("sel"));
      }
      $("#sc").textContent = `Điểm: ${score}`;
    });
    const timer = setInterval(() => {
      if (Core.teach()) return;   // chế độ dạy học: tạm dừng đồng hồ
      left -= 0.1;
      $("#ts").textContent = `⏱ ${Math.max(0, Math.ceil(left))}s`;
      $("#tb").style.width = Math.max(0, left / TOTAL * 100) + "%";
      $("#tb").classList.toggle("low", left < 10);
      if (left <= 0) finish();
    }, 100);
    function finish() {
      if (over) return; over = true; clearInterval(timer);
      const target = Math.min(bank.length, 14);
      const st = matched >= target ? 3 : matched >= target * 0.6 ? 2 : matched >= 3 ? 1 : 0;
      done({ correct: matched, total: matched + wrong, stars: st, win: st > 0 });
    }
    root._cleanup = () => { clearInterval(timer); Core.stopSpeak(); };
    refill();
  },
};

// ---------- 3. Ôn Đến Khi Thuộc: từ hay sai được hỏi lại đến khi trả lời đúng 2 lần ----------
Games.onsai = {
  diff: true,
  diffNote: ["Chỉ ôn 6 từ hay sai, đúng 1 lần là thuộc.", "Ôn 8 từ hay sai, đúng 2 lần mới thuộc.", "Ôn 10 từ hay sai, đúng 2 lần mới thuộc."],
  id: "onsai", name: "Ôn Đến Khi Thuộc", icon: "🔁", cat: "all",
  desc: "Game chọn ra những từ bạn hay sai nhất trong Unit. Sai thì bị hỏi lại, phải đúng 2 lần mới được tính là thuộc.",
  available: (u, ctx) => u.words.length >= 4,
  start(root, words, done, u, ctx) {
    const esc = OnUnit.esc, pool = Core.poolFor(words), mem = Core.S.mem || {};
    const score = (w) => { const m = mem[w.k]; return m ? m.w * 3 - m.b : 1; };   // sai nhiều, hộp thấp lên trước; từ chưa học đứng giữa
    const weak = Core.shuffle(words).sort((a, b) => score(b) - score(a)).slice(0, Math.min(Core.dpick([6, 8, 10]), words.length));
    const sents = TongOn.sentences(words, ctx);
    const need = Core.dpick([1, 2, 2]);
    const st = weak.map((w) => ({ w, ok: 0, miss: 0 }));
    let queue = Core.shuffle(st.slice()), total = 0, correct = 0, locked = false, cur = null, mode = 0;
    root.innerHTML = `<div class="hud"><span id="pr"></span><span id="sc"></span></div>
      <div class="dots2" id="dt"></div><div class="qbox" id="q"></div><div class="opts" id="opts"></div><div class="msg" id="mg">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const dots = () => { $("#dt").innerHTML = st.map((s) => `<span class="dd ${s.ok >= need ? "ok" : s.miss ? "miss" : s.ok ? "half" : ""}" title="${esc(s.w.z)}">${esc(s.w.z)}</span>`).join(""); };
    function build(s) {
      const w = s.w, o = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
      const sen = sents.find((x) => x.w && x.w.k === w.k && x.zh.includes(w.z));
      mode = (mode + 1) % 3;
      if (mode === 0 && sen) return { q: `<div class="zhline">${esc(sen.zh).replace(esc(w.z), '<span class="blank">　　</span>')}</div><div class="py">${esc(sen.vi || "")}</div>`, opts: o.map((x) => x.z), zh: true, ans: w.z };
      if (mode === 2) return { q: `<div class="bigvi">${esc(w.sv)}</div><div class="py">Chọn chữ Hán đúng</div>`, opts: o.map((x) => x.z), zh: true, ans: w.z };
      return { q: `<div class="big">${esc(w.z)}</div><div class="py">${Core.noPy(words) ? "" : esc(w.p)}</div>`, opts: o.map((x) => x.sv), ans: w.sv };
    }
    function next() {
      queue = queue.filter((s) => s.ok < need);
      const left = st.filter((s) => s.ok >= need).length;
      if (!queue.length) return done({ correct, total, stars: OnUnit.starsBy(correct / Math.max(1, total)) || 1, win: true });
      if (total >= 40) return done({ correct, total, stars: left >= st.length * 0.6 ? 1 : 0, win: left >= st.length * 0.6 });
      cur = queue.shift(); cur.q = build(cur); locked = false;
      $("#pr").textContent = `Đã thuộc: ${left}/${st.length}`; $("#sc").textContent = `Đúng: ${correct}/${total}`; dots();
      $("#mg").innerHTML = cur.miss ? "Từ này bạn vừa nhầm, thử lại nhé" : "&nbsp;";
      $("#q").innerHTML = cur.q.q;
      const box = $("#opts"); box.innerHTML = "";
      cur.q.opts.forEach((o) => { const b = document.createElement("button"); b.className = "opt" + (cur.q.zh ? " zh" : ""); b.textContent = o; b.onclick = () => pick(b, o === cur.q.ans); box.appendChild(b); });
    }
    function pick(b, ok) {
      if (locked) return; locked = true; total++; Core.sfx(ok); Core.record(cur.w, ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === cur.q.ans) x.classList.add("right"); });
      if (ok) { correct++; cur.ok++; $("#mg").textContent = cur.ok >= need ? `Đã thuộc: ${cur.w.z}` : "✓ Đúng, còn 1 lần nữa"; }
      else { cur.ok = 0; cur.miss++; b.classList.add("wrong"); $("#mg").innerHTML = `✗ ${esc(cur.w.z)} (${esc(cur.w.p)}) = ${esc(cur.w.sv)}`; }
      if (cur.ok < need) { const pos = ok ? Math.min(queue.length, 3) : Math.min(queue.length, 2); queue.splice(pos, 0, cur); }
      dots();
      Core.proceed(root, next);
    }
    root._cleanup = () => Core.stopSpeak();
    next();
  },
};
