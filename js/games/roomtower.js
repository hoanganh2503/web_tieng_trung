// Leo tháp 10 tầng trong Phòng chơi (1 đến 20 người, có chơi thử với máy). Đăng ký thêm một engine vào Rooms.Engines.
// Mỗi người tự leo cùng một tháp 10 câu khó dần. Tầng 3 và tầng 6 là tầng an toàn. Trả lời sai thì rơi về tầng an toàn gần nhất và dừng.
// Có thể dừng lại để giữ điểm tầng hiện tại. Ba quyền trợ giúp, mỗi quyền dùng một lần: 50:50, Gợi ý phiên âm, Hỏi khán giả.
// Nạp sau rooms.js.
(() => {
  if (typeof Rooms === "undefined") return;
  const E = Rooms.Engines;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icn = (n, c) => (window.AppKit && AppKit.ic ? AppKit.ic(n, c) : "");
  const PTS = [0, 10, 20, 40, 60, 90, 130, 180, 250, 350, 500];   // điểm khi đứng ở tầng n
  const SAFE = [3, 6];
  const MODES = ["zh2vi", "zh2vi", "pinyin", "vi2zh", "zh2vi", "listen", "vi2zh", "pinyin", "listen", "vi2zh"];
  const safeOf = (f) => SAFE.filter((s) => s <= f).pop() || 0;

  function css() {
    if (document.getElementById("tw-css")) return;
    const st = document.createElement("style"); st.id = "tw-css";
    st.textContent = `
.twgrid{display:grid;grid-template-columns:150px 1fr;gap:12px;align-items:start}
.twtower{display:flex;flex-direction:column-reverse;gap:4px;padding:8px;border-radius:16px;background:linear-gradient(180deg,#2b2350,#4a3f8a);color:#fff}
.twf{position:relative;display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:9px;background:rgba(255,255,255,.08);font-size:.78rem;min-height:28px}
.twf b{width:18px;text-align:right;opacity:.8}
.twf .pt{margin-left:auto;font-weight:800;color:#ffd166;font-variant-numeric:tabular-nums}
.twf.safe{background:rgba(52,211,153,.22);box-shadow:inset 0 0 0 1px rgba(52,211,153,.6)}
.twf.cur{background:#ffd166;color:#2b2350}
.twf.cur .pt{color:#2b2350}
.twf.past{opacity:.55}
.twf .dots{display:flex;gap:2px;position:absolute;left:-6px;top:-5px}
.twf .dots i{width:16px;height:16px;border-radius:50%;background:#fff;color:#2b2350;font-size:.6rem;font-style:normal;font-weight:800;display:grid;place-items:center;border:2px solid var(--tc,#e8452c)}
.twlls{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.twll{border-radius:999px;padding:6px 12px;font-weight:700}
.twll[disabled]{opacity:.4;text-decoration:line-through}
.twaud{display:grid;gap:4px;margin:6px 0}
.twaud div{display:grid;grid-template-columns:22px 1fr 42px;gap:6px;align-items:center;font-size:.8rem}
.twaud span.b{height:10px;border-radius:5px;background:#e5e7eb;overflow:hidden}
.twaud span.b i{display:block;height:100%;background:#8b5cf6}
.opt.twcut{display:none}
.twend{text-align:center;padding:10px}
.twend big{display:block;font-size:2.6rem;font-weight:900;color:#f59e0b}
.twstop{margin-left:auto}
@media (max-width:560px){.twgrid{grid-template-columns:1fr}.twtower{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;padding:6px}.twf{flex-direction:column;min-width:0;padding:4px 1px;gap:0}.twf b{width:auto}.twf .pt{margin:0;font-size:.7rem}.twf .dots{left:2px;top:-8px}}
`;
    document.head.appendChild(st);
  }

  const me = (c) => c.data || {};
  const qOf = (c, f) => c.state.qs[f];
  function finishIfAll(c) {
    const f = c.ctl.c(); if (!f || f.room.status !== "playing") return;
    if (f.players.length && f.players.every((p) => (p.data || {}).done)) c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" }));
  }
  async function save(c, nd) {
    const cc = c.ctl.c(); await c.setData({ ...((cc && cc.data) || {}), ...nd });
    if (nd.done) finishIfAll(c);
  }

  E.tower = {
    id: "tower", name: "Leo tháp 10 tầng", win: "塔", min: 1, max: 20, solo: true,
    desc: "Leo 10 tầng, mỗi tầng một câu khó dần. Tầng 3 và 6 là tầng an toàn. Sai thì rơi về tầng an toàn, nên có thể dừng lại giữ điểm. Có 3 quyền trợ giúp: 50:50, gợi ý phiên âm, hỏi khán giả.",
    fields: [
      { k: "secs", label: "Mỗi câu tối đa", opts: [[20, "20 giây"], [15, "15 giây"], [30, "30 giây"]] },
      { k: "hard", label: "Tầng 8 đến 10", opts: [[true, "Lấy từ cấp HSK cao hơn"], [false, "Cùng cấp đã chọn"]] },
    ],
    defaults: { secs: 20, hard: true },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `10 tầng · ${c.cfg.secs}s/câu · 3 quyền trợ giúp`,
    canStart: () => null,
    readyText: () => "sẵn sàng",
    init(c) {
      const L = c.cfg.level || 1, hi = c.cfg.hard ? Math.min(6, L + 1) : L;
      const low = Rooms.makeQs(L, 7, "zh2vi"), high = Rooms.makeQs(hi, 3, "zh2vi");
      const re = (q, m, lvl) => { const r = Rooms.makeQs(lvl, 1, m)[0]; return r || q; };
      const qs = MODES.map((m, i) => re(i < 7 ? low[i] : high[i - 7], m, i < 7 ? L : hi));
      return { qs, seed: Date.now() % 1e9 };
    },
    timeLeft(c) {
      const d = me(c), f = d.f || 0; if (d.done || c.ui.twres) return null;
      return Math.max(0, c.cfg.secs - c.since("twq", c.state.seed + ":" + f) / 1000);
    },
    tick(c) {
      const S = c.state, d = me(c), f = d.f || 0;
      if (c.overdue("twend", S.seed, (c.cfg.secs * 10 + 60) * 1000)) { c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" })); return; }
      if (c.isDriver && c.players.length && c.players.every((p) => (p.data || {}).done)) { c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" })); return; }
      if (!c.mine || d.done || c.ui.twres) return;
      if (c.ctl.twSpoke !== S.seed + ":" + f) { c.ctl.twSpoke = S.seed + ":" + f; const q = qOf(c, f); if (q && q.m === "listen") try { Core.speak(q.z); } catch (e) {} }
      if (c.since("twq", S.seed + ":" + f) >= c.cfg.secs * 1000 + 300) answer(c, -1);
    },
    tickUI(c, el) {
      const d = me(c), bar = el.querySelector("#rq-bar"); if (!bar || d.done) return;
      bar.style.width = Math.max(0, 100 - (c.since("twq", c.state.seed + ":" + (d.f || 0)) / (c.cfg.secs * 1000)) * 100) + "%";
    },
    view(c) {
      css();
      const S = c.state, d = me(c), f = d.f || 0, ll = d.ll || {}, res = c.ui.twres;
      const dots = {}; c.players.forEach((p, i) => { const pd = p.data || {}, at = pd.done ? pd.end || 0 : pd.f || 0; (dots[at] = dots[at] || []).push(p); });
      const tower = `<div class="twtower">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<div class="twf ${SAFE.includes(n) ? "safe" : ""} ${!d.done && n === f + 1 ? "cur" : ""} ${n <= f ? "past" : ""}"><span class="dots">${(dots[n] || []).slice(0, 4).map((p) => `<i title="${esc(p.nick)}">${esc((p.nick || "?").slice(0, 1).toUpperCase())}</i>`).join("")}</span><b>${n}</b><span class="pt">${PTS[n]}</span></div>`).join("")}</div>`;
      let main;
      if (d.done) {
        main = `<div class="rmcard twend"><big>${d.sc || 0}</big><b>${d.out === "top" ? "Bạn lên tới đỉnh tháp!" : d.out === "stop" ? `Bạn dừng ở tầng ${d.end}` : `Bạn rơi về tầng ${d.end}`}</b><p class="note">Chờ mọi người leo xong…</p></div>`;
      } else {
        const q = qOf(c, res ? res.f : f), cut = (d.cut && d.cut[0] === f ? d.cut[1] : []), aud = d.aud && d.aud[0] === f ? d.aud[1] : null, hintOn = d.hp === f;
        const prompt = q.m === "pinyin" ? `<div class="bgbig"><b>${esc(q.z)}</b><small>${esc(q.v)}</small></div><p class="note">Chọn phiên âm đúng</p>`
          : q.m === "zh2vi" ? `<div class="bgbig"><b>${esc(q.z)}</b><small>${hintOn ? esc(q.p) : "&nbsp;"}</small></div><p class="note">Chọn nghĩa đúng</p>`
          : q.m === "vi2zh" ? `<div class="bgbig vi"><b>${esc(q.v)}</b><small>${hintOn ? "Phiên âm: " + esc(q.p) : "Chọn chữ Hán đúng"}</small></div>`
          : `<div class="bgbig listen">${icn("volume-2")}</div><p class="note">Nghe và chọn nghĩa đúng ${hintOn ? "· <b>" + esc(q.p) + "</b>" : ""}</p><div class="row" style="justify-content:center"><button data-act="tw-say">${icn("volume-2")} Nghe lại</button></div>`;
        const opts = q.o.map((o, i) => { let cls = cut.includes(i) ? "twcut" : ""; if (res) cls += i === q.a ? " right" : i === res.i ? " wrong" : ""; const sub = ""; return `<button class="opt ${q.m === "vi2zh" ? "zh long" : ""} ${cls}" data-act="tw-pick" data-v="${i}" ${res ? "disabled" : ""}>${esc(o)}</button>`; }).join("");
        main = `<div class="rmcard"><div class="rqhead" style="flex-wrap:wrap;gap:4px 10px"><b>Tầng ${f + 1}/10 · ${PTS[f + 1]} điểm</b><span>Đang giữ ${PTS[f]} · an toàn ${PTS[safeOf(f)]}</span></div>
            <div class="tbar"><i id="rq-bar"></i></div>
            <div class="twlls"><button class="twll" data-act="tw-ll" data-v="h" ${ll.h || res ? "disabled" : ""}>50:50</button><button class="twll" data-act="tw-ll" data-v="p" ${ll.p || res || q.m === "pinyin" ? "disabled" : ""}>${icn("languages")} Gợi ý phiên âm</button><button class="twll" data-act="tw-ll" data-v="a" ${ll.a || res ? "disabled" : ""}>${icn("users")} Hỏi khán giả</button>
              <button class="twstop" data-act="tw-stop" ${f === 0 || res ? "disabled" : ""}>Dừng, giữ ${PTS[f]} điểm</button></div>
            ${aud ? `<div class="twaud">${aud.map((v, i) => `<div><b>${String.fromCharCode(65 + i)}</b><span class="b"><i style="width:${v}%"></i></span><small>${v}%</small></div>`).join("")}</div>` : ""}</div>
          <div class="rmcard bgcall">${prompt}</div><div class="opts one rqopts">${opts}</div>
          ${res ? `<p class="note rqout">${res.ok ? "Chính xác! Lên tầng tiếp…" : res.i < 0 ? "Hết giờ!" : "Sai rồi…"} <b>${esc(q.z)}</b> ${esc(q.p)} · ${esc(q.v)}</p>` : ""}`;
      }
      return `<div class="twgrid">${tower}<div>${main}</div></div>`;
    },
    bind(c, el) {
      const S = c.state, d = me(c), f = d.f || 0; if (d.done) return;
      const q = qOf(c, f);
      el.querySelectorAll("[data-act='tw-pick']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (b.disabled) return; answer(c, +b.dataset.v); }; });
      el.querySelectorAll("[data-act='tw-say']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); try { Core.speak(q.z); } catch (er) {} }; });
      el.querySelectorAll("[data-act='tw-stop']").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (b.disabled) return; save(c, { done: true, out: "stop", end: f, sc: PTS[f] }); }; });
      el.querySelectorAll("[data-act='tw-ll']").forEach((b) => { b.onclick = (e) => {
        e.stopPropagation(); if (b.disabled) return; const k = b.dataset.v, ll = { ...(d.ll || {}), [k]: 1 };
        if (k === "h") { const wrong = [0, 1, 2, 3].filter((i) => i !== q.a); const cut = Core.shuffle(wrong).slice(0, 2); save(c, { ll, cut: [f, cut] }); }
        else if (k === "p") save(c, { ll, hp: f });
        else {
          const cut = d.cut && d.cut[0] === f ? d.cut[1] : [], left = [0, 1, 2, 3].filter((i) => !cut.includes(i));
          const right = 40 + Math.floor(Math.random() * 35) - f * 2, vals = [0, 0, 0, 0]; vals[q.a] = right; let rest = 100 - right;
          const others = left.filter((i) => i !== q.a); others.forEach((i, j) => { const v = j === others.length - 1 ? rest : Math.floor(Math.random() * rest); vals[i] = v; rest -= v; });
          if (!others.length) vals[q.a] = 100;
          save(c, { ll, aud: [f, vals] });
        }
      }; });
    },
    standings(c) {
      const res = c.players.map((p) => { const d = p.data || {}; const sc = d.done ? d.sc || 0 : PTS[d.f || 0]; return { uid: p.user_id, nick: p.nick, sc, fl: d.done ? d.end || 0 : d.f || 0, out: d.out, raw: (d.f || 0) * 10 }; });
      res.sort((a, b) => b.sc - a.sc || b.fl - a.fl);
      return res.map((r) => ({ ...r, score: r.sc, note: r.out === "top" ? "Lên đỉnh tháp" : r.out === "stop" ? `Dừng ở tầng ${r.fl}` : r.out === "fall" ? `Rơi về tầng ${r.fl}` : `Đang ở tầng ${r.fl}` }));
    },
    headline(c, res) { return res[0] ? (res[0].out === "top" ? `${esc(res[0].nick)} chinh phục đỉnh tháp!` : `${esc(res[0].nick)} leo cao nhất!`) : "Kết thúc"; },
    bot(c) {
      const uid = c.me, p = c.byId(uid); if (!p || c.room.status !== "playing") return;
      const d = p.data || {}; if (d.done) return; const f = d.f || 0, key = "twb" + uid + ":" + f;
      if (c.since(key, 1) < 2200 + (uid.charCodeAt(3) % 4) * 600 + Math.random() * 2200) return;
      if (f >= 4 && Math.random() < 0.12) { c.setData({ ...d, done: true, out: "stop", end: f, sc: PTS[f] }); return; }
      const ok = Math.random() < 0.88 - f * 0.05;
      if (ok) { const nf = f + 1; c.setData(nf >= 10 ? { ...d, f: nf, done: true, out: "top", end: 10, sc: PTS[10] } : { ...d, f: nf }); }
      else { const s = safeOf(f); c.setData({ ...d, done: true, out: "fall", end: s, sc: PTS[s] }); }
    },
  };

  function answer(c, i) {
    const d = me(c), f = d.f || 0; if (d.done || c.ui.twres) return;
    const q = qOf(c, f), ok = i === q.a;
    try { Core.sfx(ok); } catch (e) {}
    c.ui.twres = { f, i, ok }; c.ctl.render();
    setTimeout(() => {
      c.ui.twres = null;
      if (ok) { const nf = f + 1; save(c, nf >= 10 ? { f: nf, done: true, out: "top", end: 10, sc: PTS[10] } : { f: nf }); }
      else { const s = safeOf(f); save(c, { done: true, out: "fall", end: s, sc: PTS[s] }); }
    }, ok ? 1100 : 2200);
  }
})();
