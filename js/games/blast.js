// Xếp Khối Hán Ngữ (kiểu Block Blast): kéo khối vào bảng 8x8, đầy hàng/cột thì phải trả lời nghĩa của một chữ trong hàng đó mới được nổ trọn điểm.
// Game luyện trong mục game của Unit; engine dùng chung với phòng chơi đối kháng (rooms.js, Engines.blastvs).
const Blast = (() => {
  const N = 8;
  const SHAPES = [
    [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]],
    [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 1], [1, 1], [2, 0], [2, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]],
  ];
  const COLORS = ["#d9534f", "#e08a2e", "#c8a21e", "#4a8b66", "#3f8fa8", "#6b6fc4", "#a1569b"];
  const fs = (z) => (z.length <= 1 ? 22 : z.length === 2 ? 17 : z.length === 3 ? 13 : 10);

  function make(cfg) {
    return {
      id: cfg.id, name: cfg.name, icon: cfg.icon, cat: cfg.cat, desc: cfg.desc, how: cfg.how,
      available: (u) => (u.words || []).filter((w) => w.sv).length >= 4,
      start(root, words, done, u, ctx, hooks) {
        const H = hooks || {}, rnd = H.rng || Math.random;
        const pool = H.fixed ? words.filter((w) => w.sv) : Core.shuffle(words.filter((w) => w.sv));
        const showPy = H.showPy != null ? H.showPy : !Core.noPy(words);
        let pi = 0;
        const nextWord = () => pool[pi++ % pool.length];
        const board = Array.from({ length: N }, () => Array(N).fill(null));
        let tray = [], sel = null, locked = false, over = false;
        let score = 0, combo = 0, hits = 0, asked = 0, lives = cfg.lives, drag = null;

        root.innerHTML = `<div class="hud"><span id="bs"></span><span id="bh"></span></div>
          <div class="bb-board" id="bb"></div>
          <div class="bb-tray" id="bt"></div>
          <div class="py" id="bm">${cfg.hint}</div>`;
        const $ = (s) => root.querySelector(s);
        const bb = $("#bb"), bt = $("#bt");
        bb.innerHTML = Array.from({ length: N * N }, (_, i) => `<i class="bc" data-r="${(i / N) | 0}" data-c="${i % N}"></i>`).join("");
        const cell = (r, c) => bb.children[r * N + c];

        const hud = () => {
          $("#bs").textContent = `Điểm: ${score} · Nổ đúng: ${hits}/${cfg.goal}${combo > 1 ? " · x" + combo : ""}`;
          $("#bh").innerHTML = cfg.lives ? hearts(Math.max(0, lives), cfg.lives) : "";
          if (H.onUpdate) H.onUpdate({ hits, lives, score, over });
        };
        const paint = () => {
          for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
            const e = cell(r, c), v = board[r][c];
            e.className = "bc" + (v ? " on" : ""); e.style.background = v ? v.col : ""; e.style.fontSize = "";
            e.textContent = v && v.lab ? v.w.z : "";
            if (v && v.lab) e.style.fontSize = fs(v.w.z) + "px";
          }
        };
        const bounds = (sh) => ({ h: Math.max(...sh.map((p) => p[0])) + 1, w: Math.max(...sh.map((p) => p[1])) + 1 });
        const fits = (sh, r0, c0) => sh.every(([r, c]) => { const rr = r0 + r, cc = c0 + c; return rr >= 0 && cc >= 0 && rr < N && cc < N && !board[rr][cc]; });
        const canAny = (sh) => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(sh, r, c)) return true; return false; };

        function fill() {
          tray = Array.from({ length: 3 }, () => ({ sh: SHAPES[(rnd() * SHAPES.length) | 0], w: nextWord(), col: COLORS[(rnd() * COLORS.length) | 0], used: false }));
          drawTray();
        }
        function drawTray() {
          bt.innerHTML = "";
          tray.forEach((p, i) => {
            const d = document.createElement("div");
            d.className = "bb-piece" + (p.used ? " used" : "") + (sel === i ? " sel" : "");
            d.dataset.i = i;
            const b = bounds(p.sh);
            d.innerHTML = `<div class="bp-g" style="grid-template-columns:repeat(${b.w},1fr);grid-template-rows:repeat(${b.h},1fr);aspect-ratio:${b.w}/${b.h};width:${b.w * 24}px">${p.sh.map(([r, c], k) => `<i style="grid-row:${r + 1};grid-column:${c + 1};background:${p.col}"></i>`).join("")}</div><div class="bp-l">${p.w.z}</div>`;
            bt.appendChild(d);
          });
        }
        const anchor = (p, el) => {
          const e = el && el.closest && el.closest(".bc"); if (!e) return null;
          const b = bounds(p.sh);
          return [+e.dataset.r - Math.floor((b.h - 1) / 2), +e.dataset.c - Math.floor((b.w - 1) / 2)];
        };
        const preview = (p, a) => {
          bb.querySelectorAll(".bc.pv,.bc.pvx").forEach((e) => e.classList.remove("pv", "pvx"));
          if (!p || !a) return;
          const ok = fits(p.sh, a[0], a[1]);
          p.sh.forEach(([r, c]) => { const rr = a[0] + r, cc = a[1] + c; if (rr >= 0 && cc >= 0 && rr < N && cc < N) cell(rr, cc).classList.add(ok ? "pv" : "pvx"); });
        };

        function place(i, a) {
          const p = tray[i];
          if (locked || over || !p || p.used || !a || !fits(p.sh, a[0], a[1])) return false;
          p.sh.forEach(([r, c], k) => { board[a[0] + r][a[1] + c] = { col: p.col, w: p.w, lab: k === 0 }; });
          p.used = true; sel = null; score += p.sh.length * 10;
          paint(); preview(null); drawTray(); Core.sfx(true);
          const rows = [], cols = [];
          for (let k = 0; k < N; k++) {
            if (board[k].every(Boolean)) rows.push(k);
            if (board.every((row) => row[k])) cols.push(k);
          }
          if (rows.length || cols.length) return ask(rows, cols), true;
          combo = 0; after(); return true;
        }

        function ask(rows, cols) {
          locked = true;
          const ws = new Map();
          rows.forEach((r) => board[r].forEach((v) => ws.set(v.w.k, v.w)));
          cols.forEach((c) => board.forEach((row) => ws.set(row[c].w.k, row[c].w)));
          const w = Core.shuffle([...ws.values()])[0];
          const wrongs = Core.shuffle(pool.filter((x) => x.sv !== w.sv && x.k !== w.k)).filter((x, i, a) => a.findIndex((y) => y.sv === x.sv) === i).slice(0, 3);
          const opts = Core.shuffle([w.sv, ...wrongs.map((x) => x.sv)]);
          const lines = rows.length + cols.length;
          Core.speak(w.z);
          const pan = document.createElement("div");
          pan.className = "bb-ask";
          pan.innerHTML = `<div class="kind">Hàng đầy! Trả lời đúng để nổ trọn điểm (${lines} đường)</div>
            <div class="qbox bb-q"><b class="bb-z">${w.z}</b>${showPy ? `<small>${w.p}</small>` : ""}<span>Nghĩa của chữ này là gì?</span></div>
            <div class="opts">${opts.map((o) => `<button class="opt" data-v="${o.replace(/"/g, "&quot;")}">${o}</button>`).join("")}</div>`;
          root.appendChild(pan);
          pan.addEventListener("click", (e) => {
            const b = e.target.closest(".opt"); if (!b || b.disabled) return;
            const ok = b.dataset.v === w.sv;
            pan.querySelectorAll(".opt").forEach((x) => { x.disabled = true; if (x.dataset.v === w.sv) x.classList.add("right"); });
            if (!ok) b.classList.add("wrong");
            asked++; if (!H.noRecord) Core.record(w, ok); Core.sfx(ok);
            if (ok) { hits++; combo++; score += lines * 100 * combo; } else { combo = 0; score += lines * 30; if (cfg.lives) lives--; }
            setTimeout(() => {
              pan.remove();
              rows.forEach((r) => { for (let c = 0; c < N; c++) { board[r][c] = null; } });
              cols.forEach((c) => { for (let r = 0; r < N; r++) { board[r][c] = null; } });
              paint(); locked = false; after();
            }, ok ? 650 : 1300);
          });
        }

        function after() {
          hud();
          if (cfg.lives && lives <= 0) return finish(false);
          if (hits >= cfg.goal) return finish(true);
          if (tray.every((p) => p.used)) fill();
          if (!tray.some((p) => !p.used && canAny(p.sh))) return finish(false);
        }
        function finish(win) {
          over = true; hud();
          const ratio = Math.min(1, hits / cfg.goal);
          done({ correct: hits, total: Math.max(asked, hits), stars: win ? (cfg.lives ? (lives >= cfg.lives ? 3 : lives >= 2 ? 2 : 1) : (asked - hits === 0 ? 3 : asked - hits <= 2 ? 2 : 1)) : ratio >= 0.5 ? 1 : 0, win });
        }

        // chọn khối bằng chạm rồi chạm vào bảng, hoặc kéo thả bằng chuột/ngón tay
        bt.addEventListener("pointerdown", (e) => {
          const d = e.target.closest(".bb-piece"); if (!d || locked || over) return;
          const i = +d.dataset.i, p = tray[i]; if (p.used) return;
          drag = { i, x: e.clientX, y: e.clientY, moved: false, ghost: null };
          document.addEventListener("pointermove", onMove); document.addEventListener("pointerup", endDrag); document.addEventListener("pointercancel", cancelDrag);
        });
        const onMove = (e) => {
          if (!drag) return;
          if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
          drag.moved = true;
          const p = tray[drag.i];
          if (!drag.ghost) {
            const g = document.createElement("div"); g.className = "bb-ghost";
            const b = bounds(p.sh);
            g.style.cssText = `position:fixed;pointer-events:none;z-index:50;width:${b.w * 38}px;aspect-ratio:${b.w}/${b.h};display:grid;grid-template-columns:repeat(${b.w},1fr);grid-template-rows:repeat(${b.h},1fr);opacity:.85`;
            g.innerHTML = p.sh.map(([r, c]) => `<i style="grid-row:${r + 1};grid-column:${c + 1};background:${p.col};border-radius:5px;margin:1px"></i>`).join("");
            document.body.appendChild(g); drag.ghost = g; drag.b = b;
          }
          drag.ghost.style.left = e.clientX - drag.b.w * 19 + "px"; drag.ghost.style.top = e.clientY - drag.b.h * 19 - 44 + "px";
          const el = document.elementFromPoint(e.clientX, e.clientY - 44 + 0);
          drag.a = anchor(p, el); preview(p, drag.a);
        };
        const unlisten = () => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerup", endDrag); document.removeEventListener("pointercancel", cancelDrag); };
        const cancelDrag = () => { unlisten(); if (drag && drag.ghost) drag.ghost.remove(); drag = null; preview(null); };
        const endDrag = (e) => {
          if (!drag) return;
          unlisten();
          const d = drag; drag = null;
          if (d.ghost) d.ghost.remove();
          preview(null);
          if (d.moved) { if (d.a) place(d.i, d.a); return; }
          sel = sel === d.i ? null : d.i; drawTray();
        };
        bb.addEventListener("click", (e) => {
          if (sel == null) return;
          const p = tray[sel]; if (!p) return;
          if (!place(sel, anchor(p, e.target))) { Core.sfx(false); }
        });
        bb.addEventListener("pointermove", (e) => { if (sel != null && !drag) preview(tray[sel], anchor(tray[sel], e.target)); });
        bb.addEventListener("pointerleave", () => preview(null));
        root._cleanup = () => { over = true; unlisten(); if (drag && drag.ghost) drag.ghost.remove(); document.querySelectorAll(".bb-ghost").forEach((x) => x.remove()); };

        paint(); fill(); hud();
      },
    };
  }
  return { make };
})();

Games.blast = Blast.make({
  id: "blast", name: "Xếp Khối Hán Ngữ", icon: "🧱", cat: "vocab", lives: 0, goal: 8,
  desc: "Xếp khối vào bảng 8x8 như Block Blast. Đầy hàng hoặc cột thì trả lời nghĩa một chữ để nổ trọn điểm.",
  how: "Mỗi khối mang một chữ Hán. Kéo khối thả vào bảng (hoặc chạm khối rồi chạm vị trí cần đặt). Khi đầy một hàng hay cột, hiện câu hỏi nghĩa của một chữ nằm trong đó: trả lời đúng thì nổ trọn điểm và được combo, sai thì chỉ nhận điểm ít. Nổ đúng 8 lần là thắng; hết chỗ đặt khối thì kết thúc.",
  hint: "Kéo khối vào bảng, hoặc chạm khối rồi chạm ô muốn đặt. Đầy hàng hay cột sẽ có câu hỏi nghĩa.",
});
