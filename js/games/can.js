// Cân Đẩu Vân chạy đua (cat "all"): Ngộ Không chạy tự động trên 3 làn, chọn cổng đúng, né yêu quái và đá.
// Cần G4 (dao.js) nạp trước.
G4.css("g4can", `.cdv-btns{display:flex;gap:10px;margin:8px auto 0;max-width:420px}.cdv-btns button{flex:1;padding:8px 0;display:flex;justify-content:center}
.cdv-btns .ic{width:26px;height:26px}.cdv-btns .fl .ic{transform:scaleX(-1)}
.cdv-svg.hit{animation:cdvhit .35s ease-out}
@keyframes cdvhit{0%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(5px)}100%{transform:translateX(0)}}
@media (prefers-reduced-motion:reduce){.cdv-svg.hit{animation:none}}`);

Games.cantdau = {
  diff: true,
  diffNote: ["4 tim, chạy chậm, 10 đợt.", "3 tim, 12 đợt.", "2 tim, chạy nhanh dần, 14 đợt."],
  id: "cantdau", name: "Cân Đẩu Vân Chạy Đua", icon: "", cat: "all",
  desc: "Ngộ Không lướt trên mây qua 3 làn. Chọn làn có cổng đáp án đúng, né yêu quái và đá. Càng chạy càng nhanh.",
  how: "Ngộ Không tự chạy về phía trước trên 3 làn. Mỗi đợt có câu hỏi ở phía trên và 3 cổng, mỗi cổng một đáp án. Vuốt hoặc chạm sang trái, phải (hoặc dùng hai nút, phím mũi tên, A, D) để đổi làn rồi lướt qua cổng đúng. Trước mỗi cổng có yêu quái và đá chắn làn: đâm vào thì mất tim. Qua cổng sai cũng mất tim. Tốc độ tăng dần; hết tim thì thua, qua hết các đợt thì thắng, càng nhiều tim còn lại càng nhiều sao.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = G4.esc;
    const okq = (q) => q.opts.length >= 3 && !q.listen && !q.long && q.opts.every((o) => String(o).length <= (q.zh ? 6 : 15));
    const src = G4.source(words, ctx, okq);
    const L0 = Core.dpick([4, 3, 2]), CAP = Core.dpick([10, 12, 14]), V0 = Core.dpick([68, 82, 98]);
    const W = 560, H = 420, PLY = 355, SPAWN = -170, CX = 280, G = 1.6;
    const laneX = (i, y) => CX + (i - 1) * (150 + 30 * Math.min(1, Math.max(0, y) / PLY));
    const sc = (y) => Math.max(0.9, 0.9 + 0.1 * y / PLY);
    const ST = 'stroke="#3a2412" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
    const roadEdge = (y, k) => CX + k * (225 + (y / H) * 40);
    const hero = `<g id="hr"><ellipse cx="0" cy="12" rx="38" ry="12" fill="#fffaf0" ${ST}/><ellipse cx="-14" cy="8" rx="16" ry="9" fill="#fffaf0" ${ST}/><ellipse cx="16" cy="9" rx="17" ry="9" fill="#fffaf0" ${ST}/>
      <path d="M-9 4-11-18H11L9 4z" fill="#d9482f" ${ST}/><circle cx="0" cy="-28" r="12" fill="#c98a3d" ${ST}/><ellipse cx="0" cy="-26" rx="8" ry="7.2" fill="#f2cf9a"/>
      <circle cx="-3.2" cy="-27" r="1.5" fill="#2a1410"/><circle cx="3.2" cy="-27" r="1.5" fill="#2a1410"/><path d="M-3-22q3 2.6 6 0" fill="none" stroke="#2a1410" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M-12-32Q0-44 12-32" fill="none" stroke="#e0b93a" stroke-width="3.4" stroke-linecap="round"/><path d="M14-26 24 14" stroke="#e0b93a" stroke-width="3.6" stroke-linecap="round"/></g>`;
    root.innerHTML = `<div class="dv"><div class="dv-hud"><span id="hr2"></span><span id="sc"></span><span id="wv"></span></div>
      <div class="dv-cap" id="cap"></div><div class="dv-q" id="q"></div>
      <svg class="dv-svg fit cdv-svg" id="sv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Đường chạy 3 làn">
        <rect width="${W}" height="${H}" fill="#9fcf9a"/><rect width="${W}" height="90" fill="#bfe4f2"/>
        <path d="M0 90q80-26 160-4t140-6 140 4 120-6V90z" fill="#8cc08b"/>
        <polygon points="${roadEdge(0, -1)},0 ${roadEdge(0, 1)},0 ${roadEdge(H, 1)},${H} ${roadEdge(H, -1)},${H}" fill="#d8c39a" stroke="#3a2412" stroke-width="2.4"/>
        <g id="lines" stroke="#b49a68" stroke-width="3" stroke-dasharray="14 18" fill="none"><line x1="${CX - 75}" y1="0" x2="${CX - 80}" y2="${H}"/><line x1="${CX + 75}" y1="0" x2="${CX + 80}" y2="${H}"/></g>
        <g id="obj"></g><g id="pl" transform="translate(${CX},${PLY}) scale(${G})">${hero}</g>
      </svg>
      <div class="cdv-btns"><button type="button" class="fl" id="bl" aria-label="Sang trái">${ic("chevron-right")}</button><button type="button" id="br" aria-label="Sang phải">${ic("chevron-right")}</button></div>
      <div class="msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s), sv = $("#sv"), objG = $("#obj"), pl = $("#pl"), lines = $("#lines");
    let lives = L0, correct = 0, total = 0, wave = 0, lane = 1, px = CX, dist = 0, inv = 0, objs = [], over = false, raf = 0, last = 0, cur = null, gates = null, speed = V0, bob = 0, endT = null;

    const gate = (o) => {
      let fs = 26; const wd = G4.wid(o.text, fs); if (wd > 70) fs = fs * 70 / wd;
      return `<rect x="-48" y="-52" width="12" height="60" rx="3" fill="#c0392b" ${ST}/><rect x="36" y="-52" width="12" height="60" rx="3" fill="#c0392b" ${ST}/><rect x="-52" y="-62" width="104" height="16" rx="5" fill="#e0b93a" ${ST}/><path d="M-52-62Q0-82 52-62" fill="#c0392b" ${ST}/>
        <rect x="-37" y="-44" width="74" height="30" rx="6" fill="#fff6dc" ${ST}/><text x="0" y="-24" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="700" fill="#2a1410">${esc(o.text)}</text>`;
    };
    const rock = `<polygon points="-26,8 -18,-20 0,-28 20,-18 28,6 12,16 -14,16" fill="#8b8478" ${ST}/><path d="M-12-14-2-20" stroke="#bdb6a8" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    const oni = `<path d="M-14-16-20-34l12 8M14-16l6-18-12 8" fill="#f4ead0" ${ST}/><path d="M-24 6c0-22 10-30 24-30s24 8 24 30z" fill="#4f6483" ${ST}/><path d="M-13-8l8 3M13-8l-8 3" stroke="#2a1410" stroke-width="3" stroke-linecap="round"/><circle cx="-8" cy="-2" r="3" fill="#fff"/><circle cx="8" cy="-2" r="3" fill="#fff"/><path d="M-9 4l3-3 3 3 3-3 3 3 3-3" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
    const add = (o) => { o.el = document.createElementNS("http://www.w3.org/2000/svg", "g"); o.el.innerHTML = o.kind === "gate" ? gate(o) : o.kind === "rock" ? rock : oni; objG.appendChild(o.el); objs.push(o); };
    const hud = () => { $("#hr2").innerHTML = hearts(lives, L0); $("#sc").textContent = `Đúng ${correct}/${total}`; $("#wv").textContent = `Đợt ${Math.min(wave, CAP)}/${CAP}`; };
    function startWave() {
      if (wave >= CAP) return finish(true);
      const q = src.next(); if (!q) return finish(true);
      cur = q; wave++; speed = Math.min(V0 * 1.6, V0 + (wave - 1) * Core.dpick([4, 5, 6]));
      $("#cap").textContent = G4.captionOf(q, "Chạy qua cổng"); $("#q").innerHTML = q.q;
      const others = Core.shuffle(q.opts.filter((o) => o !== q.ans)).slice(0, 2), ls = Core.shuffle([0, 1, 2]);
      gates = Core.shuffle([q.ans, ...others]).map((t, i) => ({ kind: "gate", text: t, ok: t === q.ans, lane: ls[i], y: SPAWN, done: false }));
      gates.forEach(add);
      // Hàng chắn trước cổng: 1 làn (về sau có lúc 2 làn); luôn chừa ít nhất một làn
      const rows = wave >= 4 ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const free = Math.floor(Math.random() * 3), n = wave >= 6 && Math.random() < 0.5 ? 2 : 1, y = SPAWN + 150 + r * 130;
        const blocked = Core.shuffle([0, 1, 2].filter((x) => x !== free)).slice(0, n);
        blocked.forEach((l) => add({ kind: Math.random() < 0.5 ? "rock" : "oni", lane: l, y, done: false }));
      }
      hud();
    }
    function resolveGate(g) {
      g.done = true; total++;
      if (g.lane === lane) {
        if (g.ok) { correct++; Core.sfx(true); $("#mg").textContent = "Qua cổng đúng! " + cur.why; }
        else { lives--; Core.sfx(false); sv.classList.remove("hit"); void sv.offsetWidth; sv.classList.add("hit"); $("#mg").textContent = "Cổng sai! Đáp án: " + cur.ans + ". " + cur.why; }
        if (cur.rec) Core.record(cur.rec, g.ok && g.lane === lane);
        Core.speak(cur.say || "");
      }
    }
    function frame(now) {
      if (over) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      dist += speed * dt; if (inv > 0) inv -= dt;
      px += (laneX(lane, PLY) - px) * Math.min(1, dt * 16);
      objs.forEach((o) => {
        o.y += speed * dt;
        const s = sc(o.y), x = laneX(o.lane, o.y);
        o.el.setAttribute("transform", `translate(${x.toFixed(1)},${o.y.toFixed(1)}) scale(${(s * G).toFixed(3)})`);
        if (!o.done && o.y >= PLY - 10) {
          if (o.kind === "gate") {
            if (o.lane === lane) resolveGate(o); else o.done = true;
          } else {
            o.done = true;
            if (o.lane === lane && inv <= 0) { lives--; inv = 1.2; Core.sfx(false); G4.play("bop"); sv.classList.remove("hit"); void sv.offsetWidth; sv.classList.add("hit"); $("#mg").textContent = o.kind === "oni" ? "Đụng yêu quái! Mất 1 tim." : "Đụng đá! Mất 1 tim."; }
          }
        }
      });
      // đã qua hết cổng của đợt: sang đợt mới
      if (gates && gates.every((g) => g.done)) {
        gates = null; hud();
        if (lives <= 0) return finish(false);
        startWave(); if (over) return;
      }
      objs = objs.filter((o) => { if (o.y > H + 80) { o.el.remove(); return false; } return true; });
      if (lives <= 0) return finish(false);
      bob += dt;
      pl.setAttribute("transform", `translate(${px.toFixed(1)},${(PLY + (G4.reduce() ? 0 : Math.sin(bob * 4) * 3)).toFixed(1)}) scale(${G})`);
      pl.style.opacity = inv > 0 ? ".6" : "1";
      lines.setAttribute("stroke-dashoffset", (-(dist % 32)).toFixed(1));
      hud();
      raf = requestAnimationFrame(frame);
    }
    function finish(win) {
      if (over) return; over = true; cancelAnimationFrame(raf);
      const acc = total ? correct / total : 0;
      const stars = win ? Math.max(1, acc >= 0.7 ? GQ.starsByLives(lives, L0) : 1) : 0;
      $("#mg").textContent = win ? "Đã tới Tây Thiên!" : "Hết tim rồi!";
      endT = setTimeout(() => done({ correct, total, stars, win }), 800);
    }
    const move = (d) => { if (over) return; const n = Math.max(0, Math.min(2, lane + d)); if (n !== lane) { lane = n; G4.play("whoosh"); } };
    let sx = null;
    sv.addEventListener("pointerdown", (e) => { sx = e.clientX; });
    sv.addEventListener("pointerup", (e) => {
      if (sx == null) return; const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 28) return move(dx > 0 ? 1 : -1);
      const r = sv.getBoundingClientRect(), tx = r.left + (px / W) * r.width; move(e.clientX < tx ? -1 : 1);
    });
    sv.addEventListener("pointercancel", () => { sx = null; });
    $("#bl").onclick = () => move(-1); $("#br").onclick = () => move(1);
    const onKey = (e) => { if (!root.isConnected) return; if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { e.preventDefault(); e.stopPropagation(); move(-1); } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { e.preventDefault(); e.stopPropagation(); move(1); } };
    document.addEventListener("keydown", onKey, true);
    root._cleanup = () => { over = true; cancelAnimationFrame(raf); clearTimeout(endT); document.removeEventListener("keydown", onKey, true); Core.stopSpeak(); };
    startWave(); hud();
    if (!over) { last = performance.now(); raf = requestAnimationFrame(frame); }
  },
};
