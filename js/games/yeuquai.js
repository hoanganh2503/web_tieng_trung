Games.yeuquai = {
  diff: true,
  diffNote: ["6 tim.", "5 tim.", "3 tim."],
  id: "yeuquai", name: "Đấu Yêu Quái", icon: "👹",
  desc: "Trả lời đúng để chém yêu quái. Đúng liền 3 câu là tung chiêu chí mạng!",
  start(root, words, done) {
    const pool = Core.poolFor(words);
    const voice = Core.hasVoice();
    const mons = ["👹", "🐗", "🐍", "🦂", "🐲", "🦇", "👺", "🐺", "🦁", "🐙"];
    const mk = Math.floor(Math.random() * 4), maxHp = Math.max(8, words.length + 2);
    const L0 = Core.dpick([6, 5, 3]); let hp = maxHp, lives = L0, combo = 0, correct = 0, total = 0, locked = false;
    const queue = Core.shuffle(words);

    root.innerHTML = `
      <div class="arena">
        <div class="bars"><div class="hp"><i id="mhp"></i></div><div id="hearts"></div></div>
        <div class="monster" id="mon">${Art.monster(mk, "big")}<small class="mname">${Art.NAMES[mk]}</small></div>
        <div class="msg" id="msg">&nbsp;</div>
      </div>
      <div class="qbox" id="q"></div>
      <div class="opts" id="opts"></div>`;
    const $ = (s) => root.querySelector(s);
    const msg = (t) => { $("#msg").textContent = t; };
    const draw = () => {
      $("#mhp").style.width = Math.max(0, (hp / maxHp) * 100) + "%";
      $("#hearts").innerHTML = hearts(Math.max(0, lives), L0);
    };
    const shake = (cls) => {
      const m = $("#mon"); m.classList.remove("hit", "crit", "atk"); void m.offsetWidth; m.classList.add(cls);
      const a = m.querySelector(".amon"); a.classList.remove("hurt", "laugh"); a.classList.add(cls === "atk" ? "laugh" : "hurt");
      setTimeout(() => a.classList.remove("hurt", "laugh"), cls === "atk" ? 1000 : 750);
      if (typeof Fx !== "undefined") Fx.play(cls === "atk" ? "whoosh" : "slash");
    };

    function next() {
      if (hp <= 0) return end(true);
      if (lives <= 0) return end(false);
      locked = false;
      const w = queue.shift();
      const modes = ["zh2vi", "vi2zh"];
      if (voice) modes.push("listen");
      const mode = modes[Math.floor(Math.random() * modes.length)];
      const opts = Core.shuffle([w, ...Core.distractors(w, pool, 3)]);
      if (mode === "zh2vi") {
        $("#q").innerHTML = `<div class="big">${w.z}</div><div class="py">${Core.noPy(words) ? "" : w.p}</div>`;
      } else if (mode === "vi2zh") {
        $("#q").innerHTML = `<div class="bigvi">${w.sv}</div><div class="py">Chọn chữ Hán đúng</div>`;
      } else {
        $("#q").innerHTML = `<button class="spk" id="spk">${ic("volume-2")}</button><div class="py">Nghe và chọn chữ đúng</div>`;
        $("#spk").onclick = () => Core.speak(w.z);
        Core.speak(w.z);
      }
      const box = $("#opts");
      box.innerHTML = "";
      opts.forEach((o) => {
        const b = document.createElement("button");
        b.className = "opt" + (mode === "zh2vi" ? "" : " zh");
        b.textContent = mode === "zh2vi" ? o.sv : o.z;
        b.onclick = () => pick(b, o === w, w, mode);
        box.appendChild(b);
      });
    }

    function pick(b, ok, w, mode) {
      if (locked) return;
      locked = true; total++;
      Core.record(w, ok); Core.sfx(ok);
      const kids = [...$("#opts").children];
      kids.forEach((x) => (x.disabled = true));
      if (ok) {
        correct++; combo++;
        const crit = combo >= 3;
        hp -= crit ? 2 : 1;
        b.classList.add("right");
        msg(crit ? `Chí mạng! Chuỗi x${combo}` : "✓ Trúng đòn!");
        shake(crit ? "crit" : "hit");
        queue.push(w);
      } else {
        combo = 0; lives--;
        b.classList.add("wrong");
        const right = kids.find((x) => x.textContent === (mode === "zh2vi" ? w.sv : w.z));
        if (right) right.classList.add("right");
        msg(`✗ ${w.z} (${w.p}) = ${w.sv}`);
        shake("atk");
        queue.splice(Math.min(2, queue.length), 0, w);
      }
      draw();
      Core.speak(w.z);   // chọn xong thì đọc lên đáp án
      Core.proceed(root, next);
    }

    function end(win) {
      const stars = win ? (lives >= 4 ? 3 : lives >= 2 ? 2 : 1) : 0;
      const a = $(".amon"); if (a) { a.classList.remove("hurt", "laugh"); a.classList.add(win ? "hurt" : "laugh"); if (win) a.classList.add("dead"); }
      setTimeout(() => done({ correct, total, stars, win }), 800);
    }
    draw(); next();
  },
};
