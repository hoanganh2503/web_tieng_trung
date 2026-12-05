// Dịch Câu: xen kẽ Việt → Trung (xếp từ thành câu) và Trung → Việt (chọn bản dịch đúng).
// Câu lấy từ ví dụ của các từ đã học (Unit này và các Unit trước), ưu tiên từ của Unit và từ xuất hiện trong bài khóa, và loại các câu trùng nguyên văn với bài khóa.
Games.dichcau = {
  diff: true,
  diffNote: ["7 câu cần dịch.", "10 câu cần dịch.", "12 câu cần dịch."],
  id: "dichcau", name: "Dịch Câu", icon: "🌐", cat: "reading",
  desc: "Dịch câu Việt ↔ Trung. Câu mới, gần với bài khóa, chỉ dùng từ đã học.",
  pickItems(u, words) {
    const texts = (u && u.reading && u.reading.texts) || [];
    const lines = new Set(), tx = [];
    texts.forEach((t) => { tx.push(t.title || ""); t.lines.forEach((l) => { lines.add((l.zh || "").replace(/\s/g, "")); tx.push(l.zh || ""); }); });
    const inText = tx.join("");
    const mine = new Set(words.map((w) => w.z));
    const out = [];
    for (const s of Core.knownExamples(words)) {
      if (lines.has(s.zh.replace(/\s/g, ""))) continue;
      const toks = Core.segment(s.zh);
      if (toks.length < 3 || toks.length > 12) continue;
      let sc = Math.random() * 1.5;
      if (mine.has(s.w.z)) sc += 2;
      if (inText && inText.includes(s.w.z)) sc += 1.5;
      if (toks.some((t) => mine.has(t))) sc += 1;
      out.push({ ...s, toks, sc });
    }
    return out.sort((a, b) => b.sc - a.sc);
  },
  available(u) { return Games.dichcau.pickItems(u, u.words).length >= 6; },
  start(root, words, done, u, ctx) {
    const all = Games.dichcau.pickItems(u || { words }, (u && u.words) || words);
    const top = Core.shuffle(all.slice(0, 40)).slice(0, Core.dpick([7, 10, 12]));
    const items = top.map((s, k) => ({ ...s, dir: k % 2 === 0 ? "vz" : "zv" }));
    const pool = Core.poolFor(words).filter((w) => w.z.length <= 3 && !/[\/\s]/.test(w.z));
    const viWords = (t) => new Set(t.toLowerCase().replace(/[.,!?;:"“”]/g, "").split(/\s+/).filter(Boolean));
    let i = 0, correct = 0, locked = false, cur = null, chosen = [];
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent"><div class="py" id="tag"></div><div class="py big-vi" id="vi"></div><div class="zhline" id="zh"></div></div>
      <div id="vz"><div class="answer" id="ans"></div><div class="bank" id="bank"></div>
        <div class="row"><button id="undo">Xóa</button><button id="check" class="primary">Kiểm tra</button></div></div>
      <div class="opts one" id="opts"></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (i >= items.length) return done({ correct, total: items.length, stars: correct >= items.length * 0.9 ? 3 : correct >= items.length * 0.6 ? 2 : correct >= 1 ? 1 : 0, win: true });
      cur = items[i]; locked = false; chosen = [];
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`; $("#fb").innerHTML = "&nbsp;";
      const vz = cur.dir === "vz";
      $("#vz").style.display = vz ? "" : "none"; $("#opts").style.display = vz ? "none" : "";
      $("#tag").textContent = vz ? "Dịch sang tiếng Trung" : "Dịch sang tiếng Việt";
      $("#vi").textContent = vz ? cur.vi : ""; $("#zh").textContent = vz ? "" : cur.zh;
      if (vz) {
        const have = new Set(cur.toks);
        const extra = Core.shuffle(pool.filter((w) => !have.has(w.z))).slice(0, cur.toks.length >= 5 ? 3 : 2).map((w) => w.z);
        let order;
        do { order = Core.shuffle(cur.toks.concat(extra).map((t, k) => ({ t, k }))); } while (order.length > 1 && order.map((o) => o.t).join("") === cur.toks.join(""));
        cur.bank = order; render();
      } else {
        const mine = viWords(cur.vi);
        const cand = all.filter((s) => s.vi !== cur.vi).map((s) => { const v = viWords(s.vi); let n = 0; v.forEach((x) => { if (mine.has(x)) n++; }); return { s, n: n / Math.max(4, v.size) + Math.random() * 0.2 }; }).sort((a, b) => b.n - a.n);
        const wrong = [], seen = new Set([cur.vi]);
        for (const c of cand) { if (wrong.length >= 3) break; if (!seen.has(c.s.vi)) { seen.add(c.s.vi); wrong.push(c.s.vi); } }
        const box = $("#opts"); box.innerHTML = "";
        Core.shuffle([{ t: cur.vi, ok: true }, ...wrong.map((t) => ({ t, ok: false }))]).forEach((o) => {
          const b = document.createElement("button"); b.className = "opt long"; b.textContent = o.t; b.dataset.ok = o.ok ? "1" : "";
          b.onclick = () => finish(o.ok, b); box.appendChild(b);
        });
      }
    }
    function render() {
      $("#ans").innerHTML = chosen.map((o) => `<button class="tk in" data-k="${o.k}">${o.t}</button>`).join("") || `<span class="ph">Chạm các từ bên dưới theo thứ tự…</span>`;
      $("#bank").innerHTML = cur.bank.map((o) => `<button class="tk ${chosen.includes(o) ? "used" : ""}" data-k="${o.k}" ${chosen.includes(o) ? "disabled" : ""}>${o.t}</button>`).join("");
    }
    root.addEventListener("click", (e) => {
      if (locked || !cur || cur.dir !== "vz") return;
      const b = e.target.closest(".tk"); if (!b) return;
      const k = +b.dataset.k;
      if (b.classList.contains("in")) chosen = chosen.filter((o) => o.k !== k);
      else { const o = cur.bank.find((x) => x.k === k && !chosen.includes(x)); if (o) { chosen.push(o); Core.speak(o.t); } }
      render();
    });
    $("#undo").onclick = () => { if (!locked) { chosen.pop(); render(); } };
    $("#check").onclick = () => { if (!locked && chosen.length) finish(chosen.map((o) => o.t).join("") === cur.toks.join("")); };

    function finish(ok, btn) {
      if (locked) return; locked = true;
      Core.record(cur.w, ok); Core.sfx(ok);
      if (ok) correct++;
      if (cur.dir === "vz") $("#ans").classList.add(ok ? "good" : "bad");
      else [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.dataset.ok) x.classList.add("right"); else if (x === btn) x.classList.add("wrong"); });
      const py = Core.noPy(words) ? "" : cur.py || "";
      $("#fb").innerHTML = `${ok ? "✓ Chính xác!" : "✗ Đáp án:"} <b>${cur.zh}</b>${cur.dir === "vz" ? "" : ""}<br><small>${py ? py + " · " : ""}${cur.vi}</small>`;
      Core.speak(cur.zh);
      i++;
      Core.proceed(root, () => { $("#ans").classList.remove("good", "bad"); next(); });
    }
    next();
  },
};
