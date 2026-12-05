// Thử Thách Hôm Nay: mỗi ngày một đề cố định (cùng ngày ra cùng đề), ưu tiên từ đến hạn ôn lại. Có nút chia sẻ kết quả.
Games.hangngay = {
  id: "hangngay", name: "Thử Thách Hôm Nay", icon: "📅", cat: "daily",
  desc: "10 câu mỗi ngày, ưu tiên từ đến hạn ôn.",
  start(root, words, done) {
    const day = Core.dayStr();
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const pool = Core.poolFor(words);
    const qs = Core.shuffleSeed(words, "q" + day).slice(0, 10).map((w, i) => {
      const mode = ["zh2vi", "vi2zh", "py", "zh2vi", "vi2zh"][i % 5];
      const opts = Core.shuffleSeed([w, ...Core.distractors(w, pool, 3)], "o" + day + i);
      return { w, mode, opts };
    });
    let i = 0, correct = 0, locked = false; const marks = [];
    root.innerHTML = `<div class="hud"><span id="r"></span><span id="s">${day}</span></div>
      <div class="qbox" id="q"></div><div class="opts" id="opts"></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    function next() {
      if (i >= qs.length) return finish();
      locked = false; const q = qs[i], w = q.w;
      $("#r").textContent = `Câu ${i + 1}/${qs.length}`; $("#fb").innerHTML = "&nbsp;";
      const box = $("#opts"); box.innerHTML = "";
      if (q.mode === "py") {
        $("#q").innerHTML = `<div class="big">${esc(w.z)}</div><div class="py">${esc(w.sv)}</div><div class="py">Gõ pinyin (không cần dấu)</div>`;
        box.innerHTML = `<input id="in" class="typein" autocomplete="off" autocapitalize="off" spellcheck="false" style="grid-column:1/3"><button id="ok" class="primary" style="grid-column:1/3">Kiểm tra</button>`;
        const go = () => { if (locked) return; const v = Core.norm($("#in").value); if (!v) return; resolve(w.p.split(/[\/、,;]/).map(Core.norm).includes(v), w, null); };
        $("#ok").onclick = go; $("#in").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); $("#in").focus();
      } else {
        $("#q").innerHTML = q.mode === "zh2vi" ? `<div class="big">${esc(w.z)}</div><div class="py">${Core.noPy(words) ? "" : esc(w.p)}</div>` : `<div class="bigvi">${esc(w.sv)}</div><div class="py">Chọn chữ Hán đúng</div>`;
        q.opts.forEach((o) => { const b = document.createElement("button"); b.className = "opt" + (q.mode === "vi2zh" ? " zh" : ""); b.textContent = q.mode === "zh2vi" ? o.sv : o.z; b.onclick = () => resolve(o === w, w, b); box.appendChild(b); });

      }
    }
    function resolve(ok, w, btn) {
      if (locked) return; locked = true; Core.record(w, ok); Core.sfx(ok);
      marks.push(ok ? "🟩" : "🟥"); if (ok) correct++;
      [...$("#opts").children].forEach((x) => { x.disabled = true; });
      if (btn) { const ans = qs[i].mode === "zh2vi" ? w.sv : w.z; [...$("#opts").children].forEach((x) => { if (x.textContent === ans) x.classList.add("right"); }); if (!ok) btn.classList.add("wrong"); }
      $("#fb").innerHTML = `${ok ? "✓" : "✗"} ${esc(w.z)} · ${esc(w.p)} · ${esc(w.sv)}`;
      i++; Core.proceed(root, next);
    }
    function finish() {
      const text = `Thỉnh Kinh Hán Ngữ · ${day}\n${marks.join("")} ${correct}/${qs.length}`;
      Core.S.ui.daily = Core.S.ui.daily || {}; Core.S.ui.daily[day] = { c: correct, t: qs.length, m: marks.join("") }; Core.save();
      root.innerHTML = `<div class="result"><div class="trophy">📅</div><h2>Xong thử thách hôm nay!</h2>
        <div class="share-box">${esc(text).replace(/\n/g, "<br>")}</div>
        <div class="row"><button class="primary" id="cp">Chép kết quả để chia sẻ</button><button id="dn">Hoàn tất</button></div><div class="msg" id="cm"></div></div>`;
      root.querySelector("#cp").onclick = async () => { try { await navigator.clipboard.writeText(text); root.querySelector("#cm").textContent = "Đã chép, dán vào Zalo hoặc Messenger để khoe nhé!"; } catch (e) { root.querySelector("#cm").textContent = "Không chép tự động được, hãy chọn và chép thủ công."; } };
      root.querySelector("#dn").onclick = () => done({ correct, total: qs.length, stars: correct >= 9 ? 3 : correct >= 7 ? 2 : correct >= 4 ? 1 : 0, win: true });
    }
    root._cleanup = () => Core.stopSpeak();
    next();
  },
};
