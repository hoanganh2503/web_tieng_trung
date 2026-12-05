// Giải thích vì sao chọn sai ở các trò điền từ: nghĩa của từ đúng và từ đã chọn, loại từ, gợi ý ngữ pháp cho trợ từ, từ chỉ năng lực, lượng từ...
const FillWhy = (() => {
  const H = {
    "会": "biểu thị năng lực học mà có được hoặc khả năng sẽ xảy ra; đứng trước động từ (我会说汉语).",
    "能": "biểu thị năng lực hoặc điều kiện cho phép; đứng trước động từ (我能来).",
    "可以": "biểu thị được phép hoặc có điều kiện làm gì; đứng trước động từ.",
    "想": "biểu thị muốn, định làm gì; đứng trước động từ (我想去).",
    "要": "biểu thị muốn hoặc cần, sắp làm gì; đứng trước động từ hoặc danh từ.",
    "的": "trợ từ kết cấu, nối định ngữ với danh từ để chỉ sở hữu hay tính chất (我的书).",
    "了": "trợ từ, đặt sau động từ hoặc cuối câu để chỉ hành động đã hoàn thành hoặc tình huống đã thay đổi.",
    "吗": "trợ từ nghi vấn, đặt cuối câu để biến câu trần thuật thành câu hỏi có/không.",
    "呢": "trợ từ ngữ khí, dùng cho câu hỏi tỉnh lược (你呢?) hoặc nhấn mạnh sự việc đang diễn ra.",
    "吧": "trợ từ ngữ khí, cuối câu để đề nghị, thúc giục hoặc phỏng đoán nhẹ nhàng.",
    "们": "hậu tố chỉ số nhiều cho người (我们, 你们, 同学们); không dùng sau số lượng cụ thể.",
    "着": "trợ từ, đặt sau động từ để chỉ trạng thái đang kéo dài.",
    "过": "trợ từ, đặt sau động từ để chỉ đã từng trải qua.",
    "在": "giới từ chỉ nơi chốn (在家) hoặc phó từ chỉ hành động đang diễn ra (在吃饭).",
    "不": "phó từ phủ định cho thói quen, ý muốn, hiện tại và tương lai.",
    "没": "phó từ phủ định cho việc đã xảy ra hay sở hữu (没有); không dùng 不 cho quá khứ.",
    "很": "phó từ chỉ mức độ, thường đứng trước tính từ làm vị ngữ (很好).",
    "都": "phó từ nghĩa là đều, tất cả; đứng sau chủ ngữ, trước động từ.",
    "也": "phó từ nghĩa là cũng; đứng sau chủ ngữ, trước động từ.",
    "和": "liên từ/giới từ nghĩa là và, cùng; nối hai danh từ hoặc đại từ.",
    "把": "giới từ đưa tân ngữ lên trước động từ để nhấn mạnh sự xử lý (我把书放在桌子上).",
    "被": "giới từ dùng cho câu bị động (书被他拿走了).",
    "比": "giới từ dùng để so sánh hơn (他比我高).",
  };
  const pos = (w) => String((w && w.t) || "").split("/")[0].trim();
  const hint = (z, w) => H[z] || (pos(w).indexOf("Lượng") === 0 ? "lượng từ, đặt giữa số từ và danh từ, mỗi danh từ đi với lượng từ riêng (一个人, 一本书)." : "");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // aw, cw: đối tượng từ (có thể null); az, cz: chữ Hán đáp án đúng và đã chọn
  function explain(az, aw, cz, cw) {
    const part = (z, w) => `<b>${esc(z)}</b>${w ? ` (${esc(w.p)}) = ${esc(w.sv)}` : ""}`;
    let s = `Chỗ trống cần ${part(az, aw)}.`;
    const ha = hint(az, aw); if (ha) s += ` ${esc(az)}: ${esc(ha)}`;
    s += `<br>Bạn chọn ${part(cz, cw)}`;
    const hc = hint(cz, cw), pa = pos(aw), pc = pos(cw);
    if (pa && pc && pa !== pc) s += `; đó là ${esc(pc.toLowerCase())}, còn chỗ này cần ${esc(pa.toLowerCase())}`;
    s += hc ? `. ${esc(cz)}: ${esc(hc)}` : ", nghĩa không hợp với câu này.";
    return s;
  }
  return { explain, esc };
})();
// Điền từ vào câu: câu ví dụ bị khuyết một từ của Unit, chọn từ đúng để hoàn thành.
Games.dientu = {
  id: "dientu", name: "Điền Từ Vào Câu", icon: "✍️", cat: "reading",
  desc: "Đọc câu và chọn từ còn thiếu. Có gợi ý nghĩa tiếng Việt của cả câu.",
  available: (u, ctx) => Core.readingSents(u.words, ctx).length >= 3,
  start(root, words, done, u, ctx) {
    const pool = Core.poolFor(words);
    const items = Core.fresh(Core.readingSents(words, ctx), 10);
    let i = 0, correct = 0, locked = false;
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent" id="q"></div><div class="opts" id="opts"></div><div class="msg" id="fb">&nbsp;</div><div class="row" id="hr"></div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (i >= items.length) return done({ correct, total: items.length, stars: correct >= items.length * 0.9 ? 3 : correct >= items.length * 0.7 ? 2 : correct >= items.length * 0.4 ? 1 : 0, win: true });
      locked = false;
      const it = items[i];
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#fb").innerHTML = "&nbsp;"; $("#hr").innerHTML = "";
      const blank = it.zh.replace(it.w.z, `<span class="blank">　　</span>`);
      $("#q").innerHTML = `<div class="zhline">${blank}</div><div class="py">${it.vi}</div>`;
      const opts = Core.shuffle([it.w, ...Core.distractors(it.w, pool, 3)]);
      const box = $("#opts"); box.innerHTML = "";
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt zh"; b.textContent = o.z;
        b.onclick = () => pick(b, o === it.w, it, o);
        box.appendChild(b);
      });
    }
    function pick(b, ok, it, o) {
      if (locked) return; locked = true;
      Core.record(it.w, ok); Core.sfx(ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === it.w.z) x.classList.add("right"); });
      if (ok) correct++; else b.classList.add("wrong");
      $("#q .blank").textContent = it.w.z; $("#q .blank").classList.add(ok ? "okfill" : "badfill");
      $("#fb").innerHTML = ok ? `✓ Đúng rồi! <small>${FillWhy.esc(it.py || "")}</small>` : `✗ ${FillWhy.explain(it.w.z, it.w, o.z, o)}<br><small>${FillWhy.esc(it.py || "")}</small>`;
      $("#hr").innerHTML = `<button type="button" class="rtool" id="hear">🔊 Nghe cả câu</button>`;
      $("#hear").onclick = () => Core.speak(it.zh);
      Core.speak(it.zh);
      i++;
      Core.proceed(root, next);
    }
    next();
  },
};
