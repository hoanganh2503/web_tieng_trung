// Hỏi Đáp Theo Gợi Ý: nghe một câu hỏi trong hội thoại, ghép các từ gợi ý thành câu trả lời (hoặc nói bằng micro).
Games.hoidap = {
  diff: true,
  diffNote: ["4 cặp hỏi – đáp.", "6 cặp hỏi – đáp.", "8 cặp hỏi – đáp."],
  id: "hoidap", name: "Hỏi Đáp Theo Gợi Ý", icon: "💬", cat: "reading",
  desc: "Nghe câu hỏi, dùng các từ gợi ý để trả lời đúng. Có thể trả lời bằng giọng nói.",
  available: (u, ctx) => !!ctx && ctx.real && qaPairs(ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const pairs = Core.shuffle(qaPairs(ctx)).slice(0, Core.dpick([4, 6, 8]));
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    // kho từ gây nhiễu: từ trong các câu trả lời khác
    const allToks = [...new Set(pairs.flatMap((p) => Core.segment(p.a.zh)))];
    let i = 0, correct = 0, locked = false, placed = [], cur = null;
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s"></span></div>
      <div class="qbox sent"><div class="py">Câu hỏi</div><div class="zhline" id="q"></div><div class="py" id="hint"></div></div>
      <div class="answer" id="ans"></div><div class="bank" id="bank"></div>
      <div class="row"><button id="undo">${ic("rotate-ccw")} Xóa</button>${Speech.supported ? `<button id="mic">${ic("mic")} Nói thay vì chọn</button>` : ""}<button id="check" class="primary">Kiểm tra</button></div>
      <div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);

    function next() {
      if (i >= pairs.length) return done({ correct, total: pairs.length, stars: correct >= pairs.length * 0.9 ? 3 : correct >= pairs.length * 0.6 ? 2 : correct >= 1 ? 1 : 0, win: true });
      const p = pairs[i]; locked = false; placed = [];
      const toks = Core.segment(p.a.zh).map((t, k) => ({ t, k }));
      const extra = Core.shuffle(allToks.filter((t) => !toks.some((x) => x.t === t))).slice(0, 2).map((t, k) => ({ t, k: 100 + k }));
      cur = { p, toks, bank: Core.shuffle([...toks, ...extra]) };
      $("#r").textContent = `Câu ${i + 1}/${pairs.length}`; $("#s").textContent = `Đúng: ${correct}`;
      $("#q").textContent = (p.q.who ? p.q.who + "：" : "") + p.q.zh;
      $("#hint").textContent = p.a.vi ? `Gợi ý trả lời: ${p.a.vi}` : "Hãy trả lời bằng các từ gợi ý";
      $("#fb").innerHTML = "&nbsp;";
      render();
      Core.speak(p.q.zh);
    }
    function render() {
      $("#ans").innerHTML = placed.length ? placed.map((o) => `<button class="tk in" data-k="${o.k}">${esc(o.t)}</button>`).join("") : `<span class="ph">Chạm các từ gợi ý để ghép câu trả lời…</span>`;
      $("#bank").innerHTML = cur.bank.map((o) => `<button class="tk ${placed.includes(o) ? "used" : ""}" data-k="${o.k}" ${placed.includes(o) ? "disabled" : ""}>${esc(o.t)}</button>`).join("");
    }
    root.addEventListener("click", (e) => {
      const b = e.target.closest(".tk");
      if (!b || locked) return;
      const k = +b.dataset.k;
      if (b.classList.contains("in")) placed = placed.filter((o) => o.k !== k);
      else { const o = cur.bank.find((x) => x.k === k && !placed.includes(x)); if (o) { placed.push(o); Core.speak(o.t); } }
      render();
    });
    $("#undo").onclick = () => { if (!locked) { placed.pop(); render(); } };
    $("#check").onclick = () => { if (!locked && placed.length) finish(placed.map((o) => o.t).join("") === cur.toks.map((o) => o.t).join("")); };
    if (Speech.supported) {
      $("#mic").onclick = async () => {
        if (locked) return;
        const mic = $("#mic");
        try {
          const r = await Speech.session(mic, ic("mic") + " Nói thay vì chọn", cur.p.a.zh);
          if (r.score >= 70) finish(true, `${r.score} điểm`);
          else $("#fb").innerHTML = `Máy nghe được: ${esc(r.heard || "…")} (${r.score} điểm). Thử lại hoặc chọn từ.`;
        } catch (e) { $("#fb").textContent = Speech.errText(e); }
      };
    }
    function finish(ok, note) {
      locked = true; Core.sfx(ok);
      if (ok) correct++;
      $("#ans").classList.add(ok ? "good" : "bad");
      $("#fb").innerHTML = `${ok ? "✓ Trả lời đúng!" : "✗ Đáp án: <b>" + esc(cur.p.a.zh) + "</b>"} ${note || ""}<br><small>${esc(cur.p.a.vi || "")}</small>`;
      Core.speak(cur.p.a.zh);
      i++;
      Core.proceed(root, () => { $("#ans").classList.remove("good", "bad"); next(); });
    }
    root._cleanup = () => Core.stopSpeak();
    next();
  },
};

// Cặp hỏi – đáp liền nhau trong cùng một bài khóa: câu hỏi (có 吗 / 什么 / 哪 / 谁 / 几 / 怎么 / 呢 hoặc dấu ？) rồi câu trả lời ngắn.
function qaPairs(ctx) {
  const out = [];
  (ctx.texts || []).forEach((t) => {
    for (let k = 0; k + 1 < t.lines.length; k++) {
      const q = t.lines[k], a = t.lines[k + 1];
      const isQ = /[？?]/.test(q.zh) || /(吗|什么|哪|谁|几|怎么|呢)/.test(q.zh);
      if (isQ && a.zh && a.zh.length >= 3 && a.zh.length <= 24 && !/[？?]/.test(a.zh) && (!q.who || !a.who || q.who !== a.who)) out.push({ q, a });
    }
  });
  return out;
}
