// Thu Âm Chấm Điểm: nghe câu mẫu, đọc theo vào micro, nhận điểm phát âm và xem chữ nào chưa chuẩn.
Games.thuam = {
  diff: true,
  diffNote: ["4 câu.", "6 câu.", "8 câu."],
  id: "thuam", name: "Thu Âm Chấm Điểm", icon: "🎙️", cat: "reading",
  desc: "Đọc theo câu trong bài khóa, máy chấm điểm phát âm và chỉ ra chữ chưa chuẩn.",
  available: (u, ctx) => !!ctx && ctx.real && ctx.sents.some((s) => s.zh.length >= 3),
  start(root, words, done, u, ctx) {
    if (!Speech.supported) {
      root.innerHTML = `<div class="warn"><b>Trình duyệt này chưa hỗ trợ chấm giọng nói.</b><br>Hãy mở bằng Chrome hoặc Edge và cho phép dùng micro.<br><br><button id="x" class="primary">Quay lại</button></div>`;
      root.querySelector("#x").onclick = () => done({ correct: 0, total: 0, stars: 0, aborted: true });
      return;
    }
    const items = Core.fresh(ctx.sents.filter((s) => s.zh.length >= 3 && s.zh.length <= 30), Core.dpick([4, 6, 8]));
    let i = 0, tries = 0, total = 0, passed = 0, sum = 0, busy = false;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent"><div class="zhline" id="zh"></div><div class="py" id="py"></div><div class="py" id="vi"></div></div>
      <div class="row"><button id="hear">${ic("volume-2")} Nghe mẫu</button><button id="mic" class="primary big">${ic("mic")} Bấm để đọc</button></div>
      <div class="rres show" id="res"></div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (i >= items.length) {
        const avg = total ? sum / total : 0;
        return done({ correct: passed, total: items.length, stars: avg >= 85 ? 3 : avg >= 70 ? 2 : avg >= 45 ? 1 : 0, win: true });
      }
      const it = items[i]; tries = 0; busy = false;
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Điểm TB: ${total ? Math.round(sum / total) : "–"}`;
      $("#zh").textContent = (it.who ? it.who + "：" : "") + it.zh;
      $("#py").textContent = Core.noPy(words) ? "" : it.py || ""; $("#vi").textContent = it.vi || "";
      $("#res").innerHTML = ""; $("#mic").disabled = false; $("#mic").innerHTML = ic("mic") + " Bấm để đọc";
      setTimeout(() => Core.speak(it.zh), 30);
    }
    $("#hear").onclick = () => Core.speak(items[i].zh);
    $("#mic").onclick = async () => {
      if (busy) return;
      busy = true;
      const it = items[i], mic = $("#mic");
      try {
        const r = await Speech.session(mic, ic("mic") + " Nói", it.zh);
        tries++; total++; sum += r.score;
        const cls = r.score >= 80 ? "good" : r.score >= 50 ? "mid" : "low";
        Core.sfx(r.score >= 70);
        $("#res").innerHTML = `<div class="score ${cls}"><b>${r.score}</b><small>điểm</small></div>
          <div class="chk">${r.chars.map((c) => `<span class="${c.ok ? "ok" : "no"}">${esc(c.ch)}</span>`).join("")}</div>
          <div class="heard">${r.heard ? "Máy nghe được: " + esc(r.heard) : "Chưa nghe rõ."}</div>
          ${r.url ? `<div class="rrow"><button class="rtool" id="mine">▶ Nghe lại</button></div>` : ""}`;
        if (r.url) $("#mine").onclick = () => Speech.play(r.url);
        if (r.score >= 70) { passed++; i++; Core.proceed(root, next); }
        else if (tries >= 3) { i++; Core.proceed(root, next); }
        else { busy = false; mic.innerHTML = ic("mic") + " Thử lại"; }
      } catch (e) {
        busy = false;
        $("#res").innerHTML = `<span class="bad">${esc(Speech.errText(e))}</span>`;
      }
    };
    root._cleanup = () => Core.stopSpeak();
    next();
  },
};
