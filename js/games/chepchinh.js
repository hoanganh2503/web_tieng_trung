// Nghe & Gõ (dictation): nghe máy đọc một từ rồi gõ pinyin (không cần dấu). Có nút gợi ý chữ Hán.
Games.chepchinh = {
  diff: true,
  diffNote: ["6 chữ cần chép.", "8 chữ cần chép.", "10 chữ cần chép."],
  id: "chepchinh", name: "Nghe & Gõ", icon: "⌨️", cat: "vocab",
  desc: "Nghe từ và gõ lại pinyin (không cần dấu). Cần máy đọc tiếng Trung.",
  available: (u) => u.words.length >= 4,
  start(root, words, done) {
    if (!Core.hasVoice()) {
      root.innerHTML = `<div class="warn"><b>Trình duyệt chưa có giọng đọc tiếng Trung.</b><br>Hãy dùng Chrome hoặc Edge.<br><br><button id="x" class="primary">Quay lại</button></div>`;
      root.querySelector("#x").onclick = () => done({ correct: 0, total: 0, stars: 0, aborted: true });
      return;
    }
    const items = Core.shuffle(words.filter((w) => !/\//.test(w.p))).slice(0, Core.dpick([6, 8, 10]));
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let i = 0, correct = 0, hint = false, locked = false;
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox"><button class="spk" id="spk">${ic("volume-2")}</button><div class="big" id="zh" style="min-height:1.2em"></div><div class="py" id="vi">Nghe và gõ pinyin</div></div>
      <input id="in" class="typein" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ pinyin, ví dụ: nihao">
      <div class="row"><button id="hint">${ic("lightbulb")} Gợi ý</button><button id="ok" class="primary">Kiểm tra</button></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    function load() {
      if (i >= items.length) return done({ correct, total: items.length, stars: correct >= items.length * 0.9 ? 3 : correct >= items.length * 0.65 ? 2 : correct >= 1 ? 1 : 0, win: true });
      locked = false; hint = false; $("#in").value = ""; $("#in").classList.remove("bad"); $("#zh").textContent = ""; $("#vi").textContent = "Nghe và gõ pinyin"; $("#fb").innerHTML = "&nbsp;";
      $("#r").textContent = `Từ ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#in").focus(); setTimeout(() => Core.speak(items[i].z), 30);
    }
    function check() {
      if (locked) return; const w = items[i], v = Core.norm($("#in").value);
      if (!v) return; locked = true;
      const accept = w.p.split(/[\/、,;]/).map(Core.norm), ok = accept.includes(v);
      Core.record(w, ok && !hint); Core.sfx(ok);
      if (ok) correct += hint ? 0.5 : 1;
      $("#zh").textContent = w.z; $("#vi").textContent = `${w.p} · ${w.sv}`;
      $("#fb").innerHTML = ok ? (hint ? "✓ Đúng (có gợi ý, tính nửa điểm)" : "✓ Chính xác!") : `✗ Đáp án: <b>${esc(w.p)}</b>`;
      i++; Core.proceed(root, load);
    }
    $("#spk").onclick = () => Core.speak(items[i].z);
    $("#hint").onclick = () => { hint = true; $("#zh").textContent = items[i].z; $("#in").focus(); };
    $("#ok").onclick = check;
    $("#in").addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
    root._cleanup = () => Core.stopSpeak();
    load();
  },
};
