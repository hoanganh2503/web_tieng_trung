// Bản Đồ 81 Kiếp Nạn: đường đua thỉnh kinh theo lượt. Bạn và 3 bạn máy lần lượt tung xúc xắc, ai tới ô cuối trước thì thắng.
// Các ô: câu hỏi, yêu quái, rương, quán trọ, kiến thức Tây Du Ký, thử thách tốc độ, thách đấu, hoán đổi và các ô may rủi.
// Tiến trình lưu trong S.ui.mp[mã Unit] = { v:2, p, l, c, n, f, cp, g, w, dd, b:[{p,sk,dd}], t } và đồng bộ qua exportData/mergeRemote (lấy bản có t mới hơn).
// Dùng GQ.source (boss.js): câu hỏi trộn, không lặp trong một lượt chơi.
G4.css("mp2css", `.mp-n.fw circle{stroke:var(--ok)}.mp-n.bk circle{stroke:var(--bad)}.mp-n.tp circle{stroke:#3a8fd0}.mp-n.sw circle{stroke:var(--bad);stroke-dasharray:4 3}.mp-n.dd circle{stroke:var(--gold)}.mp-n.trap circle{stroke:var(--bad);stroke-dasharray:4 3}.mp-n.gate circle{stroke:#8a4fd0}
.mp-n.quiz circle{stroke:#2c8c99}.mp-n.speed circle{stroke:#e2682f}.mp-n.duel circle{stroke:#b0307a}.mp-n.swap circle{stroke:#3a8fd0;stroke-dasharray:4 3}
.mp-n.fw text,.mp-n.bk text,.mp-n.tp text,.mp-n.sw text,.mp-n.dd text,.mp-n.trap text,.mp-n.gate text,.mp-n.quiz text,.mp-n.speed text,.mp-n.duel text,.mp-n.swap text{font-size:15px}
.mp{max-width:540px;margin:0 auto}.mp-grid{display:block}.mp-map svg{margin:0 auto}
@media (min-width:860px){.mp{max-width:1120px}.mp-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.mp-grid .mp-act{position:sticky;top:64px;min-height:320px}.mp-map svg{max-height:calc(100vh - 230px);width:auto;max-width:100%}}
.mp-dice{display:grid;place-items:center;margin:6px 0 10px}.mp-dice svg{width:92px;height:92px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.25))}.mp-dice.roll svg{animation:mpdice .22s linear infinite}
@keyframes mpdice{0%{transform:rotate(-10deg) scale(1)}50%{transform:rotate(10deg) scale(1.08)}100%{transform:rotate(-10deg) scale(1)}}
.mp-lucky{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;font-size:.78rem;color:var(--muted);margin:0 0 8px}.mp-lucky b{color:var(--fg)}
.mp-race{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;font-size:.85rem;margin:0 0 6px}.mp-race span{display:inline-flex;align-items:center;gap:4px}.mp-race i{width:12px;height:12px;border-radius:50%;display:inline-block;border:2px solid #3a2412}
.mp-bl p{margin:4px 0;font-size:.92rem}.mp-tm{font-weight:800;font-size:1.1rem;color:var(--bad);text-align:center;margin:0 0 6px}
#sv [id^=bk]{transition:transform .6s ease}
@media (prefers-reduced-motion:reduce){.mp-dice.roll svg{animation:none}#sv [id^=bk]{transition:none}}`);

Games.bando = {
  diff: true,
  diffNote: ["6 tim, bot đi kém.", "5 tim, bot đi vừa.", "4 tim, bot đi giỏi nên dễ về đích trước bạn."],
  id: "bando", name: "Bản Đồ 81 Kiếp Nạn", icon: "", cat: "all",
  desc: "Đường đua thỉnh kinh theo lượt: bạn và 3 bạn máy lần lượt tung xúc xắc, ai tới ô cuối trước thì thắng. Có câu hỏi, yêu quái, kiến thức Tây Du Ký, thử thách tốc độ, thách đấu và nhiều ô may rủi.",
  how: "Bạn và 3 bạn máy (Tiểu Long, Bát Giới, Sa Tăng) thay nhau tung xúc xắc rồi đi đúng số ô đó; ai tới ô cuối trước thì thắng, tới ô cuối bạn phải đánh bại yêu quái chặn đường. Ô số là câu hỏi; yêu quái có hai câu khó; rương cho vàng hoặc tim; quán trọ hồi tim và là điểm cứu hộ. Ô Kiến thức hỏi về Tây Du Ký, đúng tiến 2 ô. Ô Tốc độ có 10 giây, đúng tiến 3 ô. Ô Thách đấu: đúng thì đối thủ gần nhất lùi 3 ô, sai thì bạn lùi 2 ô. Ô Hoán đổi đổi chỗ với một đối thủ. Các ô may rủi: Gió thuận tiến 3, Gió ngược lùi 3, Cân Đẩu Vân bay xa, Hố sâu rơi về quán trọ, Bẫy mất 1 tim, Thần may mắn tung 2 xúc xắc, Cổng thần (đúng tiến 4, sai lùi 2). Hết tim thì bị cõng về quán trọ gần nhất. Về nhất được 3 sao, hạng 2 được 2 sao, hạng 3 được 1 sao; tiến trình tự lưu.",
  available: (u, ctx) => !!ctx && TongOn.makers(u.words, ctx).length >= 2,
  start(root, words, done, u, ctx) {
    const esc = GQ.esc, key = String(u && u.key != null ? u.key : "x");
    let src = GQ.source(words, ctx);
    const M = Math.max(34, Math.min(46, Math.ceil(words.length * 0.9))), L0 = Core.dpick([6, 5, 4]), BA = Core.dpick([0.5, 0.68, 0.82]);
    const LOC = ["Ngũ Hành Sơn", "Hắc Phong Động", "Hoàng Phong Lĩnh", "Lưu Sa Hà", "Cao Lão Trang", "Bạch Hổ Lĩnh", "Bình Đính Sơn", "Thông Thiên Hà", "Hỏa Diệm Sơn", "Nữ Nhi Quốc", "Vân Sạn Động", "Lăng Vân Độ", "Tỳ Bà Động", "Kim Đâu Sơn", "Thanh Long Sơn", "Bạch Cốt Lĩnh"];
    const loc = (i) => LOC[(GQ.hash(key) + Math.floor(i / 3) * 5) % LOC.length];
    const BN = ["Tiểu Long", "Bát Giới", "Sa Tăng"], BC = ["#e2682f", "#c0392b", "#3fa58a"], BL = ["L", "G", "T"];
    // Sắp xếp ô cố định theo mã Unit (cùng một Unit luôn ra cùng một bản đồ)
    let seed = (GQ.hash(key) >>> 0) || 7;
    const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ev = (() => {
      const a = [], WT = [["q", 36], ["mon", 7], ["chest", 7], ["quiz", 8], ["speed", 5], ["duel", 4], ["swap", 3], ["fw", 5], ["bk", 5], ["tp", 4], ["sw", 3], ["dd", 3], ["trap", 4], ["gate", 4]], tot = WT.reduce((s, x) => s + x[1], 0);
      for (let i = 0; i < M; i++) {
        if (i === M - 1) { a.push("boss"); continue; }
        if (i % 9 === 8) { a.push("inn"); continue; }
        if (i < 2) { a.push("q"); continue; }
        let pick = "q";
        for (let t = 0; t < 8; t++) { let r = rnd() * tot; for (const [k, w] of WT) { if ((r -= w) < 0) { pick = k; break; } } if (pick === "q" || a[i - 1] === "q" || a[i - 1] === "inn") break; }
        if (pick === "sw" && i < 10) pick = "q";
        if (pick === "tp" && i > M - 9) pick = "fw";
        a.push(pick);
      }
      return a;
    })();
    const HARD = /Ngữ pháp|Bài đọc|Dịch câu|Câu mới/;
    const TRIVIA = [
      ["Tác giả của Tây Du Ký là ai?", ["Ngô Thừa Ân", "La Quán Trung", "Thi Nại Am", "Tào Tuyết Cần"], 0, "Tây Du Ký do Ngô Thừa Ân đời Minh viết."],
      ["Tôn Ngộ Không sinh ra từ đâu?", ["Hòn đá trên núi Hoa Quả", "Trái đào tiên", "Lò bát quái", "Đáy biển Đông"], 0, "Ngộ Không nở ra từ một hòn đá thần trên núi Hoa Quả."],
      ["Pháp danh của Đường Tăng là gì?", ["Huyền Trang", "Tuệ Năng", "Pháp Hiển", "Nghĩa Tịnh"], 0, "Huyền Trang, còn gọi là Đường Tam Tạng."],
      ["Binh khí của Ngộ Không tên là gì?", ["Như Ý Kim Cô Bổng", "Cửu xỉ đinh ba", "Hàng yêu bảo trượng", "Thanh long đao"], 0, "Như Ý Kim Cô Bổng, co giãn theo ý muốn."],
      ["Kiếp trước Trư Bát Giới là chức gì?", ["Thiên Bồng nguyên soái", "Quyển Liêm đại tướng", "Thái Bạch Kim Tinh", "Nhị Lang Thần"], 0, "Bát Giới từng là Thiên Bồng nguyên soái, bị đày vì trêu Hằng Nga."],
      ["Kiếp trước Sa Tăng làm chức gì?", ["Quyển Liêm đại tướng", "Thiên Bồng nguyên soái", "Hộ pháp Già Lam", "Long Vương"], 0, "Sa Tăng là Quyển Liêm đại tướng trên thiên đình."],
      ["Ngộ Không bị Phật Tổ giam dưới ngọn núi nào?", ["Ngũ Hành Sơn", "Hoa Quả Sơn", "Hỏa Diệm Sơn", "Bình Đính Sơn"], 0, "Ngũ Hành Sơn, giam khoảng 500 năm."],
      ["Con ngựa trắng của Đường Tăng thật ra là ai?", ["Thái tử con Long Vương", "Thần tiên Thái Thượng", "Yêu quái sông Lưu Sa", "Chú của Ngộ Không"], 0, "Là con Tây Hải Long Vương hóa thành ngựa."],
      ["Đoàn thỉnh kinh đi về hướng nào để lấy kinh?", ["Hướng Tây", "Hướng Đông", "Hướng Bắc", "Hướng Nam"], 0, "Đi về phía Tây (西), nên truyện tên Tây Du Ký."],
      ["Ngộ Không học phép thuật từ vị thầy nào?", ["Tu Bồ Đề Tổ Sư", "Thái Thượng Lão Quân", "Quan Âm Bồ Tát", "Như Lai Phật Tổ"], 0, "Tu Bồ Đề Tổ Sư dạy Ngộ Không 72 phép biến hóa và Cân Đẩu Vân."],
      ["Một lần Cân Đẩu Vân bay được bao xa?", ["108.000 dặm", "10.000 dặm", "81.000 dặm", "1.000 dặm"], 0, "Một cú nhào lộn bay 108.000 dặm."],
      ["Ngộ Không có bao nhiêu phép biến hóa?", ["72", "36", "81", "108"], 0, "Địa Sát thất thập nhị biến: 72 phép biến hóa."],
      ["Đoàn thỉnh kinh phải vượt qua bao nhiêu kiếp nạn?", ["81", "72", "99", "64"], 0, "81 kiếp nạn, cũng là tên của trò chơi này."],
      ["Vòng kim cô trên đầu Ngộ Không siết lại khi nào?", ["Khi Đường Tăng niệm chú", "Khi Ngộ Không giận", "Khi trời mưa", "Khi gặp yêu quái"], 0, "Đường Tăng niệm chú thì vòng kim cô siết đầu Ngộ Không."],
      ["Binh khí của Trư Bát Giới là gì?", ["Cửu xỉ đinh ba", "Như Ý Kim Cô Bổng", "Hàng yêu bảo trượng", "Phương thiên họa kích"], 0, "Cửu xỉ đinh ba (cào chín răng)."],
      ["Binh khí của Sa Tăng là gì?", ["Hàng yêu bảo trượng", "Cửu xỉ đinh ba", "Như Ý Kim Cô Bổng", "Thanh long đao"], 0, "Hàng yêu bảo trượng."],
      ["西游记 có nghĩa là gì?", ["Chuyến đi về phía Tây", "Chuyện vùng đất phương Đông", "Nhật ký hành hương", "Truyền kỳ núi Tây"], 0, "西 là phía Tây, 游 là đi, 记 là ghi chép."],
      ["Hồng Hài Nhi là con của ai?", ["Ngưu Ma Vương và Thiết Phiến công chúa", "Bạch Cốt Tinh", "Long Vương", "Thái Thượng Lão Quân"], 0, "Hồng Hài Nhi (Thánh Anh Đại Vương) là con của Ngưu Ma Vương."],
      ["Muốn dập lửa ở Hỏa Diệm Sơn phải mượn bảo bối nào?", ["Quạt ba tiêu", "Bình ngọc tịnh", "Kim cương trác", "Tử kim hồng hồ lô"], 0, "Ba tiêu phiến (quạt ba tiêu) của Thiết Phiến công chúa."],
      ["Ai ban vòng kim cô cho Đường Tăng?", ["Quan Âm Bồ Tát", "Ngọc Hoàng", "Thái Bạch Kim Tinh", "Văn Thù Bồ Tát"], 0, "Quan Âm Bồ Tát trao vòng kim cô và chú để kiềm chế Ngộ Không."],
      ["Cái nào KHÔNG thuộc Tứ đại danh tác của văn học cổ điển Trung Quốc?", ["Liêu Trai Chí Dị", "Thủy Hử", "Hồng Lâu Mộng", "Tam Quốc Diễn Nghĩa"], 0, "Tứ đại danh tác: Tây Du Ký, Thủy Hử, Hồng Lâu Mộng, Tam Quốc Diễn Nghĩa."],
      ["Ở Nữ Nhi Quốc, cư dân chủ yếu là ai?", ["Phụ nữ", "Trẻ em", "Yêu quái", "Tăng nhân"], 0, "Nữ Nhi Quốc gần như chỉ có phụ nữ sinh sống."],
    ];
    const mp = (Core.S.ui.mp = Core.S.ui.mp || {});
    const fresh = () => ({ v: 2, p: 0, l: L0, c: 0, n: 0, f: 0, cp: 0, g: 0, w: [], dd: 0, b: [{ p: 0, sk: 0, dd: 0 }, { p: 0, sk: 0, dd: 0 }, { p: 0, sk: 0, dd: 0 }], t: Date.now() });
    let st = mp[key] && mp[key].v === 2 && mp[key].p > 0 && mp[key].p < M ? Object.assign(fresh(), JSON.parse(JSON.stringify(mp[key]))) : fresh();
    if (!Array.isArray(st.b) || st.b.length !== 3) st.b = fresh().b;
    const save = (s) => { s = s || st; s.t = Date.now(); mp[key] = JSON.parse(JSON.stringify(s)); Core.save(); };
    const award = (n) => {   // vàng thưởng có trần mỗi ngày để không thể cày
      const d = (Core.S.ui.mpd = Core.S.ui.mpd || { d: "", g: 0 }), today = Core.dayStr();
      if (d.d !== today) { d.d = today; d.g = 0; }
      const g = Math.max(0, Math.min(n, 60 - d.g)); if (g > 0) { d.g += g; Core.addCoins(g); }
      return g;
    };
    const timers = []; let over = false;
    const later = (fn, ms) => { const id = setTimeout(() => { if (!over) fn(); }, ms); timers.push(id); return id; };
    // ----- bố cục bản đồ: đi theo hình rắn từ dưới lên -----
    const COLS = 6, GX = 58, GAP = 60, pts = [];
    for (let j = 0; j <= M; j++) { const row = Math.floor(j / COLS), c = j % COLS; pts.push({ x: row % 2 === 0 ? 34 + c * GX : 34 + (COLS - 1 - c) * GX, row }); }
    const rows = Math.floor(M / COLS) + 1, VH = rows * GAP + 16; pts.forEach((p) => (p.y = VH - 38 - p.row * GAP));
    const IC = { q: "", mon: "boss-oni", boss: "castle", chest: "chest", inn: "inn" };
    const GL = { fw: "顺", bk: "逆", tp: "云", sw: "坑", dd: "双", trap: "刺", gate: "门", quiz: "识", speed: "快", duel: "斗", swap: "换" };
    const NM = { q: "Câu hỏi", mon: "Yêu quái", boss: "Ải cuối", chest: "Rương", inn: "Quán trọ", fw: "Gió thuận", bk: "Gió ngược", tp: "Cân Đẩu Vân", sw: "Hố sâu", dd: "Thần may mắn", trap: "Bẫy yêu quái", gate: "Cổng thần", quiz: "Kiến thức Tây Du Ký", speed: "Thử thách tốc độ", duel: "Thách đấu", swap: "Hoán đổi" };
    const glyph = (e) => (IC[e] ? ic(IC[e]) : GL[e] ? `<b>${GL[e]}</b>` : "<b>?</b>");
    root.innerHTML = `<div class="mp">
      <div class="mp-top"><b id="mt"></b><span id="mh"></span></div>
      <div class="mp-race" id="mr"></div>
      <div class="mp-grid"><div class="mp-l"><div class="mp-map"><svg viewBox="0 0 360 ${VH}" id="sv" aria-hidden="true"></svg></div>
      <div class="mp-leg"><span>${ic("boss-oni")} yêu quái</span><span>${ic("chest")} rương</span><span>${ic("inn")} quán trọ</span><span><b>?</b> câu hỏi</span></div>
      <div class="mp-lucky"><span><b>识</b> kiến thức</span><span><b>快</b> tốc độ</span><span><b>斗</b> thách đấu</span><span><b>换</b> hoán đổi</span><span><b>顺</b> tiến 3</span><span><b>逆</b> lùi 3</span><span><b>云</b> bay xa</span><span><b>坑</b> rơi hố</span><span><b>双</b> 2 xúc xắc</span><span><b>刺</b> bẫy</span><span><b>门</b> cổng thần</span></div>
      </div><div class="mp-act" id="ev"></div></div></div>`;
    const $ = (s) => root.querySelector(s), act = $("#ev");
    const tokenPos = (i, p) => { const t = pts[p]; return `translate(${t.x + (i - 1) * 11}px,${t.y + 15}px)`; };
    function drawMap() {
      const road = pts.map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join(" ");
      let s = `<path d="M0 ${VH} Q60 ${VH - 70} 130 ${VH - 40} T260 ${VH - 50} T360 ${VH - 30} V${VH}Z" class="mp-hill"/><path d="${road}" class="mp-road"/>`;
      pts.forEach((p, i) => {
        if (i === 0) { s += `<g class="mp-n st ${st.p > 0 ? "done" : ""}"><circle cx="${p.x}" cy="${p.y}" r="16"/><svg class="ic" style="width:18px;height:18px" x="${p.x - 9}" y="${p.y - 9}" width="18" height="18"><use href="#i-flag"/></svg></g>`; return; }
        const e = ev[i - 1], done = st.p >= i, now = st.p === i - 1;
        s += `<g class="mp-n ${e} ${done ? "done" : ""} ${now ? "now" : ""}"><circle cx="${p.x}" cy="${p.y}" r="${e === "boss" ? 20 : 16}"/>${IC[e] ? `<svg class="ic" style="width:19px;height:19px" x="${p.x - 9.5}" y="${p.y - 9.5}" width="19" height="19"><use href="#i-${IC[e]}"/></svg>` : `<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" ${GL[e] ? "" : 'style="font-size:13px"'}>${GL[e] || i}</text>`}</g>`;
      });
      st.b.forEach((b, i) => { s += `<g id="bk${i}" style="transform:${tokenPos(i, b.p)}"><circle r="8" fill="${BC[i]}" stroke="#3a2412" stroke-width="2"/><text y="3.6" text-anchor="middle" style="font-size:10px;font-weight:800;fill:#fff;stroke:none">${BL[i]}</text></g>`; });
      const t = pts[st.p];
      s += `<g id="tk" style="transform:translate(${t.x}px,${t.y - 26}px)"><path d="M0 18 -9 2a10 10 0 1 1 18 0z" fill="#d4401f" stroke="#3a2412" stroke-width="2"/><circle cx="0" cy="-2" r="9" fill="#8a5a2b" stroke="#3a2412" stroke-width="2"/><path d="M-6 -2a6 6 0 0 1 12 0 6 6 0 0 1-12 0z" fill="#f1c58f"/><path d="M-9 -6q9-8 18 0" stroke="#f2c230" stroke-width="3" fill="none"/></g>`;
      $("#sv").innerHTML = s;
    }
    const hud = () => {
      $("#mt").textContent = `${loc(st.p)} · ô ${st.p}/${M}`; $("#mh").innerHTML = hearts(st.l, L0) + ` <span class="mp-g">${st.g} vàng</span>`;
      $("#mr").innerHTML = `<span><i style="background:#d4401f"></i><b>Bạn ${st.p}</b></span>` + st.b.map((b, i) => `<span><i style="background:${BC[i]}"></i>${BN[i]} ${b.p}</span>`).join("");
    };
    const moveTo = (i) => { const t = pts[i], k = $("#tk"); if (k) k.style.transform = `translate(${t.x}px,${t.y - 26}px)`; };
    const moveBot = (i, p) => { const k = $("#bk" + i); if (k) k.style.transform = tokenPos(i, p); };
    const mkQ = (hard) => {
      for (let t = 0; t < (hard ? 14 : 1); t++) { const q = src.next(); if (!q) break; if (!hard || HARD.test(q.kind) || t > 12) return q; }
      let q = src.next(); if (!q) { src = GQ.source(words, ctx); q = src.next(); }
      return q;
    };
    const noteWrong = (q) => { const w = q.rec; if (w && !st.w.some((x) => x.z === w.z) && st.w.length < 8) st.w.push({ z: w.z, p: w.p, sv: w.sv }); };

    // ----- một câu hỏi trong khung sự kiện; cb(ok) gọi sau khi bấm "Tiếp tục"; lim = số giây giới hạn (nếu có) -----
    function ask(q, head, cb, penalty, lim) {
      act.innerHTML = `${head}${lim ? `<div class="mp-tm" id="tm">Còn ${lim} giây</div>` : ""}<div class="qbox mp-q" id="q">${q.q}</div><div class="opts" id="opts"></div><div class="msg" id="mg">&nbsp;</div>`;
      const box = act.querySelector("#opts");
      if (q.listen) { const s = document.createElement("button"); s.type = "button"; s.className = "spk"; s.innerHTML = ic("volume-2"); s.onclick = () => Core.speak(q.listen); act.querySelector("#q").insertBefore(s, act.querySelector("#q").firstChild); setTimeout(() => Core.speak(q.listen), 30); }
      let locked = false, tmr = 0;
      const pick = (o, b) => {
        if (locked) return; locked = true; clearInterval(tmr); const ok = o === q.ans; Core.sfx(ok);
        st.n++; if (q.rec) Core.record(q.rec, ok);
        [...box.children].forEach((x) => { x.disabled = true; if (x.textContent === q.ans) x.classList.add("right"); });
        const pen = penalty == null ? 1 : penalty;
        if (ok) { st.c++; if (b) b.classList.add("right"); act.querySelector("#mg").textContent = "Chính xác! " + (q.kb ? esc(q.why || "") : ""); }
        else { if (b) b.classList.add("wrong"); st.l = Math.max(0, st.l - pen); if (!q.kb) noteWrong(q); act.querySelector("#mg").innerHTML = (o == null ? "Hết giờ! " : pen ? "Mất tim! " : "Chưa đúng. ") + esc(q.why || ""); GQ.play("whoosh"); }
        hud(); if (!q.kb) Core.speak(q.say || "");
        Core.proceed(act, () => cb(ok));
      };
      q.opts.forEach((o) => {
        const b = document.createElement("button"); b.className = "opt" + (q.zh ? " zh" : "") + (q.long ? " long" : ""); b.textContent = o;
        b.onclick = () => pick(o, b);
        box.appendChild(b);
      });
      if (lim) { let left = lim; tmr = setInterval(() => { if (over) return clearInterval(tmr); left--; const e = act.querySelector("#tm"); if (e) e.textContent = `Còn ${Math.max(0, left)} giây`; if (left <= 0) pick(null, null); }, 1000); timers.push(tmr); }
    }
    const evHead = (e, extra) => `<div class="mp-eh"><span class="mp-ei">${glyph(e)}</span><div><b>${NM[e]}</b><small>${esc(loc(st.p))}${extra ? " · " + extra : ""}</small></div></div>`;
    const note = (e, title, text, cb) => { act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${glyph(e)}</span><div><b>${title}</b><small>${esc(loc(st.p))}</small></div></div><p class="mp-res">${text}</p>`; Core.proceed(act, cb); };
    const triviaQ = () => { const TA = TRIVIA.concat(window.TRIVIA_EXTRA || []), t = TA[Math.floor(Math.random() * TA.length)], ans = t[1][t[2]]; return { kind: "Kiến thức", kb: 1, q: `<div class="big" style="font-size:1.25rem;line-height:1.4">${esc(t[0])}</div>`, opts: Core.shuffle(t[1].slice()), ans, why: t[3] }; };

    // ----- hết lượt của bạn: ngất và về quán trọ, hoặc thắng, hoặc tới lượt các bạn máy -----
    function afterEvent() {
      if (st.l <= 0) {
        st.f++; st.l = L0; st.p = st.cp; save(); moveTo(st.p); drawMap(); hud();
        act.innerHTML = `<div class="mp-eh"><span class="mp-ei bad">${ic("heart")}</span><div><b>Hết tim, ngất xỉu!</b><small>Sư đệ cõng bạn về ${st.cp ? "quán trọ gần nhất" : "điểm xuất phát"}. Tim đã đầy, đi lại nhé.</small></div></div>`;
        Core.sfx(false); return later(() => botsTurn(0), 1500);
      }
      save(); drawMap(); hud();
      if (st.p >= M) return finish();
      botsTurn(0);
    }
    function finish() {
      over = true;
      const res = { correct: st.c, total: st.n, stars: 3, win: true };
      st = fresh(); save();   // cuộc đua đã xong: xóa tiến trình dang dở
      timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
      GQ.play("fanfare");
      act.innerHTML = `<div class="mp-eh"><span class="mp-ei ok">${ic("castle")}</span><div><b>Bạn về nhất, qua ải thỉnh kinh!</b><small>Đã thắng 3 bạn máy.</small></div></div>`;
      setTimeout(() => done(res), 1300);
    }
    // ----- lượt của các bạn máy -----
    const d6 = () => 1 + Math.floor(Math.random() * 6);
    function botsTurn(i) {
      if (over) return;
      if (i === 0) act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${glyph("swap")}</span><div><b>Lượt của các bạn máy</b><small>Cả ba cùng tung xúc xắc</small></div></div><div class="mp-bl" id="bl"></div>`;
      if (i >= 3) return later(() => idle(), 700);
      const b = st.b[i], log = act.querySelector("#bl"), say = (t) => { if (log) log.insertAdjacentHTML("beforeend", `<p><b style="color:${BC[i]}">${BN[i]}</b> ${t}</p>`); };
      if (b.sk) { b.sk = 0; say("bị mắc bẫy, mất lượt."); return later(() => botsTurn(i + 1), 800); }
      const two = b.dd; b.dd = 0; const a1 = d6(), a2 = two ? d6() : 0, r = a1 + a2, to = Math.min(M, b.p + r);
      b.p = to; moveBot(i, to); GQ.play("whoosh"); hud();
      if (to >= M) { say(`tung ${r} và về đích!`); return later(() => loseRace(BN[i]), 900); }
      const e = ev[to - 1]; let tx = "", np = to;
      const rr = Math.random();
      if (e === "q") { if (rr < BA) tx = "trả lời đúng."; else { np = to - 1; tx = "trả lời sai, lùi 1 ô."; } }
      else if (e === "mon") { if (rr < 0.5) { np = to + 2; tx = "đánh thắng yêu quái, tiến 2 ô."; } else { np = to - 2; tx = "thua yêu quái, lùi 2 ô."; } }
      else if (e === "chest") { np = to + 1; tx = "mở rương và chạy tiếp 1 ô."; }
      else if (e === "quiz") { if (rr < 0.55) { np = to + 2; tx = "trả lời đúng kiến thức, tiến 2 ô."; } else tx = "đáp sai câu kiến thức."; }
      else if (e === "speed") { if (rr < 0.4) { np = to + 3; tx = "kịp giờ, tiến 3 ô."; } else { np = to - 1; tx = "không kịp giờ, lùi 1 ô."; } }
      else if (e === "duel") { if (rr < 0.5 && st.p > 0) { st.p = Math.max(0, st.p - 2); moveTo(st.p); tx = "thách đấu thắng bạn, bạn lùi 2 ô!"; } else { np = to - 3; tx = "thách đấu thua, lùi 3 ô."; } }
      else if (e === "swap") { const others = [{ me: 1 }, ...st.b.map((x, k) => ({ k, x })).filter((o) => o.k !== i && o.x.p < M)].filter((o) => (o.me ? st.p : o.x.p) > 0); if (others.length) { const o = others[Math.floor(Math.random() * others.length)]; if (o.me) { const t = st.p; st.p = to; np = t; moveTo(st.p); tx = "hoán đổi chỗ với bạn!"; } else { const t = o.x.p; o.x.p = to; np = t; moveBot(o.k, o.x.p); tx = "hoán đổi chỗ với " + BN[o.k] + "."; } } else tx = "hoán đổi nhưng chẳng ai để đổi."; }
      else if (e === "fw") { np = to + 3; tx = "gió thuận, tiến 3 ô."; }
      else if (e === "bk") { np = to - 3; tx = "gió ngược, lùi 3 ô."; }
      else if (e === "tp") { np = to + 6 + Math.floor(Math.random() * 4); tx = `gọi Cân Đẩu Vân, bay tới ô ${Math.min(M - 1, np)}.`; }
      else if (e === "sw") { np = Math.floor(to / 9) * 9; tx = "rơi xuống hố sâu, về quán trọ."; }
      else if (e === "dd") { b.dd = 1; tx = "được tung 2 xúc xắc ở lượt sau."; }
      else if (e === "trap") { b.sk = 1; tx = "sa bẫy, sẽ mất lượt sau."; }
      else if (e === "gate") { if (rr < 0.5) { np = to + 4; tx = "qua cổng thần, tiến 4 ô."; } else { np = to - 2; tx = "cổng thần đóng, lùi 2 ô."; } }
      else if (e === "inn") tx = "nghỉ ở quán trọ.";
      b.p = Math.max(0, Math.min(M - 1, np));
      say(`tung ${a2 ? `${a1}+${a2}=` : ""}${r}, tới ô ${to} (${NM[e]}): ${tx}`);
      later(() => { moveBot(i, b.p); hud(); save(); }, 650);
      later(() => botsTurn(i + 1), 1500);
    }
    function loseRace(w) {
      over = true; const ahead = st.b.filter((b) => b.p >= M || b.p > st.p).length, rank = 1 + ahead;
      const stars = Math.max(0, 4 - rank), res = { correct: st.c, total: st.n, stars, win: stars > 0 };
      st = fresh(); save(); timers.forEach((id) => { clearTimeout(id); clearInterval(id); }); GQ.play("whoosh");
      act.innerHTML = `<div class="mp-eh"><span class="mp-ei bad">${ic("castle")}</span><div><b>${esc(w)} tới ô cuối trước</b><small>Bạn về hạng ${rank}/4. Chơi lại để về nhất nhé.</small></div></div>`;
      setTimeout(() => done(res), 1500);
    }
    // ----- tung xúc xắc -----
    const PIPS = { 1: [[40, 40]], 2: [[24, 24], [56, 56]], 3: [[24, 24], [40, 40], [56, 56]], 4: [[24, 24], [56, 24], [24, 56], [56, 56]], 5: [[24, 24], [56, 24], [40, 40], [24, 56], [56, 56]], 6: [[24, 22], [56, 22], [24, 40], [56, 40], [24, 58], [56, 58]] };
    const dieSvg = (n) => `<rect x="6" y="6" width="68" height="68" rx="14" fill="#fff8e8" stroke="#3a2412" stroke-width="4"/>${PIPS[n].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="6.2" fill="${n === 1 ? "#c0392b" : "#2a1410"}"/>`).join("")}`;
    const diceHtml = (a, b) => `<div class="mp-dice" id="dc"><svg viewBox="0 0 80 80" role="img" aria-label="Xúc xắc ${a}">${dieSvg(a)}</svg>${b ? `<svg viewBox="0 0 80 80" role="img" aria-label="Xúc xắc ${b}" style="margin-top:6px">${dieSvg(b)}</svg>` : ""}</div>`;
    function idle(keepMsg) {
      if (over) return;
      const next = ev[st.p];
      if (!keepMsg) act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${glyph(next)}</span><div><b>${st.p === 0 && !st.n ? "Bắt đầu cuộc đua" : "Tới lượt bạn"}</b><small>${esc(loc(st.p))} · còn ${M - st.p} ô${st.dd ? " · lượt này tung 2 xúc xắc" : ""}</small></div></div>`;
      act.insertAdjacentHTML("beforeend", diceHtml(6));
      const btn = document.createElement("button"); btn.className = "primary big mp-go"; btn.textContent = st.dd ? "Tung 2 xúc xắc" : "Tung xúc xắc";
      btn.onclick = () => { btn.remove(); roll(); };
      act.appendChild(btn);
    }
    function roll() {
      const two = !!st.dd, box = act.querySelector("#dc"); box.classList.add("roll"); GQ.play("whoosh");
      let k = 0; const timer = setInterval(() => {
        if (over) return clearInterval(timer);
        const a = d6(), b = two ? d6() : 0;
        box.innerHTML = diceHtml(a, b).replace(/^<div[^>]*>|<\/div>$/g, "");
        if (++k >= 9) {
          clearInterval(timer); box.classList.remove("roll");
          const A = d6(), B = two ? d6() : 0;
          box.innerHTML = diceHtml(A, B).replace(/^<div[^>]*>|<\/div>$/g, ""); st.dd = 0; GQ.play("pop");
          const r = A + B; box.insertAdjacentHTML("afterend", `<p class="mp-res">Tung được ${r}${two ? ` (${A} + ${B})` : ""}. Đi ${r} ô!</p>`);
          later(() => hop(Math.min(M, st.p + r), () => land()), 700);
        }
      }, 80); timers.push(timer);
    }
    // nhân vật đi từng ô tới đích rồi gọi cb
    function hop(to, cb) {
      const dir = to >= st.p ? 1 : -1; let cur = st.p;
      const stepOnce = () => { if (over) return; if (cur === to) { st.p = to; save(); drawMap(); hud(); return later(cb, 250); } cur += dir; moveTo(cur); GQ.play("whoosh"); later(stepOnce, 230); };
      stepOnce();
    }
    function land() {
      const e = ev[st.p - 1]; hud();
      act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${glyph(e)}</span><div><b>${NM[e]}</b><small>${esc(loc(st.p))}</small></div></div>`;
      later(() => run(e), 450);
    }
    function run(e) {
      if (e === "q") { const q = mkQ(false); if (!q) return afterEvent(); return ask(q, evHead(e), () => afterEvent()); }
      if (e === "mon" || e === "boss") {
        const K = e === "boss" ? 3 : 2; let hit = 0, i = 0;
        const pips = () => Array.from({ length: K }, (_, j) => `<i class="${j < hit ? "off" : ""}"></i>`).join("");
        const one = () => {
          const q = mkQ(true); if (!q) return end();
          ask(q, `<div class="mp-mon">${Art.monster(GQ.hash(key + e) % 4, "sm")}<div><b>${e === "boss" ? "Yêu quái chặn đường" : "Yêu quái hiện ra"}</b><span class="mp-pips">${pips()}</span></div></div>`, (ok) => { i++; if (ok) hit++; if (st.l <= 0 || i >= K) end(); else one(); });
        };
        const end = () => {
          if (st.l > 0) { const g = award(e === "boss" ? 12 : 6); GQ.play("fanfare"); st.g += g; hud(); }
          afterEvent();
        };
        return one();
      }
      if (e === "chest") {
        act.innerHTML = `${evHead(e)}<div class="mp-chest">${ic("chest")}</div>`;
        const b = document.createElement("button"); b.className = "primary big"; b.textContent = "Mở rương";
        b.onclick = () => {
          b.remove(); const heart = Math.random() < 0.4 && st.l < L0; let t;
          if (heart) { st.l++; t = "Một chiếc bánh bao thần: được hồi 1 tim!"; } else { const g = award(6 + Math.floor(Math.random() * 7)); st.g += g; t = g ? `Nhặt được ${g} vàng!` : "Hôm nay vàng thưởng ở bản đồ đã đủ, chỉ còn tấm lòng thôi."; }
          GQ.play("pop"); hud(); act.querySelector(".mp-chest").classList.add("open"); const p = document.createElement("p"); p.className = "mp-res"; p.textContent = t; act.appendChild(p);
          Core.proceed(act, afterEvent);
        };
        act.appendChild(b); return;
      }
      if (e === "inn") {
        st.l = L0; st.cp = st.p; hud();
        const list = Core.shuffle(st.w).slice(0, 2);
        const rev = (k) => {
          if (k >= list.length) { act.innerHTML = `${evHead(e)}<p class="mp-res">Đã nghỉ ngơi, tim đầy lại. Quán trọ này là điểm cứu hộ.</p>`; return Core.proceed(act, afterEvent); }
          const w = list[k], pool = Core.poolFor(words), o = Core.shuffle([w, ...Core.distractors(w, pool, 3).filter((x) => x.sv !== w.sv)]).slice(0, 4);
          if (o.length < 2) return rev(k + 1);
          const q = { kind: "Ôn lại từ sai", q: `<div class="big">${esc(w.z)}</div><div class="py">${esc(w.p || "")}</div>`, opts: o.map((x) => x.sv), ans: w.sv, say: w.z, why: `${w.z} (${w.p}) = ${w.sv}` };
          ask(q, evHead(e, "ôn lại từ đã sai"), (ok) => { if (ok) { st.w = st.w.filter((x) => x.z !== w.z); const g = award(3); st.g += g; hud(); } st.l = L0; hud(); rev(k + 1); }, 0);
        };
        return rev(0);
      }
      // ----- ô kiến thức, thử thách và may rủi -----
      const jump = (to, text, title) => {
        GQ.play("whoosh"); act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${glyph(e)}</span><div><b>${title}</b><small>${esc(loc(st.p))}</small></div></div><p class="mp-res">${text}</p>`;
        later(() => hop(to, () => { afterEvent(); }), 900);
      };
      if (e === "quiz") return ask(triviaQ(), evHead(e, "đúng tiến 2 ô"), (ok) => (ok ? jump(Math.min(M - 1, st.p + 2), "Hiểu biết sâu rộng! Bạn tiến thêm 2 ô.", "Kiến thức") : afterEvent()), 0);
      if (e === "speed") {
        const q = mkQ(false); if (!q) return afterEvent();
        return ask(q, evHead(e, "10 giây, đúng tiến 3 ô"), (ok) => (ok ? jump(Math.min(M - 1, st.p + 3), "Nhanh như chớp! Bạn tiến thêm 3 ô.", "Thử thách tốc độ") : afterEvent()), 0, 10);
      }
      if (e === "duel") {
        const q = mkQ(false); if (!q) return afterEvent();
        let bi = 0; st.b.forEach((b, k) => { if (Math.abs(b.p - st.p) < Math.abs(st.b[bi].p - st.p) || (Math.abs(b.p - st.p) === Math.abs(st.b[bi].p - st.p) && b.p > st.b[bi].p)) bi = k; });
        return ask(q, evHead(e, "đối thủ: " + BN[bi]), (ok) => {
          if (ok) { const b = st.b[bi]; b.p = Math.max(0, b.p - 3); moveBot(bi, b.p); hud(); note(e, "Thắng thách đấu", `${BN[bi]} bị đẩy lùi 3 ô.`, afterEvent); }
          else jump(Math.max(0, st.p - 2), `${BN[bi]} thắng, bạn lùi 2 ô.`, "Thua thách đấu");
        }, 0);
      }
      if (e === "swap") {
        const cand = st.b.map((b, k) => k).filter((k) => st.b[k].p !== st.p && st.b[k].p > 0 && st.b[k].p < M);
        if (!cand.length) return note(e, "Hoán đổi", "Không có ai để đổi chỗ.", afterEvent);
        const k = cand[Math.floor(Math.random() * cand.length)], b = st.b[k], mine = st.p;
        st.p = b.p; b.p = mine; GQ.play("pop"); moveTo(st.p); moveBot(k, b.p); hud(); drawMap();
        return note(e, "Hoán đổi", `Bạn đổi chỗ với ${BN[k]}: bạn tới ô ${st.p}, ${BN[k]} về ô ${b.p}.`, afterEvent);
      }
      if (e === "fw") return jump(Math.min(M - 1, st.p + 3), "Một cơn gió thuận thổi qua, bạn được đẩy tiến 3 ô!", "Gió thuận");
      if (e === "bk") { Core.sfx(false); return jump(Math.max(0, st.p - 3), "Gió ngược cuốn bạn lùi 3 ô.", "Gió ngược"); }
      if (e === "tp") { const to = Math.min(M - 1, st.p + 6 + Math.floor(Math.random() * 4)); return jump(to, `Gọi Cân Đẩu Vân! Bạn bay thẳng tới ô ${to}.`, "Cân Đẩu Vân"); }
      if (e === "sw") { Core.sfx(false); return jump(st.cp, `Bạn rơi xuống hố sâu và lăn về ${st.cp ? "quán trọ gần nhất (ô " + st.cp + ")" : "điểm xuất phát"}.`, "Hố sâu"); }
      if (e === "dd") { st.dd = 1; GQ.play("pop"); return note(e, "Thần may mắn", "Lượt tới bạn được tung 2 xúc xắc cùng lúc!", afterEvent); }
      if (e === "trap") { st.l = Math.max(0, st.l - 1); Core.sfx(false); hud(); return note(e, "Bẫy yêu quái", "Bạn sa vào bẫy, mất 1 tim.", afterEvent); }
      if (e === "gate") {
        const q = mkQ(false); if (!q) return afterEvent();
        return ask(q, evHead(e, "đúng tiến 4 ô, sai lùi 2 ô"), (ok) => {
          const to = ok ? Math.min(M - 1, st.p + 4) : Math.max(0, st.p - 2);
          jump(to, ok ? "Cổng thần mở ra, bạn tiến thêm 4 ô!" : "Cổng thần đóng sập, bạn bị đẩy lùi 2 ô.", "Cổng thần");
        }, 0);
      }
      afterEvent();
    }
    root._cleanup = () => { over = true; timers.forEach((id) => { clearTimeout(id); clearInterval(id); }); Core.stopSpeak(); };
    drawMap(); hud();
    // vào lại: hỏi đi tiếp hay bắt đầu lại nếu có tiến trình dang dở
    if (st.p > 0 || st.b.some((b) => b.p > 0)) {
      act.innerHTML = `<div class="mp-eh"><span class="mp-ei">${ic("map-route")}</span><div><b>Cuộc đua dang dở</b><small>Bạn đang ở ô ${st.p}/${M}, còn ${st.l}/${L0} tim.</small></div></div><div class="row"><button class="primary big" id="rs">Đi tiếp</button><button id="rr">Bắt đầu lại</button></div>`;
      act.querySelector("#rs").onclick = () => idle();
      act.querySelector("#rr").onclick = () => { st = fresh(); save(); drawMap(); hud(); moveTo(0); idle(); };
    } else idle();
  },
};
