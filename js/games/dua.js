// Đua Mây: tiểu hòa thượng cưỡi mây đua với yêu quái lên chùa Lôi Âm. Đúng thì mây bay lên, sai thì yêu quái bứt tốc.
Games.dua = {
  diff: true,
  diffNote: ["13 giây mỗi câu, đối thủ chạy chậm.", "9 giây mỗi câu, đối thủ vừa.", "6 giây mỗi câu, đối thủ chạy nhanh."],
  id: "dua", name: "Đua Mây Thỉnh Kinh", icon: "☁️", cat: "vocab",
  desc: "Trả lời nhanh để mây bay tới chùa trước yêu quái. Hết giờ là yêu quái tiến lên!",
  start(root, words, done) {
    const pool = Core.poolFor(words);
    const rounds = Math.max(8, Math.min(12, words.length));
    const step = 100 / rounds;
    const TIME = Core.dpick([13, 9, 6]), MF = Core.dpick([0.7, 1, 1.45]);   // MF: quái chạy nhanh hơn khi chọn khó
    let me = 0, mon = 0, correct = 0, total = 0, locked = false, timer = null, i = 0, over = false;
    const queue = Core.shuffle(words);
    const mk = Math.floor(Math.random() * 4);

    root.innerHTML = `
      <div class="race">
        <div class="sky"><span class="cl c1">${Art.cloud()}</span><span class="cl c2">${Art.cloud()}</span><span class="cl c3">${Art.cloud()}</span></div>
        <div class="lane l1"><span class="goal">${Art.temple()}</span><span class="runner me" id="me"><span class="hero">${Art.hero()}</span><i>${Art.nimbus()}</i><b class="trail"></b></span></div>
        <div class="lane l2"><span class="goal">${Art.temple()}</span><span class="runner mon" id="mon">${Art.monster(mk, "sm")}</span></div>
      </div>
      <div class="timebar"><i id="tb"></i></div>
      <div class="qbox" id="q"></div>
      <div class="opts" id="opts"></div>`;
    const $ = (s) => root.querySelector(s);
    const place = () => {
      $("#me").style.left = `calc(${Math.min(me, 100)}% * .86)`;
      $("#mon").style.left = `calc(${Math.min(mon, 100)}% * .86)`;
    };

    function next() {
      if (over) return;
      if (me >= 99.9) return end(true);
      if (mon >= 99.9) return end(false);
      locked = false;
      const w = queue[i++ % queue.length];
      const mode = Math.random() < 0.5 ? "zh2vi" : "vi2zh";
      const opts = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
      $("#q").innerHTML = mode === "zh2vi"
        ? `<div class="big">${w.z}</div><div class="py">${Core.noPy(words) ? "" : w.p}</div>`
        : `<div class="bigvi">${w.sv}</div><div class="py">Chọn chữ Hán đúng</div>`;

      const box = $("#opts");
      box.innerHTML = "";
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt" + (mode === "zh2vi" ? "" : " zh");
        b.textContent = mode === "zh2vi" ? o.sv : o.z;
        b.onclick = () => pick(b, o === w, w, mode);
        box.appendChild(b);
      });
      // đồng hồ đếm ngược
      const tb = $("#tb");
      tb.style.transition = "none"; tb.style.width = "100%"; void tb.offsetWidth;
      if (!Core.teach()) { tb.style.transition = `width ${TIME}s linear`; tb.style.width = "0%"; }
      clearTimeout(timer);
      if (!Core.teach()) timer = setTimeout(() => timeout(w, mode), TIME * 1000);
    }
    function reveal(w, mode) {
      [...$("#opts").children].forEach((x) => { x.disabled = true; if (x.textContent === (mode === "zh2vi" ? w.sv : w.z)) x.classList.add("right"); });
    }
    function timeout(w, mode) {
      if (locked || over) return;
      locked = true; total++; Core.record(w, false); Core.sfx(false);
      mon += step * 1.1 * MF; place(); reveal(w, mode);
      $("#mon").classList.add("dash"); const am = $("#mon .amon"); if (am) am.classList.add("laugh");
      setTimeout(() => { $("#mon") && $("#mon").classList.remove("dash"); am && am.classList.remove("laugh"); next(); }, 1300);
    }
    function pick(b, ok, w, mode) {
      if (locked || over) return;
      locked = true; clearTimeout(timer);
      const tb = $("#tb"); tb.style.transition = "none"; tb.style.width = getComputedStyle(tb).width;
      total++; Core.record(w, ok); Core.sfx(ok); reveal(w, mode);
      if (ok) {
        correct++; me += step; b.classList.add("right");
        $("#me").classList.add("boost"); const hm = $("#me .ahero"); hm && hm.classList.add("cheer"); const mh = $("#mon .amon"); mh && mh.classList.add("hurt");
        setTimeout(() => { $("#me") && $("#me").classList.remove("boost"); hm && hm.classList.remove("cheer"); mh && mh.classList.remove("hurt"); }, 900);
      } else {
        b.classList.add("wrong"); mon += step * 0.9 * MF;
        $("#mon").classList.add("dash"); const am2 = $("#mon .amon"); am2 && am2.classList.add("laugh"); setTimeout(() => { $("#mon") && $("#mon").classList.remove("dash"); am2 && am2.classList.remove("laugh"); }, 900);
      }
      place();
      Core.proceed(root, next);
    }
    function end(win) {
      over = true; clearTimeout(timer);
      const gap = Math.max(0, 100 - mon);
      const stars = win ? (mon < 45 ? 3 : mon < 75 ? 2 : 1) : 0;
      done({ correct, total, stars, win, gap });
    }
    root._cleanup = () => { over = true; clearTimeout(timer); };
    place(); next();
  },
};
