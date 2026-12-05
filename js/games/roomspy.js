// Ai là gián điệp trong Phòng chơi (3 đến 8 người, có chơi thử với máy). Đăng ký thêm một engine vào Rooms.Engines.
// Mọi người nhận cùng một từ, riêng gián điệp nhận một từ gần giống (thường có chung một chữ Hán). Không ai biết mình có phải gián điệp không.
// Mỗi vòng: ai cũng gõ một gợi ý ngắn về từ của mình, rồi bỏ phiếu loại một người. Loại đúng gián điệp thì dân thắng;
// gián điệp trụ được tới khi chỉ còn 2 người thì gián điệp thắng.
// Nạp sau rooms.js.
(() => {
  if (typeof Rooms === "undefined") return;
  const E = Rooms.Engines;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icn = (n, c) => (window.AppKit && AppKit.ic ? AppKit.ic(n, c) : "");
  const shortVi = (s) => String(s || "").split(/[;,(（]/)[0].trim().slice(0, 34);
  const REVEAL_MS = 6000;

  function css() {
    if (document.getElementById("sp-css")) return;
    const st = document.createElement("style"); st.id = "sp-css";
    st.textContent = `
.spword{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:16px;background:linear-gradient(135deg,#fff7e0,#ffe6ef);border:1px dashed #f0a7b8}
.spword b{font-size:2.3rem;font-family:"Noto Sans SC","PingFang SC",sans-serif;line-height:1}
.spword small{display:block;color:#666}
.spword .tag{margin-left:auto;font-size:.75rem;color:#a14;text-align:right;max-width:140px}
.spphase{display:flex;justify-content:space-between;align-items:center;font-weight:700;margin:10px 0 6px}
.spinbox{display:flex;gap:8px}
.spinbox input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#ddd);font-size:1rem;background:var(--card,#fff);color:var(--fg,#222)}
.spclues{display:grid;gap:6px;margin-top:8px}
.spc{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#eee)}
.spc .av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#fff;background:var(--tc,#8b5cf6)}
.spc .tx{font-size:1rem}
.spc .tx small{display:block;color:var(--muted,#888);font-size:.75rem}
.spc.out{opacity:.45;text-decoration:line-through}
.spc.me{box-shadow:inset 0 0 0 2px #f59e0b}
.spc button{padding:6px 12px;border-radius:999px}
.spc button.on{background:#e0483a;color:#fff;border-color:#e0483a}
.spc .vn{font-weight:800;color:#e0483a;min-width:20px;text-align:right}
.sphist{margin-top:10px;font-size:.82rem;color:var(--muted,#777)}
.sphist div{margin:2px 0}
.spreveal{text-align:center;padding:14px}
.spreveal big{display:block;font-size:1.5rem;font-weight:900;margin:6px 0}
.spreveal .spyes{color:#2f9e57}.spreveal .spno{color:#e0483a}
.spfin{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.spfin div{padding:8px 14px;border-radius:12px;background:#fff;border:1px solid #eee;text-align:center;font-size:.85rem;font-weight:500;line-height:1.35}
.spfin small{display:block;font-size:.8rem;font-weight:500;color:#666}
.spfin b{font-size:1.8rem;font-family:"Noto Sans SC",sans-serif;display:block;font-weight:700}
`;
    document.head.appendChild(st);
  }

  // Cặp từ gần nhau: 2 chữ, có chung một chữ Hán, cùng loại từ nếu được
  function makePair(level) {
    let all = [];
    try { all = ExamData.gather(level).cur.filter((w) => w.p && (w.sv || w.v) && /^[一-鿿]{2}$/.test(w.z)); } catch (e) {}
    const byCh = {}; all.forEach((w) => [...w.z].forEach((ch) => { (byCh[ch] = byCh[ch] || []).push(w); }));
    const pos = (w) => String(w.t || "").split(/[ /]/)[0];
    const cands = [];
    const WEAK = new Set([..."子儿们么头的了个上下里边面"]);
    for (const ch in byCh) { if (WEAK.has(ch)) continue; const L = byCh[ch]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].z !== L[j].z && shortVi(L[i].sv || L[i].v) !== shortVi(L[j].sv || L[j].v)) cands.push([L[i], L[j], pos(L[i]) && pos(L[i]) === pos(L[j]) ? 2 : 1]); }
    let pool = cands.filter((x) => x[2] === 2); if (pool.length < 5) pool = cands;
    let pair = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (!pair) { const ws = Rooms.pickWords(level, 2); if (ws.length < 2) return null; return ws.map((w) => ({ z: w.z, p: w.p, v: w.v })); }
    if (Math.random() < 0.5) pair = [pair[1], pair[0]];
    return pair.slice(0, 2).map((w) => ({ z: w.z, p: w.p, v: shortVi(w.sv || w.v) }));
  }

  const alive = (c) => c.players.filter((p) => c.state.alive.includes(p.user_id));
  const wordFor = (S, uid) => (uid === S.spy ? S.pair[1] : S.pair[0]);
  const clueOf = (p, r) => (((p.data || {}).cl || {})[r]);
  const voteOf = (p, r) => (((p.data || {}).vt || {})[r]);
  const phaseKey = (S) => S.r + ":" + S.ph;
  const COLORS = ["#e8452c", "#f2b81c", "#3fb85a", "#22b8c8", "#3b82d6", "#8b5cf6", "#ec4899", "#8a5a3c"];
  const colOf = (c, uid) => COLORS[Math.max(0, c.players.findIndex((p) => p.user_id === uid)) % COLORS.length];

  function tally(S, players) {
    const al = players.filter((p) => S.alive.includes(p.user_id)), cnt = {};
    al.forEach((p) => { const v = voteOf(p, S.r); if (v && S.alive.includes(v) && v !== p.user_id) cnt[v] = (cnt[v] || 0) + 1; });
    const max = Math.max(0, ...Object.values(cnt)), top = Object.keys(cnt).filter((u) => cnt[u] === max);
    return { cnt, out: max > 0 && top.length === 1 ? top[0] : null };
  }
  function advance(s, players, cfg) {
    if (s.ph === "clue") { s.ph = "vote"; return s; }
    if (s.ph === "vote") {
      const t = tally(s, players), nick = (u) => (players.find((p) => p.user_id === u) || {}).nick || "?";
      s.last = { r: s.r, out: t.out, n: t.out ? nick(t.out) : "", spy: t.out === s.spy, cnt: t.cnt };
      if (t.out) s.alive = s.alive.filter((u) => u !== t.out);
      s.hist = [...(s.hist || []), s.last]; s.ph = "reveal"; return s;
    }
    if (s.ph === "reveal") {
      if (s.last && s.last.spy) { s.win = "dan"; return { state: s, status: "finished" }; }
      if (s.alive.length <= 2 || s.r >= s.maxR) { s.win = "spy"; return { state: s, status: "finished" }; }
      s.r++; s.ph = "clue"; s.last = null; return s;
    }
    return null;
  }
  const phaseMs = (S, cfg) => (S.ph === "clue" ? cfg.secs * 1000 : S.ph === "vote" ? 30000 : REVEAL_MS);
  function badClue(t, word, cfg) {
    t = String(t || "").trim();
    if (!t) return "Hãy gõ một gợi ý.";
    if (t.length > 24) return "Gợi ý ngắn thôi (tối đa 24 ký tự).";
    if (t.includes(word.z)) return "Không được nói thẳng từ của mình.";
    if (cfg.lang === "zh" && (!/[一-鿿]/.test(t) || /[a-zA-ZÀ-ỹ]/.test(t))) return "Phòng này chỉ cho gợi ý bằng chữ Hán.";
    return null;
  }

  E.spy = {
    id: "spy", name: "Ai là gián điệp", win: "谍", min: 3, max: 8, solo: false,
    desc: "Ai cũng nhận một từ, riêng gián điệp nhận từ gần giống mà không biết mình là gián điệp. Mỗi vòng gõ một gợi ý về từ của mình rồi bỏ phiếu loại người khả nghi. Bắt được gián điệp thì dân thắng. Hợp nhất khi rủ đủ bạn thật (3 đến 8 người).",
    fields: [
      { k: "secs", label: "Thời gian gõ gợi ý", opts: [[45, "45 giây"], [30, "30 giây"], [60, "60 giây"]] },
      { k: "lang", label: "Gợi ý bằng", opts: [["any", "Tiếng Việt hoặc tiếng Trung"], ["zh", "Chỉ tiếng Trung (khó)"]] },
    ],
    defaults: { secs: 45, lang: "any" },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.secs}s gợi ý · ${c.cfg.lang === "zh" ? "chỉ tiếng Trung" : "Việt hoặc Trung"}`,
    canStart: (c) => (c.players.length < 3 ? "Cần ít nhất 3 người." : null),
    readyText: () => "sẵn sàng",
    init(c) {
      const pair = makePair(c.cfg.level) || [{ z: "电脑", p: "diànnǎo", v: "máy tính" }, { z: "电视", p: "diànshì", v: "tivi" }];
      const ids = c.players.map((p) => p.user_id), spy = ids[Math.floor(Math.random() * ids.length)];
      return { pair, spy, ph: "clue", r: 1, alive: ids, maxR: Math.max(1, ids.length - 2), hist: [], last: null, win: null };
    },
    timeLeft(c) { const S = c.state; return Math.max(0, phaseMs(S, c.cfg) / 1000 - c.since("sp", phaseKey(S)) / 1000); },
    tick(c) {
      const S = c.state, key = phaseKey(S), al = alive(c);
      const all = S.ph === "clue" ? al.every((p) => clueOf(p, S.r) != null) : S.ph === "vote" ? al.every((p) => voteOf(p, S.r)) : false;
      const due = c.overdue("sp", key, phaseMs(S, c.cfg) + 600);
      if ((c.isDriver && all && c.since("sp", key) > 800) || due) c.act((s, players) => (phaseKey(s) !== key ? null : advance(s, players, c.cfg)));
    },
    tickUI(c, el) { const S = c.state, bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = Math.max(0, 100 - (c.since("sp", phaseKey(S)) / phaseMs(S, c.cfg)) * 100) + "%"; },
    view(c) {
      css();
      const S = c.state, my = wordFor(S, c.me), inGame = S.alive.includes(c.me), al = alive(c), isPlayer = !!c.byId(c.me);
      const word = isPlayer ? `<div class="spword"><div><b>${esc(my.z)}</b></div><div><small>${esc(my.p)}</small><small>${esc(my.v)}</small></div><span class="tag">Từ của bạn. Có thể bạn là gián điệp mà không biết!</span></div>` : "";
      const hist = (S.hist || []).length ? `<div class="sphist">${S.hist.map((h) => `<div>Vòng ${h.r}: ${h.out ? `loại <b>${esc(h.n)}</b> (${h.spy ? "là gián điệp" : "không phải gián điệp"})` : "phiếu hòa, không ai bị loại"}</div>`).join("")}</div>` : "";
      const prevClues = (u) => { const p = c.byId(u); const out = []; for (let r = 1; r < S.r; r++) { const t = p && clueOf(p, r); if (t) out.push(t); } return out.length ? `<small>Trước: ${out.map(esc).join(" · ")}</small>` : ""; };
      let body = "";
      if (S.ph === "clue") {
        const mine = c.mine && clueOf(c.mine, S.r), done = al.filter((p) => clueOf(p, S.r) != null).length;
        body = `<div class="spphase"><span>Vòng ${S.r} · Gõ gợi ý</span><small>${done}/${al.length} người đã gửi</small></div><div class="tbar"><i id="rq-bar"></i></div>
          ${inGame ? (mine != null ? `<p class="note">Bạn đã gửi: <b>${esc(mine)}</b>. Chờ mọi người…</p>` : `<div class="spinbox"><input id="sp-in" maxlength="24" placeholder="Gợi ý ngắn về từ của bạn, ví dụ: 每天用" autocomplete="off"><button class="primary" data-act="sp-send">Gửi</button></div><p class="note" id="sp-msg">Đừng tả lộ quá kẻo gián điệp đoán ra, cũng đừng mơ hồ quá kẻo bị nghi.</p>`) : `<p class="note">Bạn đã bị loại, đang xem trận.</p>`}
          <div class="spclues">${c.players.filter((p) => S.alive.includes(p.user_id)).map((p) => `<div class="spc ${p.user_id === c.me ? "me" : ""}" style="--tc:${colOf(c, p.user_id)}"><span class="av">${esc((p.nick || "?").slice(0, 1).toUpperCase())}</span><span class="tx">${esc(p.nick)} ${clueOf(p, S.r) != null ? "· đã gửi" : "· đang nghĩ…"}${prevClues(p.user_id)}</span><span></span></div>`).join("")}</div>`;
      } else if (S.ph === "vote") {
        const myV = c.mine && voteOf(c.mine, S.r), done = al.filter((p) => voteOf(p, S.r)).length;
        body = `<div class="spphase"><span>Vòng ${S.r} · Bỏ phiếu: ai là gián điệp?</span><small>${done}/${al.length} đã bầu</small></div><div class="tbar"><i id="rq-bar"></i></div>
          <div class="spclues">${c.players.map((p) => { const out = !S.alive.includes(p.user_id), t = clueOf(p, S.r); return `<div class="spc ${out ? "out" : ""} ${p.user_id === c.me ? "me" : ""}" style="--tc:${colOf(c, p.user_id)}"><span class="av">${esc((p.nick || "?").slice(0, 1).toUpperCase())}</span><span class="tx">${out ? esc(p.nick) : `<b>${t ? esc(t) : "(không gợi ý)"}</b><small>${esc(p.nick)}${p.user_id === c.me ? " (bạn)" : ""}</small>`}${out ? "" : prevClues(p.user_id)}</span>${!out && inGame && p.user_id !== c.me ? `<button data-act="sp-vote" data-v="${esc(p.user_id)}" class="${myV === p.user_id ? "on" : ""}">${myV === p.user_id ? "Đã bầu" : "Bầu"}</button>` : "<span></span>"}</div>`; }).join("")}</div>
          ${inGame ? `<p class="note">${myV ? "Có thể đổi phiếu trước khi hết giờ." : "Chọn người bạn nghi là gián điệp."}</p>` : ""}`;
      } else {
        const L = S.last || {};
        body = `<div class="rmcard spreveal"><small>Kết quả vòng ${L.r}</small>${L.out ? `<big>${esc(L.n)} bị loại</big><div class="${L.spy ? "spyes" : "spno"}"><b>${L.spy ? "Đúng là gián điệp!" : "Không phải gián điệp…"}</b></div>` : `<big>Phiếu hòa</big><div>Không ai bị loại vòng này.</div>`}
          <p class="note">${Object.entries(L.cnt || {}).map(([u, n]) => esc((c.byId(u) || {}).nick || "?") + ": " + n + " phiếu").join(" · ")}</p></div>`;
      }
      return `<div class="rmcard">${word}${body}${hist}</div>`;
    },
    bind(c, el) {
      const S = c.state, inp = el.querySelector("#sp-in"), msg = el.querySelector("#sp-msg");
      if (inp) {
        inp.value = c.ui.spDraft || "";
        inp.oninput = () => { c.ui.spDraft = inp.value; };
        inp.onfocus = () => { c.ui.spFocus = true; }; inp.onblur = () => { c.ui.spFocus = false; };
        if (c.ui.spFocus) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
        const send = () => {
          const t = inp.value.trim(), bad = badClue(t, wordFor(S, c.me), c.cfg);
          if (bad) { if (msg) { msg.className = "fbk low"; msg.textContent = bad; } return; }
          const d = c.data || {}; c.ui.spDraft = ""; c.ui.spFocus = false;
          c.setData({ ...d, cl: { ...(d.cl || {}), [S.r]: t } });
        };
        inp.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(); } };
        const b = el.querySelector("[data-act='sp-send']"); if (b) b.onclick = (e) => { e.stopPropagation(); send(); };
      }
      el.querySelectorAll("[data-act='sp-vote']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); const d = c.data || {}; c.setData({ ...d, vt: { ...(d.vt || {}), [S.r]: b.dataset.v } });
      }; });
    },
    standings(c) {
      const S = c.state, fin = c.room.status === "finished";
      const res = c.players.map((p) => {
        const spy = p.user_id === S.spy, won = fin && ((S.win === "spy") === spy), out = !S.alive.includes(p.user_id);
        return { uid: p.user_id, nick: p.nick, spy, won, raw: won ? 30 : 10, score: fin ? (won ? "Thắng" : "Thua") : out ? "bị loại" : "còn trong", note: fin ? (spy ? "Gián điệp · " + S.pair[1].z : "Dân · " + S.pair[0].z) : "" };
      });
      if (fin) res.sort((a, b) => (b.won ? 1 : 0) - (a.won ? 1 : 0) || (b.spy ? 1 : 0) - (a.spy ? 1 : 0));
      return res;
    },
    headline(c) {
      const S = c.state, spy = (c.byId(S.spy) || {}).nick || "?", [A, B] = S.pair;
      return `${S.win === "spy" ? "Gián điệp thắng!" : "Dân thắng!"} Gián điệp là ${esc(spy)}<div class="spfin"><div><small>Từ của dân</small><b>${esc(A.z)}</b><small>${esc(A.p)} · ${esc(A.v)}</small></div><div><small>Từ của gián điệp</small><b>${esc(B.z)}</b><small>${esc(B.p)} · ${esc(B.v)}</small></div></div>`;
    },
    bot(c) {
      const uid = c.me, p = c.byId(uid), S = c.state; if (!p || c.room.status !== "playing" || !S.alive.includes(uid)) return;
      const d = p.data || {}, key = phaseKey(S);
      if (c.since("spb" + uid, key) < 2500 + (uid.charCodeAt(3) % 4) * 1200 + Math.random() * 3000) return;
      if (S.ph === "clue" && clueOf(p, S.r) == null) {
        const w = wordFor(S, uid), parts = w.v.split(/\s+/).filter(Boolean), pick = [...w.z][S.r % 2] + "…";
        const t = S.r === 1 && parts.length ? parts[Math.floor(Math.random() * parts.length)] : Math.random() < 0.5 ? pick : (parts[0] || pick);
        c.setData({ ...d, cl: { ...(d.cl || {}), [S.r]: t } });
      } else if (S.ph === "vote" && !voteOf(p, S.r)) {
        const opts = S.alive.filter((u) => u !== uid), v = uid !== S.spy && S.alive.includes(S.spy) && Math.random() < 0.35 ? S.spy : opts[Math.floor(Math.random() * opts.length)];
        if (v) c.setData({ ...d, vt: { ...(d.vt || {}), [S.r]: v } });
      }
    },
  };
})();
