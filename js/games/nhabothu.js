// Nhà Bộ Thủ: làm bưu tá, đưa mỗi chữ về đúng ngôi nhà bộ thủ của nó (214 bộ thủ).
Games.nhabothu = {
  diff: true,
  diffNote: ["4 tim, 16 giây mỗi câu.", "3 tim, 12 giây mỗi câu.", "2 tim, chỉ 8 giây mỗi câu."],
  id: "nhabothu", name: "Nhà Bộ Thủ", icon: "🏠", cat: "vocab",
  desc: "Chữ này thuộc bộ thủ nào? Đưa thư về đúng nhà, có tên Hán Việt và nghĩa của bộ.",
  available: (u) => BTlib.charsOf(u.words).filter((c) => BTlib.T().c[c].r).length >= 4,
  start(root, words, done) {
    const B = BTlib, esc = B.esc;
    // Hiển thị bộ thủ theo dạng giản thể/dạng hay gặp trong sách (鸟, 韦, 辶, 讠...), thay cho dạng phồn thể trong bảng 214 bộ Khang Hy, để khớp với chữ giản thể học sinh đang học
    const SIMP = { "鳥": "鸟", "韋": "韦", "辵": "辶", "言": "讠", "糸": "纟", "金": "钅", "食": "饣", "門": "门", "馬": "马", "魚": "鱼", "車": "车", "見": "见", "貝": "贝", "頁": "页", "風": "风", "長": "长", "麥": "麦", "齒": "齿", "龍": "龙", "龜": "龟", "黽": "黾", "鹵": "卤", "鬥": "斗", "黃": "黄", "齊": "齐", "飛": "飞", "隸": "隶", "艸": "艹", "戶": "户" };
    const sh = (g) => SIMP[g] || g;
    const mine = Core.shuffle(B.charsOf(words).filter((c) => B.T().c[c].r));
    const allR = B.T().r;                                // 214 bộ
    const byR = Object.fromEntries(allR.map((r) => [r.r, r]));
    const rounds = Math.min(12, Math.max(8, mine.length));
    const L0 = Core.dpick([4, 3, 2]); let lives = L0, correct = 0, total = 0, qi = 0, locked = false, timer = null, over = false;
    const TIME = Core.dpick([16, 12, 8]);
    root.innerHTML = `<div class="hud"><span id="h"></span><span id="n"></span></div>
      <div class="timebar"><i id="tb"></i></div>
      <div class="qbox mail"><div class="envelope"><span class="ch" id="ch"></span><small id="cp"></small></div><div class="py">Chữ này thuộc nhà bộ thủ nào?</div></div>
      <div class="houses" id="hs"></div><div class="msg" id="fb">&nbsp;</div>`;
    const $ = (s) => root.querySelector(s);
    const draw = () => { $("#h").innerHTML = hearts(lives, L0); $("#n").textContent = `Thư ${Math.min(qi + 1, rounds)}/${rounds}`; };
    const w2 = (c) => Core.level(1).concat(Core.level(2), Core.level(3), Core.level(4)).find((w) => w.z === c);

    function next() {
      if (over) return;
      if (qi >= rounds) return finish(true);
      locked = false; draw(); $("#fb").innerHTML = "&nbsp;";
      const ch = mine[qi % mine.length], e = B.T().c[ch];
      const rr = B.stdRad(e.r), right = byR[rr] || { r: rr, hv: (B.T().n[e.r] || {}).hv || "", vi: (B.T().n[e.r] || {}).vi || "" };
      $("#ch").textContent = ch;
      const w = w2(ch); $("#cp").textContent = w ? (Core.noPy(words) ? "" : w.p + " · ") + w.sv : "";
      const wrong = Core.shuffle(allR.filter((r) => r.r !== right.r)).slice(0, 3);
      const hs = $("#hs"); hs.innerHTML = "";
      Core.shuffle([right, ...wrong]).forEach((r) => {
        const b = document.createElement("button");
        b.className = "house";
        b.innerHTML = `<span class="roof"></span><b data-r="${esc(r.r)}">${esc(sh(r.r))}</b><small>${esc(r.hv)}</small><i>${esc(r.vi)}</i>`;
        b.onclick = () => pick(b, r.r === right.r, ch, right);
        hs.appendChild(b);
      });
      const tb = $("#tb"); tb.style.transition = "none"; tb.style.width = "100%"; void tb.offsetWidth;
      if (!Core.teach()) { tb.style.transition = `width ${TIME}s linear`; tb.style.width = "0%"; }
      clearTimeout(timer); if (!Core.teach()) timer = setTimeout(() => pick(null, false, ch, right), TIME * 1000);
    }
    function pick(b, ok, ch, right) {
      if (locked || over) return; locked = true; clearTimeout(timer); total++; Core.sfx(ok);
      [...$("#hs").children].forEach((x) => { x.disabled = true; if (x.querySelector("b").dataset.r === right.r) x.classList.add("right"); });
      if (ok) { correct++; $(".envelope").classList.add("fly"); } else { if (b) b.classList.add("wrong"); lives--; }
      $("#fb").innerHTML = `${ok ? "✓" : "✗"} <b>${esc(ch)}</b> thuộc bộ <b>${esc(sh(right.r))}</b> (${esc(right.hv)} · ${esc(right.vi)})`;
      Core.speak(ch); draw(); qi++;
      Core.proceed(root, () => { const en = root.querySelector(".envelope"); if (en) en.classList.remove("fly"); if (lives <= 0) return finish(false); next(); });
    }
    function finish(win) {
      over = true; clearTimeout(timer);
      done({ correct, total, stars: win ? (lives >= 3 && correct >= rounds * 0.8 ? 3 : correct >= rounds * 0.6 ? 2 : 1) : 0, win });
    }
    root._cleanup = () => { over = true; clearTimeout(timer); };
    next();
  },
};
