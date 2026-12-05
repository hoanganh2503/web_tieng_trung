// Trang "Học qua gõ câu": Lộ trình đề xuất (theo cấp HSK) và các bộ câu theo chủ đề (Tình huống đời sống, Môi trường công việc).
// Dữ liệu câu chủ đề nạp lười từ data/topic-sents.js; luồng gõ dùng chung với Gõ câu theo cấp (Study.topicStart). Tiến độ lưu cùng ui.study2.prog (khóa "tp:<chủ đề>:<bài>").
const TopicLab = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pic = (k) => (window.TPIC && TPIC.get(k)) || (window.picOr ? picOr(k) : "");
  const ic = (n) => (window.ic ? window.ic(n) : "");
  const ui = () => { const u = Core.S.ui; return u.study2 || (u.study2 = { lv: 1 }); };
  const tp = () => { const u = ui(); return u.tpl || (u.tpl = {}); };
  const SIZE = 15;
  const GROUPS = [["life", "Tình huống đời sống", "nhacua", "tone-lemon"], ["work", "Môi trường công việc", "vanphong", "tone-peach"]];
  const LVS = [[1, "Tiếng Trung cho người mới", "Chào hỏi, giới thiệu bản thân"], [2, "Tiếng Trung cơ bản", "Mua sắm, đi lại, việc hằng ngày"], [3, "Sơ trung cấp", "Kể chuyện đã qua, nói kế hoạch"], [4, "Trung cấp", "Nêu ý kiến và giải thích lý do"], [5, "Trung cao cấp", "Bàn chủ đề rộng, nói tinh tế hơn"], [6, "Cao cấp", "Diễn đạt chính xác, nhiều sắc thái"]];
  const MODES = [["def", "Mặc định", "Xem nghĩa tiếng Việt rồi gõ câu tiếng Trung", "keyboard"], ["listen", "Luyện nghe", "Chỉ nghe câu, không hiện nghĩa, rồi gõ lại", "headphones"], ["shadow", "Nghe & nói", "Nghe, gõ lại, rồi đọc theo và ghi âm (bản ghi chỉ nằm trên máy)", "mic"]];
  const lvStat = {};   // cache thống kê từng cấp
  let DATA = null, loadP = null, cur = null, curL = 0;

  function load() {
    if (DATA) return Promise.resolve(DATA);
    return loadP || (loadP = new Promise((res) => { const s = document.createElement("script"); s.src = "data/topic-sents.js?v=1"; s.onload = s.onerror = async () => { DATA = window.TOPICS || []; try { if (window.ExtraSents) await ExtraSents.merge(DATA); } catch (e) {} res(DATA); }; document.head.appendChild(s); }));
  }
  // Xếp câu từ dễ đến khó (cấp HSK của từ khó nhất, rồi độ dài), gắn nhãn cấp gợi ý; chỉ tính một lần cho mỗi chủ đề
  function prep(t) {
    if (t._p) return t;
    const arr = t.s.map(([zh, vi]) => ({ zh, vi, lv: Math.min(6, Study.sentLv(zh)) })).sort((a, b) => a.lv - b.lv || a.zh.length - b.zh.length || (a.zh < b.zh ? -1 : 1));
    t._p = arr; t._lessons = []; for (let i = 0; i < arr.length; i += SIZE) t._lessons.push(arr.slice(i, i + SIZE));
    const ls = arr.map((x) => x.lv).sort((a, b) => a - b), lo = ls[Math.floor(ls.length * 0.1)] || 1, hi = ls[Math.floor(ls.length * 0.85)] || lo;
    t._hsk = lo === hi ? "HSK " + lo : "HSK " + lo + "–" + hi;
    return t;
  }
  const key = (t, k) => "tp:" + t.id + ":" + k;
  function stat(t) {
    let fin = 0, part = 0;
    t._lessons.forEach((_, k) => { const p = Study.progOf(key(t, k)); if (p && p.n) { const dn = [...p.d].filter((c) => c !== "0").length; if (p.i >= p.n) fin++; else part += dn / p.n; } });
    const n = t._lessons.length; return { fin, n, pct: n ? Math.round(((fin + part) / n) * 100) : 0, started: fin + part > 0 };
  }
  const bar = (pct) => `<span class="stbar"><i style="width:${pct}%"></i></span>`;
  const crumbsHome = () => [];   // trang chính là một mục riêng trên menu (tab "type")

  // ---------- Trang chính ----------
  async function home() { if (window.AppKit && AppKit.setTab) AppKit.setTab("type");
    AppKit.show(crumbsHome(), `<div class="dict"><section class="pcard tone-blue"><p class="note">Đang chuẩn bị…</p></section></div>`);
    await Study.ready(); await load();
    DATA.forEach(prep);
    const T = tp(), last = T.last, curLv = ui().lv || 1;
    const hero = `<section class="pcard tone-blue tp-hero"><div class="tp-hd"><span class="tp-hi">${pic("road") || ""}</span><div><h2>Học qua gõ câu</h2><div class="tp-pills"><span>${ic("headphones")} Nghe trước, gõ sau</span><span>${ic("circle-check")} Chấm từng từ khi gõ</span><span>${ic("list-checks")} Ba chế độ tùy chọn</span></div></div><button type="button" class="primary tp-go" data-act="tp-go">${last ? "Học tiếp" : "Bắt đầu"} ${ic("chevron-right")}</button></div></section>`;
    const lvCards = LVS.map(([n, name, desc]) => {
      const s = lvStat[n], pct = s && s.lessons ? Math.round(((s.fin + (s.part || 0)) / s.lessons) * 100) : 0, on = n === curLv && (!last || last.t === "lv");
      return `<button type="button" class="tp-lv ${on ? "on" : ""}" data-act="tp-lv" data-v="${n}">${on ? `<em class="tp-now">Đang học</em>` : ""}<span class="tp-badge">HSK ${n}</span><b>${esc(name)}</b><small>${esc(desc)}</small><i class="tp-cnt" data-lvn="${n}">${s ? s.sents.toLocaleString("vi-VN") + " câu" : "…"}</i>${bar(pct)}<span class="tp-foot" data-lvf="${n}">${s ? (s.fin || s.done ? "Đã xong " + s.fin + "/" + s.lessons + " bài" : "Chưa bắt đầu") : ""}</span></button>`;
    }).join("");
    const groups = GROUPS.map(([g, title, icon, tone]) => {
      const ts = DATA.filter((t) => t.g === g);
      return `<section class="pcard ${tone} tp-grp"><header class="pc-h"><span class="pc-i">${pic(icon)}</span><h2>${title}</h2><small class="tp-sets">${ts.length} bộ</small></header><div class="tp-grid">${ts.map((t) => { const s = stat(t); return `<button type="button" class="tp-tile" data-act="tp-open" data-v="${t.id}"><span class="tp-ti">${pic(t.ic)}</span><span class="tp-tx"><b>${esc(t.n)}</b><small>${t.s.length} câu · ${t._hsk}</small>${s.started ? `${bar(s.pct)}<small class="tp-pc">Đã gõ ${s.pct}%</small>` : ""}</span></button>`; }).join("")}</div></section>`;
    }).join("");
    AppKit.show(crumbsHome(), `<div class="dict tpl">${hero}<section class="pcard tone-green tp-grp"><header class="pc-h"><span class="pc-i">${pic("road")}</span><h2>Lộ trình đề xuất</h2></header><div class="tp-lvs">${lvCards}</div></section>${groups}</div>`);
    fillLv();
  }
  // Số câu và tiến độ từng cấp (tính lần lượt nền, cập nhật thẻ khi có)
  async function fillLv() {
    for (const [n] of LVS) {
      try { if (!lvStat[n] || lvStat[n].fresh !== 1) { const s = await Study.tsStat(n); s.fresh = 1; lvStat[n] = s; setTimeout(() => { if (lvStat[n]) lvStat[n].fresh = 0; }, 20000); } } catch (e) { continue; }
      const s = lvStat[n], c = document.querySelector(`[data-lvn="${n}"]`), f = document.querySelector(`[data-lvf="${n}"]`); if (!c) return;
      c.textContent = s.sents.toLocaleString("vi-VN") + " câu";
      const card = c.closest(".tp-lv"), pct = s.lessons ? Math.round(((s.fin + (s.part || 0)) / s.lessons) * 100) : 0;
      const b = card && card.querySelector(".stbar i"); if (b) b.style.width = Math.min(100, pct) + "%";
      if (f) f.textContent = s.fin || s.done ? "Đã xong " + s.fin + "/" + s.lessons + " bài" : "Chưa bắt đầu";
    }
  }

  // ---------- Trang một bộ chủ đề ----------
  async function openTopic(id) {
    await Study.ready(); await load(); DATA.forEach(prep);
    const t = DATA.find((x) => x.id === (id || cur)); if (!t) return home();
    cur = t.id; tp().last = { t: "tp", id: t.id }; Core.save();
    const tm = ui().tmode || "def", s = stat(t);
    const cards = t._lessons.map((L, k) => {
      const p = Study.progOf(key(t, k)), ok = !!(p && p.n), done = ok ? [...p.d].filter((c) => c !== "0").length : 0, fin = ok && p.i >= p.n, pct = ok && p.n ? Math.round((done / p.n) * 100) : 0, lo = Math.min(...L.map((x) => x.lv)), hi = Math.max(...L.map((x) => x.lv));
      return `<button type="button" class="tslesson ${fin ? "fin" : done ? "go" : ""}" data-act="tp-l" data-v="${k}"><b>Bài ${k + 1}</b><small>${L.length} câu · HSK ${lo === hi ? lo : lo + "–" + hi}</small>${bar(pct)}<em>${fin ? "Đã xong" : done ? done + "/" + p.n : "Chưa học"}</em></button>`;
    }).join("");
    AppKit.show([["Học qua gõ câu", "st-typesent"], [t.n]], `<div class="dict tpl"><section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${pic(t.ic)}</span><h2>${esc(t.n)}</h2></header>
      <p class="note">${t.s.length} câu xếp từ dễ đến khó (${t._hsk}), mỗi bài ${SIZE} câu. Mỗi câu đi từ từng từ, đến cụm, rồi cả câu; gõ chữ Hán hoặc pinyin đều được. Đã gõ ${s.pct}%.</p>
      <div class="tsmodes">${MODES.map(([k, ti, d, i]) => `<button type="button" class="tsmode ${tm === k ? "on" : ""}" data-act="tp-mode" data-v="${k}"><span>${ic(i)}</span><b>${ti}</b><small>${d}</small></button>`).join("")}</div>
      <div class="tslessons">${cards}</div></section></div>`);
  }
  function start(k, resume) {
    const t = DATA && DATA.find((x) => x.id === cur); if (!t || !t._lessons[k]) return home();
    curL = k; tp().last = { t: "tp", id: t.id }; Core.save();
    Study.topicStart({ key: key(t, k), title: "Bài " + (k + 1), sents: t._lessons[k], topic: t.id, tname: t.n }, resume);
  }

  function register() {
    const A = AppKit.actions;
    A["tp-open"] = (v) => { openTopic(v || cur || (tp().last && tp().last.id)); };
    A["tp-l"] = (v) => { const t = DATA && DATA.find((x) => x.id === cur); if (!t) return; const p = Study.progOf(key(t, +v)); start(+v, !!(p && p.i > 0 && p.i < p.n)); };
    A["tp-redo"] = () => start(curL, false);
    A["tp-next"] = () => { const t = DATA && DATA.find((x) => x.id === cur); if (t && t._lessons[curL + 1]) start(curL + 1, false); else openTopic(cur); };
    A["tp-lv"] = (v) => { tp().last = { t: "lv", lv: +v }; Core.save(); AppKit.actions["st-lv-typesent"](v); };
    A["tp-mode"] = (v) => { ui().tmode = v; Core.save(); openTopic(cur); };
    A["tp-go"] = async () => {
      const l = tp().last; await load();
      if (l && l.t === "tp") { cur = l.id; openTopic(l.id); }
      else A["tp-lv"](ui().lv || 1);
    };
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  return { home, open: openTopic, load };
})();
window.TopicLab = TopicLab;
