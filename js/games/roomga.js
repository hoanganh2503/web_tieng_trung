// Bắt Gà trong Phòng chơi (2 đến 4 người, có chơi thử với máy). Đăng ký thêm một engine vào Rooms.Engines.
// Vì trạng thái ván là một khối JSON dùng chung nên sân là sân tĩnh: mỗi vòng cả phòng thấy cùng nghĩa tiếng Việt và cùng một bầy gà,
// ai chạm đúng con gà có chữ Hán tương ứng trước thì gà vào chuồng người đó (rm.cas giữ cho chỉ một người được điểm).
// Nạp sau rooms.js và ga.js.
(() => {
  const E = Rooms.Engines, esc = G4.esc;
  const spots = (n) => {   // vị trí gà trong sân tròn, cách nhau đủ xa
    const out = [];
    for (let k = 0; k < n; k++) {
      let best = null, bd = -1;
      for (let t = 0; t < 30; t++) {
        const [px, py] = GA.randIn(56, 0.95), x = px, y = py + 8;
        const d = out.length ? Math.min(...out.map((p) => Math.hypot(p[0] - x, p[1] - y))) : 999;
        if (d > bd) { bd = d; best = [Math.round(x), Math.round(y)]; }
        if (d >= 78) break;
      }
      out.push(best);
    }
    return out;
  };
  const advance = (s, qi, last, cfg) => {
    s.qi = qi + 1; s.last = last;
    return s.qi >= s.qs.length ? { state: s, status: "finished" } : s;
  };
  E.ga = {
    id: "ga", name: "Bắt gà từ vựng", win: "鸡", min: 2, max: 4, solo: false,
    desc: "Cả phòng cùng đọc nghĩa tiếng Việt, ai chạm đúng con gà đeo chữ Hán tương ứng trước thì gà vào chuồng người đó. Nhiều gà nhất thắng. Tối đa 4 người.",
    fields: [
      { k: "rounds", label: "Số vòng", opts: [[8, "8 vòng"], [6, "6 vòng"], [12, "12 vòng"]] },
      { k: "secs", label: "Mỗi vòng tối đa", opts: [[10, "10 giây"], [8, "8 giây"], [14, "14 giây"]] },
    ],
    defaults: { rounds: 8, secs: 10 },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.rounds} vòng · ${c.cfg.secs}s/vòng`,
    canStart: (c) => (c.players.length < 2 ? "Cần ít nhất 2 người." : null),
    readyText: () => "sẵn sàng",
    init(c) {
      const n = c.cfg.rounds, qs = Rooms.makeQs(c.cfg.level, n, "vi2zh"), extra = Rooms.pickWords(c.cfg.level, 40).map((w) => w.z);
      return {
        qs: qs.map((q) => {
          const labs = q.o.slice(), ans = q.o[q.a];
          for (const z of extra) { if (labs.length >= 6) break; if (!labs.includes(z)) labs.push(z); }
          const o = Core.shuffle(labs); return { z: q.z, p: q.p, v: q.v, o, a: o.indexOf(ans), pos: spots(o.length) };
        }),
        qi: 0, sc: {}, last: null,
      };
    },
    tick(c) {
      const S = c.state, qi = S.qi, ms = c.since("qi", qi);
      if (c.ctl.lastQ !== qi) { c.ctl.lastQ = qi; c.ui.lock = null; }
      if (ms >= c.cfg.secs * 1000 + (c.isDriver ? 0 : 2500)) c.act((s) => { if (s.qi !== qi) return null; return advance(s, qi, { skip: true, z: s.qs[qi].z }, c.cfg); });
    },
    tickUI(c, el) { const bar = el.querySelector("#rq-bar"); if (bar) bar.style.width = Math.max(0, 100 - (c.since("qi", c.state.qi) / (c.cfg.secs * 1000)) * 100) + "%"; },
    view(c) {
      const S = c.state, q = S.qs[S.qi]; if (!q) return `<div class="rmcard"><p class="note">Đang tổng kết…</p></div>`;
      const locked = c.ui.lock === S.qi, watching = !c.mine;
      const pens = c.players.slice(0, 4).map((p, i) => ({ col: GA.COLS[i], n: S.sc[p.user_id] || 0, name: p.user_id === c.me ? "Bạn" : p.nick }));
      const lastTxt = S.last ? (S.last.skip ? `Hết giờ, không ai bắt được: ${esc(S.last.z)}` : `${esc(S.last.n)} bắt được ${esc(S.last.z)}`) : "Chạm đúng con gà trước mọi người";
      const cks = q.o.map((z, i) => `<g class="ga-pk ${locked ? "dim" : ""}" data-act="ga-pick" data-v="${i}" transform="translate(${q.pos[i][0]},${q.pos[i][1]}) scale(1.2)" style="animation-delay:${(i * 0.17).toFixed(2)}s">${GA.chickenG(z)}<circle r="44" cy="-8" fill="transparent"/></g>`).join("");
      return `<div class="rmcard"><div class="rqhead"><b>Vòng ${S.qi + 1}/${S.qs.length}</b><span>${lastTxt}</span></div>
          <div class="dv-cap ga-cap">Bắt con gà có chữ Hán nghĩa là</div><div class="dv-q"><div class="bigvi">${esc(q.v)}</div></div></div>
        <div class="tbar"><i id="rq-bar"></i></div>
        <svg class="dv-svg ga-room fit" viewBox="0 0 ${GA.W} ${GA.H}" role="group" aria-label="Sân bắt gà">${GA.bgSvg()}<g>${GA.pensG(pens)}</g>${cks}</svg>
        ${watching ? `<p class="note">Bạn đang xem trận.</p>` : locked ? `<p class="note rqout">Bạn bắt nhầm, chờ vòng sau.</p>` : ""}`;
    },
    bind(c, el) {
      const S = c.state, q = S.qs[S.qi]; if (!q || !c.mine) return;
      el.querySelectorAll("[data-act='ga-pick']").forEach((g) => { g.onclick = (e) => {
        e.stopPropagation(); if (c.ui.lock === S.qi) return; const i = +g.dataset.v, qi = S.qi;
        if (i !== q.a) { Core.sfx(false); c.ui.lock = qi; c.ctl.render(); return; }
        Core.sfx(true); Core.speak(q.z); const uid = c.me, nick = (c.mine && c.mine.nick) || "";
        c.act((s) => { if (s.qi !== qi) return null; s.sc[uid] = (s.sc[uid] || 0) + 1; return advance(s, qi, { n: nick, z: q.z }, c.cfg); });
      }; });
    },
    standings(c) {
      const S = c.state, res = c.players.map((p) => ({ uid: p.user_id, nick: p.nick, n: (S.sc || {})[p.user_id] || 0 }));
      res.sort((a, b) => b.n - a.n);
      return res.map((r) => ({ ...r, raw: r.n * 10, score: r.n + " gà", note: "Bắt được " + r.n + " con" }));
    },
    headline(c) { const r = E.ga.standings(c); if (!r.length) return "Kết thúc"; return r[1] && r[1].n === r[0].n ? "Hòa nhau, cùng bắt nhiều gà nhất!" : `${esc(r[0].nick)} bắt được nhiều gà nhất!`; },
    bot(c) {
      const uid = c.me; if (c.room.status !== "playing") return; const S = c.state, q = S.qs && S.qs[S.qi]; if (!q) return;
      const since = c.since("qi", S.qi), qi = S.qi;
      if (since > 1900 + (uid.charCodeAt(3) % 4) * 800 + Math.random() * 1800 && Math.random() < 0.7 && Math.random() < 0.7) {
        const nick = c.byId(uid).nick;
        c.act((s) => { if (s.qi !== qi) return null; s.sc[uid] = (s.sc[uid] || 0) + 1; return advance(s, qi, { n: nick, z: q.z }, c.cfg); });
      }
    },
  };
})();
