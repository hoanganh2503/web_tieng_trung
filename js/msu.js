// Mục "Nghe" của giáo trình MSUTONG: danh sách file nghe của bài (mp3 mono 48kbps trong audio_msu/).
window.MSU = (function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Bài tập nâng cao Trung cấp (ảnh trang sách kaito): TCX[cấp] = { d: thư mục ảnh, ex: [đầu, cuối] mỗi bài, an: [đầu, cuối] mỗi bài }
  const TCX = /*TCX*/{"21":{"d":"tc1","ex":[[5,9],[10,14],[15,19],[20,24],[25,29],[30,34],[35,39],[40,44],[45,49],[50,54]],"an":[[106,107],[108,109],[110,111],[112,113],[114,115],[116,117],[118,119],[120,121],[122,123],[124,125]]},"22":{"d":"tc1","ex":[[56,60],[61,65],[66,70],[71,75],[76,80],[81,85],[86,90],[91,95],[96,100],[101,105]],"an":[[126,127],[128,129],[130,131],[132,133],[134,135],[136,137],[138,139],[140,141],[142,143],[144,145]]},"23":{"d":"tc2","ex":[[7,12],[13,18],[19,24],[25,30],[31,36],[37,42],[43,48],[49,54],[55,60],[61,66]],"an":[[127,129],[130,132],[133,135],[136,138],[139,141],[142,144],[145,147],[148,150],[151,153],[154,156]]},"24":{"d":"tc2","ex":[[67,72],[73,78],[79,84],[85,90],[91,96],[97,102],[103,108],[109,114],[115,120],[121,126]],"an":[[157,159],[160,162],[163,165],[166,168],[169,171],[172,174],[175,177],[178,180],[181,183],[184,186]]}}/*END*/;
  // Sơ cấp: bài tập tương tác trích từ sách bài tập (không có ảnh trang): SXL[cấp] = các bài đã có dữ liệu
  const SXL = {"11":[3,6,7,8,9,10],"12":[1,2,3,4,5,6,7,8,9,10],"13":[1,2,3,4,5,6,7,8,9,10],"14":[1,2,3,4,5,6,7,8,9,10]};
  const tc = (lv, n) => {
    if (SXL[lv]) return SXL[lv].includes(+n) ? { d: "", ex: [], an: [], sx: 1 } : null;
    const x = TCX[lv]; if (!x || !x.ex[n - 1]) return null;
    const rg = (r) => Array.from({ length: r[1] - r[0] + 1 }, (_, i) => r[0] + i);
    return { d: x.d, ex: rg(x.ex[n - 1]), an: x.an[n - 1] ? rg(x.an[n - 1]) : [] };
  };
  function htmlTc(u, it, o) {
    const x = it.tc, img = (p) => `<img loading="lazy" decoding="async" alt="Trang ${p}" src="img/msu/${x.d}/${String(p).padStart(3, "0")}.webp">`;
    return `<div class="item-head"><span class="pic reading">${o.ic("book-open")}</span><div><b>${esc(it.title)}</b><small>${esc(u.label)} · ${x.sx ? "bài tập nâng cao của sách" : "ảnh trang sách bài tập"}</small></div></div>
      <div class="mx" data-lv="${u.level}" data-n="${u.lesson}"><p class="note">Đang tải bài tập…</p></div>
      ${x.sx ? "" : `<details class="msu-ex mx-img"><summary>Xem ảnh gốc của sách (${x.ex.length} trang đề)</summary><div class="msu-pages">${x.ex.map(img).join("")}</div></details>`}
      ${x.an.length ? `<details class="msu-ex"><summary>Ảnh đáp án (${x.an.length} trang)</summary><div class="msu-pages">${x.an.map(img).join("")}</div></details>` : ""}
      <div class="dock">
        <button data-act="item-nav" data-v="-1" ${o.nav.first ? "disabled" : ""}>←</button>
        <span></span>
        <button data-act="item-nav" data-v="1" ${o.nav.last ? "disabled" : ""}>→</button>
      </div>`;
  }
  // ---- Bài tập nâng cao tương tác (dữ liệu trích từ sách, nạp khi mở) ----
  const EXV = "msu18", LAB = { fill: "Chọn từ điền vào chỗ trống", pos: "Chọn vị trí thích hợp", done: "Hoàn thành câu", sort: "Sắp xếp từ thành câu", order: "Sắp xếp thứ tự các câu", read: "Đọc hiểu", write: "Viết" };
  let exP = null;
  const loadEx = () => exP || (exP = new Promise((ok, no) => { if (window.MSUEX) return ok(); const s = document.createElement("script"); s.src = "data/msu_ex.js?v=" + EXV; s.onload = ok; s.onerror = () => { exP = null; no(); }; document.head.appendChild(s); }));
  const nz = (s) => String(s || "").replace(/[\s，。！？、；：“”‘’"'．.,!?…＿]/g, "");
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  function writeHtml(sec, si, pre) {
    const p1 = sec.parts.find((p) => p.w && p.w.length), rest = sec.parts.filter((p) => p !== p1);
    let h = "";
    if (p1) { const n = Math.max((sec.ans || []).length, p1.w.length); h += `<p class="mx-pt">${esc(p1.h)} Hình minh họa xem ở ảnh gốc bên dưới.</p><div class="mx-bank">${p1.w.map((w) => `<span>${esc(w)}</span>`).join("")}</div>` + Array.from({ length: n }, (_, i) => `<div class="mx-q mx-wr"><span class="mx-n">${i + 1}</span><div class="mx-bd"><textarea class="mx-ta" rows="2" data-k="${pre}-${si}-${i}" placeholder="Đặt một câu với từ gợi ý"></textarea>${sec.ans && sec.ans[i] ? `<button type="button" class="mx-b" data-x="show">Xem câu mẫu</button><div class="mx-ref" hidden>${esc(sec.ans[i])}</div>` : ""}</div></div>`).join(""); }
    rest.forEach((p, i) => { h += `<p class="mx-pt">${esc(p.h)}${p.t ? " " + esc(p.t) : ""}</p><textarea class="mx-ta mx-big" rows="6" data-k="${pre}-${si}-e${i}" placeholder="Viết bài của bạn ở đây (lưu trên máy này)"></textarea>`; });
    return h;
  }
  function secHtml(sec, si, pre) {
    const k = sec.k, qs = sec.q || [];
    let h = `<section class="mx-sec"><h3>${LAB[k]}${sec.h ? ` <small>${esc(sec.h)}</small>` : ""}</h3>`;
    if (k === "write") return h + writeHtml(sec, si, pre) + "</section>";
    if (k === "fill") h += `<div class="mx-bank">${sec.bank.map((w) => `<span>${esc(w)}</span>`).join("")}</div>`;
    if (!qs.length) return "";
    if (sec.ans && sec.ans.length) h += `<p class="note">Đáp án của phần này không khớp từng câu, xem ở cuối phần.</p>`;
    let lastP = null;
    qs.forEach((q, qi) => {
      let b = "";
      if (k === "fill") b = `<div class="mx-s">${esc(q.s).replace(/＿＿/g, `<select class="mx-sel"><option value="">…</option>${sec.bank.map((w) => `<option>${esc(w)}</option>`).join("")}</select>`)}</div>`;
      else if (k === "pos") b = `<div class="mx-s">${q.s.map((t, j) => esc(t) + (j < 4 ? `<button type="button" class="mx-pos" data-j="${"ABCD"[j]}">${"ABCD"[j]}</button>` : "")).join("")}</div>${q.w ? `<div class="mx-hint">Chèn từ: <b>${esc(q.w)}</b></div>` : ""}`;
      else if (k === "done") b = `<div class="mx-s">${esc(q.s).replace(/＿＿/g, '<span class="mx-bl"></span>')}</div>${q.w ? `<div class="mx-hint">Từ gợi ý: <b>${esc(q.w)}</b></div>` : ""}<textarea class="mx-ta" rows="2" data-k="${pre}-${si}-${qi}" placeholder="Viết câu hoàn chỉnh của bạn"></textarea>${q.a ? `<button type="button" class="mx-b" data-x="show">Xem đáp án mẫu</button><div class="mx-ref" hidden>${esc(q.a)}</div>` : ""}`;
      else if (k === "sort") b = `<div class="mx-ans"></div><div class="mx-tk"></div><div class="mx-fb"></div>`;
      else if (k === "order") b = `<div class="mx-parts">${Object.keys(q.p).map((L) => `<button type="button" class="mx-part" data-l="${L}"><b>${L}</b>${esc(q.p[L])}</button>`).join("")}</div><div class="mx-pk"></div><div class="mx-fb"></div>`;
      else if (k === "read") { if (q.p !== lastP) { b += `<div class="mx-pass">${esc(q.p)}</div>`; lastP = q.p; } b += `<div class="mx-s">${esc(q.s)}</div><div class="mx-opts">${"ABCD".split("").filter((L) => q.o[L]).map((L) => `<button type="button" class="mx-opt" data-l="${L}"><b>${L}</b>${esc(q.o[L])}</button>`).join("")}</div>`; }
      h += `<div class="mx-q" data-s="${si}" data-q="${qi}"${q.a && k !== "done" ? ' data-chk="1"' : ""}><span class="mx-n">${qi + 1}</span><div class="mx-bd">${b}</div></div>`;
    });
    if (sec.ans && sec.ans.length) h += `<details class="mx-ds"><summary>Đáp án của sách</summary><ol>${sec.ans.map((a) => `<li>${esc(a)}</li>`).join("")}</ol></details>`;
    return h + "</section>";
  }
  function renderSort(w, q, st) {
    w.querySelector(".mx-ans").innerHTML = st.pk.map((i, n) => `<button type="button" class="mx-tok on" data-n="${n}">${esc(q.w[i])}</button>`).join("") || '<span class="mx-ph">Bấm các từ bên dưới theo đúng thứ tự</span>';
    w.querySelector(".mx-tk").innerHTML = st.ord.filter((i) => !st.pk.includes(i)).map((i) => `<button type="button" class="mx-tok" data-i="${i}">${esc(q.w[i])}</button>`).join("");
  }
  async function mountEx(root, u) {
    const box = root.querySelector(".mx"); if (!box) return;
    const img = root.querySelector(".mx-img"), fail = (m) => { box.innerHTML = `<p class="note">${m}</p>`; if (img) img.open = true; };
    try { await loadEx(); } catch (e) { return fail("Không tải được bài tập, hãy xem ảnh gốc bên dưới."); }
    const secs = ((window.MSUEX || {})[u.level] || {})[u.lesson];
    if (!secs || !secs.length) return fail("Bài này chưa có bản tương tác, hãy xem ảnh gốc bên dưới.");
    const pre = "msx" + u.level + "-" + u.lesson, total = secs.reduce((n, s) => n + (s.k === "write" || s.k === "done" ? 0 : (s.q || []).filter((q) => q.a).length), 0);
    box.innerHTML = `<div class="mx-sum"><span>Chấm tự động: <b class="mx-sc">0</b>/<span class="mx-tt">${total}</span> câu đúng ngay lần đầu</span><button type="button" class="mx-b" data-x="reset-all">Làm lại từ đầu</button></div>` + secs.map((s, i) => secHtml(s, i, pre)).join("");
    const state = {}, Q = (el) => { const w = el.closest(".mx-q"); return w ? { w, s: secs[+w.dataset.s], q: secs[+w.dataset.s] && secs[+w.dataset.s].q ? secs[+w.dataset.s].q[+w.dataset.q] : null, id: w.dataset.s + "_" + w.dataset.q } : null; };
    const upd = () => { box.querySelector(".mx-sc").textContent = box.querySelectorAll('.mx-q[data-res="ok"]').length; };
    const mark = (w, ok) => { if (!w.dataset.res) w.dataset.res = ok ? "ok" : "bad"; w.classList.toggle("ok", ok); w.classList.toggle("bad", !ok); upd(); const done = box.querySelectorAll(".mx-q[data-res]").length; if (done >= total && total) { try { Core.S.stars[(root.dataset.key || "") + ":nghe"] = 1; Core.save(); } catch (e) {} } };
    box.querySelectorAll("[data-k]").forEach((t) => { t.value = ls.get(t.dataset.k); });
    const initSort = () => box.querySelectorAll(".mx-q").forEach((w) => { const s = secs[+w.dataset.s]; if (s && s.k === "sort") { const q = s.q[+w.dataset.q], id = w.dataset.s + "_" + w.dataset.q; state[id] = { pk: [], ord: shuf(q.w.map((_, i) => i)) }; renderSort(w, q, state[id]); } else if (s && s.k === "order") state[w.dataset.s + "_" + w.dataset.q] = { pk: [] }; });
    initSort();
    const fb = (w, ok, a) => { const f = w.querySelector(".mx-fb"); if (f) f.innerHTML = ok ? '<b class="mx-okt">Đúng</b>' : `<b class="mx-badt">Chưa đúng</b> · Đáp án: ${esc(a)} <button type="button" class="mx-b" data-x="reset">Thử lại</button>`; };
    box.addEventListener("click", (e) => {
      const t = e.target.closest("button"); if (!t || !box.contains(t)) return; const x = t.dataset.x, c = Q(t);
      if (x === "show") { const r = t.nextElementSibling; if (r) r.hidden = !r.hidden; return; }
      if (x === "reset-all") { box.querySelectorAll(".mx-q").forEach((w) => { delete w.dataset.res; w.classList.remove("ok", "bad"); w.querySelectorAll(".ok,.bad,.sel").forEach((n) => n.classList.remove("ok", "bad", "sel")); w.querySelectorAll(".mx-pos").forEach((n) => { n.textContent = n.dataset.j; n.disabled = false; }); w.querySelectorAll(".mx-opt,.mx-part").forEach((n) => { n.disabled = false; }); w.querySelectorAll("select").forEach((n) => { n.value = ""; }); const f = w.querySelector(".mx-fb"); if (f) f.innerHTML = ""; const p = w.querySelector(".mx-pk"); if (p) p.textContent = ""; }); initSort(); upd(); return; }
      if (!c || !c.q) return;
      const { w, q, s, id } = c;
      if (t.classList.contains("mx-pos")) { if (!q.a) return; if (t.dataset.j === q.a) { t.classList.add("ok"); if (q.w) t.textContent = q.w; w.querySelectorAll(".mx-pos").forEach((n) => { if (n !== t) n.disabled = true; }); t.disabled = true; mark(w, true); } else { t.classList.add("bad"); t.disabled = true; mark(w, false); } return; }
      if (t.classList.contains("mx-opt")) { if (w.dataset.done || !q.a) return; w.dataset.done = 1; const ok = t.dataset.l === q.a; t.classList.add(ok ? "ok" : "bad"); w.querySelectorAll(".mx-opt").forEach((n) => { if (n.dataset.l === q.a) n.classList.add("ok"); n.disabled = true; }); mark(w, ok); return; }
      if (t.classList.contains("mx-part")) { const st = state[id]; if (!st || w.dataset.res || st.pk.includes(t.dataset.l)) return; st.pk.push(t.dataset.l); t.classList.add("sel"); w.querySelector(".mx-pk").textContent = st.pk.join(" → "); if (st.pk.length === Object.keys(q.p).length) { const ok = st.pk.join("") === String(q.a || "").replace(/[^A-D]/g, ""); if (q.a) { mark(w, ok); fb(w, ok, q.a.split("").join(" → ")); } } return; }
      if (t.classList.contains("mx-tok")) { const st = state[id]; if (!st || w.dataset.res) return; if (t.dataset.n != null) st.pk.splice(+t.dataset.n, 1); else st.pk.push(+t.dataset.i); renderSort(w, q, st); if (st.pk.length === q.w.length && q.a) { const got = nz(st.pk.map((i) => q.w[i]).join("")), ok = q.a.split("/").some((z) => nz(z) === got); mark(w, ok); fb(w, ok, q.a.split("/").join("  hoặc  ")); } return; }
      if (x === "reset") { const st = state[id]; if (!st) return; delete w.dataset.res; w.classList.remove("ok", "bad"); w.querySelectorAll(".sel").forEach((n) => n.classList.remove("sel")); w.querySelector(".mx-fb").innerHTML = ""; const p = w.querySelector(".mx-pk"); if (p) p.textContent = ""; st.pk = []; if (s.k === "sort") renderSort(w, q, st); upd(); }
    });
    box.addEventListener("change", (e) => { const t = e.target; if (!t.classList.contains("mx-sel")) return; const c = Q(t); if (!c || !c.q || !c.q.a || !t.value) return; const ok = t.value === c.q.a; t.classList.toggle("ok", ok); t.classList.toggle("bad", !ok); if (!ok) { c.w.dataset.res = c.w.dataset.res || "bad"; c.w.classList.add("bad"); upd(); } else { mark(c.w, true); c.w.classList.remove("bad"); } });
    box.addEventListener("input", (e) => { const t = e.target; if (t.dataset && t.dataset.k) ls.set(t.dataset.k, t.value); });
  }
  function html(u, it, o) {
    if (it.tc) return htmlTc(u, it, o);
    const ex = it.id === "n2";
    const rows = it.files.map((f, i) => `<div class="msu-trk"><b>${ex ? "Bài tập" : "Bài nghe"} ${esc(f.indexOf("-") > 0 ? f.split("-")[1] : i + 1)}</b>
      <audio controls preload="none" src="${esc(window.Core ? Core.mediaUrl(`audio_msu/${it.src}/${f}.mp3`) : `audio_msu/${it.src}/${f}.mp3`)}" data-fb="${esc(`audio_msu/${it.src}/${f}.mp3`)}"></audio></div>`).join("");
    const st = o.stars(o.stars_n || 0);
    return `<div class="item-head"><span class="pic reading">${o.ic("headphones")}</span><div><b>${esc(it.title)}</b><small>${esc(u.label)} · ${it.files.length} file · âm thanh của sách ${ex ? "bài tập" : "giáo trình"}</small></div></div>
      <p class="note">Bấm phát để nghe. Nghe hết một file là mục này được tính đã học. Chưa có lời bài trong web, hãy nghe cùng sách.</p>
      <div class="rcard msu-list">${rows}</div>
      <div class="dock">
        <button data-act="item-nav" data-v="-1" ${o.nav.first ? "disabled" : ""}>←</button>
        <span></span>
        <button data-act="item-nav" data-v="1" ${o.nav.last ? "disabled" : ""}>→</button>
      </div>`;
  }
  function mount(root, u, it, o) {
    if (it.tc) { root.dataset.key = o.key; try { Core.S.stars[o.key + ":nghe"] = 1; Core.save(); } catch (e) {} mountEx(root, u); return; }
    root.querySelectorAll(".msu-list audio").forEach((a) => {
      a.addEventListener("play", () => root.querySelectorAll(".msu-list audio").forEach((b) => { if (b !== a) b.pause(); }));
      a.addEventListener("ended", () => { try { Core.S.stars[o.key + ":nghe"] = 1; Core.save(); } catch (e) {} });
    });
  }
  // Bài tập nâng cao (ảnh trang sách): [từ trang đề, đến trang đề, đến trang đáp án] theo từng quyển
  const EX = { 11: [8, 86, 114] };
  const exButton = (lv) => EX[lv] ? `<button class="opt-card msu msu-exb" data-act="msu-ex" data-v="${lv}"><b>Bài tập nâng cao</b><span>Đề và đáp án cả quyển</span><small>Ảnh các trang sách bài tập</small></button>` : "";
  function gallery(lv) {
    const [a, b, c] = EX[lv], img = (p) => `<img loading="lazy" decoding="async" alt="Trang ${p}" src="img/msu/e${lv - 10}/${String(p).padStart(3, "0")}.webp">`;
    const ps = (x, y) => Array.from({ length: y - x + 1 }, (_, i) => img(x + i)).join("");
    return `<h2 class="h2">Bài tập nâng cao · Sơ cấp ${lv - 10}</h2>
      <p class="note">Ảnh các trang trong sách bài tập. Làm đề trước, xem đáp án sau.</p>
      <details class="msu-ex" open><summary>Đề bài (trang ${a}–${b})</summary><div class="msu-pages">${ps(a, b)}</div></details>
      <details class="msu-ex"><summary>Đáp án (trang ${b + 1}–${c})</summary><div class="msu-pages">${ps(b + 1, c)}</div></details>`;
  }
  window.addEventListener("load", () => {
    if (window.AppHook) AppHook.actions["msu-ex"] = (v) => AppHook.show([["Trang chủ", "home"], ["MSUTONG 速通汉语", "levels"], ["Bài tập nâng cao"]], gallery(+v));
  });
  return { html, mount, exButton, tc };
})();
