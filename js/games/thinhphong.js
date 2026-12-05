Games.thinhphong = {
  diff: true,
  diffNote: ["6 từ cần nghe.", "10 từ cần nghe.", "14 từ cần nghe."],
  id: "thinhphong", name: "Thính Phong", icon: "🎧",
  desc: "Nghe một từ và đoán thanh điệu (1, 2, 3, 4 hoặc thanh nhẹ). Từ lấy trong Unit, ưu tiên các từ có giọng thu sẵn.",
  start(root, words, done) {
    if (!Core.hasVoice() && !Object.keys(window.AUDIO_IDX || {}).length) {
      root.innerHTML = `<div class="warn"><b>Trình duyệt chưa có giọng đọc tiếng Trung.</b><br>
        Hãy mở bằng Chrome hoặc Edge. Trên Windows: Settings → Time &amp; language → Speech → thêm giọng "Chinese (Simplified)".<br><br>
        <button id="x" class="primary">Quay lại</button></div>`;
      root.querySelector("#x").onclick = () => done({ correct: 0, total: 0, stars: 0, aborted: true });
      return;
    }
    // Thanh điệu của từng chữ: dựa vào các dấu thanh trong pinyin, theo thứ tự. Chỉ lấy từ mà mọi chữ đều có dấu thanh (hoặc từ một chữ thanh nhẹ), để đáp án luôn chắc chắn đúng.
    const MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, nz = (z) => [...z].filter((c) => /[一-鿿]/.test(c)).length;
    const toneList = (w) => { if (/[\s\/,;，、]/.test(w.p)) return null; const k = nz(w.z); if (!k || k > 4) return null; const m = w.p.normalize("NFC").match(MARK) || []; if (k === 1) return [m.length ? Core.tone(w.p) : 5]; return m.length === k ? m.map((c) => Core.tone(c)) : null; };
    const make = (list) => { const out = []; list.forEach((w) => { const t = toneList(w); if (t) out.push({ w, t, k: Math.floor(Math.random() * t.length) }); }); return out; };
    let pool = make(Core.shuffle(words));
    pool = pool.filter((x) => Core.hasAI(x.w.z)).concat(pool.filter((x) => !Core.hasAI(x.w.z)));   // từ có giọng thu sẵn đứng trước
    const NQ = Core.dpick([6, 10, 14]), chosen = pool.slice(0, NQ);
    if (chosen.length < 6) { const have = new Set(chosen.map((x) => x.w.z)); make(Core.shuffle(Core.poolFor(words))).filter((x) => !have.has(x.w.z)).slice(0, NQ - chosen.length).forEach((x) => chosen.push(x)); }
    Core.preload(chosen.map((x) => x.w.z));
    const labels = [["1", "―", "Thanh 1"], ["2", "↗", "Thanh 2"], ["3", "↘↗", "Thanh 3"], ["4", "↘", "Thanh 4"], ["5", "•", "Thanh nhẹ"]];
    root.innerHTML = `
      <div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox"><button class="spk" id="spk">${ic("volume-2")}</button><div class="py" id="ask">Âm này mang thanh mấy?</div></div>
      <div class="tones" id="tones">${labels.map((l) => `<button class="tone" data-t="${l[0]}"><b>${l[1]}</b><small>${l[2]}</small></button>`).join("")}</div>
      <div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    let i = 0, correct = 0, streak = 0, locked = false, cur = null;

    function round() {
      if (i >= chosen.length) {
        return done({ correct, total: chosen.length, stars: correct >= NQ * 0.9 ? 3 : correct >= NQ * 0.7 ? 2 : correct >= NQ * 0.4 ? 1 : 0, win: true });
      }
      cur = chosen[i]; locked = false;
      $("#r").textContent = `Câu ${i + 1}/${chosen.length}`;
      $("#s").textContent = `Chuỗi: ${streak}`;
      $("#fb").innerHTML = "&nbsp;";
      const n = cur.t.length;
      $("#ask").textContent = n === 1 ? "Âm này mang thanh mấy?" : `Từ ${n} chữ: chữ thứ ${cur.k + 1} mang thanh mấy?`;
      root.querySelectorAll(".tone").forEach((b) => b.classList.remove("right", "wrong"));
      Core.speak(cur.w.z);
      Core.preload(chosen.slice(i + 1, i + 3).map((x) => x.w.z));
    }
    $("#spk").onclick = () => cur && Core.speak(cur.w.z);
    root.querySelectorAll(".tone").forEach((b) => {
      b.onclick = () => {
        if (locked) return;
        locked = true;
        const w = cur.w, want = cur.t[cur.k], got = Number(b.dataset.t), ok = want === got;
        Core.record(w, ok); Core.sfx(ok);
        if (ok) { correct++; streak++; b.classList.add("right"); } else { streak = 0; b.classList.add("wrong"); root.querySelector(`.tone[data-t="${want}"]`).classList.add("right"); }
        $("#s").textContent = `Chuỗi: ${streak}`;
        $("#fb").textContent = `${ok ? "✓" : "✗"} ${w.p} · ${w.z} · ${w.sv}`;
        i++;
        Core.proceed(root, round);
      };
    });
    round();
  },
};