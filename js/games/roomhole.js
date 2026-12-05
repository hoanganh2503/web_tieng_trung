// Vượt Hố trong Phòng chơi (2 đến 8 người, có chơi thử với máy). Đăng ký thêm một engine vào Rooms.Engines.
// Trạng thái ván là một khối JSON dùng chung nên mỗi vòng ai cũng chạm vào ô mình muốn đứng lên (đổi ô thoải mái trong thời gian giới hạn).
// Hết giờ, ô sai mở hố, ai đang đứng trên ô sai thì rơi, ai đứng ô đúng được 1 điểm (người chọn ô đúng sớm nhất thêm 1 điểm).
// Nạp sau rooms.js và hole.js.
(() => {
  const E = Rooms.Engines, esc = G4.esc;
  const COLS = ["#7a4a8a", "#e2682f", "#c0392b", "#3fa58a", "#2f6fb5", "#b0892a", "#d0568f", "#4a4a4a"];
  const W = 640, H = 330, TW = 140, TY = 40, TH = 150;
  const tileX = (k, n) => { const gap = (W - 36 - n * TW) / (n + 1); return 18 + gap + k * (TW + gap); };
  const advance = (s) => { s.qi += 1; s.ph = "play"; s.sel = {}; return s.qi >= s.qs.length ? { state: s, status: "finished" } : s; };
  E.hole = {
    id: "hole", name: "Vượt hố đáp án", win: "坑", min: 2, max: 8, solo: false,
    desc: "Cả phòng cùng đọc một câu và có thời gian để chọn ô đáp án. Hết giờ, ô sai mở hố và ai đứng trên đó rơi xuống. Đứng ô đúng thì được điểm. Tối đa 8 người.",
    fields: [
      { k: "rounds", label: "Số vòng", opts: [[8, "8 vòng"], [6, "6 vòng"], [12, "12 vòng"]] },
      { k: "secs", label: "Mỗi vòng chọn trong", opts: [[10, "10 giây"], [8, "8 giây"], [14, "14 giây"]] },
    ],
    defaults: { rounds: 8, secs: 10 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.rounds} vòng · ${c.cfg.secs}s/vòng`,
    canStart: (c) => (c.players.length < 2 ? "Cần ít nhất 2 người." : null),
    readyText: () => "sẵn sàng",
    init(c) { return { qs: Rooms.makeQs(c.cfg.level, c.cfg.rounds, "vi2zh"), qi: 0, ph: "play", sel: {}, sc: {}, last: null }; },
    tick(c) {
      const S = c.state, st = S.qi * 2 + (S.ph === "rev" ? 1 : 0), ms = c.since("st", st), qi = S.qi, ph = S.ph;
      if (c.ctl.lastQ !== qi) { c.ctl.lastQ = qi; }
      const lim = (ph === "play" ? c.cfg.secs * 1000 : 3500) + (c.isDriver ? 0 : 2500);
      if (ms < lim) return;
      c.act((s) => {
        if (s.qi !== qi || s.ph !== ph) return null;
        if (ph === "rev") return advance(s);
        const q = s.qs[qi]; let best = null; const res = {};
        for (const uid of Object.keys(s.sel)) { const v = s.sel[uid]; if (v.k === q.a) { s.sc[uid] = (s.sc[uid] || 0) + 1; if (!best || v.at < best.at) best = { uid, at: v.at }; } }
        if (best) s.sc[best.uid] = (s.sc[best.uid] || 0) + 1;
        s.ph = "rev"; s.last = { z: q.z, best: best ? best.uid : null }; return s;
      });
    },
    tickUI(c, el) { const bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = (c.state.ph === "play" ? Math.max(0, 100 - (c.since("st", c.state.qi * 2) / (c.cfg.secs * 1000)) * 100) : 0) + "%"; },
    view(c) {
      const S = c.state, q = S.qs[S.qi]; if (!q) return `<div class="rmcard"><p class="note">Đang tổng kết…</p></div>`;
      const rev = S.ph === "rev", n = q.o.length, mineSel = S.sel[c.me], watching = !c.mine;
      const idx = {}; c.players.forEach((p, i) => { idx[p.user_id] = i; });
      let tl = "";
      q.o.forEach((z, k) => {
        const x = tileX(k, n), ok = k === q.a, open = rev && !ok, good = rev && ok, mine = !rev && mineSel && mineSel.k === k, cx = x + TW / 2;
        const fs = Math.min(27, 27 * (TW - 22) / Math.max(1, G4.wid(z, 27)));
        const base = open
          ? `<rect x="${x}" y="${TY}" width="${TW}" height="${TH}" rx="12" fill="#5a3a1a" stroke="#3a2412" stroke-width="3"/><ellipse cx="${cx}" cy="${TY + TH / 2 + 4}" rx="${TW / 2 - 14}" ry="${TH / 2 - 14}" fill="#1a0e08" stroke="#8a5a2c" stroke-width="4"/>`
          : `<rect x="${x}" y="${TY + 6}" width="${TW}" height="${TH}" rx="12" fill="rgba(0,0,0,.22)"/><rect x="${x}" y="${TY}" width="${TW}" height="${TH}" rx="12" fill="${good ? "#7fd18b" : "#f3dfb0"}" stroke="${good ? "#2f7d3b" : mine ? "#c0392b" : "#3a2412"}" stroke-width="${good || mine ? 5 : 3}"/><text x="${x + 14}" y="${TY + 22}" font-size="15" font-weight="800" fill="#7a4a1e">${k + 1}</text><text x="${cx}" y="${TY + 48}" text-anchor="middle" dominant-baseline="central" font-size="${fs.toFixed(1)}" font-weight="800" fill="#2a1410">${esc(z)}</text>`;
        const here = c.players.filter((p) => S.sel[p.user_id] && S.sel[p.user_id].k === k);
        const dots = here.map((p, j) => {
          const px = x + 22 + (j % 4) * 32, py = TY + TH - 26 - Math.floor(j / 4) * 32, col = COLS[idx[p.user_id] % 8], me = p.user_id === c.me;
          const fall = open;
          return `<g transform="translate(${px},${py + (fall ? 8 : 0)}) scale(${fall ? 0.6 : 1})" opacity="${fall ? 0.5 : 1}"><circle r="14" fill="${col}" stroke="${me ? "#fff" : "#3a2412"}" stroke-width="${me ? 3.4 : 2}"/><text y="1" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="800" fill="#fff">${esc(((me ? "B" : p.nick) || "?").slice(0, 1).toUpperCase())}</text></g>`;
        }).join("");
        tl += `<g data-act="hole-pick" data-v="${k}" style="cursor:pointer">${base}${good ? `<path d="M${cx - 16} ${TY + TH - 30}l9 9 21-22" fill="none" stroke="#2f7d3b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : ""}${dots}<rect x="${x}" y="${TY}" width="${TW}" height="${TH}" fill="transparent"/></g>`;
      });
      const noSel = c.players.filter((p) => !S.sel[p.user_id]).length;
      const info = rev ? (S.last && S.last.best ? `Đáp án: ${esc(S.last.z)}. Nhanh nhất: ${esc((c.byId(S.last.best) || {}).nick || "")}` : `Đáp án: ${esc(S.last ? S.last.z : "")}. Không ai đứng ô đúng.`) : (noSel ? `Còn ${noSel} người chưa chọn ô` : "Mọi người đã chọn, chờ hết giờ để mở hố");
      const legend = c.players.map((p, i) => `<span class="note" style="display:inline-flex;align-items:center;gap:3px;margin:0 6px 0 0"><i style="width:12px;height:12px;border-radius:50%;background:${COLS[i % 8]};display:inline-block"></i>${esc(p.user_id === c.me ? "Bạn" : p.nick)} ${S.sc[p.user_id] || 0}</span>`).join("");
      return `<div class="rmcard"><div class="rqhead"><b>Vòng ${S.qi + 1}/${S.qs.length}</b><span>${info}</span></div>
          <div class="dv-cap">Chọn chữ Hán có nghĩa là</div><div class="dv-q"><div class="bigvi">${esc(q.v)}</div></div></div>
        <div class="tbar"><i id="rq-bar"></i></div>
        <svg class="dv-svg ga-room fit" viewBox="0 0 ${W} ${H}" role="group" aria-label="Các ô đáp án"><rect width="${W}" height="${H}" fill="#8fcf5a"/><rect x="18" y="${TY - 24}" width="${W - 36}" height="${TH + 48}" rx="16" fill="#b78652" stroke="#3a2412" stroke-width="3"/>${tl}</svg>
        <div style="text-align:center;margin-top:6px">${legend}</div>
        ${watching ? `<p class="note">Bạn đang xem trận.</p>` : rev ? "" : `<p class="note">Chạm vào ô để đứng lên, được đổi ô cho tới khi hết giờ.</p>`}`;
    },
    bind(c, el) {
      const S = c.state, q = S.qs[S.qi]; if (!q || !c.mine || S.ph !== "play") return;
      el.querySelectorAll("[data-act='hole-pick']").forEach((g) => { g.onclick = (e) => {
        e.stopPropagation(); const k = +g.dataset.v, qi = S.qi, uid = c.me, cur = S.sel[uid]; if (cur && cur.k === k) return;
        Core.sfx(true);
        c.act((s) => { if (s.qi !== qi || s.ph !== "play") return null; s.sel[uid] = { k, at: Date.now() }; return s; });
      }; });
    },
    standings(c) {
      const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, n: (S.sc || {})[p.user_id] || 0 }));
      res.sort((a, b) => b.n - a.n);
      return res.map((r) => ({ ...r, raw: r.n * 10, score: r.n + " điểm", note: "Được " + r.n + " điểm" }));
    },
    headline(c) { const r = E.hole.standings(c); if (!r.length) return "Kết thúc"; return r[1] && r[1].n === r[0].n ? "Hòa nhau, cùng điểm cao nhất!" : `${esc(r[0].nick)} vượt hố giỏi nhất!`; },
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state, q = S.qs && S.qs[S.qi]; if (!q || S.ph !== "play" || S.sel[uid]) return;
      const qi = S.qi, since = c.since("st", qi * 2);
      if (since > 1200 + (uid.charCodeAt(3) % 5) * 900 + Math.random() * 2200) {
        const k = Math.random() < 0.72 ? q.a : Math.floor(Math.random() * q.o.length);
        c.act((s) => { if (s.qi !== qi || s.ph !== "play" || s.sel[uid]) return null; s.sel[uid] = { k, at: Date.now() }; return s; });
      }
    },
  };
})();
