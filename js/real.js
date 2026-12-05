// Đề thi thật (PDF + file nghe mp3 gốc của sách), đã cắt từng câu. Dữ liệu: data/real_hsk*.js, ảnh: img/thi, nghe: audio/thi.
// Gắn vào trang chọn cấp HSK qua Real.list(n) (app.js gọi) và dùng AppHook do app.js mở ra.
(() => {
  const H = window.AppHook;
  if (!H) return;
  const { show, actions, esc } = H;
  const root = document.getElementById("app");
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  const icon = (n) => (typeof ic === "function" ? ic(n) : "");
  const list = (n) => Object.values(window.RealExam || {}).filter((e) => e.level === n).sort((a, b) => a.code.localeCompare(b.code));
  const SK = { L: "Nghe", R: "Đọc", W: "Viết" };
  const skOf = (p) => (p.kind === "write" ? "W" : p.skill);
  const optLabel = (o) => (o === "T" ? "Đúng" : o === "F" ? "Sai" : o);
  const st = { code: "", e: null, ans: {}, wrongOnly: false, warned: false };

  const css = document.createElement("style");
  css.textContent = `
.rl-audio{position:sticky;z-index:3;background:var(--bg);padding:6px 0 8px;border-bottom:1px solid var(--line)}
.rl-audio audio{width:100%;display:block}
.rl-audio small{display:block;color:var(--muted);margin-top:2px}
.rl-sec{margin:18px 0 4px;font-family:var(--serif,inherit);font-size:1.15rem;color:var(--red)}
.rl-part{background:var(--card);border:1px solid var(--line);border-radius:var(--r-card,12px);padding:10px;margin:10px 0;overflow:hidden}
.rl-part h4{margin:0 0 8px;font-size:.95rem;color:var(--muted);font-weight:600}
.rl-bank{margin:4px 0;font-size:13px;color:var(--muted,#777)}.rl-bank summary{cursor:pointer;padding:4px 0}
.rl-part img{display:block;max-width:100%;height:auto;background:#fff;border-radius:6px;margin:0 0 4px}
.rl-q{margin:10px 0 0;padding-top:8px;border-top:1px dashed var(--line)}
.rl-q>b{display:inline-block;min-width:2.2em}
.rl-opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.rl-q>b+.rl-opts{display:inline-flex;margin:0}
.rl-o{min-width:46px;min-height:44px;font-weight:700;padding:6px 12px}
.rl-o.on{background:var(--red);color:var(--on-red,#fff);border-color:var(--red)}
.rl-prog{color:var(--muted);font-size:.9rem;margin:6px 0}
.rl-q.ok{border-left:4px solid var(--ok);padding-left:8px}
.rl-q.bad{border-left:4px solid var(--bad);padding-left:8px}
.rl-q.ok .rl-v{color:var(--ok)}.rl-q.bad .rl-v{color:var(--bad)}
.rl-v{font-weight:700;margin-top:4px}
.rl-tr{white-space:pre-wrap;font-family:var(--hanzi);font-size:.95rem;line-height:1.7;margin:8px 0 0}
details.rl-d{margin:10px 0;background:var(--card);border:1px solid var(--line);border-radius:var(--r-card,12px);padding:8px 12px}
details.rl-d summary{cursor:pointer;font-weight:700}
.rl-grid{display:flex;flex-wrap:wrap;gap:8px}
`;
  document.head.appendChild(css);

  // ---------- Mục trong trang chọn cấp ----------
  window.Real = {
    list(n) {
      const l = list(n);
      if (!l.length) return "";
      const chips = l.map((e, i) => {
        const b = H.exBest("real-" + e.code);
        return `<button class="setchip mock ${b ? (b.pass ? "pass" : "done") : ""}" data-act="real-open" data-v="${e.code}" aria-label="Đề thật ${e.code}">${i + 1}<small>${b ? b.score + "%" : e.code}</small></button>`;
      }).join("");
      return `<h3 class="h3">Đề thật có hình</h3>
      <p class="note">${l.length} đề thật của sách (NP Books), nghe đúng file mp3 gốc, xem tranh và chữ như trong đề in. Bấm giờ tự do. Con số nhỏ là điểm cao nhất (% câu đúng).</p>
      <div class="rl-grid">${chips}</div>`;
    },
  };

  // ---------- Làm bài ----------
  const draftKey = (c) => "tk-real-a-" + c;
  const saveDraft = () => lsSet(draftKey(st.code), JSON.stringify(st.ans));
  const scored = (e) => e.parts.filter((p) => p.kind !== "write").flatMap((p) => p.qs.filter((q) => q.ans).map((q) => ({ p, q })));
  const total = (e) => scored(e).length;

  const imgs = (p) => [p.intro, ...(p.more || [])].filter(Boolean).map((f) => `<img src="img/thi/${f}" alt="Phần ${esc(p.id)}" loading="lazy">`).join("");
  function partHtml(p, opts) {
    const rv = opts && opts.review;
    const qs = p.qs.map((q) => {
      let cls = "", foot = "";
      const my = st.ans[q.n];
      if (rv && p.kind !== "write") {
        const ok = my === q.ans;
        if (st.wrongOnly && ok) return "";
        cls = ok ? "ok" : "bad";
        foot = `<div class="rl-v">${ok ? "✓ Đúng" : "✗ Sai"} · Bạn chọn: ${my ? esc(optLabel(my)) : "—"} · Đáp án: ${esc(optLabel(q.ans))}</div>`;
      } else if (rv && p.kind === "write") {
        foot = q.ref ? `<div class="rl-v">Đáp án tham khảo: ${esc(q.ref)}</div>` : "";
      }
      const im = (a, al) => a.map((f) => `<img src="img/thi/${f}" alt="${al}" loading="lazy">`).join("");
      const list = q.imgs || (q.img ? [q.img] : []);
      const bank = p.bank ? `<details class="rl-bank"><summary>Xem lại khung chọn</summary>${im(p.bank, "Khung chọn")}</details>` : "";
      const img = (q.pre ? im(q.pre, "Đoạn đọc") : "") + im(list, "Câu " + q.n) + bank;
      const btns = !rv && p.opts ? `<div class="rl-opts">${p.opts.map((o) => `<button class="rl-o ${my === o ? "on" : ""}" data-act="real-pick" data-v="${q.n}:${o}" aria-label="Câu ${q.n}: ${esc(optLabel(o))}">${esc(optLabel(o))}</button>`).join("")}</div>` : "";
      const lab = list.length || p.kind === "write" ? "" : `<b>${q.n}.</b>`;
      if (!list.length && !lab && !foot) return "";
      return `<div class="rl-q ${cls}">${lab}${img}${btns}${foot}</div>`;
    }).join("");
    const note = p.kind === "block" && !rv ? `<p class="note">Phần này in liền một khối: xem hết rồi chọn đáp án cho từng câu bên dưới.</p>` : "";
    const blockBtns = p.kind === "block" && !rv ? p.qs.map((q) => {
      const my = st.ans[q.n];
      return `<div class="rl-q"><b>${q.n}.</b><div class="rl-opts">${p.opts.map((o) => `<button class="rl-o ${my === o ? "on" : ""}" data-act="real-pick" data-v="${q.n}:${o}" aria-label="Câu ${q.n}: ${esc(optLabel(o))}">${esc(optLabel(o))}</button>`).join("")}</div></div>`;
    }).join("") : "";
    const wnote = p.kind === "write" && !rv ? `<p class="note">Phần viết không chấm tự động: làm ra giấy rồi so với đáp án khi xem lại.</p>` : "";
    const qhtml = p.kind === "block" ? (rv ? qs : "") : qs;
    const bankTop = p.bank ? p.bank.map((f) => `<img src="img/thi/${f}" alt="Khung chọn" loading="lazy">`).join("") : "";
    return `<div class="rl-part"><h4>Câu ${p.from}–${p.to}</h4>${imgs(p)}${bankTop}${note}${wnote}${qhtml}${blockBtns}</div>`;
  }

  function pageBody(opts) {
    const e = st.e, rv = opts && opts.review;
    let last = "", out = "";
    for (const p of e.parts) {
      const s = skOf(p);
      if (rv && st.wrongOnly && (p.kind === "write" || !p.qs.some((q) => q.ans && st.ans[q.n] !== q.ans))) continue;
      if (s !== last) { out += `<div class="rl-sec">${s === "L" ? "Nghe" : s === "R" ? "Đọc" : "Viết"}</div>`; last = s; }
      out += partHtml(p, opts);
    }
    return out;
  }

  const answered = () => scored(st.e).filter(({ q }) => st.ans[q.n]).length;
  const crumbs = (last) => [["Trang chủ", "home"], ["Luyện thi", "thi"], [`HSK ${st.e.level}`, "thi-lvx"], [last]];

  function fixBar() {
    const bar = root.querySelector(".bar"), a = root.querySelector(".rl-audio");
    if (a) a.style.top = (bar ? bar.offsetHeight - 1 : 56) + "px";
  }
  function setupAudio() {
    const a = root.querySelector("#rl-au");
    if (!a) return;
    const k = "tk-real-p-" + st.code;
    let lastSave = 0;
    a.addEventListener("loadedmetadata", () => { const t = parseFloat(lsGet(k)); if (t > 1 && t < a.duration - 3) a.currentTime = t; });
    a.addEventListener("timeupdate", () => { if (Date.now() - lastSave > 2500) { lastSave = Date.now(); lsSet(k, String(a.currentTime)); } });
    a.addEventListener("ended", () => lsSet(k, null));
    root._cleanup = () => { try { if (a.currentTime > 1) lsSet(k, String(a.currentTime)); a.pause(); } catch (e) {} };
  }

  function start(code, fresh) {
    const e = window.RealExam[code];
    if (!e) return;
    st.code = code; st.e = e; st.warned = false; st.wrongOnly = false;
    if (fresh) lsSet(draftKey(code), null);
    try { st.ans = JSON.parse(lsGet(draftKey(code)) || "{}") || {}; } catch (x) { st.ans = {}; }
    const n = total(e);
    const au = e.audio ? `<div class="rl-audio"><audio id="rl-au" controls preload="metadata" src="${esc(window.Core ? Core.mediaUrl(e.audio) : e.audio)}" data-fb="${esc(e.audio)}"></audio><small>File nghe gốc của sách. Nghe một mạch như thi thật, tắt trang vẫn nhớ chỗ đang nghe.</small></div>` : `<p class="note">Đề này chưa có file nghe, phần Nghe xem như bỏ qua.</p>`;
    show(crumbs("Đề " + code), `
      <h2 class="h2">Đề thật ${esc(code)}</h2>
      ${au}
      <p class="rl-prog" id="rl-prog">Đã làm ${answered()}/${n} câu${Object.keys(st.ans).length ? ` · <button class="link" data-act="real-reset">Làm lại từ đầu</button>` : ""}</p>
      ${pageBody()}
      <div class="row"><button class="primary" id="rl-submit" data-act="real-submit">Nộp bài và chấm điểm</button></div>`);
    setupAudio(); fixBar();
    window.scrollTo(0, 0);
  }

  actions["real-open"] = (code) => {
    const e = window.RealExam[code]; if (!e) return;
    const l = list(e.level);
    if (!Gate.quotaOk("mock", l.findIndex((x) => x.code === code) + 1, l.length)) return;
    start(code, false);
  };
  actions["real-reset"] = (v, el) => { if (!H.askTwice(el, "Bấm lại để xóa bài đã làm")) return; start(st.code, true); };
  actions["real-pick"] = (v) => {
    const [n, o] = v.split(":");
    st.ans[n] = o; st.warned = false; saveDraft();
    root.querySelectorAll(`[data-act="real-pick"][data-v^="${n}:"]`).forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    const p = root.querySelector("#rl-prog"); if (p) p.firstChild.textContent = `Đã làm ${answered()}/${total(st.e)} câu`;
    const s = root.querySelector("#rl-submit"); if (s) s.textContent = "Nộp bài và chấm điểm";
  };

  function grade() {
    const sc = { L: [0, 0], R: [0, 0] };
    for (const { p, q } of scored(st.e)) { const s = sc[p.skill]; s[1]++; if (st.ans[q.n] === q.ans) s[0]++; }
    const c = sc.L[0] + sc.R[0], t = sc.L[1] + sc.R[1];
    return { sc, c, t, pct: t ? Math.round((c / t) * 100) : 0 };
  }

  actions["real-submit"] = () => {
    const un = total(st.e) - answered();
    if (un && !st.warned) { st.warned = true; const s = root.querySelector("#rl-submit"); if (s) s.textContent = `Còn ${un} câu chưa làm, bấm lại để nộp`; return; }
    const g = grade(), pass = g.pct >= 60;
    H.exSaveBest("real-" + st.code, g.pct, pass);
    let xp = 0;
    try { const stars = g.pct >= 90 ? 3 : g.pct >= 75 ? 2 : 1; const out = Core.finish("exam#real" + st.e.level, st.code, { correct: Math.round(g.c / 2), total: g.t, stars }); xp = (out && out.xp) || 0; } catch (x) { Core.save(); }
    lsSet(draftKey(st.code), null);
    resultView(g, xp);
  };

  function resultView(g, xp) {
    const bars = ["L", "R"].filter((s) => g.sc[s][1]).map((s) => { const v = g.sc[s], pc = Math.round((v[0] / v[1]) * 100); return `<div><span>${SK[s]}</span><div class="exbar"><i style="width:${pc}%"></i></div><b>${v[0]}/${v[1]}</b></div>`; }).join("");
    show(crumbs("Kết quả"), `<div class="result"><div class="trophy">${icon(g.pct >= 60 ? "trophy" : "circle-x")}</div><h2>${g.pct >= 60 ? "Đạt yêu cầu" : "Cần luyện thêm"}</h2>
      <div class="exscore"><b>${g.pct}</b><span>% · ${g.c}/${g.t} câu đúng</span></div>
      <p>Mức đạt tạm tính từ 60% số câu đúng${xp ? ` · +${xp} XP` : ""}. Điểm HSK chính thức quy đổi theo thang riêng nên con số này chỉ để tham khảo.</p>
      <div class="exsec">${bars}</div>
      <div class="row"><button class="primary" data-act="real-review">Xem lại bài làm</button><button data-act="real-again">Làm lại</button><button data-act="thi-lvx">Về danh sách</button></div></div>`);
    window.scrollTo(0, 0);
  }
  actions["real-again"] = () => start(st.code, true);

  function reviewView() {
    const e = st.e;
    const tr = e.tr ? `<details class="rl-d"><summary>Lời nghe 听力材料</summary><div class="rl-tr">${esc(e.tr)}</div></details>` : "";
    show(crumbs("Xem lại " + st.code), `
      <h2 class="h2">Xem lại đề ${esc(st.code)}</h2>
      <div class="row"><button class="${st.wrongOnly ? "" : "primary"}" data-act="real-review">Tất cả câu</button><button class="${st.wrongOnly ? "primary" : ""}" data-act="real-review-wrong">Chỉ câu sai</button><button data-act="thi-lvx">Về danh sách</button></div>
      ${pageBody({ review: true })}${tr}`);
  }
  actions["real-review"] = () => { st.wrongOnly = false; reviewView(); };
  actions["real-review-wrong"] = () => { st.wrongOnly = true; reviewView(); };
})();
