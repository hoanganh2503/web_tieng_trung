// Sáu trò chơi mới: Đoán Pinyin (kiểu Wordle), Săn Chữ (tìm chữ trong bảng), Ghép Hai Nửa (domino),
// Nối Đuôi Thành Ngữ, Đập Yêu Quái, Tìm Chữ Chung. Dùng chung khung Games.x.start(root, words, done, unit, ctx).
(() => {
  const CJK = /^[一-鿿]+$/;
  const isCy = (u) => !!u && String(u.key || "").startsWith("cyg-");
  const sh = (a) => Core.shuffle(a);
  const stars3 = (bad, a, b) => (bad <= a ? 3 : bad <= b ? 2 : 1);

  // ---------- 1. Đoán Pinyin kiểu Wordle ----------
  const wordleCand = (ws) => {
    const seen = new Set();
    return ws.filter((w) => {
      if (!w.p || /[\/,;、]/.test(w.p) || !CJK.test(w.z)) return false;
      const n = Core.norm(w.p);
      if (!/^[a-züv]{3,7}$/.test(n) || seen.has(n)) return false;
      seen.add(n); return true;
    });
  };
  Games.wordle = {
    id: "wordle", name: "Đoán Pinyin", icon: "", cat: "vocab",
    desc: "Đoán pinyin của từ trong 6 lượt. Ô xanh là đúng chỗ, ô vàng là có chữ nhưng sai chỗ.",
    available: () => false,   // trùng tên với "Đoán Pinyin" (doanpy.js) nên ẩn bản này
    start(root, words, done) {
      const rounds = sh(wordleCand(words)).slice(0, 3);
      let ri = 0, solved = 0, hints = 0, tries = 0, over = false, rows = [];
      root.innerHTML = `<div class="hud"><span id="r"></span><span id="t"></span></div>
        <div class="qbox"><div class="big-vi" id="mean"></div><div class="py" id="hint"></div></div>
        <div class="wd" id="board"></div>
        <input id="inp" class="typein" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ pinyin không dấu rồi Enter">
        <div class="row"><button id="go" class="primary">Đoán</button><button id="hb">Gợi ý chữ Hán</button></div>
        <div class="msg" id="fb">&nbsp;</div>`;
      const $ = (s) => root.querySelector(s);
      let w, target;
      function paint() {
        const n = target.length;
        let html = "";
        for (let r = 0; r < 6; r++) {
          const g = rows[r];
          html += `<div class="wdr" style="grid-template-columns:repeat(${n},1fr)">${[...Array(n)].map((_, k) => `<span class="wc ${g ? g.res[k] : ""}">${g ? g.g[k] : ""}</span>`).join("")}</div>`;
        }
        $("#board").innerHTML = html;
      }
      function rate(g, t) {
        const res = Array(t.length).fill("no"), left = {};
        for (let i = 0; i < t.length; i++) { if (g[i] === t[i]) res[i] = "ok"; else left[t[i]] = (left[t[i]] || 0) + 1; }
        for (let i = 0; i < t.length; i++) if (res[i] !== "ok" && left[g[i]] > 0) { res[i] = "mid"; left[g[i]]--; }
        return res;
      }
      function load() {
        w = rounds[ri]; target = Core.norm(w.p); rows = []; tries = 0; over = false;
        $("#r").textContent = `Từ ${ri + 1}/${rounds.length}`; $("#t").textContent = `${target.length} chữ cái · 6 lượt`;
        $("#mean").textContent = w.sv; $("#hint").textContent = ""; $("#fb").innerHTML = "&nbsp;"; $("#go").textContent = "Đoán"; $("#inp").value = ""; $("#inp").disabled = false;
        paint(); $("#inp").focus();
      }
      function end(ok) {
        over = true; $("#inp").disabled = true; Core.record(w, ok); Core.sfx(ok); if (ok) solved++;
        $("#fb").innerHTML = `${ok ? "Đúng rồi! " : "Chưa đúng. "}Đáp án: <b>${w.z}</b> (${w.p}) · ${w.sv}`;
        Core.speak(w.z); $("#go").textContent = ri + 1 >= rounds.length ? "Xem kết quả" : "Từ tiếp";
      }
      function submit() {
        if (over) {
          if (ri + 1 >= rounds.length) return done({ correct: solved, total: rounds.length, stars: solved === rounds.length && hints === 0 ? 3 : solved >= 2 ? 2 : solved >= 1 ? 1 : 0, win: solved >= 1 });
          ri++; return load();
        }
        const g = Core.norm($("#inp").value);
        if (g.length !== target.length) { $("#fb").textContent = `Cần đúng ${target.length} chữ cái.`; $("#inp").classList.add("bad"); setTimeout(() => $("#inp").classList.remove("bad"), 300); return; }
        rows.push({ g, res: rate(g, target) }); tries++; $("#inp").value = ""; paint(); $("#fb").innerHTML = "&nbsp;";
        if (g === target) end(true); else if (tries >= 6) end(false);
      }
      $("#go").onclick = submit;
      $("#inp").addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
      $("#hb").onclick = () => { if (over || $("#hint").textContent) return; hints++; $("#hint").textContent = `Chữ Hán: ${w.z}`; };
      load();
    },
  };

  // ---------- 2. Săn Chữ: tìm từ ẩn trong bảng chữ ----------
  Games.timchu = {
    id: "timchu", name: "Săn Chữ", icon: "", cat: "vocab",
    desc: "Tìm các từ ẩn trong bảng chữ theo nghĩa cho sẵn. Kéo ngón tay qua các chữ, hoặc chạm chữ đầu rồi chạm chữ cuối.",
    available: (u) => u.words.filter((w) => /^[一-鿿]{2,4}$/.test(w.z)).length >= 4,
    start(root, words, done) {
      const N = 7, pick = sh(words.filter((w) => /^[一-鿿]{2,4}$/.test(w.z))).slice(0, 5), grid = Array(N * N).fill(""), placed = [];
      pick.forEach((w) => {
        const cs = [...w.z];
        for (let t = 0; t < 80; t++) {
          const dir = Math.random() < 0.5 ? [0, 1] : [1, 0], r = Math.floor(Math.random() * (N - (dir[0] ? cs.length - 1 : 0))), c = Math.floor(Math.random() * (N - (dir[1] ? cs.length - 1 : 0)));
          const cells = cs.map((_, k) => (r + dir[0] * k) * N + c + dir[1] * k);
          if (cells.every((ix, k) => !grid[ix] || grid[ix] === cs[k])) { cells.forEach((ix, k) => { grid[ix] = cs[k]; }); placed.push({ w, cells, found: false }); return; }
        }
      });
      const fill = [...new Set(words.map((w) => w.z).join("").split("").filter((c) => CJK.test(c)))];
      for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = fill[Math.floor(Math.random() * fill.length)];
      root.innerHTML = `<div class="hud"><span id="f"></span><span id="m"></span></div>
        <div class="sglist" id="list"></div>
        <div class="sg" id="grid" style="grid-template-columns:repeat(${N},1fr)">${grid.map((c, i) => `<button class="sc" data-i="${i}">${c}</button>`).join("")}</div>
        <div class="py">Tìm đủ các từ rồi mới hết ải. Chạm vào từ trong danh sách để nghe lại.</div>`;
      const $ = (s) => root.querySelector(s), cells = [...root.querySelectorAll(".sc")];
      let bad = 0, drag = null, anchor = null, cur = [];
      const status = () => {
        $("#f").textContent = `Đã tìm: ${placed.filter((p) => p.found).length}/${placed.length}`; $("#m").textContent = `Sai: ${bad}`;
        $("#list").innerHTML = placed.map((p, i) => `<button class="sgi ${p.found ? "ok" : ""}" data-w="${i}">${p.found ? p.w.z + " · " : ""}${p.w.sv.slice(0, 22)}</button>`).join("");
      };
      const path = (a, b) => {
        const ra = Math.floor(a / N), ca = a % N, rb = Math.floor(b / N), cb = b % N;
        if (ra !== rb && ca !== cb) return [a];
        const n = Math.max(Math.abs(ra - rb), Math.abs(ca - cb)), dr = Math.sign(rb - ra), dc = Math.sign(cb - ca);
        return [...Array(n + 1)].map((_, k) => (ra + dr * k) * N + ca + dc * k);
      };
      const mark = (p) => { cur.forEach((i) => cells[i].classList.remove("sel")); cur = p; cur.forEach((i) => cells[i].classList.add("sel")); };
      function check(p) {
        const s = p.map((i) => grid[i]).join(""), r = [...s].reverse().join("");
        const hit = placed.find((x) => !x.found && (x.w.z === s || x.w.z === r) && x.cells.length === p.length);
        mark([]);
        if (hit) {
          hit.found = true; hit.cells.forEach((i) => cells[i].classList.add("done")); Core.record(hit.w, true); Core.sfx(true); Core.speak(hit.w.z); status();
          if (placed.every((x) => x.found)) setTimeout(() => done({ correct: placed.length, total: placed.length + bad, stars: stars3(bad, 2, 5), win: true }), 900);
        } else if (p.length > 1) { bad++; Core.sfx(false); status(); }
      }
      const cellAt = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const b = el && el.closest && el.closest(".sc"); return b && root.contains(b) ? +b.dataset.i : -1; };
      $("#grid").addEventListener("pointerdown", (e) => {
        const i = cellAt(e); if (i < 0) return;
        if (anchor !== null) { const p = path(anchor, i); anchor = null; if (p.length > 1) return check(p); mark([]); return; }
        drag = i; mark([i]);
      });
      $("#grid").addEventListener("pointermove", (e) => { if (drag === null) return; const i = cellAt(e); if (i >= 0) mark(path(drag, i)); });
      const up = (e) => {
        if (drag === null) return;
        const i = cellAt(e), p = i >= 0 ? path(drag, i) : [drag], d = drag; drag = null;
        if (p.length <= 1) { anchor = d; mark([d]); } else check(p);
      };
      $("#grid").addEventListener("pointerup", up); $("#grid").addEventListener("pointercancel", () => { drag = null; mark([]); });
      $("#list").addEventListener("click", (e) => { const b = e.target.closest("[data-w]"); if (b && placed[+b.dataset.w].found) Core.speak(placed[+b.dataset.w].w.z); });
      status();
    },
  };

  // ---------- 3. Ghép Hai Nửa (domino) ----------
  const strip = (s) => s.replace(/[。！？!?，,、；;]+$/g, "");
  function halves(z) {
    z = strip(z);
    const parts = z.split(/[，,、；;]/).filter(Boolean);
    if (parts.length === 2 && parts[0].length >= 2 && parts[1].length >= 2) return parts;
    if (/^[一-鿿]{4}$/.test(z)) return [z.slice(0, 2), z.slice(2)];
    if (CJK.test(z) && z.length >= 6) {
      const toks = Core.segment(z); let acc = 0, i = 0;
      while (i < toks.length - 1 && acc + toks[i].length <= z.length / 2 + 1) { acc += toks[i].length; i++; }
      const a = toks.slice(0, i).join(""), b = toks.slice(i).join("");
      if (a.length >= 2 && b.length >= 2) return [a, b];
    }
    return null;
  }
  const dominoItems = (u, words, ctx) => {
    const src = isCy(u) ? words.map((w) => ({ z: w.z, vi: w.sv })) : ((ctx && ctx.sents) || []).filter((s) => s.zh && s.zh.length >= 5 && s.zh.length <= 22).map((s) => ({ z: s.zh, vi: s.vi || "" }));
    const seen = new Set(), out = [];
    sh(src).forEach((s) => { const h = halves(s.z); if (h && !seen.has(h[0]) && !seen.has(h[1])) { seen.add(h[0]); seen.add(h[1]); out.push({ full: strip(s.z), a: h[0], b: h[1], vi: s.vi }); } });
    return out;
  };
  Games.domino = {
    id: "domino", name: "Ghép Hai Nửa", icon: "", cat: "reading", cy: true,
    desc: "Mỗi câu hoặc thành ngữ bị chia đôi. Chạm nửa đầu rồi chạm nửa sau để ghép lại cho đúng.",
    available: (u, ctx) => dominoItems(u, u.words, ctx).length >= 4,
    start(root, words, done, u, ctx) {
      const items = dominoItems(u, words, ctx).slice(0, 6).map((x, i) => ({ ...x, i }));
      root.innerHTML = `<div class="hud"><span id="f"></span><span id="m"></span></div>
        <div class="dm"><div class="dmc" id="L"></div><div class="dmc" id="R"></div></div>
        <div class="msg" id="fb">&nbsp;</div>`;
      const $ = (s) => root.querySelector(s);
      let selL = null, bad = 0, ok = 0;
      const mk = (col, key) => sh(items).forEach((it) => { const b = document.createElement("button"); b.className = "dmt"; b.textContent = it[key]; b.dataset.i = it.i; $(col).appendChild(b); });
      mk("#L", "a"); mk("#R", "b");
      const status = () => { $("#f").textContent = `Đã ghép: ${ok}/${items.length}`; $("#m").textContent = `Sai: ${bad}`; };
      root.addEventListener("click", (e) => {
        const b = e.target.closest(".dmt"); if (!b || b.disabled || !root.contains(b)) return;
        if (b.parentElement.id === "L") { root.querySelectorAll("#L .dmt").forEach((x) => x.classList.remove("on")); selL = b; b.classList.add("on"); return; }
        if (!selL) { $("#fb").textContent = "Hãy chọn nửa đầu ở cột bên trái trước."; return; }
        if (selL.dataset.i === b.dataset.i) {
          const it = items[+b.dataset.i]; ok++; Core.sfx(true); selL.disabled = true; b.disabled = true; selL.classList.remove("on"); selL.classList.add("good"); b.classList.add("good");
          $("#fb").innerHTML = `<b>${it.full}</b>${it.vi ? " · " + it.vi : ""}`; Core.speak(it.full); selL = null; status();
          if (ok === items.length) setTimeout(() => done({ correct: ok, total: ok + bad, stars: stars3(bad, 1, 3), win: true }), 1100);
        } else { bad++; Core.sfx(false); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 400); status(); }
      });
      status();
    },
  };

  // ---------- 4. Nối Đuôi Thành Ngữ (成语接龙) ----------
  Games.noiduoi = {
    id: "noiduoi", name: "Nối Đuôi Thành Ngữ", icon: "", cat: "vocab",
    desc: "Trò chơi nối thành ngữ: thành ngữ sau phải bắt đầu bằng chữ cuối của thành ngữ trước.",
    available: (u) => String(u.key || "") === "cyg-chengyu",
    start(root, words, done) {
      const pool = CY.chengyu.filter((c) => c.zh.length === 4 && c.vi.length <= 60), first = {};
      pool.forEach((c) => { (first[c.zh[0]] = first[c.zh[0]] || []).push(c); });
      const nexts = (c) => (first[c.zh[3]] || []).filter((x) => x !== c), STEPS = 8;
      let cur = sh(pool.filter((c) => nexts(c).length))[0], step = 0, ok = 0, chain = [cur], locked = false, fresh = false;
      root.innerHTML = `<div class="hud"><span id="s"></span><span id="c"></span></div>
        <div class="chain" id="chain"></div>
        <div class="qbox"><div class="big-vi" id="q"></div><div class="py" id="py"></div></div>
        <div class="opts one" id="opts"></div><div class="msg" id="fb">&nbsp;</div><div class="row"><button id="nx" class="primary" hidden>Tiếp</button></div>`;
      const $ = (s) => root.querySelector(s);
      function ask() {
        locked = false; $("#nx").hidden = true; $("#fb").innerHTML = "&nbsp;";
        $("#s").textContent = `Lượt ${step + 1}/${STEPS}`; $("#c").textContent = `Đúng: ${ok}`;
        $("#chain").innerHTML = chain.slice(-4).map((c, i, a) => `<span class="cn ${i === a.length - 1 ? "now" : ""}">${c.zh}</span>`).join('<i class="ar">›</i>');
        $("#q").innerHTML = `${fresh ? "Chuỗi mới. " : ""}Nối tiếp <b class="zhq">${cur.zh}</b>`;
        $("#py").textContent = `Chọn thành ngữ bắt đầu bằng chữ「${cur.zh[3]}」· ${cur.vi.slice(0, 50)}`;
        const right = sh(nexts(cur))[0], wrong = sh(pool.filter((x) => x.zh[0] !== cur.zh[3])).slice(0, 3);
        cur._right = right;
        $("#opts").innerHTML = sh([right, ...wrong]).map((o) => `<button class="opt long" data-z="${o.zh}">${o.zh}</button>`).join("");
        Core.speak(cur.zh);
      }
      $("#opts").addEventListener("click", (e) => {
        const b = e.target.closest(".opt"); if (!b || locked) return; locked = true;
        const right = cur._right, good = b.dataset.z === right.zh;
        if (good) { ok++; b.classList.add("right"); } else { b.classList.add("wrong"); root.querySelectorAll(".opt").forEach((x) => { if (x.dataset.z === right.zh) x.classList.add("right"); }); }
        Core.sfx(good); $("#fb").innerHTML = `<b>${right.zh}</b> (${right.py}): ${right.vi}`; Core.speak(right.zh);
        $("#c").textContent = `Đúng: ${ok}`; $("#nx").hidden = false; $("#nx").textContent = step + 1 >= STEPS ? "Xem kết quả" : "Lượt tiếp";
      });
      $("#nx").onclick = () => {
        const right = cur._right; step++;
        if (step >= STEPS) return done({ correct: ok, total: STEPS, stars: ok >= 7 ? 3 : ok >= 5 ? 2 : ok >= 3 ? 1 : 0, win: ok >= 3 });
        fresh = !nexts(right).length; cur = fresh ? sh(pool.filter((c) => nexts(c).length))[0] : right; if (fresh) chain = [cur]; else chain.push(cur); ask();
      };
      ask();
    },
  };

  // ---------- 5. Đập Yêu Quái ----------
  // Yêu quái vẽ bằng SVG (sừng, mắt giận, nanh, bảng gỗ ghi chữ). Có búa gỗ, mặt choáng khi bị đập, sao xoay, chữ "BỐP!" và âm thanh tổng hợp.
  const S1 = 'stroke="#3a2412" stroke-width="2"';
  const MON_SVG = `<svg viewBox="0 0 100 100" class="msvg" aria-hidden="true">
    <g class="stars"><path d="M30 8 l2 5 5 .5 -4 3 1.5 5 -4.5-3 -4.5 3 1.5-5 -4-3 5-.5z" fill="#ffd84d"/><path d="M62 4 l2 5 5 .5 -4 3 1.5 5 -4.5-3 -4.5 3 1.5-5 -4-3 5-.5z" fill="#ffd84d"/><path d="M86 14 l1.5 4 4 .4 -3 2.4 1 4 -3.5-2.4 -3.5 2.4 1-4 -3-2.4 4-.4z" fill="#ffd84d"/></g>
    <path d="M24 30 L15 4 L41 22Z" fill="#f1dfae" ${S1} stroke-linejoin="round"/><path d="M76 30 L85 4 L59 22Z" fill="#f1dfae" ${S1} stroke-linejoin="round"/>
    <path d="M10 72 C10 36 28 22 50 22 C72 22 90 36 90 72 Q90 94 50 94 Q10 94 10 72Z" fill="currentColor" stroke="#3a2412" stroke-width="2.5"/>
    <g class="ey"><ellipse cx="35" cy="45" rx="10" ry="11" fill="#fff" ${S1}/><ellipse cx="65" cy="45" rx="10" ry="11" fill="#fff" ${S1}/><circle cx="37" cy="47" r="4.5" fill="#2a1410"/><circle cx="63" cy="47" r="4.5" fill="#2a1410"/><path d="M24 33 L44 40 M76 33 L56 40" stroke="#3a2412" stroke-width="4" stroke-linecap="round"/></g>
    <g class="xe"><path d="M28 38 L42 52 M42 38 L28 52 M58 38 L72 52 M72 38 L58 52" stroke="#2a1410" stroke-width="5" stroke-linecap="round"/></g>
    <g class="te"><path d="M27 48 Q35 38 43 48 M57 48 Q65 38 73 48" fill="none" stroke="#2a1410" stroke-width="4.5" stroke-linecap="round"/></g>
    <g class="mo"><path d="M32 62 Q50 74 68 62" fill="#3a1010" stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"/><path d="M39 64 L43 71 L47 66Z M61 64 L57 71 L53 66Z" fill="#fff"/></g>
    <g class="mh"><path d="M32 70 q4.5-8 9 0 t9 0 t9 0" fill="none" stroke="#2a1410" stroke-width="4" stroke-linecap="round"/><path d="M80 52 q3 7 0 10 q-3-3 0-10z" fill="#7fd1ff"/></g>
    <g class="mt"><path d="M30 60 Q50 84 70 60Z" fill="#3a1010" stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 61 L42 68 L46 62Z M62 61 L58 68 L54 62Z" fill="#fff"/></g>
  </svg>`;
  // Bốn nhân vật Tây Du Ký: mỗi con có phụ kiện riêng chèn vào trước phần mặt
  const MON_NAMES = ["Hồng Hài Nhi", "Ngưu Ma Vương", "Bạch Cốt Tinh", "Hoàng Phong Quái"];
  const MON_ACC = [
    '<path d="M42 24 Q50 4 58 24Z" fill="#2a1410" stroke="#3a2412" stroke-width="1.5"/><circle cx="50" cy="7" r="5.5" fill="#c0392b" stroke="#3a2412" stroke-width="1.5"/>',
    '<path d="M24 32 Q0 34 4 6 Q12 22 32 26Z M76 32 Q100 34 96 6 Q88 22 68 26Z" fill="#f4ead0" stroke="#3a2412" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="60" r="5.5" fill="none" stroke="#e0b93a" stroke-width="3"/>',
    '<path d="M36 22 L64 22" stroke="#f4ead0" stroke-width="5" stroke-linecap="round"/><circle cx="34" cy="22" r="4" fill="#f4ead0" stroke="#3a2412"/><circle cx="66" cy="22" r="4" fill="#f4ead0" stroke="#3a2412"/><path d="M26 56 l-7 6 M74 56 l7 6 M28 64 l-7 2 M72 64 l7 2" stroke="#f4ead0" stroke-width="2.5" stroke-linecap="round"/>',
    '<path d="M10 40 Q50 26 90 40 L90 47 Q50 33 10 47Z" fill="#c0392b" stroke="#3a2412" stroke-width="2"/><path d="M14 22 q-12-6-5-16 M86 22 q12-6 5-16" fill="none" stroke="#dff0ff" stroke-width="3.5" stroke-linecap="round"/>',
  ];
  const monSvg = (k) => MON_SVG.replace('<g class="ey">', MON_ACC[k % 4] + '<g class="ey">');
  const HAMMER_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="28" y="22" width="8" height="40" rx="3" fill="#9a6a35" stroke="#4a2c12" stroke-width="2.5"/><rect x="6" y="4" width="52" height="24" rx="6" fill="#8896a6" stroke="#3a4552" stroke-width="3"/><rect x="6" y="4" width="10" height="24" rx="5" fill="#c0392b" stroke="#3a4552" stroke-width="3"/><rect x="48" y="4" width="10" height="24" rx="5" fill="#c0392b" stroke="#3a4552" stroke-width="3"/><path d="M20 10 h22" stroke="#d7e0ea" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>';
  // Kiểu búa mua ở cửa hàng: búa gỗ (mặc định), búa ngọc, Kim Cô Bổng
  const HAM_SKIN = { wood: { head: "#8896a6", band: "#c0392b", handle: "#9a6a35" }, jade: { head: "#4fb58f", band: "#2f7d63", handle: "#9a6a35" }, gold: { head: "#e0b93a", band: "#c0392b", handle: "#c0392b" }, ice: { head: "#7fc8ee", band: "#3b86b0", handle: "#9a6a35" }, fire: { head: "#e8602c", band: "#8a2a10", handle: "#5a2a12" } };
  const hammerSvg = (id) => { const sk = HAM_SKIN[id || (Core.S.ui.shop || {}).hammer] || HAM_SKIN.wood; return HAMMER_SVG.replace(/#8896a6/g, sk.head).replace(/#c0392b/g, sk.band).replace("#9a6a35", sk.handle); };
  window.HammerSkin = hammerSvg; window.HAM_SKIN = HAM_SKIN;
  // Âm thanh tổng hợp (không cần tệp): vút, bốp, buồn, cười
  let AC = null;
  const ctx = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
  const tone = (type, f0, f1, dur, vol, at = 0) => { try { const a = ctx(), t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02); } catch (e) {} };
  const noise = (dur, vol, at = 0) => { try { const a = ctx(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(a.destination); s.start(a.currentTime + at); } catch (e) {} };
  const SFX = {
    swing: () => tone("sine", 500, 180, 0.14, 0.12),
    bop: () => { noise(0.07, 0.55); tone("sine", 240, 55, 0.18, 0.75); tone("triangle", 520, 880, 0.12, 0.25, 0.08); },
    wrong: () => { noise(0.08, 0.4); tone("sawtooth", 230, 70, 0.32, 0.3); },
    laugh: () => { [0, 0.12, 0.24, 0.36].forEach((t, i) => tone("square", 520 - i * 30, 420 - i * 30, 0.09, 0.1, t)); },
  };
  const BANG = ["BỐP!", "CHÁT!", "ĐÙNG!", "BỤP!"];
  Games.dapquai = {
  diff: true,
  diffNote: ["6 giây suy nghĩ, 5 tim.", "4 giây suy nghĩ, 4 tim.", "3 giây suy nghĩ, 3 tim."],
    id: "dapquai", name: "Đập Yêu Quái", icon: "", cat: "vocab",
    desc: "Yêu quái ló ra từ các hang, mỗi con mang một chữ. Cầm búa đập đúng con mang chữ có nghĩa được hỏi trước khi chúng chui xuống!",
    available: (u) => u.words.length >= 4,
    start(root, words, done) {
      const pool = Core.poolFor(words), queue = sh(words), ROUNDS = Math.min(10, Math.max(6, words.length)), TIME = Core.dpick([6200, 4200, 3000]);
      const L0 = Core.dpick([5, 4, 3]); let lives = L0, ok = 0, qi = 0, w = null, locked = true, timer = null, nextT = 0, left = 0, combo = 0;
      root.innerHTML = `<div class="hud"><span id="h"></span><span id="cb" class="combo"></span><span id="p"></span></div>
        <div class="ask" id="ask"></div><div class="tbar"><i id="tb"></i></div>
        <div class="holes" id="holes">${[...Array(9)].map((_, i) => `<div class="hole" data-h="${i}"></div>`).join("")}</div>
        <div class="py">Đập (chạm) con yêu quái mang chữ đúng nghĩa. Hết giờ hoặc đập nhầm là mất tim.</div>`;
      const $ = (s) => root.querySelector(s), holes = [...root.querySelectorAll(".hole")], box = $("#holes");
      const hamLv = () => (combo >= 6 ? 2 : combo >= 3 ? 1 : 0), HAM = ["Búa gỗ", "Búa sắt", "Búa vàng"];
      const draw = () => { $("#h").innerHTML = hearts(Math.max(0, lives), L0); $("#p").textContent = `Câu ${Math.min(qi + 1, ROUNDS)}/${ROUNDS}`; $("#cb").textContent = `${HAM[hamLv()]}${combo ? ` · x${combo}` : ""}`; $("#cb").className = "combo l" + hamLv(); };
      function stop() { clearInterval(timer); timer = null; }
      function finish(win) { stop(); done({ correct: ok, total: ROUNDS, stars: win ? (lives >= 4 ? 3 : lives >= 3 ? 2 : 1) : 0, win }); }
      function next() {
        if (qi >= ROUNDS) return finish(true);
        w = queue[qi % queue.length]; locked = false; left = TIME;
        $("#ask").innerHTML = `Đập yêu quái mang nghĩa: <b>${w.sv}</b>`;
        box.querySelectorAll(".hammer,.burst").forEach((e) => e.remove());
        holes.forEach((h) => { h.innerHTML = ""; });
        const idx = sh([...Array(9).keys()]).slice(0, 3), opts = sh([w, ...Core.distractors(w, pool, 2)]);
        idx.forEach((hi, k) => { const o = opts[k]; holes[hi].innerHTML = `<button class="mon c${(k + qi) % 4}" style="color:${Art.col((k + qi) % 4)}" data-ok="${o === w ? 1 : 0}">${monSvg((k + qi) % 4)}<span class="plq">${o.z}</span></button>`; });
        draw(); stop();
        timer = setInterval(() => { if (Core.teach()) { left = TIME; $("#tb").style.width = "100%"; return; } left -= 100; $("#tb").style.width = Math.max(0, (left / TIME) * 100) + "%"; if (left <= 0) { stop(); hit(null); } }, 100);
      }
      // Búa đập xuống đầu con yêu quái, rồi chữ "BỐP!" bắn ra
      function swingAt(hole, text, bad) {
        const hm = document.createElement("div"); hm.className = "hammer l" + hamLv(); hm.innerHTML = hammerSvg();
        hm.style.left = hole.offsetLeft + hole.offsetWidth * 0.5 - 8 + "px"; hm.style.top = hole.offsetTop + hole.offsetHeight * 0.04 + "px";
        box.appendChild(hm); setTimeout(() => hm.remove(), 700);
        SFX.swing();
        setTimeout(() => {
          const b = document.createElement("div"); b.className = "burst" + (bad ? " bad" : ""); b.textContent = text;
          b.style.left = hole.offsetLeft + hole.offsetWidth * 0.5 + "px"; b.style.top = hole.offsetTop + hole.offsetHeight * 0.1 + "px";
          box.appendChild(b); setTimeout(() => b.remove(), 750);
          bad ? SFX.wrong() : SFX.bop();
          box.classList.remove("jolt"); void box.offsetWidth; box.classList.add("jolt");
        }, 190);
      }
      function hit(btn) {
        if (locked) return; locked = true; stop();
        const good = !!btn && btn.dataset.ok === "1", mons = [...box.querySelectorAll(".mon")];
        Core.record(w, good);
        if (good) {
          ok++; combo++; swingAt(btn.parentElement, BANG[Math.floor(Math.random() * BANG.length)] + (combo >= 3 ? ` x${combo}` : ""), false);
          const nm = MON_NAMES[+(btn.className.match(/c(\d)/) || [0, 0])[1]]; $(".py").textContent = `Đã đập ${nm}!${combo === 3 ? " Búa lên cấp: búa sắt!" : combo === 6 ? " Búa lên cấp: búa vàng!" : ""}`;
          setTimeout(() => { btn.classList.add("whack"); Core.sfx(true); Core.speak(w.z); mons.filter((m) => m !== btn).forEach((m) => m.classList.add("taunt")); }, 60);
        } else if (btn) {
          lives--; combo = 0; swingAt(btn.parentElement, "SAI RỒI!", true); $(".py").textContent = `${MON_NAMES[+(btn.className.match(/c(\d)/) || [0, 0])[1]]} chỉ cười: đập nhầm rồi, búa về lại búa gỗ.`;
          setTimeout(() => { btn.classList.add("whack", "wrongone"); mons.forEach((m) => { if (m.dataset.ok === "1") m.classList.add("show", "laugh"); }); SFX.laugh(); }, 190);
        } else {
          lives--; combo = 0; Core.sfx(false); SFX.laugh(); $(".py").textContent = "Hết giờ! Yêu quái cười rồi chuồn mất.";
          mons.forEach((m) => { m.classList.add("taunt", "laugh"); if (m.dataset.ok === "1") m.classList.add("show"); });
        }
        draw(); qi++;
        if (lives <= 0) return setTimeout(() => finish(false), 1200);
        // Đập xong chuyển câu luôn, không cần bấm Tiếp tục (sai hoặc hết giờ thì chờ lâu hơn một chút để kịp thấy đáp án đúng)
        clearTimeout(nextT); nextT = setTimeout(() => { if (root.isConnected) next(); }, good ? 750 : 1500);
      }
      box.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(hammerSvg().replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" `))}") 8 8, pointer`;
      box.addEventListener("click", (e) => { const b = e.target.closest(".mon"); if (b) hit(b); });
      root._cleanup = () => { stop(); clearTimeout(nextT); }; next();
    },
  };

  // ---------- 6. Tìm Từ Lạc Loài ----------
  // Bốn từ: ba từ cùng một nhóm (cùng chủ đề, cùng loại từ, hoặc cùng chứa một chữ), một từ lạc loài.
  // Chỉ dùng từ đã học: các Unit trước cùng cấp, các cấp thấp hơn và Unit đang học (không chèn từ chưa gặp).
  const THEME_LIST = [
    ["Gia đình và con người", "爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 儿子 女儿 丈夫 妻子 老公 老婆 爷爷 奶奶 孩子 家人 父母 朋友 同学 先生 小姐 邻居 亲戚 叔叔 阿姨 男孩 女孩 男人 女人 夫妻 兄弟 姐妹 祖父 祖母"],
    ["Nghề nghiệp", "老师 医生 警察 司机 服务员 律师 经理 工人 演员 记者 厨师 护士 教授 老板 学生 秘书 翻译 歌手 工程师 导游 科学家 作家"],
    ["Con số", "一 二 三 四 五 六 七 八 九 十 百 千 万 零 两 半 几 第一 双 对"],
    ["Thời gian", "今天 明天 昨天 现在 上午 下午 晚上 早上 中午 星期 年 月 日 号 点 分钟 小时 时候 去年 今年 明年 周末 春天 夏天 秋天 冬天 以前 以后 刚才 最近 平时 夜 季节 世纪 时间 天"],
    ["Đồ ăn thức uống", "米饭 面条 饺子 包子 面包 鸡蛋 牛奶 水果 苹果 香蕉 西瓜 菜 肉 鱼 鸡肉 牛肉 羊肉 水 茶 咖啡 啤酒 果汁 饮料 蛋糕 冰淇淋 糖 盐 汤 饭 米 橙子 葡萄 梨 西红柿 土豆 饼干 巧克力 酒 馒头 饭菜"],
    ["Màu sắc", "红色 黄色 蓝色 绿色 白色 黑色 颜色 紫色 灰色 橙色 红 黄 蓝 绿 白 黑"],
    ["Động vật", "狗 猫 鸟 鱼 马 牛 羊 猪 鸡 老虎 熊猫 兔子 熊 龙 蛇 动物 老鼠 鸭 蚂蚁 狮子 大象 猴子"],
    ["Địa điểm", "学校 医院 商店 饭店 银行 公园 机场 火车站 超市 教室 图书馆 家 办公室 房间 厨房 卧室 餐厅 电影院 宾馆 酒店 邮局 商场 市场 车站 公司 饭馆 书店 花园 工厂 博物馆 厕所 洗手间 地方 城市 国家 农村"],
    ["Phương tiện giao thông", "汽车 出租车 公共汽车 火车 飞机 自行车 地铁 船 马路 公交车 摩托车 轮船 车 路 桥"],
    ["Cơ thể", "头 手 脚 眼睛 耳朵 鼻子 嘴 脸 身体 腿 头发 牙 心 肚子 手指 脖子 肩膀 背 胳膊 嘴巴 皮肤 血 骨头"],
    ["Quần áo", "衣服 裤子 裙子 鞋 帽子 外套 毛衣 衬衫 袜子 眼镜 手套 围巾 西装 皮鞋 牛仔裤 领带"],
    ["Thời tiết", "天气 下雨 下雪 晴 阴 风 冷 热 雨 雪 云 太阳 月亮 温度 刮风 晴天 阴天 暖和 凉快 空气 彩虹"],
    ["Đồ dùng học tập và đồ điện", "书 本 笔 纸 词典 作业 考试 课 汉字 汉语 英语 字 报纸 杂志 电脑 手机 电视 电话 电影 铅笔 课本 黑板 橡皮 笔记本 照相机 手表 键盘 鼠标 网络 邮件"],
    ["Đồ vật trong nhà", "桌子 椅子 床 门 窗 窗户 灯 冰箱 空调 洗衣机 沙发 杯子 碗 筷子 盘子 刀 勺子 箱子 钥匙 镜子 伞 包 书包 行李 被子 枕头"],
    ["Phương hướng, vị trí", "上 下 左 右 前 后 里 外 东 西 南 北 旁边 对面 中间 附近 前面 后面 上面 下面 里面 外面 左边 右边 东边 西边 南边 北边 上边 下边 中"],
    ["Cảm xúc", "高兴 快乐 难过 生气 害怕 担心 紧张 满意 激动 开心 幸福 伤心 愉快 痛苦 失望 骄傲 兴奋 感动 着急 无聊 后悔 放心 羡慕"],
    ["Thể thao và giải trí", "跑步 游泳 打球 踢足球 唱歌 跳舞 爬山 旅游 运动 篮球 足球 乒乓球 网球 排球 锻炼 散步 画画 音乐 比赛 游戏 骑车 滑冰 打篮球 踢球"],
    ["Mua sắm và tiền bạc", "钱 块 元 买 卖 贵 便宜 价格 打折 付款 商品 零钱 现金 信用卡 银行卡 工资 贷款 存款 花钱 省钱 减价"],
    ["Kích thước, hình dạng", "大 小 长 短 高 低 胖 瘦 粗 细 宽 窄 厚 薄 深 浅 重 轻 圆 方"],
    ["Hành động hằng ngày", "吃 喝 看 听 说 读 写 走 跑 坐 站 睡觉 起床 洗澡 刷牙 做饭 睡 笑 哭 唱 跳 开 关 拿 放 穿 脱 洗 打扫 送 找"],
  ];
  const THEME_OF = new Map(); THEME_LIST.forEach(([, list], ti) => list.split(/\s+/).forEach((z) => { if (z && !THEME_OF.has(z)) THEME_OF.set(z, ti); }));
  const POS_NAME = { "Danh từ": "danh từ", "Động từ": "động từ", "Tính từ": "tính từ", "Phó từ": "phó từ", "Đại từ": "đại từ", "Lượng từ": "lượng từ" };
  // Chỉ tính từ có đúng một từ loại, để không mơ hồ (ví dụ "Danh từ / Động từ" bị bỏ qua)
  const posOf = (w) => { const a = String(w.t || "").split("/").map((s) => s.trim()).filter(Boolean); return a.length === 1 && POS_NAME[a[0]] ? a[0] : ""; };
  const okWord = (w) => w && w.z && w.z.length >= 1 && w.z.length <= 4 && CJK.test(w.z) && w.sv;
  // Kho từ đã học tính đến Unit hiện tại
  function learnedWords(u, words) {
    const out = new Map(), add = (w) => { if (okWord(w) && !out.has(w.k)) out.set(w.k, w); };
    try {
      if (u && u.track && u.level) {
        for (let l = 1; l < u.level; l++) Core.units(u.track, l).forEach((x) => (x.words || []).forEach(add));
        const same = Core.units(u.track, u.level), i = same.findIndex((x) => x.key === u.key);
        same.slice(0, i < 0 ? same.length : i + 1).forEach((x) => (x.words || []).forEach(add));
      }
    } catch (e) { /* không lấy được các Unit trước: dùng từ của Unit này */ }
    (words || []).forEach(add);
    return [...out.values()];
  }
  // Các nhóm có thể ra đề: { kind, key, name, words }
  function oddGroups(learned) {
    const g = [], byTheme = {}, byPos = {}, byChar = {};
    learned.forEach((w) => {
      const ti = THEME_OF.get(w.z); if (ti != null) (byTheme[ti] = byTheme[ti] || []).push(w);
      const ps = posOf(w); if (ps) (byPos[ps] = byPos[ps] || []).push(w);
      if (w.z.length >= 2) new Set(w.z).forEach((c) => { (byChar[c] = byChar[c] || []).push(w); });
    });
    Object.entries(byTheme).forEach(([ti, l]) => { if (l.length >= 3) g.push({ kind: "theme", key: "t" + ti, name: THEME_LIST[ti][0], ti: +ti, words: l }); });
    const posG = Object.entries(byPos).filter(([, l]) => l.length >= 3);
    if (posG.length >= 2) posG.forEach(([ps, l]) => g.push({ kind: "pos", key: "p" + ps, name: POS_NAME[ps], ps, words: l, all: byPos }));
    Object.entries(byChar).forEach(([ch, l]) => { if (l.length >= 3 && l.length <= 40) g.push({ kind: "char", key: "c" + ch, name: ch, words: l }); });
    return g;
  }
  // Với thành ngữ: lấy cả kho thành ngữ 4 chữ để có đủ cụm chữ chung (kiểu cũ: ba thành ngữ cùng chứa một chữ)
  const isIdiomUnit = (u) => String(u && u.key) === "cyg-chengyu" && window.CY;
  const idiomPool = () => CY.chengyu.filter((c) => c.zh.length === 4 && c.vi.length <= 60).map((c) => ({ z: c.zh, p: c.py, sv: c.vi.split(/[:：]/)[0], k: "cy:" + c.zh, t: "" }));
  function buildPool(u, words) {
    if (isIdiomUnit(u)) { const pool = idiomPool(); return { learned: pool, groups: oddGroups(pool).filter((x) => x.kind === "char") }; }
    const learned = learnedWords(u, words); return { learned, groups: oddGroups(learned) };
  }
  // Một câu: chọn nhóm rồi lấy ba từ cùng nhóm và một từ lạc loài (ưu tiên từ lạc loài cùng từ loại để khó phân biệt hơn)
  function makeQuestion(grp, learned) {
    const three = sh(grp.words).slice(0, 3);
    let odd = null, why = "";
    if (grp.kind === "theme") {
      const cand = learned.filter((w) => THEME_OF.has(w.z) && THEME_OF.get(w.z) !== grp.ti && !three.includes(w)), sp = posOf(three[0]);
      const near = cand.filter((w) => sp && posOf(w) === sp);
      odd = sh(near.length ? near : cand)[0];
      if (odd) why = `Ba từ kia cùng chủ đề <b>${grp.name}</b>: ${three.map((w) => `${w.z} (${w.sv.slice(0, 18)})`).join(", ")}. Từ lạc loài: <b>${odd.z}</b> (${odd.sv.slice(0, 22)}), thuộc chủ đề ${THEME_LIST[THEME_OF.get(odd.z)][0]}.`;
    } else if (grp.kind === "pos") {
      const cand = learned.filter((w) => posOf(w) && posOf(w) !== grp.ps && !three.includes(w));
      odd = sh(cand)[0];
      if (odd) why = `Ba từ kia đều là <b>${grp.name}</b>: ${three.map((w) => `${w.z} (${w.sv.slice(0, 18)})`).join(", ")}. Từ lạc loài: <b>${odd.z}</b> (${odd.sv.slice(0, 22)}) là ${POS_NAME[posOf(odd)]}.`;
    } else {
      odd = sh(learned.filter((w) => !w.z.includes(grp.name) && w.z.length >= 2 && w.z.length <= 4 && !three.includes(w)))[0];
      if (odd) why = `Ba từ kia cùng chứa chữ <b class="zhq">${grp.name}</b>: ${three.map((w) => `${w.z} (${w.sv.slice(0, 18)})`).join(", ")}. Từ lạc loài: <b>${odd.z}</b> (${odd.sv.slice(0, 22)}).`;
    }
    return odd ? { three, odd, why } : null;
  }
  // Xếp thứ tự các câu: xen kẽ chủ đề, loại từ, chữ chung; không lặp một nhóm khi còn nhóm khác
  function planRounds(groups, learned, n) {
    const by = { theme: sh(groups.filter((x) => x.kind === "theme")), pos: sh(groups.filter((x) => x.kind === "pos")), char: sh(groups.filter((x) => x.kind === "char")) };
    const order = ["theme", "theme", "pos", "theme", "char", "theme", "pos", "theme", "char", "pos"], used = new Map(), out = [];
    for (let tries = 0; out.length < n && tries < n * 12; tries++) {
      let kind = order[out.length % order.length]; if (!by[kind].length) kind = Object.keys(by).find((k) => by[k].length); if (!kind) break;
      const list = by[kind], g = list.slice().sort((a, b) => (used.get(a.key) || 0) - (used.get(b.key) || 0))[0];
      const q = makeQuestion(g, learned); if (!q) { by[kind] = list.filter((x) => x !== g); continue; }
      used.set(g.key, (used.get(g.key) || 0) + 1); out.push(q);
    }
    return out;
  }
  Games.kela = {
    id: "kela", name: "Tìm Từ Lạc Loài", icon: "", cat: "vocab", cy: true,
    desc: "Bốn từ đã học: ba từ cùng chủ đề hoặc cùng loại từ, một từ lạc loài. Tìm ra từ không cùng nhóm.",
    available: (u) => { const { learned, groups } = buildPool(u, u.words); return groups.length >= 3 && planRounds(groups, learned, 4).length >= 4; },
    start(root, words, done, u) {
      const { learned, groups } = buildPool(u, words), ROUNDS = 10, plan = planRounds(groups, learned, ROUNDS);
      if (!plan.length) return done({ correct: 0, total: 0, stars: 0, win: false });
      let qi = 0, ok = 0, locked = false, cur = null;
      root.innerHTML = `<div class="hud"><span id="p"></span><span id="c"></span></div>
        <div class="qbox"><div class="big-vi">Ba từ cùng một nhóm, một từ lạc loài. Tìm từ lạc loài.</div></div>
        <div class="opts" id="opts"></div><div class="msg" id="fb">&nbsp;</div><div class="row"><button id="nx" class="primary" hidden>Tiếp</button></div>`;
      const $ = (s) => root.querySelector(s);
      function ask() {
        cur = plan[qi]; locked = false; $("#nx").hidden = true; $("#fb").innerHTML = "&nbsp;";
        $("#p").textContent = `Câu ${qi + 1}/${plan.length}`; $("#c").textContent = `Đúng: ${ok}`;
        $("#opts").innerHTML = sh([...cur.three, cur.odd]).map((w) => `<button class="opt zh" data-z="${w.z}">${w.z}<small class="kp">${Core.noPy(words) ? "" : w.p}</small></button>`).join("");
      }
      $("#opts").addEventListener("click", (e) => {
        const b = e.target.closest(".opt"); if (!b || locked) return; locked = true;
        const good = b.dataset.z === cur.odd.z; if (good) ok++;
        root.querySelectorAll(".opt").forEach((x) => { if (x.dataset.z === cur.odd.z) x.classList.add("right"); else x.classList.add("same"); });
        if (!good) b.classList.add("wrong");
        Core.sfx(good); $("#fb").innerHTML = cur.why;
        $("#c").textContent = `Đúng: ${ok}`; $("#nx").hidden = false; $("#nx").textContent = qi + 1 >= plan.length ? "Xem kết quả" : "Câu tiếp";
      });
      $("#nx").onclick = () => { qi++; if (qi >= plan.length) return done({ correct: ok, total: plan.length, stars: ok >= plan.length * 0.9 ? 3 : ok >= plan.length * 0.7 ? 2 : ok >= plan.length * 0.4 ? 1 : 0, win: ok >= plan.length * 0.4 }); ask(); };
      ask();
    },
  };
})();