// Từ vựng & Phát âm: bộ từ đề xuất theo chủ đề, theo cấp HSK, bộ từ của bạn. Ôn bằng thẻ nhớ ngắt quãng (js/review.js).
// Dữ liệu từ không có nhãn chủ đề, nên chủ đề được gán bằng từ khóa trong nghĩa tiếng Việt: một từ có thể thuộc nhiều chủ đề.
const Voc = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ui = () => { const u = Core.S.ui; const v = u.vocab || (u.vocab = {}); v.sets = v.sets || []; return v; };
  const crumbs = (t) => [[(window.AppKit && AppKit.rootLabel ? AppKit.rootLabel() : "Quay lại"), "tab-root"], ...(t ? [["Từ vựng", "vc-home"], [t]] : [["Từ vựng"]])];
  const TOPICS = [
    { id: "travel", t: "Du lịch", d: "Đi lại, khách sạn, vé, địa điểm.", i: "map", re: /du lịch|khách sạn|sân bay|chuyến bay|máy bay|hộ chiếu|hành lý|vé\b|tàu|xe buýt|xe khách|tham quan|cảnh|đặt phòng|bản đồ|đường phố|ga\b|thành phố|nước ngoài|xuất cảnh|nhập cảnh|đi lại/ },
    { id: "food", t: "Ẩm thực", d: "Đồ ăn, thức uống, nhà hàng, nấu nướng.", i: "utensils", re: /\bcơm\b|\bmón\b|\bthịt\b|\brau\b|trái cây|hoa quả|\bcá\b|\btrà\b|cà phê|nhà hàng|bếp|nấu|\bbánh\b|\bsữa\b|đồ ăn|bữa|\bđói\b|\bngon\b|\bmì\b|canh|\brượu\b|\bbia\b|\btáo\b|\bchuối\b|\bđũa\b|\bbát\b|thực đơn|\bấm\b/ },
    { id: "health", t: "Sức khỏe", d: "Cơ thể, bệnh, thuốc, bệnh viện.", i: "heart-pulse", re: /bệnh|bác sĩ|thuốc|\bđau\b|\bkhỏe\b|\bốm\b|cảm cúm|cảm lạnh|\bsốt\b|cơ thể|thể dục|tập luyện|y tế|phẫu thuật|\bmắt\b|\btim\b|\bmáu\b|sức khỏe|\bmệt\b|\bđầu\b/ },
    { id: "biz", t: "Kinh doanh", d: "Công ty, tiền bạc, mua bán, hợp đồng.", i: "briefcase", re: /công ty|kinh doanh|\btiền\b|mua bán|thương mại|\bgiá\b|hợp đồng|lương|thị trường|đầu tư|khách hàng|ngân hàng|doanh nghiệp|sản xuất|thương hiệu|lợi nhuận|kế toán|quản lý|xuất khẩu|nhập khẩu|hàng hóa|tài chính|\bthuế\b/ },
    { id: "tech", t: "Công nghệ", d: "Máy tính, mạng, điện thoại, ứng dụng.", i: "cpu", re: /máy tính|điện thoại|mạng|internet|phần mềm|điện tử|công nghệ|dữ liệu|ứng dụng|e-?mail|thư điện tử|màn hình|bàn phím|robot|máy ảnh|kỹ thuật|điện thoại|trực tuyến|tải xuống|wifi|mật khẩu/ },
    { id: "edu", t: "Giáo dục", d: "Trường học, thi cử, học tập.", i: "graduation-cap", re: /\bhọc\b|trường học|giáo viên|\bthầy\b|sinh viên|\blớp\b|\bthi\b|kỳ thi|bài tập|đại học|tốt nghiệp|giáo dục|kiến thức|môn học|nghiên cứu|thư viện|lên lớp/ },
    { id: "env", t: "Môi trường", d: "Thiên nhiên, thời tiết, khí hậu, động vật.", i: "leaf", re: /môi trường|thiên nhiên|khí hậu|ô nhiễm|\bcây\b|\bsông\b|\bbiển\b|\bnúi\b|thời tiết|\bmưa\b|\bgió\b|\btuyết\b|động vật|bảo vệ|năng lượng|\bđất\b|\bhoa\b|\bchim\b|\bmèo\b|\bchó\b|mặt trời|trái đất|không khí|rừng/ },
    { id: "life", t: "Đời sống", d: "Gia đình, nhà cửa, quần áo, sinh hoạt.", i: "home", re: /gia đình|\bnhà\b|quần áo|\báo\b|giặt|\bcha\b|\bmẹ\b|hàng xóm|đồ dùng|sinh hoạt|mua sắm|cửa hàng|\bgiày\b|dọn dẹp|bố mẹ|\bxe\b/ },
  ];
  // \b của JS không hiểu chữ có dấu, nên đổi sang ranh giới theo chữ cái Unicode
  TOPICS.forEach((tp) => { tp.re = new RegExp(tp.re.source.replace(/(^|\|)\\b/g, "$1(?<!\\p{L})").replace(/\\b/g, "(?!\\p{L})"), "u"); });
  let all = null, allP = null; const byTopic = {};
  const ready = () => allP || (allP = Promise.all([1, 2, 3, 4, 5, 6, 7].map((n) => Core.ensureLevel(n))).then((ls) => {
    // HSK 5, 6 chưa có tệp từ riêng (data/hsk5.js, hsk6.js): lấy từ các Unit HSK 5, 6 của giáo trình HSK 2.0
    ls = ls.map((a, i) => { if (a && a.length) return a; try { const out = [], sk = new Set(); Core.units("std", i + 1).forEach((u) => (u.words || []).forEach((w) => { if (!sk.has(w.k)) { sk.add(w.k); out.push(Object.assign({}, w, { lvl: w.lvl || i + 1 })); } })); return out; } catch (e) { return a || []; } });
    all = ls; const seen = new Set();
    ls.forEach((a) => a.forEach((w) => {
      if (seen.has(w.k)) return; seen.add(w.k); const v = String(w.sv || w.v || "").toLowerCase(); if (!v || w.z.length > 4) return;
      TOPICS.forEach((tp) => { if (tp.re.test(v)) (byTopic[tp.id] || (byTopic[tp.id] = [])).push(w); });
    }));
  }));
  const learned = (ws) => ws.filter((w) => { const m = Core.S.mem[w.k]; return m && m.b >= 3; }).length;
  const pct = (ws) => (ws.length ? Math.round((learned(ws) / ws.length) * 100) : 0);
  const bar = (p) => `<span class="vcbar"><i style="width:${p}%"></i></span>`;
  const dueN = () => Core.dueCount();
  const hasSI = () => typeof SICON !== "undefined";
  const sIcon = (s) => (hasSI() && s && SICON.has(s.icon) ? SICON.get(s.icon) : picOr("notebook-pen"));
  const lvBadge = (ws) => { const m = ws.length ? Math.round(ws.reduce((a, w) => a + (w.lvl || 1), 0) / ws.length) : 1; return "HSK " + m; };

  async function home() {
    AppKit.show(crumbs(), `<div class="dict"><p class="note">Đang tải bộ từ…</p></div>`); await ready();
    const mine = ui().sets, n = dueN();
    const topic = (tp) => { const ws = byTopic[tp.id] || [], p = pct(ws); return `<button type="button" class="vctopic" data-act="vc-set" data-v="t:${tp.id}"><span class="vci">${picOr(tp.i)}</span><div><b>${tp.t}</b><small>${tp.d}</small><div class="vcmeta"><em>${lvBadge(ws)}</em><span>${p}%</span><u>${ws.length} từ</u></div>${bar(p)}</div></button>`; };
    const lv = (i) => { const ws = all[i - 1] || [], p = pct(ws); return `<button type="button" class="vclv" data-act="vc-set" data-v="l:${i}"><em>HSK ${i}</em><b>${ws.length} từ</b><small>${p}% đã học</small>${bar(p)}</button>`; };
    AppKit.show(crumbs(), `<div class="dict vc">
      <section class="pcard tone-green"><header class="pc-h"><span class="pc-i">${picOr("repeat")}</span><h2>Hôm nay cần ôn</h2><span class="tsb">${n} từ</span></header>
        <p class="note">${n ? "Thẻ nhớ lặp lại ngắt quãng: hiện chữ, tự nhớ nghĩa, rồi chọn Quên rồi, Mơ hồ, Đã nhớ hoặc Quá dễ." : "Hôm nay không còn từ đến hạn. Học một bộ từ bên dưới để có thêm từ ôn."}</p>
        <div class="row"><button type="button" class="primary" data-act="rv-start" ${n ? "" : "disabled"}>Ôn ngay</button><button type="button" class="ghost" data-act="py">${ic("languages")} Bảng pinyin &amp; thanh điệu</button></div></section>
      <section class="pcard tone-yellow"><header class="pc-h"><span class="pc-i">${picOr("layers")}</span><h2>Bộ từ vựng đề xuất</h2><span class="tsb">${TOPICS.length} chủ đề</span></header><div class="vcgrid">${TOPICS.map(topic).join("")}</div></section>
      <section class="pcard tone-blue"><header class="pc-h"><span class="pc-i">${picOr("target")}</span><h2>Theo mục tiêu thi</h2></header><p class="note">Từ vựng theo cấp HSK của giáo trình trong web.</p><div class="vclvs">${[1, 2, 3, 4, 5, 6, 7].map(lv).join("")}</div></section>
      <section class="pcard tone-peach"><header class="pc-h"><span class="pc-i">${picOr("notebook-pen")}</span><h2>Của bạn</h2></header>
        ${mine.length ? `<div class="vcgrid">${mine.map((s) => { const ws = setWords(s), p = pct(ws); return `<button type="button" class="vctopic" data-act="vc-set" data-v="m:${esc(s.id)}"><span class="vci">${sIcon(s)}</span><div><b>${esc(s.title)}</b><small>Bộ từ của bạn</small><div class="vcmeta"><em>${lvBadge(ws)}</em><span>${p}%</span><u>${ws.length} từ</u></div>${bar(p)}</div></button>`; }).join("")}</div>` : `<p class="trempty">Bạn chưa có bộ từ nào.</p>`}
        <div class="row"><button type="button" class="primary" data-act="vc-new">Tạo bộ từ riêng</button></div></section></div>`);
  }
  const dictAll = () => { const m = new Map(); (all || []).forEach((a) => a.forEach((w) => { if (!m.has(w.z)) m.set(w.z, w); })); return m; };
  const setWords = (s) => { const m = dictAll(); return (s.zs || []).map((z) => m.get(z)).filter(Boolean); };

  let cur = null;   // bộ đang xem {title, ws, key, mine}
  function resolve(v) {
    const [k, id] = String(v).split(/:(.*)/);
    if (k === "t") { const tp = TOPICS.find((x) => x.id === id); return tp && { title: tp.t, ws: byTopic[id] || [], key: v }; }
    if (k === "l") return { title: "HSK " + id, ws: all[+id - 1] || [], key: v };
    if (k === "m") { const s = ui().sets.find((x) => x.id === id); return s && { title: s.title, ws: setWords(s), key: v, mine: s.id }; }
  }
  const LIMIT = 40;
  async function setView(v, off) {
    await ready(); cur = resolve(v); if (!cur) return home(); const ws = cur.ws, start = off || 0, p = pct(ws);
    const page = ws.slice(start, start + LIMIT);
    AppKit.show(crumbs(cur.title), `<div class="dict vc"><section class="pcard tone-yellow"><header class="pc-h"><span class="pc-i">${cur.mine ? sIcon(ui().sets.find((x) => x.id === cur.mine)) : picOr("layers")}</span><h2>${esc(cur.title)}</h2><span class="tsb">${ws.length} từ · ${p}%</span></header>${bar(p)}
      <div class="row"><button type="button" class="primary" data-act="vc-study" data-v="${esc(v)}" ${ws.length ? "" : "disabled"}>Ôn bộ này (10 từ)</button><button type="button" class="ghost" data-act="vc-home">Quay lại</button>${cur.mine ? `<button type="button" class="ghost" data-act="vc-edit" data-v="${esc(cur.mine)}">${ic("pencil-line")} Sửa bộ</button><button type="button" class="ghost danger" data-act="vc-del" data-v="${esc(cur.mine)}">Xóa bộ</button>` : ""}</div>
      <ul class="vcwords">${page.map((w) => { const m = Core.S.mem[w.k]; return `<li class="${m && m.b >= 3 ? "ok" : ""}"><button type="button" class="vcw" data-act="vc-word" data-v="${esc(w.z)}"><b class="zh">${esc(w.z)}</b><span>${esc(w.p || "")}</span><small>${esc(w.sv || w.v || "")}</small></button></li>`; }).join("") || `<li class="trempty">Bộ này chưa có từ.</li>`}</ul>
      ${ws.length > LIMIT ? `<div class="row">${start > 0 ? `<button type="button" class="ghost" data-act="vc-page" data-v="${esc(v)}|${start - LIMIT}">Trang trước</button>` : ""}${start + LIMIT < ws.length ? `<button type="button" class="ghost" data-act="vc-page" data-v="${esc(v)}|${start + LIMIT}">Trang sau</button>` : ""}<small>${start + 1}-${Math.min(ws.length, start + LIMIT)} / ${ws.length}</small></div>` : ""}</section></div>`);
  }
  // Chọn 10 từ chưa thuộc (ưu tiên từ chưa gặp, rồi từ hộp thấp) để ôn
  function pick10(ws) {
    const sc = (w) => { const m = Core.S.mem[w.k]; return m ? m.b : 0; };
    return ws.slice().sort((a, b) => sc(a) - sc(b) || (a.lvl || 1) - (b.lvl || 1)).slice(0, 10);
  }
  let pick = "book", editId = null;
  const iconGrid = () => (hasSI() ? `<div class="pfield"><small>Chọn icon</small><div class="sipick" role="radiogroup" aria-label="Chọn icon cho bộ từ">${SICON.list.map(([k, t]) => `<button type="button" class="sib${k === pick ? " on" : ""}" role="radio" aria-checked="${k === pick}" data-act="vc-icon" data-v="${k}" title="${t}" aria-label="${t}">${SICON.get(k)}</button>`).join("")}</div></div>` : "");
  function newSet(msg, id) {
    if (id !== undefined) editId = id || null;
    const s = editId ? ui().sets.find((x) => x.id === editId) : null; if (editId && !s) editId = null;
    if (!msg) pick = (s && s.icon) || "book";
    const ttl = s ? "Sửa bộ từ" : "Tạo bộ từ riêng";
    AppKit.show(crumbs(s ? "Sửa bộ từ" : "Tạo bộ từ"), `<div class="dict vc"><section class="pcard tone-peach"><header class="pc-h"><span class="pc-i" id="vc-ic">${hasSI() && SICON.has(pick) ? SICON.get(pick) : picOr("notebook-pen")}</span><h2>${ttl}</h2></header>
      <p class="note">Gõ hoặc dán các từ tiếng Trung, cách nhau bằng dấu cách, dấu phẩy hoặc xuống dòng. Chỉ nhận từ có trong từ điển HSK của web.${msg ? ` <b>${esc(msg)}</b>` : ""}</p>
      <label class="pfield"><small>Tên bộ</small><input id="vc-title" class="typein" maxlength="40" placeholder="Ví dụ: Từ trong phim" value="${s ? esc(s.title) : ""}"></label>
      ${iconGrid()}
      <label class="pfield"><small>Danh sách từ</small><textarea id="vc-words" rows="6" class="typein trta" placeholder="你好 谢谢 朋友">${s ? esc((s.zs || []).join(" ")) : ""}</textarea></label>
      <div class="row"><button type="button" class="primary" data-act="vc-new-go">${s ? "Lưu bộ" : "Tạo bộ"}</button><button type="button" class="ghost" data-act="${s ? "vc-set" : "vc-home"}"${s ? ` data-v="m:${esc(s.id)}"` : ""}>Quay lại</button></div></section></div>`);
  }
  function pickIcon(k) {
    if (!hasSI() || !SICON.has(k)) return; pick = k;
    document.querySelectorAll(".sipick .sib").forEach((b) => { const on = b.dataset.v === k; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    const h = document.getElementById("vc-ic"); if (h) h.innerHTML = SICON.get(k);
  }
  async function newGo() {
    await ready(); const txt = (document.getElementById("vc-words") || {}).value || "", title = ((document.getElementById("vc-title") || {}).value || "").trim() || "Bộ từ của tôi";
    const m = dictAll(), zs = [...new Set(txt.split(/[\s,，、;；]+/).filter(Boolean))], ok = zs.filter((z) => m.has(z)), miss = zs.length - ok.length;
    if (!ok.length) return newSet("Chưa có từ nào khớp từ điển.");
    const U = ui(); const old = editId && U.sets.find((x) => x.id === editId);
    let id;
    if (old) { Object.assign(old, { title, zs: ok, icon: pick }); id = old.id; }
    else { id = "s" + Date.now().toString(36); U.sets.push({ id, title, zs: ok, icon: pick, t: Date.now() }); }
    editId = null; Core.save(); AppKit.toast(`${old ? "Đã lưu" : "Đã tạo"} bộ ${ok.length} từ${miss ? `, bỏ ${miss} từ không có trong từ điển` : ""}.`); setView("m:" + id);
  }

  function register() {
    const A = AppKit.actions;
    A["vc-home"] = () => home();
    A["vc-set"] = (v) => setView(v);
    A["vc-page"] = (v) => { const [k, o] = String(v).split("|"); setView(k, +o); };
    A["vc-study"] = (v) => { const c = resolve(v) || cur; if (c && typeof Rev !== "undefined") Rev.start(pick10(c.ws), c.title); };
    A["vc-word"] = (v) => { if (typeof Dict !== "undefined" && Dict.open) Dict.open(v); };
    A["vc-new"] = () => newSet("", ""); A["vc-new-go"] = () => newGo();
    A["vc-edit"] = (v) => newSet("", v); A["vc-icon"] = (v) => pickIcon(v);
    A["vc-del"] = (v) => { const U = ui(); U.sets = U.sets.filter((s) => s.id !== v); Core.save(); home(); };
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  const note = () => "Bộ từ theo chủ đề, theo cấp HSK, bộ riêng của bạn";
  return { home, note, TOPICS, ready, icon: (id) => sIcon(ui().sets.find((x) => x.id === id)), words: (v) => { const c = resolve(v); return c ? c.ws : []; }, title: (v) => { const c = resolve(v); return c ? c.title : "Bộ thẻ"; }, topicSizes: () => TOPICS.map((t) => [t.t, (byTopic[t.id] || []).length]) };
})();
