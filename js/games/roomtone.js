// Bắn thanh điệu trong Phòng chơi (1 đến 8 người, có chơi thử với máy). Đăng ký thêm một engine vào Rooms.Engines.
// Chữ Hán rơi từ trên xuống, bấm đúng thanh điệu của từng âm tiết (1, 2, 3, 4, nhẹ) trước khi chữ chạm đất.
// Cả phòng nhận cùng một dãy từ; mỗi người chơi theo nhịp riêng trong cùng số giây, nhiều điểm nhất thắng.
// Khung chơi là một khối DOM riêng giữ trong ctl.tn nên phòng vẽ lại (khi người khác ghi điểm) không làm gián đoạn.
// Nạp sau rooms.js.
(() => {
  if (typeof Rooms === "undefined") return;
  const E = Rooms.Engines;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icn = (n, c) => (window.AppKit && AppKit.ic ? AppKit.ic(n, c) : "");

  // ---------- Tách phiên âm liền ("wǒmen", "dì'èr") thành từng âm tiết kèm thanh ----------
  const SYL = new Set(("a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu " +
    "ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu fa fan fang fei fen feng fo fou fu " +
    "da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo " +
    "na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nv nve la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lv lve " +
    "ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ka kai kan kang kao ke ken keng kong kou ku kua kuai kuan kuang kui kun kuo " +
    "ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun " +
    "qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun " +
    "zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo " +
    "sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo ra ran rang rao re ren reng ri rong rou ru ruan rui run ruo " +
    "za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo sa sai san sang sao se sen seng si song sou su suan sui sun suo " +
    "ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun wa wai wan wang wei wen weng wo wu e ei en eng er o ou r").split(" "));
  const TM = {};
  [["a", "āáǎà"], ["e", "ēéěè"], ["i", "īíǐì"], ["o", "ōóǒò"], ["u", "ūúǔù"], ["v", "ǖǘǚǜ"]].forEach(([b, s]) => [...s].forEach((ch, i) => { TM[ch] = [b, i + 1]; }));
  function splitPy(py, n) {
    const P = [], T = [], O = [], brk = new Set();
    for (const ch0 of String(py || "").toLowerCase()) {
      if (/[\s'’\-·]/.test(ch0)) { brk.add(P.length); continue; }
      const m = TM[ch0], ch = m ? m[0] : ch0 === "ü" ? "v" : ch0;
      if (!/[a-z]/.test(ch)) return null;
      P.push(ch); T.push(m ? m[1] : 0); O.push(ch0);
    }
    const L = P.length, memo = {};
    const go = (i, k) => {   // tách P[i..] thành đúng k âm tiết, ưu tiên âm tiết dài
      if (i === L) return k === 0 ? [] : null;
      if (k === 0) return null;
      const key = i + ":" + k; if (key in memo) return memo[key];
      let res = null;
      for (let len = Math.min(6, L - i); len >= 1 && !res; len--) {
        let ok = true; for (let j = i + 1; j < i + len; j++) if (brk.has(j)) { ok = false; break; }
        if (!ok || !SYL.has(P.slice(i, i + len).join(""))) continue;
        const rest = go(i + len, k - 1); if (rest) res = [[i, i + len], ...rest];
      }
      return (memo[key] = res);
    };
    const seg = go(0, n); if (!seg) return null;
    return seg.map(([a, b]) => ({ s: O.slice(a, b).join(""), k: P.slice(a, b).join("").replace(/v/g, "ü"), t: Math.max(0, ...T.slice(a, b)) || 5 }));
  }

  const TONE_COL = ["", "#e0483a", "#2f9e57", "#2f6fd6", "#8b5cf6", "#8a8f98"];
  const TONE_NAME = ["", "Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4", "Thanh nhẹ"];
  const TONE_SVG = ["",
    `<path d="M5 8 H31"/>`, `<path d="M5 26 L31 6"/>`, `<path d="M5 12 Q15 34 31 6"/>`, `<path d="M5 6 L31 28"/>`, `<circle cx="18" cy="18" r="4.5" fill="currentColor" stroke="none"/>`];
  const toneSvg = (t) => `<svg viewBox="0 0 36 36" aria-hidden="true">${TONE_SVG[t]}</svg>`;
  const SPEED = { slow: 7200, normal: 5600, fast: 4200 };

  // ---------- CSS riêng của trò (chèn một lần) ----------
  function css() {
    if (document.getElementById("tn-css")) return;
    const st = document.createElement("style"); st.id = "tn-css";
    st.textContent = `
.tnlanes{display:grid;gap:6px}
.tnl{display:grid;grid-template-columns:86px 1fr 64px;gap:8px;align-items:center;font-size:.82rem}
.tnl .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted,#777)}
.tnl.me .nm{color:var(--red,#e8452c);font-weight:700}
.tnl .tnbar{height:12px;border-radius:6px;background:var(--line,#eee);overflow:hidden}
.tnl .tnbar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#f7b733,#fc4a1a);transition:width .4s ease}
.tnl .pt{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.tnl .pt small{display:block;font-weight:400;color:var(--muted,#888);font-size:.7rem}
.tnl.done .bar i{background:#9aa3ad}
.tnwrap{margin-top:10px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.tnhud{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.tnhud .sc{font-size:1.25rem;font-weight:800;font-variant-numeric:tabular-nums}
.tnhud .hearts{color:#e0483a;letter-spacing:2px}
.tnhud .cb{margin-left:auto;padding:3px 10px;border-radius:999px;background:#fff1d6;color:#c2410c;font-weight:800;font-size:.85rem;opacity:.35;transition:opacity .2s,transform .2s}
.tnhud .cb.on{opacity:1;transform:scale(1.06)}
.tnhud .tm{font-variant-numeric:tabular-nums;font-weight:700}
.tnhud .tm.low{color:#e0483a}
.tnstage{position:relative;height:280px;border-radius:18px;overflow:hidden;border:1px solid var(--line,#e5e5e5);
  background:linear-gradient(180deg,#dff1ff 0%,#f4f9ff 62%,#fff7e6 100%)}
.tnstage .ground{position:absolute;left:0;right:0;bottom:0;height:34px;background:repeating-linear-gradient(90deg,#ffd9a8 0 18px,#ffcf94 18px 36px);border-top:3px solid #f2a65a}
.tnstage .tbar{position:absolute;left:0;top:0;height:5px;background:linear-gradient(90deg,#34d399,#f59e0b,#ef4444);width:100%;transition:width .25s linear}
.tncard{position:absolute;left:50%;top:0;transform:translate(-50%,0);min-width:96px;padding:10px 16px 8px;border-radius:16px;background:#fff;
  box-shadow:0 6px 0 rgba(0,0,0,.08),0 10px 22px rgba(30,60,120,.16);text-align:center;will-change:top}
.tncard .zh{display:flex;gap:6px;justify-content:center}
.tncard .ch{display:flex;flex-direction:column;align-items:center;min-width:46px}
.tncard .ch b{font-size:2.5rem;line-height:1.1;font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;color:#222}
.tncard .ch.cur b{color:#111;text-decoration:underline 3px #f59e0b;text-underline-offset:6px}
.tncard .ch small{font-size:.85rem;min-height:1.1em;color:#999}
.tncard .ch small.ok{font-weight:800}
.tncard .ear{font-size:2.2rem;color:#2f6fd6}
.tncard.tnbad{animation:tnshake .4s;box-shadow:0 0 0 3px #e0483a,0 10px 22px rgba(224,72,58,.25)}
.tncard.tnpop{animation:tnpop .45s forwards}
@keyframes tnshake{0%,100%{margin-left:0}20%{margin-left:-10px}40%{margin-left:10px}60%{margin-left:-6px}80%{margin-left:6px}}
@keyframes tnpop{0%{transform:translate(-50%,0) scale(1)}40%{transform:translate(-50%,0) scale(1.18)}100%{transform:translate(-50%,-30px) scale(.6);opacity:0}}
.tnfloat{position:absolute;left:50%;font-weight:900;font-size:1.4rem;color:#f59e0b;text-shadow:0 2px 0 #fff;pointer-events:none;animation:tnup .9s forwards;transform:translateX(-50%)}
@keyframes tnup{to{transform:translate(-50%,-50px);opacity:0}}
.tnmsg{position:absolute;inset:0;display:grid;place-items:center;text-align:center;background:rgba(255,255,255,.72);font-weight:800;font-size:1.15rem;padding:16px}
.tnmsg big{display:block;font-size:3rem;color:#f59e0b}
.tnmsg small{display:block;font-weight:500;font-size:.9rem;color:#555;margin-top:6px}
.tnlast{min-height:42px;margin:8px 2px 0;font-size:.9rem;color:var(--muted,#666);text-align:center}
.tnlast b{font-size:1.05rem;color:var(--fg,#222)}
.tnbtns{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:8px}
.tnbtn{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px 6px;border-radius:14px;border:2px solid var(--tc);background:#fff;color:var(--tc);
  font-weight:800;font-size:.78rem;cursor:pointer;min-height:64px;box-shadow:0 4px 0 var(--tc);transition:transform .06s,box-shadow .06s}
.tnbtn svg{width:34px;height:26px;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
.tnbtn:active,.tnbtn.tnhit{transform:translateY(3px);box-shadow:0 1px 0 var(--tc)}
.tnbtn kbd{font:inherit;font-size:.7rem;opacity:.6}
.tnbtn:disabled{opacity:.45}
.tnrow{display:flex;justify-content:center;gap:8px;margin-top:8px}
@media (max-width:520px){.tnstage{height:240px}.tncard .ch b{font-size:2.1rem}.tnbtn{min-height:60px;font-size:.7rem}.tnbtn kbd{display:none}.tnl{grid-template-columns:70px 1fr 56px}}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .tnstage{background:linear-gradient(180deg,#1d2a3a,#22303f 62%,#3a2f22)}}
`;
    document.head.appendChild(st);
  }

  // ---------- Khung chơi của mình ----------
  function makeGame(c0, S) {
    css();
    const cfg = c0.cfg, ctl = c0.ctl, words = S.words || [], ear = cfg.mode === "ear";
    const node = document.createElement("div"); node.className = "tnwrap";
    node.innerHTML = `<div class="tnhud"><span class="sc">0</span><small>điểm</small><span class="hearts"></span><span class="tm"></span><span class="cb">Combo x1</span></div>
      <div class="tnstage"><i class="tbar"></i><div class="tncard"></div><div class="ground"></div><div class="tnmsg"><div><big>3</big>Sẵn sàng…</div></div></div>
      <div class="tnlast">${ear ? "Nghe từ rồi bấm thanh điệu từng âm tiết." : "Bấm đúng thanh điệu từng chữ trước khi chữ chạm đất."}</div>
      <div class="tnbtns">${[1, 2, 3, 4, 5].map((t) => `<button type="button" class="tnbtn" data-t="${t}" style="--tc:${TONE_COL[t]}">${toneSvg(t)}<span>${t === 5 ? "Nhẹ" : "Thanh " + t}</span><kbd>phím ${t}</kbd></button>`).join("")}</div>
      ${ear ? `<div class="tnrow"><button type="button" class="tnsay">${icn("volume-2")} Nghe lại (phím cách)</button></div>` : ""}`;
    const $ = (s) => node.querySelector(s);
    const card = $(".tncard"), stage = $(".tnstage"), msg = $(".tnmsg"), last = $(".tnlast");
    const G = { sc: 0, h: 3, cb: 0, best: 0, n: 0, wi: 0, si: 0, y: 0, lock: 0, over: false, t0: 0, speedUp: 1, dead: false, sent: "" };
    const base = SPEED[cfg.speed] || SPEED.normal;
    const mult = () => (G.cb >= 8 ? 3 : G.cb >= 4 ? 2 : 1);
    const word = () => words[G.wi % Math.max(1, words.length)];
    const fallMs = (w) => base * (1 + 0.55 * ((w && w.y.length) - 1)) * (ear ? 1.35 : 1) * G.speedUp;
    const left = () => (G.t0 ? Math.max(0, cfg.secs - (Date.now() - G.t0) / 1000) : cfg.secs);

    function drawCard(reveal) {
      const w = word(); if (!w) return;
      const zs = [...w.z];
      card.className = "tncard";
      card.innerHTML = (ear && !reveal && G.si < w.y.length ? `<div class="ear">${icn("volume-2")}</div>` : "") +
        `<div class="zh">${w.y.map((y, i) => {
          const done = i < G.si || reveal, ch = ear && !reveal && G.si < w.y.length ? "？" : zs[i];
          const sub = done ? `<small class="ok" style="color:${TONE_COL[y.t]}">${esc(y.s)}</small>` : `<small>${cfg.hint ? esc(y.k) : "&nbsp;"}</small>`;
          return `<span class="ch ${i === G.si && !reveal ? "cur" : ""}"><b>${esc(ch)}</b>${sub}</span>`;
        }).join("")}</div>`;
    }
    function hud() {
      $(".sc").textContent = G.sc;
      $(".hearts").textContent = "♥".repeat(Math.max(0, G.h)) + "♡".repeat(Math.max(0, 3 - G.h));
      const cb = $(".cb"); cb.textContent = G.cb >= 2 ? `Combo ${G.cb} · x${mult()}` : "Combo x1"; cb.classList.toggle("on", G.cb >= 2);
    }
    function push(done) {
      const cc = ctl.c(); if (!cc || cc.room.status !== "playing") return;
      const key = [G.sc, G.h, G.n, done ? 1 : 0].join(":"); if (G.sent === key) return; G.sent = key;
      Promise.resolve(c0.setData({ ...(cc.data || {}), sc: G.sc, h: G.h, n: G.n, best: G.best, done: !!done })).then(() => { if (done) checkAllDone(c0); });
    }
    function say() { const w = word(); if (w) try { Core.speak(w.z); } catch (e) {} }
    function nextWord() {
      G.wi++; G.si = 0; G.y = 0; G.lock = 0;
      if (G.wi >= words.length) { end("Hết từ rồi!"); return; }
      drawCard(); if (ear) say();
    }
    function float(txt, col) {
      const f = document.createElement("span"); f.className = "tnfloat"; f.textContent = txt; if (col) f.style.color = col;
      f.style.top = Math.max(10, G.y * (stage.clientHeight - 120)) + "px"; stage.appendChild(f); setTimeout(() => f.remove(), 950);
    }
    function showLast(w, ok) {
      last.innerHTML = `<b style="font-family:'Noto Sans SC',sans-serif">${esc(w.z)}</b> ${w.y.map((y) => `<span style="color:${TONE_COL[y.t]};font-weight:700">${esc(y.s)}</span>`).join(" ")} · ${esc(w.v)}${ok ? "" : ` <span style="color:#e0483a">(${w.y.map((y) => TONE_NAME[y.t]).join(" + ")})</span>`}`;
    }
    function fail(why) {
      const w = word(); try { Core.sfx(false); } catch (e) {}
      G.h--; G.cb = 0; G.lock = Date.now() + 1300; G.si = w.y.length;
      drawCard(true); card.classList.add("tnbad"); showLast(w, false); float(why, "#e0483a"); hud(); push(false);
      if (G.h <= 0) { setTimeout(() => end("Hết tim!"), 900); return; }
      setTimeout(() => { if (!G.over) nextWord(); }, 1300);
    }
    function tap(t) {
      if (G.over || !G.t0 || G.lock) return;
      const w = word(); if (!w) return;
      const btn = node.querySelector(`.tnbtn[data-t="${t}"]`); if (btn) { btn.classList.add("tnhit"); setTimeout(() => btn.classList.remove("tnhit"), 90); }
      if (w.y[G.si].t !== t) { fail("Sai thanh!"); return; }
      G.si++;
      if (G.si < w.y.length) { drawCard(); return; }
      G.cb++; G.best = Math.max(G.best, G.cb); G.n++;
      const p = (10 * w.y.length + Math.round((1 - G.y) * 10)) * mult(); G.sc += p;
      G.speedUp = Math.max(0.5, G.speedUp * 0.97); G.lock = Date.now() + 450;
      try { Core.sfx(true); } catch (e) {}
      if (!ear) say();
      drawCard(true); card.classList.add("tnpop"); float("+" + p); showLast(w, true); hud(); push(false);
      setTimeout(() => { if (!G.over) nextWord(); }, 450);
    }
    function end(why) {
      if (G.over) return; G.over = true;
      msg.style.display = ""; msg.innerHTML = `<div><big>${G.sc}</big>${esc(why)}<small>${G.n} từ đúng · combo cao nhất ${G.best}<br>Chờ mọi người chơi xong…</small></div>`;
      node.querySelectorAll(".tnbtn").forEach((b) => { b.disabled = true; });
      push(true);
    }
    // Vòng lặp: chữ rơi, đồng hồ đếm ngược
    let prev = 0, gone = 0;
    function frame(ts) {
      if (G.dead) return;
      if (!node.isConnected) { if (++gone > 30) { destroy(); return; } } else gone = 0;
      const dt = prev ? Math.min(100, ts - prev) : 0; prev = ts;
      if (G.t0 && !G.over) {
        const w = word();
        if (!G.lock && w) { G.y += dt / fallMs(w); if (G.y >= 1) { G.y = 1; fail("Rơi mất rồi!"); } }
        card.style.top = Math.round(G.y * Math.max(40, stage.clientHeight - card.offsetHeight - 36)) + "px";
        const l = left(), tm = $(".tm"); tm.textContent = Math.ceil(l) + "s"; tm.classList.toggle("low", l <= 10);
        $(".tbar").style.width = (l / cfg.secs) * 100 + "%";
        if (l <= 0) end("Hết giờ!");
      }
      requestAnimationFrame(frame);
    }
    function onKey(e) {
      if (!node.isConnected || G.over) return;
      const tg = e.target; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
      if (/^[1-5]$/.test(e.key)) { e.preventDefault(); tap(+e.key); }
      else if (e.key === " " && ear) { e.preventDefault(); say(); }
    }
    function destroy() {
      if (G.dead) return; G.dead = true; document.removeEventListener("keydown", onKey);
      if (!G.over) { G.over = true; push(true); }
    }
    node.querySelectorAll(".tnbtn").forEach((b) => { b.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(+b.dataset.t); }); b.addEventListener("click", (e) => e.stopPropagation()); });
    const sb = node.querySelector(".tnsay"); if (sb) sb.addEventListener("click", (e) => { e.stopPropagation(); say(); });
    document.addEventListener("keydown", onKey);
    hud(); drawCard(); card.style.top = "0px";
    // Đếm ngược 3 2 1 rồi bắt đầu
    let k = 3; const cd = setInterval(() => {
      k--; if (G.dead) { clearInterval(cd); return; }
      if (k > 0) msg.querySelector("big").textContent = k;
      else { clearInterval(cd); msg.style.display = "none"; G.t0 = Date.now(); if (ear) say(); }
    }, 700);
    requestAnimationFrame(frame);
    return { seed: S.seed, node, left, get over() { return G.over; }, destroy };
  }

  function checkAllDone(c) {
    const f = c.ctl.c(); if (!f || f.room.status !== "playing") return;
    if (f.players.length && f.players.every((p) => (p.data || {}).done)) c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" }));
  }

  E.tone = {
    id: "tone", name: "Bắn thanh điệu", win: "声", min: 1, max: 8, solo: true,
    desc: "Chữ Hán rơi từ trên xuống, bấm đúng thanh điệu của từng chữ (1, 2, 3, 4 hay thanh nhẹ) trước khi chữ chạm đất. Đúng liên tiếp thì nhân điểm. Sai hay để rơi là mất tim. Ai nhiều điểm nhất khi hết giờ thì thắng.",
    fields: [
      { k: "secs", label: "Thời gian", opts: [[60, "60 giây"], [45, "45 giây"], [90, "90 giây"]] },
      { k: "mode", label: "Cách chơi", opts: [["see", "Nhìn chữ Hán"], ["ear", "Nghe đoán thanh"]] },
      { k: "len", label: "Loại từ", opts: [["mix", "Trộn 1 và 2 chữ"], ["1", "Chỉ từ 1 chữ"], ["2", "Chỉ từ 2 chữ"]] },
      { k: "hint", label: "Gợi ý", opts: [[true, "Hiện phiên âm không dấu"], [false, "Không gợi ý (khó)"]] },
      { k: "speed", label: "Tốc độ rơi", opts: [["normal", "Vừa"], ["slow", "Chậm"], ["fast", "Nhanh"]] },
    ],
    defaults: { secs: 60, mode: "see", len: "mix", hint: true, speed: "normal" },
    makeConfig: (cfg, level) => ({ ...cfg, level }),
    summary: (c) => `${c.cfg.secs}s · ${c.cfg.mode === "ear" ? "nghe" : "nhìn chữ"} · ${c.cfg.hint ? "có gợi ý" : "không gợi ý"}`,
    canStart: () => null,
    readyText: () => "sẵn sàng",
    init(c) {
      const out = [];
      for (const w of Rooms.pickWords(c.cfg.level, 400)) {
        const n = [...w.z].length; if (n > 2 || (c.cfg.len === "1" && n !== 1) || (c.cfg.len === "2" && n !== 2)) continue;
        const y = splitPy(w.p, n); if (!y) continue;
        out.push({ z: w.z, v: w.v, y }); if (out.length >= 70) break;
      }
      return { words: out, seed: 1 + Math.floor(Math.random() * 2e9) };
    },
    timeLeft(c) { const g = c.ctl.tn; return g && g.seed === c.state.seed ? g.left() : null; },
    tick(c) {
      const S = c.state;
      if (c.overdue("tnend", S.seed, (c.cfg.secs + 15) * 1000)) { c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" })); return; }
      if (c.isDriver && c.players.length && c.players.every((p) => (p.data || {}).done)) c.act((s) => (s.fin ? null : { state: { ...s, fin: 1 }, status: "finished" }));
    },
    view(c) {
      const S = c.state;
      if (!S.words || !S.words.length) return `<div class="rmcard"><b>Cấp này chưa đủ từ để chơi. Chủ phòng hãy đổi cấp HSK khác.</b></div>`;
      const rows = c.players.map((p) => { const d = p.data || {}; return { nick: p.nick, me: p.user_id === c.me, sc: d.sc || 0, h: d.h == null ? 3 : d.h, n: d.n || 0, done: !!d.done }; }).sort((a, b) => b.sc - a.sc);
      const top = Math.max(60, ...rows.map((r) => r.sc));
      return `<div class="rmcard"><div class="tnlanes">${rows.map((r) => `<div class="tnl ${r.me ? "me" : ""} ${r.done ? "done" : ""}"><span class="nm">${esc(r.nick)}${r.me ? " (bạn)" : ""}</span><span class="tnbar"><i style="width:${Math.min(100, (r.sc / top) * 100)}%"></i></span><span class="pt">${r.sc}<small>${r.done ? "xong" : "♥".repeat(Math.max(0, r.h))}</small></span></div>`).join("")}</div>
        <div id="tnhost"></div></div>`;
    },
    bind(c, el) {
      const S = c.state, host = el.querySelector("#tnhost"); if (!host || !S.words || !S.words.length) return;
      let g = c.ctl.tn;
      if (!g || g.seed !== S.seed) { if (g) g.destroy(); g = c.ctl.tn = makeGame(c, S); }
      host.replaceWith(g.node);
    },
    standings(c) {
      const res = c.players.map((p) => { const d = p.data || {}; return { uid: p.user_id, nick: p.nick, sc: d.sc || 0, n: d.n || 0, best: d.best || 0, raw: (d.n || 0) * 10 }; });
      res.sort((a, b) => b.sc - a.sc || b.n - a.n);
      return res.map((r) => ({ ...r, score: r.sc, note: `${r.n} từ đúng · combo cao nhất ${r.best}` }));
    },
    headline(c, res) { return res[0] ? `${esc(res[0].nick)} bắn thanh điệu đỉnh nhất!` : "Kết thúc"; },
    bot(c) {
      const uid = c.me, p = c.byId(uid); if (!p || c.room.status !== "playing") return;
      const S = c.state, d = p.data || {}; if (d.done || !S.words || !S.words.length) return;
      if (c.since("tnbs" + uid, S.seed) > (c.cfg.secs + 2) * 1000) { c.setData({ ...d, done: true }); return; }
      const h = d.h == null ? 3 : d.h, key = "tnb" + uid + ":" + (d.n || 0) + ":" + h;
      if (c.since(key, 1) < 2600 + (uid.charCodeAt(3) % 4) * 700 + Math.random() * 1800) return;
      const ok = Math.random() < 0.8, cb = ok ? (d.cb || 0) + 1 : 0, m = cb >= 8 ? 3 : cb >= 4 ? 2 : 1;
      const nd = { ...d, n: (d.n || 0) + (ok ? 1 : 0), h: ok ? h : h - 1, cb, best: Math.max(d.best || 0, cb), sc: (d.sc || 0) + (ok ? (14 + Math.floor(Math.random() * 8)) * m : 0) };
      if (nd.h <= 0) nd.done = true;
      c.setData(nd);
    },
  };
  Rooms.splitPy = splitPy;   // để thử nghiệm
})();
