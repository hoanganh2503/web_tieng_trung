// Điền Ngữ Pháp: chọn đúng từ / cấu trúc của điểm ngữ pháp để hoàn thành câu ví dụ.
Games.dienngp = {
  diff: true,
  diffNote: ["8 câu, mỗi câu chỉ 3 lựa chọn (ít nhiễu).", "10 câu, 4 lựa chọn mỗi câu.", "12 câu, 4 lựa chọn mỗi câu."],
  id: "dienngp", name: "Điền Ngữ Pháp", icon: "🎯", cat: "grammar",
  desc: "Câu bị khuyết từ ngữ pháp trọng tâm, chọn đáp án đúng. Có gợi ý nghĩa cả câu.",
  available: (u, ctx) => !!ctx && ctx.sents.filter((s) => (s.f || []).some((f) => s.zh.includes(f))).length >= 3,
  start(root, words, done, u, ctx) {
    const pool = ctx.sents.filter((s) => (s.f || []).some((f) => s.zh.includes(f)));
    // các đáp án nhiễu: "alts" của điểm + các từ trọng tâm của điểm khác trong cùng Unit
    const allFocus = [...new Set(ctx.sents.flatMap((s) => s.f || []))];
    const items = Core.fresh(pool, Core.dpick([8, 10, 12]));
    let i = 0, correct = 0, locked = false;
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent" id="q"></div><div class="opts" id="opts"></div><div class="msg" id="fb">&nbsp;</div><div class="row" id="hr"></div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (i >= items.length) {
        const n = items.length;
        return done({ correct, total: n, stars: correct >= n * 0.9 ? 3 : correct >= n * 0.7 ? 2 : correct >= n * 0.4 ? 1 : 0, win: true });
      }
      locked = false;
      const it = items[i];
      const ans = it.f.filter((f) => it.zh.includes(f)).sort((a, b) => b.length - a.length)[0];
      it.ans = ans;
      $("#r").textContent = `Câu ${i + 1}/${items.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#fb").innerHTML = "&nbsp;"; $("#hr").innerHTML = "";
      $("#q").innerHTML = `<div class="zhline">${it.zh.replace(ans, `<span class="blank">　　</span>`)}</div><div class="py">${it.vi}</div>`;
      const wrong = Core.shuffle([...(it.a || []), ...allFocus].filter((x) => x !== ans && !it.zh.includes(x)));
      const opts = Core.shuffle([ans, ...[...new Set(wrong)].slice(0, Core.dpick([2, 3, 3]))]);
      const box = $("#opts"); box.innerHTML = "";
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt zh"; b.textContent = o;
        b.onclick = () => pick(b, o === ans, it, o);
        box.appendChild(b);
      });
    }
    function pick(b, ok, it, o) {
      if (locked) return; locked = true;
      Core.sfx(ok);
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === it.ans) x.classList.add("right"); });
      if (ok) correct++; else b.classList.add("wrong");
      const bl = $("#q .blank"); bl.textContent = it.ans; bl.classList.add(ok ? "okfill" : "badfill");
      const wv = (z) => { const w = (Core.pool(7) || []).find((x) => x.z === z); return w || null; };
      $("#fb").innerHTML = `${ok ? "✓ Đúng rồi!" : "✗ " + FillWhy.explain(it.ans, wv(it.ans), o, wv(o))}<br><small>${FillWhy.esc(it.py || "")}</small>`;
      $("#hr").innerHTML = `<button type="button" class="rtool" id="hear">🔊 Nghe cả câu</button>`;
      $("#hear").onclick = () => Core.speak(it.zh);
      Core.speak(it.zh);
      i++;
      Core.proceed(root, next);
    }
    next();
  },
};
