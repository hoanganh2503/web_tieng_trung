// Vườn Tây Du: ghép tranh. Mỗi bức chia 12 mảnh (4 cột x 3 hàng). Mảnh đến từ việc học (Vuon.onFinish) và quà rút quẻ.
(() => {
  const V = Vuon, esc = V.esc, N = 12, FULL = (1 << N) - 1, ART = () => window.VUON_ART || [];
  let viewId = "", lastIdx = -1;
  const maskOf = (id) => V.num(V.st().tranh.m[id]) & FULL;
  const doneOf = (id) => maskOf(id) === FULL;
  const curArt = () => ART().find((a) => !doneOf(a.id));
  function art(a, mask, cells) {
    let cv = "";
    if (mask !== FULL) for (let i = 0; i < N; i++) {
      const x = (i % 4) * 100, y = Math.floor(i / 4) * 100, got = mask & (1 << i);
      if (got && i !== lastIdx) continue;
      const cls = got ? "tz-cv tz-fade" : "tz-cv" + (cells ? " act" : ""), act = !got && cells ? ` data-act="tz-open" data-v="${i}"` : "";
      cv += `<g class="${cls}"${act}><rect x="${x}" y="${y}" width="100" height="100"/>${got ? "" : `<path d="M${x + 50} ${y + 36}l14 14-14 14-14-14z"/>`}</g>`;
    }
    return `<svg class="tz-svg" viewBox="0 0 400 300" role="img" aria-label="${esc(a.name)}"><g>${a.draw()}</g>${cv}</svg>`;
  }
  function render() {
    const A = ART(), pd = V.pend(), nDone = A.filter((a) => doneOf(a.id)).length;
    const view = viewId ? A.find((a) => a.id === viewId) : null, cur = view || curArt();
    const head = `<div class="vg-stats"><div><b>${pd}</b><small>mảnh chờ mở</small></div><div><b>${nDone}/${A.length}</b><small>tranh hoàn thành</small></div></div>`;
    let main;
    if (!cur) main = `<div class="tz-all"><b>Bạn đã ghép đủ ${A.length} bức tranh.</b><p class="note">Bộ tranh Tây Du đã trọn vẹn. Sau này sẽ có thêm tranh mới.</p></div>`;
    else {
      const m = maskOf(cur.id), n = V.popc(m), full = m === FULL;
      main = `<div class="tz-frame ${full ? "full" : ""}">${art(cur, m, !full && pd > 0)}</div>
        <div class="tz-cap"><div><b>${esc(cur.name)}</b> <span class="tz-zh">${esc(cur.zh)}</span></div><span class="tz-n">${n}/${N} mảnh</span></div>
        ${full ? `<p class="tz-story">${esc(cur.story)}</p>${view ? `<button data-act="tz-back">Về tranh đang ghép</button>` : ""}` : `<p class="note">${pd > 0 ? "Chạm vào một ô mờ trên tranh để mở mảnh." : "Hết mảnh rồi. Học thêm một lượt (bài ôn hoặc trò chơi, đúng từ 60%) để nhận mảnh mới."}</p>`}`;
    }
    const grid = A.map((a) => { const m = maskOf(a.id), full = m === FULL; return `<button class="tz-th ${full ? "done" : m ? "part" : "new"}" ${full ? `data-act="tz-view" data-v="${a.id}"` : ""} ${full ? "" : "tabindex=\"-1\""}><div class="tz-thin">${art(a, m, false).replace('class="tz-svg"', 'class="tz-svg sm"')}</div><b>${esc(full ? a.name : m ? a.name : "???")}</b><small>${full ? "Đã ghép" : `${V.popc(m)}/${N}`}</small></button>`; }).join("");
    return `<div class="tz">${head}${main}<p class="note">Mỗi lượt học xong, nếu đúng từ 60%, được 1 mảnh (tối đa ${V.CAP_P} mảnh mỗi ngày). Rút quẻ đẹp cũng tặng 1 mảnh. Ghép xong một bức được 50 vàng.</p><h3 class="pt-h">Bộ sưu tập</h3><div class="tz-grid">${grid}</div></div>`;
  }
  const rerender = () => { if (document.querySelector(".vg")) V.open(); };
  V.reg("tranh", {
    label: "Ghép tranh", render,
    register(A) {
      A["tz-open"] = (v) => {
        const i = +v, a = curArt(), t = V.st().tranh; if (!a || !(i >= 0 && i < N) || V.pend() < 1) return;
        const m = maskOf(a.id); if (m & (1 << i)) return;
        t.m[a.id] = m | (1 << i); lastIdx = i; Core.save();
        const full = (m | (1 << i)) === FULL;
        if (full) { Core.addCoins(50); Core.save(); window.AppKit && AppKit.toast(`Hoàn thành tranh ${a.name}! Nhận 50 vàng.`, null, 5000); }
        rerender(); setTimeout(() => { lastIdx = -1; }, 800);
      };
      A["tz-view"] = (id) => { viewId = id; rerender(); };
      A["tz-back"] = () => { viewId = ""; rerender(); };
    }
  });
  V.artSvg = art;
})();
