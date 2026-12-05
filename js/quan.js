// Game quản lý quán ăn ven đường. Mỗi ngày: chuẩn bị (nhập nguyên liệu) -> mở cửa 8h-22h (1 phút thật = 3 giờ game) -> báo cáo -> đêm.
// Với mỗi khách: nghe gọi món bằng tiếng Trung, ghi đơn, rồi tự nấu từng bước. XP và vàng của quán tách riêng với web (lưu ở Core.S.quan.xp / .gold).
// Tiến trình lưu ở Core.S.quan, đồng bộ qua exportData / mergeRemote.
const Quan = (() => {
  const D = window.QUAN_DATA, A = window.QuanArt;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const GROUPS = ["spice", "temp", "sweet", "size"];
  const food = (id) => D.foods.find((f) => f.id === id);
  const ingOf = (id) => (id === D.ice.id ? D.ice : D.ing.find((i) => i.id === id));
  const toolOf = (id) => D.tools.find((t) => t.id === id);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const day = () => Core.dayStr();
  const HAN = "font-family:var(--hanzi)";
  // ---- Tiền Việt (đồng): giá bán và giá nhập theo mặt bằng quán ăn vỉa hè ----
  if (!D._vnd) {
    D._vnd = 1;
    const SELL = { mifan: 25000, cha: 15000, shui: 8000, baozi: 20000, niurou: 45000, jiaozi: 35000, pingguo: 20000, doujiang: 12000, chaofan: 35000, xiantao: 30000, youtiao: 10000, huntun: 35000, naicha: 30000, xigua: 20000, zhou: 25000, kaochuan: 40000, guozhi: 25000, yuebing: 35000, shengjian: 40000, chadan: 15000, doufuhua: 20000, lamian: 50000, tanghulu: 25000 };
    const BUY = { mi: 10000, mianfen: 12000, miantiao: 25000, niurou: 120000, zhurou: 75000, jidan: 30000, cong: 8000, lajiao: 10000, baicai: 15000, jiangyou: 15000, you: 40000, doufu: 15000, pingguo: 50000, taozi: 90000, xigua: 40000, chengzi: 50000, shanzha: 45000, chaye: 30000, niunai: 40000, huangdou: 25000, tang: 15000, zhenzhu: 30000, dousha: 40000, bei: 20000, qianzi: 8000 };
    D.foods.forEach((f) => { f.price = SELL[f.id] || f.price * 1000; if (f.cost) f.cost *= 1000; });
    D.ing.forEach((i) => { i.cost = BUY[i.id] || i.cost * 1000; });
    D.tools.forEach((t) => { if (t.cost) t.cost *= 1000; });
    D.tableCost = D.tableCost.map((x) => x * 1000); D.lanternCost = D.lanternCost.map((x) => x * 1000);
    D.decor.forEach((d) => { d.cost *= 1000; });
    D.staff.forEach((s) => { s.fee *= 1000; s.wage *= 1000; });
  }
  const fm = (n) => { n = Math.round(n || 0); const a = Math.abs(n), s = n < 0 ? "−" : ""; if (a < 1000) return s + a + "đ"; const k = Math.round(a / 100) / 10; return s + (k >= 1000 ? Math.round(k).toLocaleString("vi-VN") : String(k).replace(".", ",")) + "k"; };
  const DECOR_IN = [{ id: "tranh", name: "Tranh thủy mặc", zh: "水墨画", lvl: 4, cost: 200000 }, { id: "hoa", name: "Chậu hoa", zh: "花", lvl: 7, cost: 150000 }, { id: "shufa", name: "Câu đối", zh: "对联", lvl: 9, cost: 250000 }, { id: "shan", name: "Quạt giấy", zh: "扇", lvl: 10, cost: 180000 }, { id: "den", name: "Đèn cung đình", zh: "宫灯", lvl: 12, cost: 400000 }, { id: "hulu", name: "Hồ lô", zh: "葫芦", lvl: 14, cost: 300000 }];

  // ---------- Dữ liệu lưu ----------
  function Q() {
    let q = Core.S.quan;
    if (!q || typeof q !== "object") q = Core.S.quan = {};
    if (!q.v) q.v = 3; q.foods = q.foods || {}; q.up = q.up || {}; q.decor = q.decor || {}; q.tools = q.tools || {}; q.decorIn = q.decorIn || {}; q.staff = q.staff || {};
    q.stats = Object.assign({ served: 0, perfect: 0, miss: 0, stars: 0, combo: 0, gold: 0, days: 0 }, q.stats);
    Object.keys(q.stats).forEach((k) => { if (!isFinite(q.stats[k])) q.stats[k] = 0; });
    q.xd = q.xd || { d: "", n: 0 }; q.gd = q.gd || { d: "", n: 0 }; if (!isFinite(q.xp)) q.xp = 0; if (!isFinite(q.gold)) q.gold = START_GOLD;
    q.price = q.price || {}; q.rev = Array.isArray(q.rev) ? q.rev : []; q.stock = q.stock || {}; q.rep = Array.isArray(q.rep) ? q.rep : []; q.lastBuy = q.lastBuy || {}; q.usedY = q.usedY || {}; q.pendBought = q.pendBought || {}; q.pendCost = q.pendCost || 0;
    D.foods.forEach((f) => { if (f.free) q.foods[f.id] = 1; });
    D.tools.forEach((t) => { if (t.free) q.tools[t.id] = 1; });
    if (q.v < 3) {
      q.v = 3; q.gold = Math.max(START_GOLD, (q.gold || 0) * 1000); q.price = {}; q.pendCost = (q.pendCost || 0) * 1000; q.stats.gold *= 1000;
      if (q.day) ["rev", "cost", "spoil", "wage"].forEach((k) => { q.day[k] = (q.day[k] || 0) * 1000; });
      q.rep.forEach((r) => ["rev", "cost", "spoil", "wage", "profit", "book"].forEach((k) => { r[k] = (r[k] || 0) * 1000; }));
    }
    if (!q.day) q.day = newDay(1, q);
    return q;
  }
  const START_GOLD = 500000, XPA = 10;
  // Giá bán mỗi món do người chơi chỉnh (50% đến 200% giá gốc); giá cao thì lời nhiều nhưng khách ít và nóng tính hơn
  const priceOf = (f) => { const p = Q().price[f.id]; return Math.max(1, Math.round(p > 0 ? p : f.price)); };
  const priceRange = (f) => [500, 1e9];
  const kfmt = (v) => { const k = v / 1000; return (Math.round(k * 10) / 10).toString().replace(".", ",") + "k"; };
  // Phân tích một mức giá: nhãn mắc/rẻ, lượng khách, độ kiên nhẫn, lãi mỗi phần so với giá gốc
  function priceInfo(f) {
    const p = priceOf(f), r = p / f.price, dem = Math.max(0.05, Math.min(1.3, 1 - 0.35 * (r - 1))), pat = Math.max(0.25, Math.min(1.3, 1 - 0.4 * (r - 1)));
    const lab = r < 0.5 ? ["Rẻ bất thường", "bad"] : r < 0.8 ? ["Rẻ", "ok"] : r <= 1.15 ? ["Hợp lý", "good"] : r <= 1.5 ? ["Hơi mắc", "warn"] : r <= 2.5 ? ["Mắc", "bad"] : ["Quá mắc", "bad"];
    const tx = r < 0.5 ? "Khách đổ xô tới nhưng bạn lời rất ít, dễ lỗ khi hao hụt nguyên liệu." : r < 0.8 ? "Khách đông, ít chê đắt, có thể được khen; lãi mỗi phần thấp." : r <= 1.15 ? "Cân bằng giữa số khách và lãi." : r <= 1.5 ? "Khách bớt đi và dễ nhận xét đắt; mỗi khách trả nhiều hơn." : r <= 2.5 ? "Khách thưa, mau hết kiên nhẫn, hay để lại 1-2 sao vì đắt." : "Gần như không ai tới, đa số khách bỏ đi và chê giá.";
    return `<div class="qn-pa ${lab[1]}"><b>${lab[0]}</b> · ${Math.round(r * 100)}% giá gốc · khách đến ~${Math.round(dem * 100)}% · kiên nhẫn ${Math.round(pat * 100)}% · ${p >= f.price ? "+" : "−"}${fm(Math.abs(p - f.price))}/phần<br>${tx}</div>`;
  }
  const priceRatio = () => { const q = Q(), fs = D.foods.filter((f) => q.foods[f.id]); return fs.length ? fs.reduce((s, f) => s + priceOf(f) / f.price, 0) / fs.length : 1; };
  const demand = () => Math.max(0.05, Math.min(1.3, 1 - 0.35 * (priceRatio() - 1)));
  const gold = () => Q().gold, addG = (n) => { const q = Q(); q.gold = Math.max(0, Math.round(q.gold + n)); }, spendG = (n) => { const q = Q(); if (q.gold < n) return false; q.gold -= n; return true; };
  const need = (n) => (n <= 1 ? 0 : Math.round(XPA * Math.pow(n - 1, D.xpP) / 10) * 10);
  const gainXp = (n) => { if (TEST || !n) return; const q = Q(), b = lv(); q.xp += n; return lv() > b; };
  let TEST = 0;   // chế độ thử: ép cấp quán (không lưu), mua miễn phí, không cộng vàng/XP thật
  // Mở khóa tính theo NGÀY chơi (không còn theo XP): "cấp" = số ngày hiện tại, ví dụ từ ngày 5 mới thuê được nhân viên cấp 5
  function lv() { if (TEST) return TEST; const dn = (Q().day && Q().day.n) || 1; return Math.max(1, Math.min(D.maxLevel, dn)); }
  // Tính năng nâng cao chỉ mở khi đạt cấp, để vài cấp đầu chơi nhẹ nhàng
  const FEAT = { reno: 3, rev: 4, wx: 4, ev: 7, chat: 10, bank: 14 };
  const WXLV = { nang: 1, may: 1, thu: 4, xuan: 4, suong: 5, cauvong: 6, mua: 7, nong: 9, lanh: 9, bui: 11, tuyet: 14, sam: 18, bao: 24, cuc: 28, muada: 32, tuyetlon: 36 };
  const tileLv = (v) => v === "reno" ? FEAT.reno : v === "reviews" ? FEAT.rev : v === "bank" ? FEAT.bank : v === "net" ? NET_LV : v === "vip" ? Math.min(...VIPR.map((r) => r[5])) : 1;
  // Kho bếp: kệ, tủ lạnh, tủ gỗ (mỗi tủ chứa 2 nguyên liệu, phải mở tủ mới lấy được), hạn mức nhập mỗi ngày
  const capDry = () => (lv() < 10 ? 10 : lv() < 30 ? 14 : 18), capCold = () => (lv() < 10 ? 9 : lv() < 30 ? 12 : 15);
  const cabN = () => (lv() < 5 ? 0 : Math.min(9, 1 + Math.floor((lv() - 5) / 10)));
  const cabLv = (i) => (i ? 5 + i * 10 : 5);
  const slotsAll =() => capDry() + capCold() + cabN() * 2;
  const buyCap = () => Math.min(140, 12 + Math.floor(lv() * 1.2));
  const maxQty = (i) => i.pack * Math.min(12, 3 + Math.floor(lv() / 8));
  const tables = () => Math.max(1, Q().up.table || 1);
  const lantern = () => Q().up.lantern || 0;
  const decorN = () => Object.keys(Q().decor).length + Object.keys(Q().decorIn || {}).length;
  const staffN = (id) => { const q = Q(), n = q.staff[id] || 0, l = q.leave; return l && l.id === id && q.day && q.day.n >= l.from && q.day.n <= l.until ? Math.max(0, n - 1) : n; };
  // Hết giờ mở cửa: nhân viên về nhà, sáng hôm sau mới quay lại; chỉ ảnh hưởng hình trong cảnh, lương vẫn tính như cũ
  const offDuty = () => { const d = Q().day; return !!d && (d.ph === "report" || d.ph === "night"); };
  // 22:00: quán ngừng nhận khách, nhân viên đứng dậy đi về (mất 2,6 giây), đơn còn lại do chủ quán tự làm
  const lateOn = () => { const d = Q().day; return !!d && d.ph === "open" && d.t >= D.closeMin && !!G.lateT; };
  const staffLv = () => lateOn() && Date.now() - G.lateT < 2600, staffGone = () => lateOn() && Date.now() - G.lateT >= 2600;
  const staffV = (id) => (offDuty() || staffGone() ? 0 : staffN(id));
  const mult = () => 1 + 0.08 * (tables() - 1) + 0.05 * lantern() + 0.03 * decorN() + 0.02 * Math.min(20, (Q().yard || []).length) + 0.1 * staffN("thungan") + 0.04 * (brandTier() - 1) + 0.01 * Math.min(20, Q().legacy || 0);
  const pyOn = () => { const p = Q().py; return p == null ? lv() < 6 : !!p; };
  // Đồng hồ treo tường chạy theo giờ trong game (phút tính từ 0 giờ)
  const clockHands = (m) => { const h = (m / 60 % 12) * 30, mi = (m % 60) * 6; return `<path class="qn-ch" d="M665 44 V35.5" stroke="#333" stroke-width="2.4" stroke-linecap="round" transform="rotate(${h} 665 44)"/><path class="qn-cm" d="M665 44 V31" stroke="#333" stroke-width="1.6" stroke-linecap="round" transform="rotate(${mi} 665 44)"/>`; };
  const clockSvg = (m) => `<g class="qn-wclk"><circle cx="352" cy="-12" r="14" fill="#fff" stroke="#6a7079" stroke-width="3"/>${[0, 3, 6, 9].map((k) => `<path d="M352 -23 v2" stroke="#6a7079" stroke-width="1.2" transform="rotate(${k * 30} 352 -12)"/>`).join("")}<g class="qn-hands" transform="translate(-313 -56) scale(1)">${clockHands(m)}</g><circle cx="352" cy="-12" r="1.6" fill="#a8322b"/><text x="334" y="-8" font-size="10" font-weight="700" text-anchor="end" fill="#6a4a2a">Ngày ${dayObj().n}</text><text class="qn-wdig" x="371" y="-8" font-size="10" font-weight="700" fill="#2d2416">${fmtT(m)}</text></g>`;
  function paintClock() { const g = document.querySelector(".qn-wclk .qn-hands"); if (g) g.innerHTML = clockHands(dayObj().t); const t = document.querySelector(".qn-wdig"); if (t) t.textContent = fmtT(dayObj().t); }
  // Chu kỳ ngày đêm theo đồng hồ trong game (phút từ 0h): bình minh, sáng, trưa, chiều, hoàng hôn, tối
  const dayPh = (t0) => { const t = t0 % 1440; return dayPh0(t); }
  const dayPh0 = (t) => t < 420 ? { sky: ["#f4a77a", "#fde2b8"], tc: "#ff9a5a", to: .12 } : t < 600 ? { tc: "#ffe9b0", to: .05 } : t < 840 ? { to: 0 } : t < 1020 ? { tc: "#ffd27a", to: .08 } : t < 1110 ? { sky: ["#e8734a", "#f9c27a"], tc: "#ff7a3a", to: .16 } : t < 1200 ? { sky: ["#3a3f7a", "#e0865a"], tc: "#3a2a6a", to: .22 } : { sky: ["#0a1230", "#23376a"], tc: "#0a1030", to: .38, night: 1 };
  const dayTint = (k) => { const ph = dayPh(dayObj().t), f = k === "out" ? 1 : k === "in" ? 0.4 : 0.25; return ph.to ? `<rect width="720" height="330" fill="${ph.tc}" opacity="${(ph.to * f).toFixed(3)}" pointer-events="none"/>` : ""; };  const fmtT = (m) => { m = Math.floor(m / 15) * 15 % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const money = (n) => fm(n);

  // Gộp bản từ đám mây: lấy phần lớn hơn / hợp của hai bên, không làm mất tiến trình.
  function merge(r) {
    if (!r || typeof r !== "object") return;
    const q = Q();
    for (const k of ["foods", "decor", "tools", "decorIn"]) Object.assign(q[k], r[k] || {});
    for (const k of ["up", "stats", "staff"]) for (const [a, v] of Object.entries(r[k] || {})) q[k][a] = Math.max(q[k][a] || 0, v || 0);
    for (const k of ["xd", "gd"]) { const x = r[k]; if (x && x.d) { if (x.d > q[k].d) q[k] = { d: x.d, n: x.n || 0 }; else if (x.d === q[k].d) q[k].n = Math.max(q[k].n, x.n || 0); } }
    if (q.py == null && r.py != null) q.py = r.py;
    (r.rev || []).forEach((x) => { const m = q.rev.find((y) => y.id === x.id); if (!m) q.rev.push(x); else if (!m.r && x.r) Object.assign(m, x); }); q.rev = q.rev.slice(-60);
    Object.entries(r.price || {}).forEach(([k, v]) => { if (!q.price[k]) q.price[k] = v; });
    for (const k of ["yard", "mv", "signName", "reno", "renoOwn", "fr", "legacy", "net", "bt", "pl", "selfcook", "hsk", "name", "rvAuto"]) if (q[k] == null && r[k] != null) q[k] = r[k];
    if (r.bt > (q.bt || 0)) q.bt = r.bt;
    if (r.vip || q.vip) q.vip = Array.from(new Set((q.vip || []).concat(r.vip || [])));
    if (r.vipW) q.vipW = Object.assign({}, r.vipW, q.vipW || {});
    if (r.vipD) { q.vipD = q.vipD || {}; Object.keys(r.vipD).forEach((k) => { q.vipD[k] = Array.from(new Set((q.vipD[k] || []).concat(r.vipD[k] || []))); }); }
    q.xp = Math.max(q.xp || 0, r.xp || 0); q.gold = Math.max(isFinite(q.gold) ? q.gold : 0, isFinite(r.gold) ? r.gold : 0);
    const seen = new Set(q.rep.map((x) => x.n));
    (r.rep || []).forEach((x) => { if (x && !seen.has(x.n)) q.rep.push(x); });
    q.rep.sort((a, b) => a.n - b.n); q.rep = q.rep.slice(-60);
    // ngày và kho: lấy bên đã chơi tới ngày muộn hơn
    if (r.day && (r.day.n || 0) > (q.day.n || 0)) { q.day = r.day; q.stock = r.stock || {}; q.lastBuy = r.lastBuy || {}; q.usedY = r.usedY || {}; q.pendBought = r.pendBought || {}; q.pendCost = r.pendCost || 0; }
    Core.S.quan = q;
  }

  // ---------- Đánh giá của khách: nhận xét tiếng Trung, mình trả lời, khách trả lời lại ----------
  const REV = {
    pos: [["好吃！下次还来。", "hǎochī! xià cì hái lái.", "Ngon! Lần sau lại đến."], ["老板，服务很好！", "lǎobǎn, fúwù hěn hǎo!", "Ông chủ, phục vụ rất tốt!"], ["菜很香，价格也合适。", "cài hěn xiāng, jiàgé yě héshì.", "Món thơm, giá cũng hợp lý."], ["这里的饭菜真不错。", "zhèlǐ de fàncài zhēn búcuò.", "Đồ ăn ở đây thật không tệ."]],
    mid: [["还可以，就是有点慢。", "hái kěyǐ, jiùshì yǒudiǎn màn.", "Tạm được, chỉ hơi chậm."], ["味道一般。", "wèidào yībān.", "Hương vị bình thường."]],
    slow: [["太慢了，我等了很久。", "tài màn le, wǒ děng le hěn jiǔ.", "Chậm quá, tôi đợi rất lâu."]],
    exp: [["太贵了！", "tài guì le!", "Đắt quá!"], ["有点贵。", "yǒudiǎn guì.", "Hơi đắt."]],
    salty: [["今天的菜太咸了！", "jīntiān de cài tài xián le!", "Hôm nay món mặn quá!"]],
    weird: [["菜里有怪味，太可怕了！", "cài lǐ yǒu guài wèi, tài kěpà le!", "Món có mùi lạ, thật đáng sợ!"], ["吃完肚子不舒服。", "chī wán dùzi bù shūfu.", "Ăn xong thấy khó chịu trong bụng."]],
    neg: [["不好吃，不会再来了。", "bù hǎochī, bú huì zài lái le.", "Không ngon, sẽ không quay lại."], ["服务不太好。", "fúwù bú tài hǎo.", "Phục vụ không tốt lắm."]]
  };
  const REVS = {
    5: [["太好吃了，五星好评！", "tài hǎochī le, wǔ xīng hǎopíng!", "Ngon tuyệt, năm sao!"], ["老板人真好，还送了茶。", "lǎobǎn rén zhēn hǎo, hái sòng le chá.", "Ông chủ tốt quá, còn tặng trà."], ["上菜很快，味道一流！", "shàng cài hěn kuài, wèidào yīliú!", "Lên món nhanh, hương vị hạng nhất!"], ["环境干净，菜又香又热。", "huánjìng gānjìng, cài yòu xiāng yòu rè.", "Sạch sẽ, món vừa thơm vừa nóng."], ["我要带朋友一起来！", "wǒ yào dài péngyou yìqǐ lái!", "Tôi sẽ dẫn bạn bè đến cùng!"], ["从没吃过这么好的饭。", "cóng méi chī guò zhème hǎo de fàn.", "Chưa từng ăn bữa nào ngon thế."], ["小馆名不虚传，满分！", "xiǎoguǎn míngbùxūchuán, mǎnfēn!", "Quán nổi tiếng đúng không ngoa, điểm tuyệt đối!"]],
    4: [["很好吃，下次还来。", "hěn hǎochī, xià cì hái lái.", "Rất ngon, lần sau lại đến."], ["菜不错，价格也合适。", "cài búcuò, jiàgé yě héshì.", "Món ngon, giá cũng hợp lý."], ["服务周到，就是人有点多。", "fúwù zhōudào, jiùshì rén yǒudiǎn duō.", "Phục vụ chu đáo, chỉ là hơi đông."], ["味道不错，会推荐给朋友。", "wèidào búcuò, huì tuījiàn gěi péngyou.", "Hương vị tốt, sẽ giới thiệu cho bạn."], ["整体满意，再接再厉。", "zhěngtǐ mǎnyì, zàijiēzàilì.", "Nhìn chung hài lòng, cố lên nhé."], ["分量足，吃得很饱。", "fènliàng zú, chī de hěn bǎo.", "Phần ăn đầy đặn, ăn rất no."]],
    3: [["味道一般，没什么特别。", "wèidào yībān, méi shénme tèbié.", "Hương vị bình thường, không có gì đặc biệt."], ["还可以，就是有点慢。", "hái kěyǐ, jiùshì yǒudiǎn màn.", "Tạm được, chỉ hơi chậm."], ["不好不坏，价格普通。", "bù hǎo bú huài, jiàgé pǔtōng.", "Không tốt không xấu, giá bình thường."], ["菜有点凉了。", "cài yǒudiǎn liáng le.", "Món hơi nguội."], ["座位有点挤。", "zuòwèi yǒudiǎn jǐ.", "Chỗ ngồi hơi chật."], ["下次再看看吧。", "xià cì zài kànkan ba.", "Lần sau xem sao."]],
    2: [["不太满意，菜不够热。", "bú tài mǎnyì, cài bú gòu rè.", "Không hài lòng lắm, món không đủ nóng."], ["服务员态度不太好。", "fúwùyuán tàidù bú tài hǎo.", "Thái độ phục vụ không tốt lắm."], ["等了好久才上菜。", "děng le hǎojiǔ cái shàng cài.", "Đợi lâu mới lên món."], ["味道比想象的差。", "wèidào bǐ xiǎngxiàng de chà.", "Vị tệ hơn tôi tưởng."], ["分量太少了。", "fènliàng tài shǎo le.", "Phần ăn ít quá."]],
    1: [["太差了，再也不来了！", "tài chà le, zài yě bù lái le!", "Quá tệ, không bao giờ quay lại!"], ["菜里有头发，太恶心了！", "cài lǐ yǒu tóufa, tài ěxīn le!", "Có tóc trong món, kinh quá!"], ["老板不理人，一星。", "lǎobǎn bù lǐ rén, yī xīng.", "Ông chủ không thèm để ý, một sao."], ["又慢又贵，真失望。", "yòu màn yòu guì, zhēn shīwàng.", "Vừa chậm vừa đắt, thất vọng quá."], ["这是我吃过最难吃的饭。", "zhè shì wǒ chī guò zuì nánchī de fàn.", "Bữa dở nhất tôi từng ăn."]]
  };
  REV.slow = REV.slow.concat([["上菜太慢，我都饿坏了。", "shàng cài tài màn, wǒ dōu è huài le.", "Lên món chậm quá, tôi đói lả rồi."], ["等了半个钟头，不能再等了。", "děng le bàn gè zhōngtóu, bù néng zài děng le.", "Đợi nửa tiếng rồi, không chờ nổi nữa."], ["人多忙不过来，要多请人。", "rén duō máng bú guòlái, yào duō qǐng rén.", "Đông khách làm không xuể, nên thuê thêm người."]]);
  REV.exp = REV.exp.concat([["价格太高，不值这个钱。", "jiàgé tài gāo, bù zhí zhège qián.", "Giá cao quá, không đáng số tiền này."], ["隔壁店更便宜。", "gébì diàn gèng piányi.", "Quán bên cạnh rẻ hơn."], ["味道好，但是价格有点吓人。", "wèidào hǎo, dànshì jiàgé yǒudiǎn xià rén.", "Ngon, nhưng giá hơi hù người."]]);
  REV.salty = REV.salty.concat([["咸得要喝三杯水。", "xián de yào hē sān bēi shuǐ.", "Mặn đến phải uống ba cốc nước."], ["盐放多了，厨师在想什么？", "yán fàng duō le, chúshī zài xiǎng shénme?", "Bỏ nhiều muối quá, đầu bếp nghĩ gì vậy?"]]);
  const revDish = (s) => { const it = G.o && G.o.items && G.o.items[0], f = it && food(it.id); if (!f) return null; if (s >= 4) return [[`${f.z}真好吃！`, `${f.p} zhēn hǎochī!`, `${f.v[0].toUpperCase() + f.v.slice(1)} ngon thật!`], [`特别推荐${f.z}。`, `tèbié tuījiàn ${f.p}.`, `Đặc biệt giới thiệu món ${f.v}.`]]; if (s <= 2) return [[`${f.z}不新鲜。`, `${f.p} bù xīnxiān.`, `Món ${f.v} không tươi.`], [`${f.z}做得不好。`, `${f.p} zuò de bù hǎo.`, `Món ${f.v} làm không ngon.`]]; return [[`${f.z}还行，不算特别。`, `${f.p} hái xíng, bú suàn tèbié.`, `Món ${f.v} tạm được, không đặc biệt.`]]; };  const REPLY = [
    { k: "thank", z: "谢谢您！欢迎再来！", p: "xièxie nín! huānyíng zài lái!", v: "Cảm ơn quý khách! Hoan nghênh lần sau.", e: "Thank you! Welcome back!" },
    { k: "sorry", z: "对不起，我们会改进。", p: "duìbuqǐ, wǒmen huì gǎijìn.", v: "Xin lỗi, chúng tôi sẽ cải thiện.", e: "Sorry, we will do better." },
    { k: "disc", z: "下次给您打九折！", p: "xià cì gěi nín dǎ jiǔ zhé!", v: "Lần sau giảm 10% cho quý khách.", e: "10% off on your next visit!" }
  ];
  const LANGS = [["vi", "Tiếng Việt"], ["zh", "中文"], ["en", "English"]];
  const rlang = () => "zh";
  const rtext = (x, l) => (l === "zh" ? x.z : l === "en" ? x.e : x.v);
  // Tự trả lời: khen thì cảm ơn, chê nhẹ thì xin lỗi, chê nặng thì giảm giá
  function autoReply(r) {
    if (!Q().arp || !r) return;
    const key = r.s >= 4 ? "thank" : r.s === 3 ? "thank" : r.s === 2 ? "sorry" : "disc";
    const b = backFor(r, key);
    r.r = key; r.rl = rlang(); r.b = b.slice(0, 3); r.g = b[3] ? 1 : 0; r.au = 1;
  }
  const BACK = {
    pos: { thank: ["好的，我会常来！", "hǎo de, wǒ huì cháng lái!", "Vâng, tôi sẽ thường đến!", 1], sorry: ["没关系，我很满意啊。", "méi guānxi, wǒ hěn mǎnyì a.", "Không sao, tôi rất hài lòng mà.", 0], disc: ["太好了，谢谢老板！", "tài hǎo le, xièxie lǎobǎn!", "Tuyệt quá, cảm ơn ông chủ!", 1] },
    neg: { thank: ["谢谢什么？我不满意！", "xièxie shénme? wǒ bù mǎnyì!", "Cảm ơn gì chứ? Tôi không hài lòng!", 0], sorry: ["好吧，希望你们改进。", "hǎo ba, xīwàng nǐmen gǎijìn.", "Được thôi, mong các bạn cải thiện.", 1], disc: ["这还差不多，我再试试。", "zhè hái chàbuduō, wǒ zài shìshi.", "Thế này còn tạm được, tôi sẽ thử lại.", 1] }
  };
  BACK.rude = [["你说什么？太没礼貌了！", "nǐ shuō shénme? tài méi lǐmào le!", "Anh nói gì vậy? Thật vô lễ!"], ["你才是呢！我再也不来了！", "nǐ cái shì ne! wǒ zài yě bù lái le!", "Anh mới đúng thế! Tôi không bao giờ quay lại nữa!"], ["开店还骂客人？真是个坏老板！", "kāi diàn hái mà kèrén? zhēn shì gè huài lǎobǎn!", "Mở quán mà còn chửi khách? Đúng là ông chủ tồi!"], ["你再骂我，我就给你差评！", "nǐ zài mà wǒ, wǒ jiù gěi nǐ chàpíng!", "Anh còn chửi nữa là tôi cho đánh giá tệ đấy!"], ["哼，你才不讲理！", "hēng, nǐ cái bù jiǎnglǐ!", "Hứ, anh mới là người không biết điều!"]];
  BACK.praise = [["哈哈，你嘴真甜！", "hāhā, nǐ zuǐ zhēn tián!", "Haha, anh khéo miệng thật!", 1], ["谢谢夸奖，我还会再来的！", "xièxie kuājiǎng, wǒ hái huì zài lái de!", "Cảm ơn lời khen, tôi sẽ còn quay lại!", 1]];
  BACK.rude = BACK.rude.concat([["你怎么说话的？有没有素质！", "nǐ zěnme shuōhuà de? yǒu méiyǒu sùzhì!", "Anh nói chuyện kiểu gì vậy? Có chút văn hóa nào không!"], ["我要去投诉你们！", "wǒ yào qù tóusù nǐmen!", "Tôi sẽ đi khiếu nại các anh!"], ["开店做生意，态度这么差，难怪没人来！", "kāi diàn zuò shēngyi, tàidù zhème chà, nánguài méi rén lái!", "Mở quán buôn bán mà thái độ tệ thế, hèn gì không ai đến!"]]);
  BACK.dismiss = [["这就是你们的服务态度？开店还这样说话！", "zhè jiù shì nǐmen de fúwù tàidù? kāi diàn hái zhèyàng shuōhuà!", "Đây là thái độ phục vụ của các bạn à? Mở quán mà ăn nói như vậy!"], ["做生意还说这种话？我以后不来了！", "zuò shēngyi hái shuō zhè zhǒng huà? wǒ yǐhòu bù lái le!", "Làm ăn mà nói câu đó sao? Sau này tôi không đến nữa!"], ["不想要客人就直说，我走！", "bù xiǎng yào kèrén jiù zhí shuō, wǒ zǒu!", "Không cần khách thì nói thẳng, tôi đi!"], ["难怪生意这么差！", "nánguài shēngyi zhème chà!", "Hèn gì buôn bán ế ẩm thế!"], ["开餐馆这样回复顾客，太离谱了！", "kāi cānguǎn zhèyàng huífù gùkè, tài lípǔ le!", "Mở nhà hàng mà trả lời khách như vậy, quá quắt!"], ["你们不怕差评吗？我马上给一星！", "nǐmen bú pà chàpíng ma? wǒ mǎshàng gěi yī xīng!", "Các bạn không sợ đánh giá tệ à? Tôi cho một sao ngay!"]];
  BACK.excuse = [["原来是这样，我理解了。", "yuánlái shì zhèyàng, wǒ lǐjiě le.", "Thì ra là vậy, tôi hiểu rồi.", 1], ["那好吧，下次希望快一点。", "nà hǎo ba, xià cì xīwàng kuài yīdiǎn.", "Vậy thôi, lần sau mong nhanh hơn.", 1], ["有理由就好，我再给你们一次机会。", "yǒu lǐyóu jiù hǎo, wǒ zài gěi nǐmen yī cì jīhuì.", "Có lý do thì được, tôi cho thêm một cơ hội.", 1], ["借口再多也没用，慢就是慢。", "jièkǒu zài duō yě méi yòng, màn jiù shì màn.", "Viện cớ nhiều cũng vô ích, chậm là chậm."], ["你们应该提前准备好才对。", "nǐmen yīnggāi tíqián zhǔnbèi hǎo cái duì.", "Các bạn lẽ ra phải chuẩn bị trước chứ."]];
  const BACKX = {
    pos: { thank: [["不客气，你们值得！", "bú kèqi, nǐmen zhídé!", "Không có gì, các bạn xứng đáng mà!", 1], ["下次我带朋友一起来！", "xià cì wǒ dài péngyou yīqǐ lái!", "Lần sau tôi dẫn bạn bè cùng đến!", 1]], sorry: [["别客气，下次继续努力哦。", "bié kèqi, xià cì jìxù nǔlì ò.", "Đừng khách sáo, lần sau cố gắng tiếp nhé.", 0]], disc: [["哇，这么大方！我一定再来！", "wā, zhème dàfang! wǒ yīdìng zài lái!", "Ồ, hào phóng thế! Tôi nhất định quay lại!", 1]] },
    neg: { thank: [["光说谢谢有什么用？拿出行动来！", "guāng shuō xièxie yǒu shénme yòng? náchū xíngdòng lái!", "Chỉ nói cảm ơn thì ích gì? Hãy hành động đi!", 0], ["谢什么？我现在还生气呢！", "xiè shénme? wǒ xiànzài hái shēngqì ne!", "Cảm ơn gì? Tôi vẫn còn đang bực đây!", 0]], sorry: [["说对不起容易，做到才难。", "shuō duìbuqǐ róngyì, zuòdào cái nán.", "Nói xin lỗi thì dễ, làm được mới khó.", 0], ["行吧，这次先原谅你们。", "xíng ba, zhè cì xiān yuánliàng nǐmen.", "Thôi được, lần này tạm tha cho các bạn.", 1], ["希望下次真的有改变。", "xīwàng xià cì zhēn de yǒu gǎibiàn.", "Mong lần sau thực sự có thay đổi.", 1]], disc: [["打折就想让我忘了？好吧，再试一次。", "dǎzhé jiù xiǎng ràng wǒ wàng le? hǎo ba, zài shì yī cì.", "Giảm giá là muốn tôi quên à? Thôi được, thử lại lần nữa.", 1], ["九折？下次菜再不好，我可不客气。", "jiǔ zhé? xià cì cài zài bù hǎo, wǒ kě bú kèqi.", "Giảm 10% à? Lần sau món vẫn dở là tôi không nể đâu.", 1]] }
  };
  const backFor = (r, key) => { const tn = r.s === 3 ? "pos" : tone(r.s), base = (BACK[tn] || BACK.pos)[key], ex = (BACKX[tn] || {})[key] || []; return pick([base].concat(ex)); };
  const tone = (s) => (s >= 4 ? "pos" : "neg");
  const rating = () => { const r = Q().rev.slice(-30); return r.length ? r.reduce((a, x) => a + Math.min(5, x.s + (x.g ? 0.5 : 0)), 0) / r.length : null; };
  const unanswered = () => Q().rev.filter((x) => !x.r).length;
  const starStr = (s) => `<span class="qn-st">${"★".repeat(Math.round(s))}<i>${"★".repeat(5 - Math.round(s))}</i></span>`;
  function addReview(c, s, why) {
    const q = Q(), d = dayObj(), t = s >= 4 ? "pos" : s === 3 ? "mid" : why === "slow" ? "slow" : why === "exp" ? "exp" : "neg";
    let pool = REV[t === "mid" ? "mid" : t];
    if (why === "salty" || why === "weird") pool = REV[why]; else if (s <= 3 && why === "slow" && Math.random() < 0.7) pool = REV.slow; else if (s <= 3 && why === "exp" && Math.random() < 0.7) pool = REV.exp; else { pool = REVS[s].slice(); const dd = Math.random() < 0.35 && revDish(s); if (dd) pool = pool.concat(dd, dd); }
    const tx = pick(pool);
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: d.n, c: c.id, cn: c.name, s, z: tx[0], p: tx[1], v: tx[2], r: null, b: null, g: 0 };
    q.rev.push(r); q.rev = q.rev.slice(-60);
    autoReply(r);
    return r;
  }
  function reviewAfter(st) {
    if (TEST || Math.random() > 0.7) return 0;
    let s = { 3: 5, 2: 4, 1: 3 }[st] || 3, why = "";
    const ratio = priceRatio();
    if (ratio > 1.5) { s -= 1; why = "exp"; }
    if (ratio < 0.8) s += 1;
    if (G.tries > 1) s -= 1;
    if (G.pat / G.patMax < 0.25) { s -= 1; why = why || "slow"; }
    s = Math.max(1, Math.min(5, s));
    addReview(G.c, s, why); return s;
  }
  // Câu tự gõ (bất kỳ ngôn ngữ nào): đoán ý theo từ khóa, không có từ khóa thì theo giọng của đánh giá
  function guessKey(t, r) {
    const s = t.toLowerCase();
    if (/(^|\s)(ngu|đần|khùng|điên|câm|cút|đm|dm|vcl|vl|đéo|địt)(\s|$|[!.,?])|đồ ngu|đồ chó|thằng ngu|con ngu|đi chết|mẹ mày|má mày|khốn nạn|dở hơi|stupid|idiot|shut up|fuck|shit|jerk|dumb|asshole|去死|滚|笨|蠢|闭嘴|混蛋|白痴|傻|王八/.test(s)) return "rude";
    if (/láo|mất dạy|vô học|(^|\s)hỗn|ranh con|đồ khốn|đồ điên|khó ưa|rác rưởi|biến đi|cút đi|xéo|im đi|bố mày|ông đây|bà đây|nhảm|damn|bastard|loser|piss off|fool|没教养|垃圾|有病|神经|废物|狗/.test(s)) return "rude";
    if (/(^|\s)kệ($|\s|[!.,?])|mặc kệ|không cần (khách|bạn|anh|chị)|ko cần|đi chỗ khác|đừng (đến|ăn)|không quan tâm|chẳng quan tâm|liên quan gì|tùy bạn|tuỳ bạn|ai thèm|thích thì|không thích thì|don'?t care|whatever|who cares|go away|不在乎|不关我|随便|不需要你|爱吃不吃|别来|不欢迎/.test(s)) return "dismiss";
    if (/đẹp trai|xinh|giỏi|tuyệt vời|dễ thương|handsome|beautiful|pretty|awesome|可爱|漂亮|厉害|帅/.test(s) && !/(không|chẳng|chưa|不|没)/.test(s)) return "praise";
    if (/xin lỗi|xin loi|sorry|apolog|对不起|抱歉|不好意思|改进|改善|cải thiện|sẽ sửa|khắc phục|improve/.test(s)) return "sorry";
    if (/giảm|giam|khuyến mãi|tặng|miễn phí|discount|off|free|折|优惠|免费|送/.test(s)) return "disc";
    if (/(^|\s)(do|vì|bởi vì|tại)\s|đông khách|đang bận|bận quá|thông cảm|thiếu (người|nhân)|hết nguyên liệu|đang sửa|giải thích|because|busy|crowded|short.?staff|understand|因为|由于|太忙|理解|体谅|人手/.test(s)) return "excuse";
    if (/cảm ơn|cam on|thanks|thank|谢|感谢|欢迎|hoan nghênh|welcome|đón/.test(s)) return "thank";
    return r.s >= 3 ? "thank" : "sorry";
  }
  function cmSend(ck, text) {
    const t = String(text || "").trim().slice(0, 80), n = Q().net; if (t.length < 2 || !n) return; n.cr = n.cr || {}; if (n.cr[ck]) return;
    n.cr[ck] = t; n.fans = (n.fans || 0) + 1; gainXp(2); Core.save(); render(); Snd.play("pop");
  }
  function sendReply(id, text) {
    const r = Q().rev.find((x) => x.id === id), t = String(text || "").trim().slice(0, 120); if (!r || r.r || t.length < 2) return;
    r.rt = t; replyTo(id, guessKey(t, r));
  }
  function replyTo(id, key) {
    const r = Q().rev.find((x) => x.id === id); if (!r || r.r) return;
    if (key === "rude" || key === "praise" || key === "dismiss" || key === "excuse") {
      const b = pick(BACK[key]); r.r = key; r.rl = rlang(); r.b = b.slice(0, 3); r.g = b[3] ? 1 : 0;
      if (key === "rude" || key === "dismiss") { r.rude = 1; r.s = Math.max(1, r.s - 1); } else if (b[3]) gainXp(2);
      Core.save(); render(); Snd.play(r.g ? "pop" : "sad"); return;
    }
    const b = backFor(r, key);
    r.r = key; r.rl = rlang(); r.b = b.slice(0, 3); r.g = b[3] ? 1 : 0;
    if (r.g) gainXp(3);
    Core.save(); render(); Snd.play(r.g ? "pop" : "sad");
  }
  // Hướng dẫn chơi từ A đến Z
  const GUIDE = [
    ["A. Game này là gì?", "Bạn là chủ một quán ăn Trung Hoa trên đường thỉnh kinh. Khách (Tôn Ngộ Không, Bát Giới, Sa Tăng...) gọi món bằng tiếng Trung. Bạn nghe hoặc đọc hiểu đơn, nấu đúng món, bán được tiền và lên cấp. Tiền (đồng) và XP của quán tách riêng với phần học của web. Chỉ có từ bạn làm sai mới được thêm vào danh sách ôn tập của web."],
    ["B. Màn hình chính và các tab", "Phía trên là bảng thời tiết, giờ, tiền và thanh cấp. Dưới đó là 4 tab cảnh: Ngoài trời (sân quán), Trong quán, Phòng VIP và Nhà bếp. Bên dưới (hoặc bên phải nếu màn hình rộng) là các ô chức năng: Nhập hàng, Tu sửa, Kho, Nhân viên, Nâng cấp, Thực đơn, Cấp quán, Đánh giá, Mạng xã hội, Phòng VIP, Tài chính, Sổ báo cáo, Luyện nhanh. Chơi từ cấp thấp thì nhiều ô còn khóa (hiện ổ khóa và cấp cần đạt): Tu sửa mở ở cấp 3, Đánh giá cấp 4, Mạng xã hội cấp 12, Tài chính cấp 14, Phòng VIP cấp 15. Tính năng nâng cao mở dần để vài cấp đầu chơi nhẹ nhàng."],
    ["C. Điều khiển giao diện", "Nút kính lúp ở góc dưới bên phải cảnh: phóng to hoặc thu nhỏ cảnh (chữ không bị to theo). Nút bút chì cạnh đó: bật chế độ sắp xếp để kéo thả đồ. Hai nút này mờ đi, rê chuột vào thì rõ lên. Tam giác ▼ ở góc phải trên cảnh: ẩn hoặc hiện bảng điều khiển bên cạnh để cảnh rộng hết cỡ. Bảng 天气预报 (dự báo thời tiết) cũng có tam giác để thu gọn. Khi bắt đầu nấu tay, bảng ẩn sẽ tự hiện lại để bạn thấy các bước."],
    ["D. Một ngày trong quán", "Giờ trong game tính theo 24h. Mỗi ngày có 3 giai đoạn: Chuẩn bị (sáng, trước 8h), Bán hàng (8h đến 22h, 1 phút thật bằng 3 giờ trong game), rồi Báo cáo và Đêm (nhập hàng cho hôm sau, sáng 7h nhân viên quay lại). Quán nhận khách từ 8h đến 22h. Quá 22h không có khách mới; khách còn ngồi thì nhân viên chưa được về, và đến 22h30 khách còn chưa xong sẽ tự đứng dậy ra về (bạn mất tiền món đó và bị đánh giá thấp). Hết khách thì nhân viên lần lượt ra cửa đi về, trễ nhất 22h35. Làm quá giờ thì phải trả thêm lương tăng ca (150%). Trời tối thì ít người qua lại và sân ngoài đóng từ 19h30. Bấm Mở cửa để bắt đầu bán."],
    ["E. Bước 1: Chuẩn bị nguyên liệu", "Vào Nhập hàng. Mỗi nguyên liệu có số lượng, giá nhập và hạn dùng. Bấm + để nhập, bấm Nhập như hôm qua cho nhanh. Bạn mua bao nhiêu tùy ý, không bị giới hạn, nhưng thiếu nguyên liệu thì món đó không nấu được còn nhập dư mà bán không hết thì hết hạn, hỏng và mất tiền. Hàng đã nhập nằm trong Kho. Sau khi nhập, vào màn Kho để sắp xếp: mỗi nguyên liệu chọn để ở Kệ (đồ tươi thì tủ lạnh), Tủ gỗ, Bao gạo hoặc Thùng rau dưới sàn, hay Cất vào kho sau. Chọn Tự động thì quán tự xếp theo mức dùng."],
    ["F. Bước 2: Đặt giá", "Vào Thực đơn, nhập giá từng món (đơn vị k, nhập 25 là 25.000đ). Dưới mỗi món có phân tích rẻ hay mắc và khách sẽ phản ứng ra sao. Giá hợp lý thì khách đông và hay khen. Giá quá cao thì khách bỏ đi và chê. Bảng Menu hôm nay hiện giá bạn đã đặt: màu đỏ là mắc, màu xanh là rẻ."],
    ["G. Bước 3: Mở cửa và đón khách", "Khách đến xếp hàng, mỗi lần một người, ngồi ở sân ngoài hoặc trong quán (trời mưa, bão thì khách không ngồi sân nếu chưa có mái che). Họ nói đơn bằng tiếng Trung, có thể bật pinyin và gợi ý tiếng Việt ở nút cài đặt. Vòng tròn kiên nhẫn hết là khách bỏ đi. Bấm Nghe để nghe lại đơn."],
    ["H. Bước 4: Nhận đơn", "Đọc hoặc nghe đơn, bấm đúng món và số lượng vào khay rồi bấm Gửi. Chọn sai thì bị trừ sao và từ đó được đưa vào danh sách ôn tập. Hãy chú ý số lượng và các chữ như 要, 两, 杯, 碗."],
    ["I. Bước 5: Nấu trong bếp", "Sau khi gửi đơn, qua tab Nhà bếp. Nếu bạn có Đầu bếp và bật chế độ để họ nấu, đầu bếp sẽ tự đi tới từng dụng cụ. Nếu bạn tự nấu, làm theo các bước hiện ở bảng phía trên: bước nào cần nguyên liệu thì bấm vào đúng lọ hoặc đồ trên kệ, trong tủ lạnh, trong bao gạo hay thùng rau dưới sàn của cảnh bếp (đồ trong tủ gỗ hoặc bao, thùng thì phải bấm mở ra trước; đồ cất trong kho sau thì phải chuyển ra ở màn Kho), bước nào cần dụng cụ thì bấm vào bếp, xửng hấp, thớt, nồi... Mục nào đang cần sẽ có viền vàng. Bấm sai thì món bị chậm hoặc hỏng. Có phụ bếp thì họ làm giúp một số bước."],
    ["J. Gian bếp trông như thế nào?", "Dãy quầy trên cùng là các dụng cụ nấu (灶 bếp lửa, 蒸笼 xửng hấp, 菜板 thớt, 汤锅 nồi canh, 炒锅 chảo, 石磨 cối xay, 油锅 nồi chiên, 烤架 vỉ nướng, 砂锅 nồi đất), Bên dưới là dãy tủ gỗ: tủ gỗ mở dần từ cấp 5 (mỗi cái cất 2 nguyên liệu ít dùng, ghi tên trên cánh tủ, bấm để mở ra rồi mới lấy được) và tủ chén 餐具柜 đựng cốc, bát, đĩa (bấm mở). Kệ treo tường để nguyên liệu khô hay dùng, tủ lạnh kính để đồ tươi; kệ và tủ lạnh có số chỗ giới hạn, lên cấp thì rộng hơn và icon thu nhỏ để chứa nhiều hơn. Quầy nước (水吧) là dãy riêng ở góc trái: mỗi loại đồ uống đã mở có máy riêng (bình trà, bình nước, máy sữa đậu nành, máy trà sữa, máy ép...), thêm đồ uống mới thì quầy tự dài ra. Dưới sàn có bao gạo, thùng rau củ (bấm mở, mỗi nơi chứa 2 loại bạn tự xếp), tủ đông, bàn nhận món 取餐台 và thùng rác. Cửa ra quán 出口 nằm trên tường trắng ngay dưới bảng đơn."],
    ["K. Bước 6: Bàn nhận món, phục vụ, tiền và XP", "Nấu xong, đầu bếp đặt món lên bàn nhận món, phục vụ lấy rồi mới bưng ra bàn khách. Nhanh và đúng thì được 3 sao, tiền thưởng và XP. Chỉ XP kiếm từ phục vụ khách mới giúp lên cấp quán. Lên cấp thì mở thêm món, dụng cụ, nhân viên, phòng VIP."],
    ["L. Khách thử thách", "Từ cấp 10, thỉnh thoảng có khách đặc biệt với đơn khó nhưng thưởng cao hơn: khách vội (kiên nhẫn ngắn), đặt tiệc (nhiều món), chỉ nghe không hiện chữ, hay đổi ý giữa chừng, không có pinyin, khách quý boa lớn. Còn có các thử thách nặng: đổi ý hai lần (thưởng x1,8), chỉ cho đọc 7 giây rồi phải nhớ đơn (x1,7), sai một lần là bỏ đi (x3), khách siêu vội (x2,2). Tên thử thách hiện ngay dưới tên khách, đọc kỹ trước khi nhận."],
    ["M. Phòng VIP", "Tab Phòng VIP có nhiều phòng, mỗi phòng mở ở một cấp quán riêng (từ cấp 15 đến cấp 80), ghi rõ trên thẻ phòng. Đủ cấp thì bấm xây (tốn tiền). Mỗi phòng cần một phục vụ riêng, người này chỉ chăm sóc đúng phòng đó (có lương mỗi ngày). Bạn mua thêm đồ trang trí cho từng phòng: thảm, đèn lồng, bình phong, tranh chữ, đàn, bình hoa. Mỗi phòng có quyền lợi đặc biệt, ví dụ khách kiên nhẫn hơn, tiền thưởng cao hơn, thêm XP, có khi khách tặng gấp đôi tiền. Trong cảnh VIP, bấm vào một phòng để xem cận cảnh, dùng nút ‹ › để chuyển phòng hoặc bấm cửa ra hành lang để quay lại."],
    ["M1. Hết nguyên liệu: đổi món và đổi nguyên liệu", "Từ cấp 3, nếu món khách gọi đã hết nguyên liệu lúc họ tới quầy, phục vụ sẽ đi xin khách đổi sang món còn hàng. Bạn chọn mức đền bù: không giảm, giảm 10%, 20% hoặc 30% (trừ thẳng vào tiền bữa đó). Giảm càng nhiều khách càng dễ đồng ý; khách khó tính hoặc đang đói thì khó hơn. Khách chịu đổi vẫn có thể chấm điểm thấp hơn, khách không chịu thì bỏ về. Để tránh chuyện này, vào Kho bấm Đổi sang loại khác ở nguyên liệu đang dư: đổi lấy loại cùng nhóm, mất khoảng 20% giá trị, đổi xong dùng ngay được, kể cả lúc đang bán. Trong Kho và Giá bán có ô tìm nhanh, và các nhóm gập mở bằng cách bấm vào tiêu đề. Nguyên liệu nằm trong kho sau sẽ có nhãn Trong kho ở công thức; bấm vào để lấy ra kệ. Đang bán cũng bấm Sắp xếp ở Nhà bếp được: bấm một hũ nguyên liệu hoặc dụng cụ rồi chọn Cất kho, hoặc Đổi với món đang nằm trong kho. Đồ nằm trong kho thì không dùng được cho tới khi lấy ra."],
["M2. Đặt bàn VIP qua điện thoại", "Khi quán có phòng VIP đã có phục vụ riêng, thỉnh thoảng trong ngày bán sẽ có cuộc gọi. Chiếc điện thoại trên quầy thu ngân (tab Trong quán) sẽ phát sáng, rung và hiện dấu chấm than đỏ; có chuông reo nữa. Bấm vào điện thoại để xem yêu cầu: ai đặt, phòng nào, ngày mai lúc mấy giờ, các món cụ thể (kèm số lượng, cay hay không, nóng hay đá...), phần thưởng và mức phạt hiện ngay từ đầu. Bấm Xác nhận thì phải chuẩn bị: nhập đủ nguyên liệu trong đêm (dấu ✓ cho biết đã đủ hàng hay chưa). Đến giờ hẹn khách tự vào đúng phòng đã đặt. Làm đúng thì được thưởng rất lớn (khoảng 12 lần tiền bình thường, cộng thêm một khoản thưởng nền theo doanh thu quán) và một đánh giá 5 sao, kèm một khoản XP lớn và quà tặng là 2 loại nguyên liệu ngẫu nhiên (mỗi loại 10 phần). Khách chỉ cho sai tối đa 2 lần. Nếu làm hỏng, để khách chờ lâu bỏ đi, thiếu nguyên liệu hoặc phòng không có phục vụ thì bị phạt nặng (khoảng 95% tiền thưởng, vẫn thấp hơn thưởng) và nhận 3 đánh giá 1 sao. Không muốn nhận thì bấm Từ chối, không bị phạt. Nhân viên Lễ tân (mở ở cấp 25, mục Nhân viên) đứng cạnh quầy thu ngân: có cuộc gọi là anh ấy báo ngay ở góc cảnh dù bạn đang ở tab nào, nên không sợ quên. Bấm vào chính anh Lễ tân (có nhãn 自动 开/关 phía trên đầu) để bật hoặc tắt chế độ tự nhận: bật thì anh ấy tự nhận đặt bàn giúp bạn và báo cáo cuối ngày trong Báo cáo ngày (nhớ nhập đủ hàng cho các đơn đã nhận)."],
    ["Đổi tên quán và chọn cấp HSK", "Ở màn hình chính, ô đầu tiên cho bạn gõ tên quán mới rồi bấm Đổi tên quán (tên hiện ở đầu màn hình và thẻ quán). Bên dưới là các nút chọn cấp HSK từ 1 đến 6 hoặc Tự động: câu hỏi tiếng Trung của khách sẽ lấy từ vựng theo cấp bạn chọn nên dễ hơn nếu bạn mới học. Đổi lại bất cứ lúc nào. Biển hiệu ngoài trời vẫn đổi riêng ở mục Tu sửa."],
    ["N. Đánh giá của khách", "Khách để lại sao và nhận xét, mỗi lần một kiểu (món chậm, mắc, mặn, khen, chê...). Vào Đánh giá, lọc theo từ 1 đến 5 sao. Bạn tự gõ câu trả lời bằng ngôn ngữ nào cũng được (khách hiểu hết), chọn câu gợi ý tiếng Trung, hoặc bật Tự trả lời. Khách phản ứng theo cách bạn nói: nói lịch sự thì khách vui, còn chửi khách thì khách cũng sẽ khó chịu và đáp lại. Điểm cao thì ngày sau khách đông hơn."],
    ["O. Hết ngày", "Khi hết khách sau 22h (trễ nhất 22h35) nhân viên ra về và có Báo cáo: doanh thu, chi phí, hao hụt, lương (kèm tăng ca nếu có), lãi hay lỗ (lỗ thì trừ vào tiền). Sau đó là Đêm: nhập hàng cho ngày mai hoặc bấm Bỏ qua đêm."],
    ["P. Mua gì, khi nào?", "Nâng cấp: thêm bàn, đèn lồng, mái hiên (mưa), vách gió (bão), trang trí, dụng cụ bếp mới. Nhân viên: phục vụ nhanh hơn, quản lý, phụ bếp, đầu bếp, thu ngân (có lương mỗi ngày). Món mới mở theo cấp. Tài chính: vay vốn, nhượng quyền."],
    ["Thời tiết và ngày lễ", "Thời tiết mở dần theo cấp: lúc đầu chỉ có nắng và nhiều mây, rồi thêm lá vàng, hoa đào, sương mù, cầu vồng, mưa (cấp 7), nóng và lạnh (cấp 9), tuyết (cấp 14), giông (cấp 18), bão (cấp 24) và các loại hiếm hơn về sau. Ngày lễ, sự kiện mở từ cấp 7. Báo hằng ngày và bảng dự báo cũng gợi ý món nên nấu, món ít người gọi. Thời tiết ảnh hưởng cả số khách lẫn món khách thích: trời nóng thì đồ uống đá, món mát và chè bán chạy (nhưng nguyên liệu mau hỏng); trời lạnh thì món nước, súp, đồ nóng bán chạy và cộng thêm tiền; mưa thì khách ít nhưng kiên nhẫn. Bảng dự báo có gợi ý nên chuẩn bị món gì. Mưa, nóng, lạnh cần mái hiên thì khách mới ngồi sân; giông và bão cần cả vách che gió. Từ cấp 7, cứ 40 ngày có một vòng sự kiện: Lễ đèn lồng, Thất Tịch, Đoan Ngọ, Ngày Nhà giáo, Trung Thu, Tuần lễ vàng, Tết Nguyên Đán. Ngày lễ khách đông, boa cao hoặc XP nhân lên. Quán báo trước 6 ngày để bạn kịp nhập hàng."],
    ["Dự báo và giao hàng", "Xem bảng 天气预报 (dự báo thời tiết) viết bằng tiếng Trung; bật Pinyin hoặc Gợi ý nghĩa nếu cần. Nguyên liệu như thịt bò, đào, trân châu, trà, cốc... phải đặt trước vài ngày mới về, ghi bên dưới từng món (送货). Gặp bão, giông, mưa đá, bão tuyết hoặc dịp lễ lớn (Tết, Trung Thu, Quốc khánh, Đoan Ngọ) thì hàng về chậm. Dự báo 1-2 ngày tới thường đúng, từ 3 ngày trở đi có thể sai. Hãy tính trước để không hết nguyên liệu đúng ngày khách đông."],
    ["Khi đã thuê đủ nhân viên, bạn làm gì?", "Có Đầu bếp thì bạn không phải nấu các món thường nữa, nhưng bạn vẫn là chủ quán: nhận đơn tiếng Trung (đây là phần luyện nghe đọc chính), nấu tay cho khách quý và tiệc lớn, tính giá theo thời tiết và ngày lễ, nhập hàng đúng lượng, trả lời đánh giá, nâng cấp quán, mở phòng VIP, mua trang trí, chuẩn bị cho sự kiện. Muốn luyện từ nấu ăn thì bật Tự nấu trong tab Nhân viên."],
    ["Sắp xếp và tu sửa quán", "Bấm nút bút chì ở góc cảnh để vào chế độ sắp xếp, kéo thả đồ ở Ngoài trời, Trong quán và Nhà bếp: bàn, cây, sư tử đá, đèn lồng, bảng menu, tranh, dụng cụ bếp, nhân viên... Bấm vào đồ để chọn rồi Cất kho (đồ trang trí) hoặc Về chỗ cũ. Nhà bên cạnh và tòa nhà chính thì không dời được. Muốn kéo thả vị trí từng món trong bếp thì cũng dùng nút bút chì; còn việc nguyên liệu để ở kệ, tủ gỗ, dưới sàn hay cất kho thì chọn ở màn Kho. Mục Tu sửa (mở ở cấp 3) cho bạn sơn lại mái ngói, tường, cột, biển hiệu, sàn và tường trong quán (tốn tiền, đổi lại màu gốc miễn phí), đổi kiểu dáng nhà hàng (6 kiểu), kiểu bàn ghế, hoa văn sàn và tường, và mua thêm cây cối, đồ sân vườn, đồ nội thất để kéo đặt tùy thích."],
    ["Q. Mẹo", "Luyện nhanh để tập không tốn nguyên liệu. Bật pinyin lúc mới chơi, giảm dần khi quen. Nhập vừa đủ, đừng thừa vì hàng dư sẽ hết hạn. Hàng ít dùng thì cất tủ gỗ hoặc kho sau cho bếp thoáng. Xem dự báo thời tiết 2-3 ngày tới để chuẩn bị món nóng hoặc lạnh. Gặp khách thử thách khi đã quen thì mới nhận, thưởng rất cao nhưng dễ mất sao. Trả lời đánh giá bằng tiếng Trung là cách luyện viết tốt."]
  ];
  // ---------- Hướng dẫn thao tác trực tiếp (dùng bộ Guide của web): app làm mẫu hoặc bạn tự bấm vào ô đang sáng, có thể thoát bất cứ lúc nào ----------
  const TUTS = [["quan_ui", "Làm quen màn hình quán"], ["quan_first", "Phục vụ vị khách đầu tiên: nhận đơn và nấu"], ["quan_practice", "Luyện nhanh: tập nhận đơn không tốn nguyên liệu"], ["quan_chal", "Khách khó tính và khách thử thách"], ["quan_stock", "Nhập hàng và đặt giá"], ["quan_weather", "Dự báo thời tiết và giao hàng"], ["quan_staff", "Thuê nhân viên và bật Tự nấu"], ["quan_shop", "Nâng cấp quán"], ["quan_reno", "Tu sửa và sắp xếp quán"], ["quan_reviews", "Đánh giá của khách và trả lời"], ["quan_vip", "Phòng VIP và xem cận cảnh"], ["quan_phone", "Điện thoại đặt bàn VIP và Lễ tân"], ["quan_bank", "Tài chính: vay vốn, nhượng quyền"], ["quan_net", "Mạng xã hội của quán"], ["quan_rep", "Cấp quán, sổ báo cáo và âm thanh"], ["quan_name", "Đổi tên quán và chọn cấp HSK"]];
  function tutInit() {
    if (typeof Guide === "undefined" || tutInit.done) return; tutInit.done = 1;
    const T = Guide.T, q = Q;
    const wt = (ms) => new Promise((r) => setTimeout(r, ms));
    const hub = async () => { if (G.view !== "hub") { H.go("hub"); await wt(250); } };
    const sp = async (v) => { if (G.space !== v) { H.space(v); await wt(200); } };
    const tl = (v) => `.qn [data-q="go"][data-v="${v}"]`;
    const left = () => G.o ? G.o.items.find((it) => !G.tray.some((t) => t.id === it.id)) : null;
    const dishSel = () => { const it = G.stage === "order" && !G.busy ? left() : null; return it ? `.qn-menu [data-q="add"][data-v="${it.id}"]` : null; };
    const qtySel = () => { if (G.stage !== "order" || !G.o) return null; const i = G.tray.findIndex((t) => { const o = G.o.items.find((x) => x.id === t.id); return o && t.qty < o.qty; }); return i >= 0 ? `[data-q="qp"][data-v="${i}"]` : null; };
    const modSel = () => { if (G.stage !== "order" || !G.o) return null; for (let i = 0; i < G.tray.length; i++) { const t = G.tray[i], o = G.o.items.find((x) => x.id === t.id); if (!o) continue; for (const g of Object.keys(o.mods || {})) if ((t.mods || {})[g] !== o.mods[g]) return `[data-q="mod"][data-v="${i}|${g}|${o.mods[g]}"]`; } return null; };
    const cookSel = () => { if (G.stage !== "cook" || G.cookBusy || G.busy) return null; const j = curJob(); const s = j && (j.steps.find((x) => !x.dn && x.k !== "tool") || j.steps.find((x) => !x.dn)); return s ? `[data-q="cook"][data-k="${s.k}"][data-v="${s.id}"]` : null; };
    Guide.add("quan_ui", { hidden: 1, title: "Làm quen màn hình quán", steps: [
      T(".qn-tabw", "Đây là 4 tab cảnh: Ngoài trời, Trong quán, Phòng VIP và Nhà bếp. Bấm vào từng tab để xem quán ở chỗ đó.", { act: "point", pre: hub }),
      T(tl("buy"), "Nhập hàng: mua nguyên liệu cho ngày mai. Thiếu nguyên liệu thì không nấu được món.", { act: "point", optional: true }),
      T(tl("menu"), "Thực đơn: đặt giá bán cho từng món.", { act: "point", optional: true }),
      T(tl("staff"), "Nhân viên: thuê phục vụ, phụ bếp, đầu bếp, thu ngân, lễ tân.", { act: "point", optional: true }),
      T(tl("shop"), "Nâng cấp: thêm bàn, mái hiên, đèn lồng, dụng cụ bếp mới.", { act: "point", optional: true }),
      T(tl("reviews"), "Đánh giá: đọc nhận xét của khách và trả lời, có lọc theo sao (mở ở cấp 4).", { act: "point", optional: true }),
      T('.qn-zoom[data-q="big"]', "Nút nhỏ mờ ở góc dưới phải cảnh: phóng to hoặc thu nhỏ khung cảnh (chữ không bị to theo). Rê chuột vào thì rõ lên.", { act: "point", optional: true }),
      T('[data-q="mvedit"]', "Sắp xếp: bấm để bật chế độ sắp xếp, rồi kéo thả bàn, đồ trang trí, dụng cụ bếp, nhân viên đến chỗ bạn thích. Bấm Xong khi hài lòng.", { act: "point", optional: true }),
      T(".qn-tri", "Tam giác: ẩn hoặc hiện bảng điều khiển bên cạnh để cảnh rộng hết cỡ.", { act: "point" }),
      T(".qn-fct", "Bảng dự báo thời tiết viết bằng tiếng Trung. Bấm vào tiêu đề để thu gọn hoặc mở ra.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_first", { hidden: 1, title: "Phục vụ vị khách đầu tiên", steps: [
      T('.qn [data-q="open"]', "Bấm Mở cửa để bắt đầu ngày bán hàng. Nếu quán đã mở thì bạn sẽ qua bước này.", { optional: true, pre: hub }),
      T('[data-q="ff"]', "Chưa có khách thì bấm đây để tua tới khách tiếp theo.", { optional: true }),
      T(".qn-bub", "Khách nói đơn bằng tiếng Trung. Hãy đọc hoặc nghe để biết họ muốn món gì, bao nhiêu.", { act: "point", wait: 12000 }),
      T('.qn-bbtns [data-q="say"]', "Bấm Nghe để nghe lại câu của khách.", { act: "point" }),
      T('.qn-bbtns [data-q="py"]', "Bật Pinyin nếu bạn cần phiên âm. Mới học thì nên bật.", { act: "point" }),
      T('.qn-bbtns [data-q="hint"]', "Gợi ý nghĩa tiếng Việt, nhưng dùng gợi ý sẽ bị trừ điểm sao.", { act: "point" }),
      T(dishSel, "Chọn đúng món khách gọi. Đây là món đang được làm sáng, bấm vào nó.", { rep: () => !!dishSel() }),
      T(qtySel, "Số lượng chưa đủ. Bấm dấu + cho đến khi đúng số khách gọi.", { rep: () => !!qtySel(), optional: true }),
      T(modSel, "Khách còn dặn thêm (cay, nóng, đá, ngọt...). Chọn đúng lựa chọn này.", { rep: () => !!modSel(), optional: true }),
      T('[data-q="serve"]', "Đủ món rồi, bấm Xong đơn để chuyển vào bếp nấu."),
      T(".qn-cook .qn-step", "Đây là bước đang cần làm. Nấu theo thứ tự: lấy dụng cụ đựng, bỏ nguyên liệu, rồi dùng dụng cụ nấu. Bạn cũng có thể bấm thẳng vào lọ hoặc dụng cụ trong cảnh bếp.", { act: "point", optional: true, wait: 4000 }),
      T(cookSel, "Bấm vào ô đang sáng. Bấm sai thì món bị chậm hoặc hỏng.", { rep: () => G.stage === "cook", optional: true, wait: 6000 }),
      T(".qn-msg", "Xong! Món được đặt lên bàn nhận món, phục vụ bưng ra cho khách và bạn nhận tiền, XP.", { act: "point", optional: true, wait: 6000 }),
    ] });
    Guide.add("quan_stock", { hidden: 1, title: "Nhập hàng và đặt giá", steps: [
      T(tl("buy"), "Bấm Nhập hàng.", { pre: hub }),
      T('[data-q="ing+"]', "Bấm + để mua một gói nguyên liệu, bấm − để hoàn lại. Mua bao nhiêu tùy bạn nhưng đừng mua dư vì hàng sẽ hết hạn. Mỗi món ăn cần những nguyên liệu nào thì xem ở Thực đơn.", { act: "point", wait: 4000 }),
      T('[data-q="rebuy"]', "Muốn nhanh thì bấm Nhập như hôm qua.", { act: "point", optional: true }),
      T('[data-q="go"][data-v="stock"]', "Nhập xong thì bấm Sắp xếp kho: chọn từng nguyên liệu để ở kệ, tủ gỗ, bao gạo, thùng rau hay cất vào kho sau. Đồ trong tủ gỗ phải mở tủ mới lấy được.", { act: "point", optional: true }),
      T('.qn-back,[data-q="go"][data-v="hub"]', "Xong thì bấm quay về.", { optional: true }),
      T(tl("menu"), "Giờ vào Thực đơn để đặt giá.", { pre: hub }),
      T(".qn-pin", "Gõ giá bán (đơn vị k, nhập 25 là 25.000đ). Dưới ô có lời phân tích giá rẻ hay mắc.", { act: "point", wait: 4000 }),
    ] });
    Guide.add("quan_vip", { hidden: 1, title: "Phòng VIP và xem cận cảnh", steps: [
      T(tl("vip"), "Bấm Phòng VIP để xem danh sách phòng, mở theo cấp quán.", { optional: true, pre: hub }),
      T(".qn-main", "Mỗi phòng cần xây, thuê một phục vụ riêng và có thể mua đồ trang trí. Mỗi phòng có quyền lợi riêng (kiên nhẫn, tiền thưởng, XP).", { act: "point" }),
      T('.qn-tabw [data-q="space"][data-v="vip"]', "Bấm tab Phòng VIP để xem các phòng trong cảnh.", { optional: true }),
      T(".qn-vroom", "Bấm vào một phòng để xem cận cảnh.", { optional: true, pre: async () => { await sp("vip"); } }),
      T('.qn-scenew [data-q="vz"][data-v=""]', "Bấm cửa ra hành lang để quay lại. Dùng mũi tên ‹ › để chuyển sang phòng bên cạnh.", { optional: true }),
    ] });
    Guide.add("quan_phone", { hidden: 1, title: "Điện thoại đặt bàn VIP và Lễ tân", steps: [
      T('.qn-tabw [data-q="space"][data-v="in"]', "Bấm tab Trong quán, điện thoại đặt bàn nằm ở quầy thu ngân.", { pre: async () => { await hub(); } }),
      T('.qn-scenew [data-q="rv"][data-v="open"]', "Đây là điện thoại. Có khách gọi đặt bàn VIP thì nó phát sáng, rung và hiện dấu chấm than đỏ. Bấm vào để xem yêu cầu, thưởng, phạt rồi Xác nhận hoặc Từ chối.", { act: "point" }),
      T(".qn-scenew [data-q=\"rv\"][data-v=\"auto\"]", "Có nhân viên Lễ tân thì anh ấy báo ngay ở góc cảnh dù bạn đang ở tab nào. Bấm vào chính anh Lễ tân để bật hoặc tắt chế độ tự động nhận đặt bàn.", { act: "point", optional: true }),
      T(tl("staff"), "Thuê Lễ tân ở mục Nhân viên (mở ở cấp 25).", { pre: hub }),
    ] });
    const vw = (v) => async () => { if (G.view !== v) { H.go(v); await wt(350); } };
    const mn = (txt, v, o = {}) => T(".qn-main", txt, Object.assign({ act: "point", pre: vw(v) }, o));
    Guide.add("quan_practice", { hidden: 1, title: "Luyện nhanh", steps: [
      T(".qn-main", "Luyện nhanh: chỉ ghi đơn, không cần nguyên liệu, không tính tiền và XP. Từ bạn làm sai vẫn được đưa vào danh sách ôn tập.", { act: "point", pre: vw("practice"), wait: 5000 }),
      T(".qn-bub", "Khách nói đơn bằng tiếng Trung. Đọc hoặc nghe để biết món và số lượng.", { act: "point" }),
      T(dishSel, "Chọn món khách gọi.", { rep: () => !!dishSel(), optional: true }),
      T(qtySel, "Bấm + cho đủ số lượng.", { rep: () => !!qtySel(), optional: true }),
      T(modSel, "Chọn đúng lựa chọn khách dặn (cay, nóng, đá...).", { rep: () => !!modSel(), optional: true }),
      T('[data-q="serve"]', "Bấm Phục vụ để chấm đơn. Đúng thì được sao, sai thì xem lời giải thích rồi thử lại."),
    ] });
    Guide.add("quan_chal", { hidden: 1, title: "Khách khó tính và khách thử thách", steps: [
      T(".qn-bub .qn-name", "Tên khách. Nhãn nâu hoặc đỏ cạnh tên cho biết khách khó tính hay đang ra thử thách.", { act: "point", wait: 15000, pre: vw("play") }),
      T(".qn-bub .chal", "Đây là nhãn thử thách: khách vội, đặt tiệc, chỉ nghe, hay đổi ý, giới hạn thời gian đọc... Thưởng càng cao thì càng khó. Hãy đọc kỹ nhãn trước khi nhận đơn.", { act: "point", optional: true }),
      T(".qn-pat", "Thanh kiên nhẫn: cạn hết là khách bỏ đi. Khách vội và khách thử thách cạn rất nhanh.", { act: "point", optional: true }),
      T(".qn-bbtns", "Nếu đơn khó, bấm Nghe, Pinyin, Gợi ý nghĩa nhưng nhớ dùng gợi ý bị trừ sao.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_weather", { hidden: 1, title: "Dự báo thời tiết và giao hàng", steps: [
      T(".qn-fc", "Bảng 天气预报 viết bằng tiếng Trung: thời tiết 5 ngày tới, kèm gợi ý nên chuẩn bị món nóng hay lạnh. Bảng này hiện ở màn hình chính, khi chưa mở cửa.", { act: "point", optional: true, pre: async () => { if (G.view !== "hub") H.go("hub"); await wt(300); } }),
      T('.qn-fcb [data-q="py"]', "Bật Pinyin để đọc được chữ Hán trong bảng.", { act: "point", optional: true }),
      T('.qn-fcb [data-q="fh"]', "Bật Gợi ý nghĩa để xem tiếng Việt.", { act: "point", optional: true }),
      T(".qn-fct", "Bấm tiêu đề để thu gọn hoặc mở bảng dự báo.", { act: "point", optional: true }),
      mn("Nguyên liệu nhập từ xa (thịt bò, đào, trà, trân châu...) mất vài ngày mới về, ghi bên dưới từng món. Gặp bão, giông, tuyết hoặc dịp lễ lớn thì hàng về chậm. Hãy xem dự báo rồi đặt hàng trước.", "buy", { optional: true }),
    ] });
    Guide.add("quan_staff", { hidden: 1, title: "Thuê nhân viên và bật Tự nấu", steps: [
      mn("Danh sách nhân viên: phục vụ, quản lý, phụ bếp, đầu bếp, shipper, thu ngân, lễ tân. Mỗi người mở ở một cấp quán và có lương mỗi ngày.", "staff"),
      T('[data-q="hire"]', "Bấm Thuê để tuyển nhân viên. Giá thuê tăng theo số người đã có.", { act: "point", optional: true }),
      T('[data-q="fire"]', "Cho nghỉ việc nếu không cần nữa.", { act: "point", optional: true }),
      T('[data-q="selfcook"]', "Khi có Đầu bếp, bật Tự nấu nếu bạn muốn tự tay nấu để luyện từ.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_shop", { hidden: 1, title: "Nâng cấp quán", steps: [
      mn("Nâng cấp: thêm bàn, đèn lồng, mái hiên (mưa), vách gió (bão), trang trí và dụng cụ bếp mới. Món ăn mới mở theo cấp quán.", "shop"),
      T('[data-q="sec"]', "Bấm các mục này để chuyển giữa nhóm nâng cấp.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_reno", { hidden: 1, title: "Tu sửa và sắp xếp quán", steps: [
      mn("Tu sửa: sơn lại mái ngói, tường, cột, biển hiệu, sàn; đổi kiểu nhà hàng, bàn ghế; mua thêm cây cối và đồ nội thất. Bạn cũng đổi tên biển hiệu ở đây.", "reno"),
      T('[data-q="mvedit"]', "Nút Sắp xếp (hiện ở màn hình quán): bấm để kéo thả bàn, đồ trang trí, dụng cụ bếp và nhân viên.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_reviews", { hidden: 1, title: "Đánh giá của khách và trả lời", steps: [
      mn("Đánh giá: sao và nhận xét khách để lại. Điểm cao thì ngày sau khách đông hơn.", "reviews"),
      T('[data-q="rstar"]', "Lọc theo số sao từ 1 đến 5.", { act: "point", optional: true }),
      T('[data-q="reply"]', "Chọn câu trả lời gợi ý bằng tiếng Trung, hoặc tự gõ bằng ngôn ngữ nào cũng được. Khách phản ứng theo cách bạn nói: lịch sự thì vui, chửi thì họ cũng đáp lại.", { act: "point", optional: true }),
      T('[data-q="arp"]', "Bật Tự trả lời nếu bạn bận.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_bank", { hidden: 1, title: "Tài chính", steps: [
      mn("Tài chính: vay vốn khi thiếu tiền (có lãi mỗi ngày), mở chi nhánh và nhượng quyền thương hiệu để có thu nhập thêm. Điểm đánh giá dưới 3,5 thì đối tác chỉ trả một phần phí.", "bank"),
      T('[data-q="loanTake"]', "Bấm để vay. Nhớ trả đúng hạn kẻo bị phạt, có thể phá sản.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_net", { hidden: 1, title: "Mạng xã hội của quán", steps: [
      mn("Mạng xã hội: đăng bài để có thêm người theo dõi (không đăng thì mỗi ngày mất 3%). Đông người theo dõi thì khách đông và có đơn bán online.", "net"),
      T('[data-q="post"]', "Bấm để đăng bài. Có bài bằng tiếng Trung để bạn luyện đọc.", { act: "point", optional: true }),
      T('[data-q="onl"]', "Nhận và xử lý đơn online.", { act: "point", optional: true }),
    ] });
    Guide.add("quan_rep", { hidden: 1, title: "Cấp quán, sổ báo cáo và âm thanh", steps: [
      mn("Cấp quán: xem XP, cấp hiện tại và những gì sẽ mở ở cấp tiếp theo. Chỉ XP kiếm từ phục vụ khách mới giúp quán lên cấp.", "level"),
      mn("Sổ báo cáo: doanh thu, chi phí, hao hụt, lương, lãi lỗ của từng ngày. Bấm vào một ngày để xem chi tiết.", "rep"),
      T('.qn-lk [data-q="mus"]', "Bật tắt nhạc nền ở màn hình chính.", { act: "point", optional: true, pre: async () => { if (G.view !== "hub") H.go("hub"); await wt(300); } }),
      T('.qn-lk [data-q="snd"]', "Bật tắt âm thanh.", { act: "point", optional: true }),
    ] });    Guide.add("quan_name", { hidden: 1, title: "Đổi tên quán và chọn cấp HSK", steps: [
      T(".qn-nin", "Gõ tên mới vào đây rồi bấm Đổi tên quán.", { act: "point", pre: hub }),
      T('[data-q="namesave"]', "Bấm nút này để lưu tên.", { act: "point" }),
      T(".qn-set .qn-fcb", "Chọn cấp HSK từ 1 đến 6, hoặc Tự động. Câu hỏi của khách sẽ lấy từ vựng theo cấp này. Đổi lại bất cứ lúc nào.", { act: "point" }),
    ] });
  }
  function tutHtml() { return `<div class="qn-tutw"><div class="qn-tuth"><b>Hướng dẫn thao tác</b><small>Bấm một mục: app làm mẫu hoặc bạn tự bấm theo ô đang sáng. Bấm Thoát nếu thấy phiền.</small></div>${TUTS.map(([id, t]) => `<button class="qn-chip on qn-tutb" data-q="tut" data-v="${id}">${ic("lightbulb")} ${esc(t)}</button>`).join("")}</div>`; }  function guideTab() {
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button>${tutHtml()}<h3>Hướng dẫn chơi từ A đến Z</h3>` + GUIDE.map((g, i) => `<details class="qn-gd"${i === 0 ? " open" : ""}><summary>${esc(g[0])}</summary><p>${esc(g[1])}</p></details>`).join("");
  }
  function reviewsTab() {
    const q = Q(), rt = rating(), py = pyOn(), rf = G.rstar || 0, list = q.rev.filter((x) => !rf || Math.round(x.s) === rf).reverse(), cnt = (k) => q.rev.filter((x) => Math.round(x.s) === k).length;
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Đánh giá của khách</h3>
      <div class="qn-card"><div class="qn-rate"><b>${rt ? rt.toFixed(1) : "–"}</b>${rt ? starStr(rt) : ""}<small>${q.rev.length} đánh giá · ${unanswered()} chưa trả lời</small></div>
      <div class="qn-arp"><button class="qn-chip ${q.arp ? "on" : ""}" data-q="arp" data-v="1">${q.arp ? "Tự trả lời: BẬT" : "Tự trả lời: TẮT"}</button></div>
      <p class="qn-note qn-nx">Tự trả lời: khen thì cảm ơn, chê nhẹ thì xin lỗi, chê nặng thì giảm giá. Tự trả lời không cộng XP; tự bấm trả lời thì được +3 XP khi khách hài lòng. Trả lời đúng (cảm ơn khi khen, xin lỗi hoặc giảm giá khi chê) thì khách hài lòng, cộng nửa sao và +3 XP. Điểm đánh giá cao thì khách đến đông hơn. Nếu bạn chửi khách hoặc trả lời cộc lốc kiểu "kệ bạn", khách sẽ cãi lại và bớt một sao. Nếu bạn giải thích lý do (đông khách, thiếu người...) khách có thể thông cảm. Khách trả lời khác nhau tùy câu bạn gõ.</p></div><div class="qn-chips2 qn-rfl"><button data-q="rstar" data-v="0" class="${!rf ? "on" : ""}">Tất cả (${q.rev.length})</button>${[5, 4, 3, 2, 1].map((k) => `<button data-q="rstar" data-v="${k}" class="${rf === k ? "on" : ""}">${k}★ (${cnt(k)})</button>`).join("")}</div>`
      + (list.map((r) => { const mood = tone(r.s); return `<div class="qn-rv"><div class="qn-rvh"><b>${esc(r.cn)}</b>${starStr(r.s)}<small>Ngày ${r.n}</small></div><div class="qn-rvz">${esc(r.z)}</div>${py ? `<div class="qn-rvp">${esc(r.p)}</div>` : ""}<div class="qn-rvv">${esc(r.v)}</div>
        ${r.r ? `<div class="qn-rr me"><small>${r.au ? "Tự động trả lời" : "Bạn trả lời"}</small>${esc(r.rt || rtext(REPLY.find((x) => x.k === r.r), r.rl || "zh"))}</div><div class="qn-rr ${r.g ? "ok" : "bad"}"><small>${esc(r.cn)} nói lại</small>${esc(r.b[0])}${py ? `<div class="qn-rvp">${esc(r.b[1])}</div>` : ""}<div class="qn-rvv">${esc(r.b[2])}</div></div>`
          : `<div class="qn-rw"><input class="qn-rin" data-rid="${r.id}" maxlength="120" placeholder="Tự gõ câu trả lời (tiếng Việt, 中文 hay English đều được)"><button class="qn-chip on" data-q="rsend" data-v="${r.id}">Gửi</button></div><small class="qn-rh">Hoặc chọn nhanh một câu gợi ý:</small><div class="qn-rp">${REPLY.map((x) => `<button data-q="reply" data-v="${r.id}|${x.k}">${esc(x.z)}${py ? `<small>${esc(x.p)}</small>` : ""}<small>${esc(x.v)}</small></button>`).join("")}</div>`}</div>`; }).join("") || `<p class="qn-empty">${rf ? "Chưa có đánh giá " + rf + " sao." : "Chưa có đánh giá nào."} Phục vụ khách, họ sẽ để lại nhận xét.</p>`);
  }  // ---------- Ngày game ----------
  function weatherOf(n) { const L = lv(), pool = D.weather.filter((w) => L >= (WXLV[w.id] || 1)), tot = pool.reduce((a, w) => a + w.wt, 0); let r = (Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1) * tot; for (const w of pool) { if (r < w.wt) return w; r -= w.wt; } return pool[0] || D.weather[0]; }
  // Sự kiện, ngày lễ lặp theo chu kỳ 40 ngày (chỉ có từ cấp FEAT.ev)
  const evOf = (n) => lv() < FEAT.ev ? null : D.events.find((e) => e.d === ((n - 1) % D.eventCycle) + 1) || null;
  function nextEv(n) { for (let k = 1; k <= D.eventCycle; k++) { const e = evOf(n + k); if (e) return { e, days: k }; } return null; }
  const evNow = () => { const q = Q(); return q && q.day ? evOf(q.day.n) : null; };
  const wxNow = () => weatherOf(Q().day.n);
  function guestCount(n) { const w = weatherOf(n), e = evOf(n); return Math.max(1, Math.round((28 + lv() * 0.7 + (tables() - 1) * 5 + lantern() * 2.5 + (brandTier() - 1) * 4 + vipA() * 2 + Math.min(20, (Q().yard || []).length) * 0.6 + decorN() * 0.5) * w.m * (e ? e.m : 1) * fxMul(n, "m") * demand() * (rating() ? 1 + 0.06 * (rating() - 3) : 1))); }
  // ---------- Dự báo và giao hàng ----------
  // Dự báo 1-2 ngày tới chính xác; từ ngày thứ 3 trở đi có thể sai (khoảng 30%).
  function shownWx(n, k) { const a = n + k; if (k >= 3) { const r = Math.abs(Math.sin(a * 78.233 + n * 3.1) * 43758.5453) % 1; if (r < 0.3) return weatherOf(a + 13); } return weatherOf(a); }
  const blockedReal = (a) => { const e = evOf(a); return weatherOf(a).out >= 2 || !!(e && e.ship); };
  const blockedShown = (a, n) => { const e = evOf(a), w = a > n ? shownWx(n, a - n) : weatherOf(a); return w.out >= 2 || !!(e && e.ship); };
  function dueFrom(ing, n, real) { let a = n + (ing.lead || 0); const lim = a + 4; while ((real ? blockedReal(a) : blockedShown(a, n)) && a < lim) a++; return a; }
  function receive(q, n) {
    q.ship = (q.ship || []).filter((s) => { if (s.due > n) return true; (q.stock[s.id] = q.stock[s.id] || []).push({ n: s.n, d: n }); (q.arrived = q.arrived || []).push({ id: s.id, n: s.n, late: s.due - s.eta }); return false; });
  }
  const shipN = (id) => (Q().ship || []).filter((s) => s.id === id).reduce((a, s) => a + s.n, 0);  function newDay(n, q) {
    q = q || Q();
    const spoil = spoilage(q, n); q.arrived = []; receive(q, n);
    return { n, ph: "prep", t: D.openMin, rev: 0, cost: q.pendCost || 0, spoil, wage: 0, served: 0, left: 0, nolack: 0, stars: 0, sold: {}, hard: [], bought: Object.assign({}, q.pendBought), used: {}, sched: null, si: 0 };
  }
  function spoilage(q, n) {
    let loss = 0;
    Object.keys(q.stock).forEach((id) => {
      const ing = ingOf(id); if (!ing) { delete q.stock[id]; return; }
      q.stock[id] = (q.stock[id] || []).filter((b) => { if (n - b.d >= ing.shelf - (weatherOf(n).sp || 0)) { loss += Math.round(b.n * ing.cost / ing.pack); return false; } return b.n > 0; });
    });
    return loss;
  }
  const stockOf = (id) => ((Q().stock[id] || []).reduce((s, b) => s + b.n, 0));
  function consume(id, n) {
    const arr = Q().stock[id] || []; arr.sort((a, b) => a.d - b.d);
    for (const b of arr) { const t = Math.min(b.n, n); b.n -= t; n -= t; if (n <= 0) break; }
    Q().stock[id] = arr.filter((b) => b.n > 0);
  }
  function makeSched(d) {
    const n = guestCount(d.n), a = [];
    for (let i = 0; i < n; i++) {
      const r = Math.random(); let t;
      if (r < 0.4) t = 720 + (Math.random() + Math.random() - 1) * 120; else if (r < 0.8) t = 1110 + (Math.random() + Math.random() - 1) * 120; else t = D.openMin + 20 + Math.random() * (D.closeMin - D.openMin - 60);
      a.push(Math.round(Math.max(D.openMin + 5, Math.min(D.closeMin - 20, t))));
    }
    return a.sort((x, y) => x - y);
  }

  // ---------- Thao tác kho / nguyên liệu ----------
  const dayObj = () => Q().day;
  function buyPack(id, n) {
    const ing = ingOf(id), q = Q(), d = q.day; if (!ing || ing.free) return; if (!TEST && d.ph === "open") return false; const k = n || ing.pack, cost = k === ing.pack ? ing.cost : Math.max(1, Math.round(ing.cost * k / ing.pack));
    G.buyMsg = "";
    if (!TEST && !spendG(cost)) return false;
    if (ing.lead > 0 && !TEST) { const due = dueFrom(ing, d.n, true), eta = dueFrom(ing, d.n, false); q.ship = q.ship || []; const sh = q.ship.find((x) => x.id === id && x.due === due && x.by === d.n); if (sh) sh.n += k; else q.ship.push({ id, n: k, due, eta, by: d.n }); }
    else { const arr = q.stock[id] = q.stock[id] || [], b = arr.find((x) => x.d === d.n); if (b) b.n += k; else arr.push({ n: k, d: d.n }); }
    if (!TEST) { if (d.ph === "night") { q.pendCost += cost; q.pendBought[id] = (q.pendBought[id] || 0) + k; } else { d.cost += cost; d.bought[id] = (d.bought[id] || 0) + k; } }
    return true;
  }
  function refundPack(id, n) {
    const ing = ingOf(id), q = Q(), d = q.day, src = d.ph === "night" ? q.pendBought : d.bought, k = n || (ing && ing.pack), cost = ing ? (k === ing.pack ? ing.cost : Math.max(1, Math.round(ing.cost * k / ing.pack))) : 0;
    if (!ing || k < 1 || (src[id] || 0) < k) return false;
    if (ing.lead > 0 && !TEST) { const sh = (q.ship || []).find((x) => x.id === id && x.by === d.n && x.n >= k); if (!sh) return false; sh.n -= k; q.ship = q.ship.filter((x) => x.n > 0); }
    else { const b = (q.stock[id] || []).find((x) => x.d === d.n); if (!b || b.n < k) return false; b.n -= k; }
    src[id] -= k; if (!TEST) { addG(cost); if (d.ph === "night") q.pendCost -= cost; else d.cost -= cost; }
    return true;
  }
  const ownedIngs = () => {
    const q = Q(), ids = new Set();
    D.foods.forEach((f) => { if (q.foods[f.id]) (D.rec[f.id] || []).forEach(([i]) => ids.add(i)); });
    ["lajiao", "tang"].forEach((i) => ids.add(i));
    return D.ing.filter((i) => ids.has(i.id));
  };

  // ---------- Tìm từ trong kho từ HSK để đưa vào danh sách ôn ----------
  function vocabItem(z) {
    try {
      for (let n = 1; n <= 7; n++) {
        const arr = window.VOCAB && window.VOCAB[n]; if (!arr) continue;
        const i = arr.findIndex((r) => r.z === z);
        if (i >= 0) return Core.level(n)[i];
      }
    } catch (e) {}
    return null;
  }
  const weak = (zs, ok) => zs.forEach((z) => { const w = vocabItem(z); if (!w) return; const m = Core.S.mem[w.k]; if (!ok || (m && m.w > 0)) Core.record(w, ok); });

  // ---------- Cấp quán: các thứ mở khóa ----------
  function unlocksAt(L) {
    const o = [];
    D.foods.filter((f) => f.lvl === L && !f.free).forEach((f) => o.push({ t: "Món mới", n: f.z, art: f }));
    D.tools.filter((t) => t.lvl === L).forEach((t) => o.push({ t: "Dụng cụ bếp", n: t.z + " " + t.v }));
    D.custs.filter((c) => c.lvl === L && L > 1).forEach((c) => o.push({ t: "Khách mới", n: c.name, cust: c.id }));
    D.staff.filter((s) => s.lvl === L).forEach((s) => o.push({ t: "Nhân viên", n: s.name }));
    GROUPS.filter((g) => D.modUnlock[g] === L).forEach((g) => o.push({ t: "Tùy chỉnh", n: D.modNames[g] }));
    D.tableLvl.forEach((x, i) => { if (x === L && i > 0) o.push({ t: "Bàn mới", n: "Bàn thứ " + (i + 1) }); });
    D.lanternLvl.forEach((x, i) => { if (x === L) o.push({ t: "Đèn lồng", n: "Đèn lồng thứ " + (i + 1) }); });
    D.decor.filter((d) => d.lvl === L).forEach((d) => o.push({ t: "Trang trí", n: d.name }));
    // tính năng nâng cao và kho bếp: mỗi cấp đều có thêm thứ mới
    Object.keys(FEAT).forEach((k) => { if (FEAT[k] === L) o.push({ t: "Tính năng", n: { reno: "Tu sửa quán", rev: "Đánh giá của khách", wx: "Thời tiết thay đổi", ev: "Ngày lễ, sự kiện", chat: "Khách hỏi chuyện (luyện từ)", bank: "Tài chính, vay vốn" }[k] }); });
    if (L === NET_LV) o.push({ t: "Tính năng", n: "Mạng xã hội" }); if (L === ONL_LV) o.push({ t: "Tính năng", n: "Bán hàng online" });
    { const vl = Math.min(...VIPR.map((r) => r[5])); if (L === vl) o.push({ t: "Tính năng", n: "Phòng VIP" }); }
    D.weather.forEach((w) => { if (WXLV[w.id] === L && L > 1) o.push({ t: "Thời tiết", n: w.name }); });
    for (let i = 0; i < 9; i++) if (cabLv(i) === L) o.push({ t: "Kho bếp", n: `Tủ gỗ thứ ${i + 1} (chứa 2 nguyên liệu ít dùng)` });
    if (L === 10 || L === 30) o.push({ t: "Kho bếp", n: "Kệ và tủ lạnh thêm chỗ, icon thu nhỏ" });
    if (L === 6) o.push({ t: "Độ khó", n: "Pinyin mặc định tắt, khách đổi ý" });
    if (L === 8) o.push({ t: "Độ khó", n: "Khách chỉ nói giọng" });
    return o;
  }

  // ---------- Tạo đơn ----------
  const applicable = (f) => GROUPS.filter((g) => f[g] && lv() >= D.modUnlock[g]);
  function itemText(it, simple) {
    const f = food(it.id), m = D.measures[f.m], n = D.nums[it.qty], mo = it.mods || {};
    const sz = mo.size && D.mods.size[mo.size], tp = mo.temp && D.mods.temp[mo.temp];
    let z = n.z + (sz ? sz.z : "") + m.z + (tp ? tp.z : "") + f.z;
    let p = [n.p, sz ? sz.p : "", m.p, tp ? tp.p : "", f.p].filter(Boolean).join(" ");
    const ex = [];
    if (sz) ex.push("cỡ " + sz.v); if (tp) ex.push(tp.v);
    let v = `${it.qty} ${m.v} ${f.v}`;
    if (!simple) ["spice", "sweet"].forEach((g) => { const o = mo[g] && D.mods[g][mo[g]]; if (o) { z += "，" + o.z; p += ", " + o.p; ex.push(o.v); } });
    if (ex.length) v += " (" + ex.join(", ") + ")";
    return { z, p, v };
  }
  const canMake = (id, qty, tmp) => (D.rec[id] || []).every(([ing, k]) => ing === "bei" && false ? true : (tmp ? tmp[ing] : stockOf(ing)) >= k * qty);
  const toolOk = (id) => { const c = D.cook[id]; return !c || Q().tools[c[0]]; };
  // Thời tiết lạnh thì món nóng được gọi nhiều, trời nóng thì món mát được gọi nhiều
  const HOTF = ["cha", "baozi", "niurou", "jiaozi", "doujiang", "huntun", "zhou", "kaochuan", "shengjian", "chadan", "doufuhua", "lamian", "naicha"].concat((D.wxTag || {}).hot || []), COLDF = ["shui", "xigua", "guozhi", "pingguo", "tanghulu"].concat((D.wxTag || {}).cold || []);
  const SOUP = ["niurou", "lamian", "huntun", "zhou", "cha", "doujiang", "doufuhua"].concat((D.wxTag || {}).soup || []), SWEET = ["xiantao", "pingguo", "tanghulu", "naicha", "guozhi", "doufuhua", "yuebing"].concat((D.wxTag || {}).sweet || []), DRINK = ["shui", "guozhi", "naicha", "xigua"].concat((D.wxTag || {}).drink || []);
  // mỗi thời tiết: [nhóm tăng, hệ số tăng, nhóm giảm, hệ số giảm, kiểu nóng/đá, xác suất, lời nhắc]
  const WXD = {
    lanh: [HOTF, 3.5, COLDF, 0.3, "hot", 0.85, "Trời lạnh: món nóng được gọi nhiều gấp khoảng 3 lần, món mát ít hẳn và khách hay xin loại nóng."],
    tuyet: [HOTF, 3.5, COLDF, 0.3, "hot", 0.85, "Tuyết rơi: ai cũng muốn món nóng, món nóng được gọi nhiều gấp khoảng 3 lần."],
    tuyetlon: [HOTF, 3.5, COLDF, 0.3, "hot", 0.9, "Bão tuyết: khách ít nhưng gần như chỉ gọi món nóng, nhất là súp và mì."],
    cuc: [HOTF, 3, COLDF, 0.4, "hot", 0.8, "Cực quang lạnh buốt: khách ngắm trời thích món nóng cầm tay như bánh bao, trứng trà, xiên nướng."],
    nong: [COLDF, 3, HOTF, 0.5, "ice", 0.7, "Trời nóng: món mát (đồ uống, dưa hấu, nước ép) được gọi nhiều gấp khoảng 3 lần, món nóng ít người gọi."],
    nang: [DRINK, 1.4, [], 1, "ice", 0.3, "Nắng đẹp: nước ép, trà sữa và dưa hấu bán nhỉnh hơn."],
    mua: [SOUP, 2.2, COLDF, 0.6, "hot", 0.6, "Trời mưa: khách thích món nước nóng như mì, cháo, hoành thánh, trà nóng."],
    muada: [SOUP, 2, COLDF, 0.6, "hot", 0.6, "Mưa đá: khách trú trong quán và gọi món nóng, súp, trà."],
    sam: [SOUP, 1.8, COLDF, 0.7, "hot", 0.55, "Giông sấm: khách ngồi lâu gọi món nóng, trà và mì."],
    bao: [SOUP, 2.2, COLDF, 0.5, "hot", 0.65, "Bão lớn: ít khách ra đường, ai đến đều gọi món nóng cho ấm bụng."],
    suong: [HOTF, 1.6, COLDF, 0.7, "hot", 0.5, "Sương lạnh: món nóng và trà được gọi nhiều hơn một chút."],
    thu: [["yuebing", "pingguo", "chadan", "cha", "kaochuan", "doujiang"], 1.8, [], 1, "hot", 0.45, "Mùa thu: bánh trung thu, táo, trứng trà và trà nóng được ưa chuộng."],
    xuan: [SWEET, 1.8, [], 1, "ice", 0.3, "Hoa đào nở: khách ngắm hoa thích món ngọt, trái cây và trà sữa."],
    bui: [DRINK.concat(["cha"]), 1.8, ["kaochuan", "shengjian"], 0.5, "ice", 0.6, "Bụi cát bay: khách khát nước, đồ uống bán chạy, món chiên nướng ít người gọi."],
    cauvong: [SWEET.concat(["yuebing"]), 1.5, [], 1, "", 0, "Cầu vồng sau mưa: khách vui, thích món ngọt và trái cây."],
    may: [[], 1, [], 1, "", 0, ""]
  };
  const wxHeat = (w) => (w.id === "lanh" || w.id === "tuyet" || w.id === "tuyetlon" || w.id === "cuc" ? "cold" : w.id === "nong" ? "hot" : "");
  const wxT = (w) => { const d = WXD[w.id]; return d && d[4] ? [d[4], d[5]] : null; };
  const evFavOf = (ev) => (ev && (D.evFav || {})[ev.id]) || [];
  const wxFoodW = (id, w) => { const d = WXD[w.id], fv = evFavOf(evNow()).includes(id) ? 2 : 1; if (!d) return fv; return (d[0].includes(id) ? d[1] : d[2].includes(id) ? d[3] : 1) * fv; };
  // Gợi ý món nên nấu và món ít người gọi theo thời tiết và sự kiện (hiện trên báo, dự báo, màn nhập hàng)
  function dishAdvice(w, ev) {
    const d = WXD[w.id] || [[], 1, [], 1], q = Q(), pick = (L) => L.filter((id) => food(id)).sort((a, b) => (q.foods[b] ? 1 : 0) - (q.foods[a] ? 1 : 0) || food(a).lvl - food(b).lvl);
    const fav = evFavOf(ev), up = pick(Array.from(new Set(fav.concat(d[0])))).slice(0, 8), dn = pick(d[2]).slice(0, 6);
    const nm = (id) => `${food(id).z} ${food(id).v}${q.foods[id] ? "" : " (chưa mở)"}`;
    return { up: up.map(nm), dn: dn.map(nm), fav: fav.filter((id) => food(id)).map(nm) };
  }
  function wxHint(w) {
    const d = WXD[w.id]; if (!d || !d[6]) return "";
    const nm = (L) => L.filter((id) => Q().foods[id] && food(id)).slice(0, 6).map((id) => food(id).v).join(", ");
    const up = nm(d[0]); if (!up) return "";
    return `${d[6]} Bán chạy: ${up}. Hãy nhập thêm nguyên liệu cho các món này, đừng để hết hàng giữa ngày.`;
  }  function wpick(bag, w) { const ws = bag.map((f) => wxFoodW(f.id, w)), tot = ws.reduce((a, x) => a + x, 0); let r = Math.random() * tot; for (let i = 0; i < bag.length; i++) { if (r < ws[i]) return bag[i]; r -= ws[i]; } return bag[bag.length - 1]; }  function genOrder(c, dayMode) {
    const l = lv(), q = Q();
    const tmp = {}; if (dayMode) D.ing.forEach((i) => { tmp[i.id] = stockOf(i.id); });
    let pool = D.foods.filter((f) => q.foods[f.id] && toolOk(f.id) && (!dayMode || canMake(f.id, 1, tmp)) && (!c.veg || f.veg));
    if (!pool.length) pool = D.foods.filter((f) => q.foods[f.id] && toolOk(f.id) && (!dayMode || canMake(f.id, 1, tmp)));
    if (!pool.length) return null;
    let n = 1, r = Math.random();
    if (l >= 5) n = r < 0.3 ? 2 : 1; if (l >= 7) n = r < 0.6 ? 2 : 1; if (l >= 12) n = r < 0.3 ? 3 : r < 0.7 ? 2 : 1;
    if (l >= 30) n = Math.max(n, r < 0.3 ? 4 : r < 0.6 ? 3 : 2);
    if (c.chal === "feast") n = 3 + (l >= 40 ? 1 : 0);
    if (c.simple) n = 1;
    if (c.hungry && l >= 3 && n < 3 && Math.random() < 0.4) n++;
    n = Math.min(n, pool.length);
    const chosen = [], bag = pool.slice();
    if (c.likes && Math.random() < 0.5) { const lk = bag.filter((f) => c.likes.includes(f.id)); if (lk.length) { const f = pick(lk); chosen.push(f); bag.splice(bag.indexOf(f), 1); } }
    const wxo = dayMode && Q().day ? weatherOf(Q().day.n) : null;
    while (chosen.length < n && bag.length) { const f = wxo ? wpick(bag, wxo) : pick(bag); chosen.push(f); bag.splice(bag.indexOf(f), 1); }
    const maxQ = Math.min(5, (l >= 12 ? 4 : l >= 3 ? 3 : 2) + (c.hungry ? 1 : 0));
    const items = [];
    chosen.forEach((f) => {
      let qty = 1 + Math.floor(Math.random() * maxQ);
      if (dayMode) { while (qty > 1 && !canMake(f.id, qty, tmp)) qty--; if (!canMake(f.id, qty, tmp)) return; (D.rec[f.id] || []).forEach(([ing, k]) => { tmp[ing] -= k * qty; }); }
      const mods = {};
      applicable(f).forEach((g) => { mods[g] = g === "spice" ? (Math.random() < (c.spicy || 0.4) ? "yes" : "no") : g === "temp" && wxo && wxT(wxo) && Math.random() < wxT(wxo)[1] && D.mods.temp[wxT(wxo)[0]] ? wxT(wxo)[0] : pick(Object.keys(D.mods[g])); });
      items.push({ id: f.id, qty, mods });
    });
    if (!items.length) return null;
    let decoy = null;
    if ((l >= 6 && Math.random() < 0.25) || c.chal === "fickle" || c.chal === "twist") { const d = pool.filter((f) => !items.some((i) => i.id === f.id)); if (d.length) decoy = { id: pick(d).id, qty: 1, mods: {} }; }
    const segs = [], first = items.map((it) => itemText(it));
    let d2 = null; if (decoy && c.chal === "twist") { const dd = pool.filter((f) => !items.some((i) => i.id === f.id) && f.id !== decoy.id); if (dd.length) d2 = { id: pick(dd).id, qty: 1, mods: {} }; }
    if (decoy && d2) { const dt = itemText(decoy, true), dt2 = itemText(d2, true); segs.push({ z: c.pre.z + dt.z, p: c.pre.p + " " + dt.p, v: c.pre.v + " " + dt.v }); segs.push({ z: "不对，我要" + dt2.z, p: "búduì, wǒ yào " + dt2.p, v: "đổi ý, tôi muốn " + dt2.v }); segs.push({ z: "还是不对，我要" + first[0].z, p: "háishi búduì, wǒ yào " + first[0].p, v: "vẫn không đúng, tôi muốn " + first[0].v }); }
    else if (decoy) { const dt = itemText(decoy, true); segs.push({ z: c.pre.z + dt.z, p: c.pre.p + " " + dt.p, v: c.pre.v + " " + dt.v }); segs.push({ z: "不对，我要" + first[0].z, p: "búduì, wǒ yào " + first[0].p, v: "đổi ý, tôi muốn " + first[0].v }); }
    else segs.push({ z: c.pre.z + first[0].z, p: c.pre.p + " " + first[0].p, v: c.pre.v + " " + first[0].v });
    for (let i = 1; i < first.length; i++) segs.push({ z: "还要" + first[i].z, p: "hái yào " + first[i].p, v: "và " + first[i].v });
    const text = { z: segs.map((s) => s.z).join("，") + "。", p: segs.map((s) => s.p).join(", ") + ".", v: segs.map((s) => s.v).join("; ") + "." };
    return { items, text, listen: c.chal === "blind" || (l >= 8 && Math.random() < 0.2) };
  }

  // ---------- Trạng thái ván ----------
  // view: hub | play | practice | shop | menu | level | rep | stock | staff ; stage (trong play/practice): order | cook
  const G = { view: "hub", c: null, o: null, tray: [], tries: 0, hint: 0, show: 1, mood: "normal", open: {}, busy: 0, t0: 0, msg: "", combo: 0, last: "", space: "out", where: "in", seat: 0, wt: 0, stage: "order", jobs: [], ji: 0, cookMiss: 0, pat: 0, patMax: 1, paused: 0, mode: "day", icat: "gao", repView: 0, cookBusy: 0, shake: "" };
  // Giao diện gọn: chỉ còn một màn bếp, không còn cảnh khách ngồi, ngoài trời hay phòng VIP
  // Hai cảnh: "ctr" (Quầy, nhìn thẳng mặt khách) và "kit" (Nhà bếp); giá trị cũ (out, in, vip) quy về bếp
  let spVal = "kit";
  Object.defineProperty(G, "space", { get: () => spVal, set: (v) => { spVal = v === "ctr" ? "ctr" : "kit"; }, enumerable: true, configurable: true });
  let host = null, timers = [], tickId = 0, lastTs = 0;
  // ---------- Âm thanh (tổng hợp bằng WebAudio, không cần tệp) ----------
  const Snd = (() => {
    let ac = null, nb = null;
    const ctx = () => { try { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); } if (ac.state === "suspended") ac.resume(); return ac; } catch (e) { return null; } };
    const on = () => { try { return Q().snd !== 0; } catch (e) { return true; } };
    function tone(f, d, type, v, at, to, atk) { const c = ctx(); if (!c) return; const t0 = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v || 0.18, t0 + (atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d + 0.05); }
    function noise(d, v, hp, lp, at) { const c = ctx(); if (!c) return; if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t0 = c.currentTime + (at || 0), s = c.createBufferSource(), g = c.createGain(), h = c.createBiquadFilter(), l = c.createBiquadFilter(); s.buffer = nb; s.loop = true; h.type = "highpass"; h.frequency.value = hp || 200; l.type = "lowpass"; l.frequency.value = lp || 8000; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v || 0.1, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); s.connect(h); h.connect(l); l.connect(g); g.connect(c.destination); s.start(t0); s.stop(t0 + d + 0.05); }
    const S = {
      bell: () => { tone(988, 0.9, "sine", 0.16); tone(1319, 1.1, "sine", 0.1, 0.12); },
      coin: () => { tone(1319, 0.12, "square", 0.07); tone(1760, 0.35, "square", 0.07, 0.09); },
      ok: () => { tone(660, 0.12, "triangle", 0.16); tone(880, 0.22, "triangle", 0.16, 0.1); },
      wrong: () => { tone(220, 0.3, "sawtooth", 0.12, 0, 120); },
      tick: () => { tone(420, 0.07, "sine", 0.03); },
      pop: () => { tone(500, 0.1, "sine", 0.14, 0, 900); },
      clink: () => { tone(1500, 0.18, "triangle", 0.12); tone(2300, 0.12, "sine", 0.06, 0.02); },
      drop: () => { noise(0.18, 0.08, 400, 3000); tone(300, 0.12, "sine", 0.1, 0, 150); },
      sizzle: () => { noise(1.2, 0.07, 3000, 9000); noise(1.2, 0.05, 1500, 5000, 0.05); },
      chop: () => { for (let i = 0; i < 4; i++) { noise(0.07, 0.14, 600, 2500, i * 0.2); tone(180, 0.06, "square", 0.05, i * 0.2); } },
      level: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "triangle", 0.15, i * 0.11)); },
      sad: () => { tone(330, 0.25, "triangle", 0.12); tone(247, 0.4, "triangle", 0.12, 0.2); },
      rain: () => { noise(0.6, 0.03, 4000, 9000); }
    };
    return {
      tone,
      play(n) { if (on() && S[n]) try { S[n](); } catch (e) { } },
      sfx(ok) { this.play(ok === false ? "wrong" : "ok"); },
      on
    };
  })();  // Nhạc nền chill êm dịu: hợp âm 7 êm, giai điệu thưa, nhịp chậm
  const Mus = (() => {
    let id = 0, n = 0;
    const F = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // Cmaj7, Am7, Dm7, G7 (mỗi hợp âm 8 nốt móc đơn)
    const CH = [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [50, 57, 60, 65, 69], [43, 50, 53, 59, 62]];
    const MEL = [[0, 76, 3], [3, 79, 2], [6, 74, 4], [8, 72, 3], [11, 76, 2], [13, 79, 3], [16, 72, 4], [19, 69, 3], [22, 72, 3], [24, 74, 3], [27, 71, 2], [29, 67, 3]];
    const on = () => { try { return Q().mus !== 0 && Q().snd !== 0; } catch (e) { return false; } };
    // âm đàn điện mềm: sóng sin + chút họa âm bậc 2, vào nhanh vừa phải, không có họa âm cao gây chói
    function ep(m, d, v, dl) { const f = F(m); Snd.tone(f, d, "sine", v, dl || 0, 0, 0.03); Snd.tone(f * 2, d * 0.5, "sine", v * 0.2, dl || 0, 0, 0.03); }
    function step() {
      if (!on() || document.hidden) return;
      const k = n % 32, c = CH[Math.floor(k / 8)];
      if (k % 8 === 0) { ep(c[0] - 12, 3.2, 0.06); c.slice(1).forEach((m, i) => ep(m, 3.4, 0.022, i * 0.045)); }
      if (k % 8 === 4) ep(c[0] - 12, 1.6, 0.04);
      if (k % 8 === 6 && Math.random() < 0.6) ep(c[2 + Math.floor(Math.random() * 3)] + 12, 1.1, 0.016);
      
      MEL.forEach(([at, m, d]) => { if (at === k) ep(m, d * 0.5 + 0.6, 0.034); });
      n++;
    }
    return { start() { if (!id) id = setInterval(step, 420); }, stop() { clearInterval(id); id = 0; } };
  })();  const later = (fn, ms) => { const run = () => { if (G.paused) { timers.push(setTimeout(run, 250)); return; } fn(); }; const t = setTimeout(run, ms); timers.push(t); };
  const $ = (s) => host && host.querySelector(s);

  // ---------- Đặt bàn VIP qua điện thoại: yêu cầu và thưởng/phạt hiện trước, làm đúng mới được thưởng lớn ----------
  const qName = () => String(Q().name || D.name).slice(0, 24);
  function rvMake() {
    const d = dayObj(), act = vipActive(); if (!act.length || TEST) return null;
    const cs = D.custs.filter((c) => c.lvl <= lv()); if (!cs.length) return null;
    const base = pick(cs); let o = null;
    for (let k = 0; k < 8 && !o; k++) { const t = genOrder(Object.assign({}, base, { chal: "feast" }), false); if (t && !/不对/.test(t.text.z)) o = t; }
    if (!o) return null;
    const sum = o.items.reduce((s, it) => s + priceOf(food(it.id)) * it.qty, 0), reward = rnd1k(sum * mult() * 12 + finBase() * 1.6);
    return { n: d.n + 1, cid: base.id, cn: base.name, t: pick([660, 720, 780, 840, 900, 960, 1020]), room: pick(act), items: o.items, text: o.text, reward, pen: rnd1k(reward * 0.95), st: "call" };
  }
  function rvRing() {
    const r = rvMake(); if (!r) return;
    const q = Q(); q.call = r; G.rvOpen = 0; Snd.play("bell"); later(() => Snd.play("bell"), 650);
    if (staffN("letan") && q.rvAuto) { q.resv = Object.assign(r, { st: "set" }); q.call = null; (q.rvDay = q.rvDay || []).push({ cn: r.cn, t: r.t, reward: r.reward, pen: r.pen, n: r.n }); G.rvNote = `Lễ tân đã nhận đặt bàn VIP của ${r.cn}, ${fmtT(r.t)} ngày mai. Nhớ nhập đủ hàng!`; later(() => { G.rvNote = ""; rvPaint(); }, 9000); }
    else if (staffN("letan")) { G.rvNote = "Lễ tân báo: có khách gọi đặt bàn VIP, bấm vào để xem."; later(() => { G.rvNote = ""; rvPaint(); }, 9000); }
    Core.save(); rvPaint(); rescene();
  }
  function rvPanel() {
    const q = Q(), r = q.call || q.resv; if (!r) return "";
    const py = pyOn(), tmp = {}, isCall = !!q.call, rm = VIPR.find((x) => x[0] === r.room) || VIPR[0]; D.ing.forEach((i) => { tmp[i.id] = stockOf(i.id); });
    const rows = r.items.map((it) => { const tx = itemText(it), ok = canMake(it.id, it.qty, tmp); (D.rec[it.id] || []).forEach(([g, k]) => { tmp[g] -= k * it.qty; }); return `<li>${isCall ? "" : ok ? `<b class="ok">✓</b> ` : `<b class="bad">✗ thiếu hàng</b> `}<b>${esc(tx.z)}</b>${py ? ` <small>${esc(tx.p)}</small>` : ""}<br><small>${esc(tx.v)}</small></li>`; }).join("");
    return `<div class="qn-rvp"><b>${esc(r.cn)} gọi điện đặt bàn VIP</b><div>Phòng ${esc(rm[1])} ${rm[2]} · ${r.n > dayObj().n ? "ngày mai" : "hôm nay"} lúc ${fmtT(r.t)}</div><ul>${rows}</ul><div class="qn-rvr">Làm đúng: thưởng <b class="ok">+${fm(r.reward)}</b> kèm XP và quà là 2 loại nguyên liệu (mỗi loại 10 phần)</div><div class="qn-rvr">Làm hỏng, khách bỏ đi hoặc thiếu hàng: <b class="bad">phạt ${fm(r.pen)} và 3 đánh giá 1 sao</b></div><small>Khách chỉ cho sai tối đa 2 lần. Phải đủ nguyên liệu trong kho khi khách tới.${isCall ? "" : " Dấu ✓ là đã đủ hàng."}</small><div class="qn-rvb">${isCall ? `<button class="qn-chip on" data-q="rv" data-v="ok">Xác nhận đặt bàn</button><button class="qn-chip" data-q="rv" data-v="no">Từ chối</button>` : ""}<button class="qn-chip" data-q="rv" data-v="open">Đóng</button></div></div>`;
  }
  // Điện thoại đặt bàn VIP trên quầy thu ngân: có cuộc gọi thì sáng đỏ, rung và hiện dấu chấm than
  // Lễ tân nghe điện thoại: nhấc ống nghe lên tai, nói chuyện, bong bóng 喂
  function recepFx(nl) {
    if (!nl || !(G.rvNote || Q().call)) return "";
    const D9 = "9s";
    return `<g pointer-events="none"><line x1="66" y1="30" x2="66" y2="14" stroke="#e9bd94" stroke-width="2.6" stroke-linecap="round"><animate attributeName="x1" values="64;64;66;66" keyTimes="0;.1;.3;1" dur="${D9}" fill="freeze"/><animate attributeName="x2" values="17;17;70;70" keyTimes="0;.1;.3;1" dur="${D9}" fill="freeze"/><animate attributeName="y2" values="22;22;12;12" keyTimes="0;.1;.3;1" dur="${D9}" fill="freeze"/></line>`
      + `<g><animateTransform attributeName="transform" type="translate" values="17 22;17 22;70 12;70 12" keyTimes="0;.1;.3;1" dur="${D9}" fill="freeze"/><g><animateTransform attributeName="transform" type="rotate" values="0;0;-18;-18" keyTimes="0;.1;.3;1" dur="${D9}" fill="freeze"/><rect x="-1.8" y="-6" width="3.6" height="12" rx="1.8" fill="#1d1d22"/><rect x="-3" y="-7" width="6" height="3" rx="1.5" fill="#555"/><rect x="-3" y="4" width="6" height="3" rx="1.5" fill="#555"/></g></g>`
      + `<g><animate attributeName="opacity" values="0;0;1;1;.2;1;.2;1" keyTimes="0;.28;.32;.5;.6;.7;.8;1" dur="${D9}" fill="freeze"/><path d="M74 -2 h26 a6 6 0 0 1 6 6 v6 a6 6 0 0 1 -6 6 h-22 l-6 5 v-5 a6 6 0 0 1 -4 -6 v-6 a6 6 0 0 1 6 -6z" fill="#fff" stroke="#c9a063"/><text x="90" y="13" font-size="10" font-weight="700" text-anchor="middle" fill="#a8322b" style="font-family:var(--hanzi)">喂？</text></g></g>`;
  }
  function rvPhone() {
    const q = Q(), ring = !!q.call, ok = !!(q.resv && q.resv.st !== "run");
    return `<g data-q="rv" data-v="open" style="cursor:pointer"><rect x="-4" y="6" width="42" height="34" fill="#000" opacity="0"/>${ring ? `<circle cx="17" cy="21" r="17" fill="#ffd54a" opacity=".45" class="qn-phg"/>` : ""}<g class="${ring ? "qn-phr" : ""}"><rect x="5" y="20" width="24" height="9" rx="2.5" fill="#1d1d22" stroke="${ring ? "#ffd54a" : "#555"}" stroke-width="1"/><path d="M7 20 q10 -10 20 0" fill="none" stroke="${ring ? "#ffd54a" : "#777"}" stroke-width="3.2" stroke-linecap="round"/><circle cx="17" cy="24.5" r="2.4" fill="#555"/></g>${ring ? `<circle cx="30" cy="9" r="8" fill="#d8231c" stroke="#fff" stroke-width="1.5"/><text x="30" y="13.5" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">!</text>` : ok ? `<circle cx="30" cy="12" r="5.5" fill="#3a9a52" stroke="#fff" stroke-width="1.2"/><path d="M27.4 12 l2 2 l3.2 -4" stroke="#fff" stroke-width="1.5" fill="none"/>` : ""}</g>`;
  }  function rvPaint() {
    const w = $(".qn-rvw"); if (!w) return; const q = Q(), lt = staffN("letan"), r = q.call || (q.resv && q.resv.st !== "run" ? q.resv : null);
    let h = "";
    if (lt) {
      if (G.rvNote) h += `<div class="qn-rvn">${esc(G.rvNote)}</div>`;
      if (r) h += `<button class="qn-ring${q.call ? " on" : ""}" data-q="rv" data-v="open">📞 ${q.call ? "Có cuộc gọi đặt bàn VIP" : `Đặt bàn VIP ${r.n > dayObj().n ? "ngày mai " : ""}${fmtT(r.t)} · thưởng ${fm(r.reward)}`}</button>`;
    }
    if (G.rvOpen && r) h += rvPanel();
    w.innerHTML = h;
  }  function rvFail(r, why) {
    const q = Q(), d = dayObj(), c = D.custs.find((x) => x.id === r.cid) || D.custs[0], lost = TEST ? 0 : Math.min(r.pen, gold());
    if (lost) { addG(-lost); d.cost += lost; }
    if (!TEST) for (let i = 0; i < 3; i++) addReview(c, 1, "");
    q.resv = null; q.rvFail = (q.rvFail || 0) + 1; Core.save(); Snd.play("sad");
    return `<b class="bad">Hủy đặt bàn VIP (${why}). Phạt ${fm(lost)} và 3 đánh giá 1 sao.</b>`;
  }
  function rvStart() {
    const q = Q(), r = q.resv, act = vipActive(), tmp = {}; D.ing.forEach((i) => { tmp[i.id] = stockOf(i.id); });
    const miss = r.items.some((it) => { const ok = canMake(it.id, it.qty, tmp); (D.rec[it.id] || []).forEach(([g, k]) => { tmp[g] -= k * it.qty; }); return !ok; });
    const base = D.custs.find((c) => c.id === r.cid) || D.custs[0];
    if (!act.length || miss) { const m = rvFail(r, !act.length ? "phòng VIP không có phục vụ" : "thiếu nguyên liệu"); G.msg = m; render(); return; }
    const c = Object.assign({}, base, { chal: "resv", special: 1, tip: 1, rv: r });
    if (!startCustomer(c, { items: r.items, text: r.text, listen: false })) { rvFail(r, "không nấu được"); render(); return; }
    r.st = "run"; const ix = act.indexOf(r.room); if (ix >= 0) G.seat = ix; G.where = "vip"; G.space = G.arr ? "out" : "vip"; G.rvOpen = 0; Core.save(); rescene(); render();
  }
  // Hết nguyên liệu: khách vẫn ngồi vào bàn, phục vụ ra báo rồi khách đi về (không để ngồi chờ mãi)
  function soldOutVisit(c) {
    const o = genOrder(c, false); if (!o) return false;
    G.where = nowOutdoorOk() && Math.random() < 0.5 ? "out" : "in"; G.space = G.where; G.seat = pickSeat(); G.wt = Date.now(); G.arr = 0; G.sv = 0; G.vleg = 0; G.carry = 0; G.pay = 0;
    rescene();
    G.asked = 0; G.askRes = 0; G.ask = null; G.c = c; G.o = o; G.tray = []; G.tries = 0; G.hint = 0; G.cookMiss = 0; G.stage = "order"; G.jobs = []; G.ji = 0; G.cookBusy = 0; G.spoil = null; G.tkPick = 0; G.neg = null; G.disc = 0;
    G.mood = "normal"; G.msg = ""; G.busy = 1; G.t0 = Date.now(); G.show = 1; G.patMax = G.pat = 60000; Snd.play("bell");
    later(() => { if (G.c === c && G.busy && !G.pay) customerLeaves("Hết món rồi!", `Phục vụ đã ra báo với ${esc(c.name)}: quán hết nguyên liệu nên khách đi về. Hết ngày bạn mới nhập hàng được; nguyên liệu còn cất trong kho sau thì bạn tự lấy ra ở mục Sắp xếp.`, 3200); }, 5600);
    return true;
  }
  function startCustomer(c, o0) {
    G.selfOne = 0;
    const dm = G.mode === "day", okO = !!o0 && o0.items.every((it) => canMake(it.id, it.qty)); let o = okO ? o0 : genOrder(c, dm), negAlt = null;
if (dm && !TEST && o0 && !okO && o && lv() >= 3 && c.chal !== "resv" && c.chal !== "feast") { negAlt = o; o = o0; }
    if (!o) { if (dm) { dayObj().nolack++; if (!o0 && !TEST && host) return soldOutVisit(c); return false; } return false; }
    G.where = nowOutdoorOk() && Math.random() < 0.5 ? "out" : "in"; if (dm && vipA() > 0 && (c.chal === "vip" || c.chal === "feast" || c.chal === "resv" || c.tip > 1.3)) G.where = "vip"; G.space = G.where === "vip" && dm && host && !TEST && staffV("vipbao") > 0 ? (G.space || "in") : G.where; G.seat = pickSeat(); G.wt = Date.now(); G.arr = 0; G.sv = 0; G.vleg = 0;
    // khách VIP lái xe sang tới trước quán, nhân viên phòng VIP ra đón rồi dẫn vào phòng
    if (G.where === "vip" && dm && host && !TEST && staffV("vipbao") > 0) { const tk = c, ok = () => G.c === tk && G.arr, SP = ["out", "vip", "in", "out", "in", "vip"], RS = [[], [900, 2100], [1000, 1700, 2300], [1000, 2400, 3500], [1000, 1300, 2100], [1000, 1800, 2000]]; let at = 0; G.arr = Date.now(); G.arrLeg = 1; G.arrT = G.arr; G.busy = 1;       VIPT.forEach((d, li) => { const st0 = at; if (li > 0) later(() => { if (!ok()) return; G.arrLeg = li + 1; G.arrT = Date.now(); if (li === 1) G.vz = vipSeatRoom() || G.vz; rescene(); render(); }, st0); RS[li].forEach((ms) => later(() => { if (ok()) rescene(); }, st0 + ms)); at += d; });       later(() => { if (G.c === tk && G.arr) { G.arr = 0; G.arrLeg = 0; G.busy = 0; rescene(); render(); } else if (G.c !== tk) { G.arr = 0; G.arrLeg = 0; } }, at); } 
    rescene();
    G.asked = 0; G.askRes = 0; G.ask = null; G.c = c; G.o = o; G.tray = []; G.tries = 0; G.hint = 0; G.cookMiss = 0; G.stage = "order"; G.jobs = []; G.ji = 0; G.cookBusy = 0; G.spoil = null; G.tkPick = 0; G.chefPre = 0; G.chefPost = 0; G.neg = null; G.disc = 0; G.negSwap = 0; if (negAlt) { G.neg = { alt: negAlt, st: "ask", off: 0 }; G.stage = "neg"; }
    G.mood = c.hungry ? "hungry" : "normal"; G.msg = ""; G.busy = 0; G.t0 = Date.now(); G.show = o.listen ? 0 : 1; Snd.play("bell");
    if (dm && host && !TEST && staffV("phucvu") < 1) { G.space = "ctr"; G.reg = 1; }
    rescene();
    if (c.chal === "memo") { const tk = c; later(() => { if (G.c === tk && G.stage === "order" && !G.pay) { G.show = 0; renderPlay(); } }, 7000); }
    const items = o.items.length;
    let pm = (75 + 28 * items + (G.cookTime || 0)) * 1000 * (c.picky ? 0.75 : 1) * (G.mode === "day" ? wxNow().pat || 1 : 1) * Math.pow(1.25, Math.min(staffN("phucvu"), 4)) * (1 + 0.03 * Math.max(0, staffN("phucvu") - 4)) * (1 - Math.min(lv(), 60) * 0.004) * Math.max(0.25, Math.min(1.3, 1 - 0.4 * (priceRatio() - 1))) * ({ rush: 0.55, vip: 0.75, feast: 1.25, flash: 0.4, resv: 1.4 }[c.chal] || 1);
    G.patMax = G.pat = dm ? pm * (G.where === "vip" ? 1.25 * (vipPerk().pat || 1) : 1) : 0;
    if (o.listen) later(() => Core.speak(o.text.z), 700);
    return true;
  }
  // Hàng chờ: khách và món họ sẽ gọi được định sẵn để người chơi bấm vào xem trước
  function fillPk() {
    const d = dayObj(); G.pk = G.pk || [];
    if (G.mode !== "day" || d.ph !== "open") return;
    for (let g = 0; G.pk.length < Math.min(qLen(), 6) && g < 6; g++) { const c = pickCust(), o = genOrder(c, true); if (!o) break; G.pk.push({ c, o }); }
  }
  function peekHtml() {
    const p = G.peekD; if (!p) return "";
    const { c, o } = p, py = pyOn(), inf = custInfo(c);
    const sf = p.cur ? G.selfOne : (G.pk && G.pk[p.i] || {}).self, canSelf = G.mode === "day" && !staffGone() && staffN("daubep") > 0 && !Q().selfcook && (!p.cur || G.stage === "order" || G.stage === "chef");
    const pick = canSelf || (G.mode === "day" && !!p.cur && (G.stage === "order" || G.stage === "chef")), selfBtn = !canSelf && pick ? `<button class="qn-selfb" data-q="selfpick" data-v="0">Vào bếp nấu ngay</button>` : canSelf ? `<button class="qn-selfb${sf ? " on" : ""}" data-q="selfdo">${sf ? "Đã chọn tự làm (bấm để bỏ)" : "Bạn muốn tự làm"}</button>` : "";
    const its = o ? o.items.map((it) => { const f = food(it.id); const mods = Object.keys(it.mods || {}).map((g) => { const m = D.mods[g] && D.mods[g][it.mods[g]]; return m ? `${esc(m.z)}` : ""; }).filter(Boolean).join(" · "); return `<li><b>${esc(f.z)}</b>${py ? ` <small>${esc(f.p)}</small>` : ""} ×${it.qty}${mods ? ` <small>(${mods})</small>` : ""}</li>`; }).join("") : "";
    return `<div class="qn-peekbox"><button class="qn-px" data-q="peekx" aria-label="Đóng"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button><div class="qn-cif">${A.figure(c.id, "normal")}</div><div class="qn-pc"><b>${esc(c.name)} <span>${esc(c.zh)}</span></b><small>${p.cur ? "Đang gọi món" : "Đang xếp hàng, sắp tới lượt"} · ${esc(inf.traits)}</small>${o ? `<div class="qn-zh">${esc(o.text.z)}</div>${py ? `<div class="qn-py">${esc(o.text.p)}</div>` : ""}<div class="qn-vi">${esc(o.text.v)}</div><ul>${its}</ul>${G.mode === "day" ? `<div class="qn-rcps"><b>Công thức${pick ? "" : " (xem trước)"}</b>${o.items.map((it, n) => `<div class="qn-rcpick"${pick ? ` data-q="selfpick" data-v="${n}" title="Bấm để tự làm món này"` : ""}>${recipeStrip(Object.assign(buildJob(it), { i: 0 }))}</div>`).join("")}</div>` : ""}${selfBtn}` : "<small>Chưa rõ món.</small>"}</div></div>`;
  }
  // Công thức của đơn: ô đen khi chưa làm, lên màu khi đã bỏ vào
  // Hình bát, đĩa, cốc dùng trong công thức
  const vesIcon = (id) => `<svg viewBox="0 0 28 24" class="qn-jar">${id === "wan" ? `<path d="M3 6 h22 q-1 14 -11 14 q-10 0 -11 -14z" fill="#fff" stroke="#6a8aa8" stroke-width="1.4"/><rect x="7" y="10" width="14" height="2" fill="#4a7ab0"/><rect x="9" y="20" width="10" height="2" rx="1" fill="#6a8aa8"/>` : id === "pan" ? `<ellipse cx="14" cy="17" rx="12" ry="4" fill="#fff" stroke="#9aa4b0" stroke-width="1.4"/><ellipse cx="14" cy="15" rx="12" ry="4" fill="#fff" stroke="#9aa4b0" stroke-width="1.4"/><ellipse cx="14" cy="13" rx="8" ry="2.4" fill="#eef1f5" stroke="#9aa4b0" stroke-width="1"/>` : `<path d="M7 4 h12 l-1.5 16 h-9z" fill="#f4f6f8" stroke="#9aa4b0" stroke-width="1.4"/><path d="M19 8 q6 1 0 8" fill="none" stroke="#9aa4b0" stroke-width="1.4"/><rect x="8" y="9" width="10" height="2" fill="#7fb3d9"/>`}</svg>`;
  function recipeStrip(j, act) {
    const f = food(j.id), py = pyOn();
    const cell = (s, on, k) => {
      const vm = !!Q().vimode, lab = s.k === "ves" ? D.vessels[s.id][vm ? "v" : "z"] : s.k === "ing" ? ingOf(s.id)[vm ? "v" : "z"] : toolOf(s.id)[vm ? "v" : "z"];
      const pic = s.k === "ing" ? jar(ingOf(s.id)) : s.k === "ves" ? vesIcon(s.id) : `<svg viewBox="-34 -62 68 68" class="qn-jar"><g transform="translate(0 -146)">${toolSprite(s.id, 0, false)}</g></svg>`;
      const lc = s.k === "ing" && !on ? locOf(s.id) : "", at = lc === "Trong kho" && act ? ` data-q="fetch" data-v="${s.id}" title="Bấm để lấy ra khỏi kho"` : ""; return `<span class="qn-rpc${on ? " on" : ""}${act && needs(s.k, s.id) ? " cur" : ""}${lc ? " loc" : ""}"${at}>${pic}<small>${esc(lab)}</small>${lc ? `<em class="qn-loc">${lc}</em>` : ""}</span>`;
    };
    return `<div class="qn-rcp"><b>${esc(Q().vimode ? f.v : f.z)} ×${j.qty}</b><div>${j.steps.map((s, k) => cell(s, !!s.dn, k)).join('<i>+</i>')}</div></div>`;
  }
  function showPeek() { const w = $(".qn-peekw"); if (w) { w.innerHTML = G.chat && G.chat.open ? chatHtml() : peekHtml(); centerPeek(w); } }
  // Hộp đơn hàng luôn nằm giữa màn hình đang nhìn: đo lại vì khung cha có thể làm vị trí cố định bị lệch khi đã cuộn trang
  function centerPeek(w) { if (!w.innerHTML.trim()) return; w.style.top = "50%"; w.style.left = "50%"; const r = w.getBoundingClientRect(), dy = innerHeight / 2 - (r.top + r.height / 2), dx = innerWidth / 2 - (r.left + r.width / 2); if (Math.abs(dy) > 1) w.style.top = `calc(50% + ${Math.round(dy)}px)`; if (Math.abs(dx) > 1) w.style.left = `calc(50% + ${Math.round(dx)}px)`; }  // Bong bóng hỏi thoại: thỉnh thoảng khách hỏi một câu lấy từ tiến độ học của bạn; trả lời đúng được vàng, sai thì từ vào danh sách ôn tập
  const chatReward = () => Math.max(3000, Math.round(finBase() * 0.05 / 100) * 100);
  function chatTick() {
    const d = dayObj(), now = Date.now();
    if (G.mode !== "day" || d.ph !== "open" || TEST || lv() < FEAT.chat) return;
    if (G.chat) {
      const gone = G.chat.who === "cur" ? !G.c : !(G.pk && G.pk[G.chat.who]);
      if (gone || (!G.chat.open && !G.chat.res && now - G.chat.t0 > 25000)) { G.chat = null; G.chatNext = now + 15000 + Math.random() * 15000; showPeek(); rescene(); }
      return;
    }
    if (G.chatNext == null) G.chatNext = now + 8000;
    if (now < G.chatNext || G.stage === "ask" || G.busy) return;
    const a = makeAsk(); if (!a) { G.chatNext = now + 30000; return; }
    let who = null;
    if (G.c && G.space === G.where && Math.random() < 0.6) who = "cur";
    else if (G.pk && G.pk.length && (G.space === "out" || G.space === "in")) who = 0;
    else if (G.c && G.space === G.where) who = "cur";
    if (who == null) { G.chatNext = now + 5000; return; }
    G.chat = { a, who, t0: now }; Snd.play("pop"); rescene();
  }
  function chatBub(x) {
    const a = G.chat.a, tx = a.kd === "read" ? `“${a.w.z}”怎么读？` : a.kd === "mean" ? `“${a.w.z}”是什么？` : "缺哪个词？", t = [...tx].slice(0, 9).join(""), w = Math.min(140, [...t].length * 12 + 18), cx = x - 23;
    return `<g class="qn-chatb" data-q="chat"><rect x="${cx - w / 2}" y="118" width="${w}" height="26" rx="10" fill="#fffdf4" stroke="#c9a063" stroke-width="2"/><path d="M${cx - 6} 143 l6 10 l6 -10z" fill="#fffdf4" stroke="#c9a063" stroke-width="2"/><rect x="${cx - 7}" y="141" width="14" height="3" fill="#fffdf4"/><text x="${cx}" y="136" font-size="12" font-weight="700" text-anchor="middle" fill="#a8322b" style="font-family:var(--hanzi)">${esc(t)}</text></g>`;
  }
  function chatHtml() {
    const c = G.chat; if (!c || !c.open) return "";
    if (c.res) return `<div class="qn-peekbox"><div class="qn-pc">${c.res}</div></div>`;
    const a = c.a, py = pyOn();
    return `<div class="qn-peekbox qn-chatp"><button class="qn-px" data-q="chatskip" aria-label="Bỏ qua"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button><div class="qn-pc"><b>Khách hỏi bạn</b><div class="qn-zh">${esc(a.z)}</div>${py ? `<div class="qn-py">${esc(a.p)}</div>` : ""}${G.hint ? `<div class="qn-vi">${esc(a.v)}</div>` : ""}<div class="qn-ao">${a.opts.map((o, i) => `<button data-q="chatans" data-v="${i}">${esc(o)}</button>`).join("")}</div><small>Đúng: +${fm(chatReward())}. Sai: từ này vào danh sách ôn tập. Không muốn trả lời thì bấm ×.</small></div></div>`;
  }  function pickCust() { const l = lv(), pool = D.custs.filter((c) => c.lvl <= l && c.id !== G.last); const w = pool.length ? pool.concat(pool.filter((c) => c.chal && Math.random() < 0.5)) : null; let c = pick(w || D.custs.filter((c) => c.lvl <= l)); G.last = c.id; if (!TEST && G.mode === "day" && l >= 10 && !c.chal && Math.random() < 0.12) c = Object.assign({}, c, { chal: pick(["twist", "memo", "strict", "flash"]), special: 1 }); return c; }
  function practiceNext() { if (startCustomer(pickCust())) render(); }

  // ---------- Chấm đơn ----------
  function evaluate() {
    const errs = [], want = G.o.items, got = G.tray;
    got.forEach((t) => { if (!want.some((w) => w.id === t.id)) errs.push({ k: "extra", z: food(t.id).z }); });
    want.forEach((w) => {
      const t = got.find((x) => x.id === w.id), f = food(w.id);
      if (!t) { errs.push({ k: "missing", z: f.z }); return; }
      if (t.qty !== w.qty) errs.push({ k: "qty", z: f.z });
      Object.keys(w.mods).forEach((g) => { if ((t.mods || {})[g] !== w.mods[g]) errs.push({ k: g, z: f.z }); });
    });
    return errs;
  }
  const errText = (e) => e.k === "extra" ? `Khách không gọi món ${e.z}.` : e.k === "missing" ? "Còn thiếu một món khách đã gọi." : e.k === "qty" ? `Sai số lượng ở món ${e.z}.` : `Sai ${D.modNames[e.k].toLowerCase()} ở món ${e.z}.`;
  const wordsOf = (errs, items) => { const zs = new Set(); errs.forEach((e) => { if (e.k === "extra" || e.k === "missing" || e.k === "qty") zs.add(e.z); else { const w = items.find((i) => food(i.id).z === e.z); const o = w && D.mods[e.k][w.mods[e.k]]; if (o) zs.add((o.tz || o.z).replace(/不/g, "").replace(/一点|少|多/g, "").slice(0, 1) === "糖" ? "糖" : (o.tz || o.z)[0]); } }); return [...zs]; };
  const starsOf = (tries, hint, cm) => Math.max(1, (tries === 1 && !hint ? 3 : tries === 1 || (tries === 2 && !hint) ? 2 : 1) - (cm >= 3 ? 1 : 0));
  const noteHard = (zs) => { const d = dayObj(); zs.forEach((z) => { if (G.mode === "day" && !d.hard.includes(z) && d.hard.length < 12) d.hard.push(z); }); };

  function serveOrder() {
    if (G.busy || !G.tray.length || G.stage !== "order") return;
    const errs = evaluate(), q = Q();
    G.tries++;
    if (!errs.length) {
      if (G.mode === "day") { postTicket(); return; }
      finishCustomer(); return;
    }
    Snd.play("wrong"); G.combo = 0; q.stats.miss++;
    const ws = wordsOf(errs, G.o.items); weak(ws, false); noteHard(ws);
    const max = G.c.chal === "resv" ? 2 : G.c.picky || G.c.chal === "strict" ? 1 : 3;
    if (G.tries >= max) { customerLeaves("Khách bỏ đi.", `Họ gọi: ${esc(G.o.text.z)}<br><small>${esc(G.o.text.v)}</small>`, 3800); return; }
    G.mood = "angry"; G.msg = `<b class="bad">Chưa đúng, thử lại (${G.tries}/${max}).</b><br>${errs.map((e) => esc(errText(e))).join("<br>")}`;
    Core.save(); renderPlay();
    later(() => { if (!G.busy) { G.mood = G.c.hungry ? "hungry" : "normal"; paintCust(); } }, 1400);
  }

  // ---------- Nấu ----------
  const vesFor = (f) => (f.m === "wan" ? "wan" : f.m === "bei" ? "bei" : "pan");
  function buildJob(it) {
    const f = food(it.id), steps = [{ k: "ves", id: vesFor(f) }], rec = (D.rec[f.id] || []).map((r) => r[0]).filter((i) => i !== "bei");
    rec.forEach((i) => steps.push({ k: "ing", id: i }));
    const mo = it.mods || {};
    if (mo.spice === "yes" && !rec.includes("lajiao")) steps.push({ k: "ing", id: "lajiao", mod: 1 });
    if (mo.temp === "ice") steps.push({ k: "ing", id: D.ice.id, mod: 1 });
    if (mo.sweet === "more" && !rec.includes("tang")) steps.push({ k: "ing", id: "tang", mod: 1 });
    const c = D.cook[f.id]; if (c) steps.push({ k: "tool", id: c[0], vz: c[1], vp: c[2], vv: c[3] });
    let skip = Math.min(staffGone() ? 0 : staffN("phubep"), 8);
    steps.forEach((s) => { if (skip > 0 && s.k === "ing" && !s.mod) { s.auto = 1; s.dn = 1; skip--; } });
    let i = 0; while (steps[i] && steps[i].dn) i++;
    return { id: f.id, qty: it.qty, steps, i, done: [] };
  }
  // Có đầu bếp thì món thường tự nấu xong; khách quý và tiệc lớn vẫn do chủ quán nấu. Bật "Tự nấu" để luyện từ.
  const chefAuto = () => G.mode === "day" && !staffGone() && staffN("daubep") > 0 && !Q().selfcook && !G.selfOne;
  function startCook() {
    if (chefAuto()) { G.jobs = []; G.ji = 0; G.cookMiss = 0; chefStart(); return; }
    G.stage = "cook"; G.vopen = 0; G.cabOpen = null; G.flOpen = null; if (G.peekD && G.peekD.cur) { G.peekD = null; showPeek(); } G.jobs = G.tray.map((t) => buildJob(t)); G.ji = -1; G.msg = ""; G.mood = "normal";
    if (G.hidep) { G.hidep = 0; const qe = document.getElementById("qn"); if (qe) qe.classList.remove("qhide"); const tb = $(".qn-tabw"); if (tb) tb.innerHTML = tabsHtml(); }
    G.space = "kit"; rescene(); render();
  }
  // Đầu bếp nấu thay: món ra sau một lúc, chủ quán bấm Phụ bếp để ra nhanh hơn
  // Mỗi đầu bếp nấu một đơn: khách đã gọi món thì ngồi chờ, bạn sang nhận đơn của khách kế tiếp ngay
  const canBg = () => G.mode === "day" && !TEST && host && G.c && !G.spoil && !staffGone() && (G.bg || []).length < 6;
  function bgStart() {
    const chefs = Math.max(1, staffN("daubep")), dishes = G.tray.reduce((a, t) => a + Math.min(t.qty, 3), 0), hp = staffV("phubep") > 0;
    G.bg = G.bg || []; G.chefFree = (G.chefFree || []).slice(0, chefs); while (G.chefFree.length < chefs) G.chefFree.push(0);
    let ci = 0; G.chefFree.forEach((v, i) => { if (v < G.chefFree[ci]) ci = i; });
    const dur = Math.round(Math.min(11000, Math.max(3500, 2400 + 800 * dishes)) * (hp ? 0.85 : 1) + 1500), wait = G.chefFree[ci];
    G.chefFree[ci] = wait + dur;
    G.bg.push({ c: G.c, o: G.o, tries: G.tries, hint: G.hint, cookMiss: G.cookMiss, t0: G.t0, where: G.where, seat: G.seat, room: G.where === "vip" ? vipSeatRoom() : null, askRes: G.askRes || 0, disc: G.disc || 0, negSwap: G.negSwap, rem: wait + dur, chef: ci });
    G.c = null; G.o = null; G.tray = []; G.stage = "order"; G.busy = 0; G.msg = ""; G.jobs = []; G.ji = 0; G.hint = 0; G.tries = 0; G.negSwap = 0; G.asked = 0; G.askRes = 0; G.disc = 0; G.mood = "normal";
    Snd.play("ok"); rescene(); render();
  }
  function settleBg(j) {
    const ks = ["c", "o", "tries", "hint", "cookMiss", "t0", "where", "askRes", "disc", "negSwap", "asked", "msg", "busy", "mood", "payG"], sv = {}; ks.forEach((k) => { sv[k] = G[k]; });
    Object.assign(G, { c: j.c, o: j.o, tries: j.tries, hint: j.hint, cookMiss: j.cookMiss, t0: j.t0, where: j.where, askRes: j.askRes, disc: j.disc, negSwap: j.negSwap, asked: 1, quiet: 1 });
    try { finishCustomer(); } finally { G.quiet = 0; ks.forEach((k) => { G[k] = sv[k]; }); }
  }
  // Nấu xong: món nằm trên bàn phục vụ; khi chủ quán rảnh thì phục vụ vào bếp bưng ra, khách ăn rồi tính tiền như bình thường
  const HO = 3600, HV = 6600, PIN0 = 2500, PIND = 2600;
  function bgTick(dt) {
    if ((G.hv || []).length) { G.hv.forEach((h) => { h.e += dt; }); const n0 = G.hv.length; G.hv = G.hv.filter((h) => h.e < HV); if (G.hv.length !== n0) rescene(); }
    if (!(G.bg || []).length) return;
    G.chefFree = (G.chefFree || []).map((x) => Math.max(0, x - dt));
    let ch = false; G.bg.forEach((j) => { if (j.ready) return; if (j.hoR == null) { if ((j.rem -= dt) <= 0) { j.hoR = 1; ch = true; } } else if ((j.hoR -= dt) <= 0) { j.ready = 1; ch = true; } });
    if (ch) { Snd.play("bell"); rescene(); }
    const rd = G.bg.find((j) => j.ready);
    if (rd && !G.c && !G.busy && !G.pay) {
      G.bg = G.bg.filter((x) => x !== rd);
      Object.assign(G, { c: rd.c, o: rd.o, tries: rd.tries, hint: rd.hint, cookMiss: rd.cookMiss, t0: rd.t0, where: rd.where, seat: rd.seat, askRes: rd.askRes, disc: rd.disc, negSwap: rd.negSwap, asked: 0, tray: [], stage: "order", mood: "normal", spoil: null, msg: "" });
      render(); handOver();
    }
  }
    const pickSeat = () => { if (G.where === "vip") { const a = vipActive(), used = new Set((G.bg || []).filter((j) => j.where === "vip").map((j) => j.room)), fr = []; a.forEach((id, i) => { if (!used.has(id)) fr.push(i); }); return fr.length ? fr[Math.floor(Math.random() * fr.length)] : Math.floor(Math.random() * 10); } const w = G.where, n = w === "in" ? nIn() : w === "out" ? nOut() : 10, used = new Set((G.bg || []).filter((j) => j.where === w).map((j) => j.seat % n)), fr = []; for (let i = 0; i < n; i++) if (!used.has(i)) fr.push(i); return fr.length ? fr[Math.floor(Math.random() * fr.length)] : Math.floor(Math.random() * n); };
  function chefStart() { if (canBg()) { bgStart(); return; }
    const dishes = G.tray.reduce((a, t) => a + Math.min(t.qty, 3), 0), chefs = staffN("daubep"), dur = Math.min(11000, Math.max(3500, (2400 + 800 * dishes) / (1 + 0.3 * (chefs - 1))));
    G.stage = "chef"; G.chefT0 = Date.now(); const hp = staffV("phubep") > 0; G.chefPre = hp ? 2600 : 900; G.chefPost = 1500; G.chefCarry = hp && qLen() < 3 ? "h" : "c"; G.chefEnd = G.chefT0 + dur + G.chefPre + G.chefPost; G.tkPick = G.chefT0 + (hp ? 1100 : 300); G.chefHit = 0; G.msg = ""; G.mood = "normal"; G.space = "kit"; Snd.play("sizzle"); rescene(); render();
    chefTimer();
  }
  function chefTimer() { clearTimeout(G.chefTm); const run = () => { if (G.paused) { G.chefEnd += 250; G.chefTm = setTimeout(run, 250); timers.push(G.chefTm); return; } chefDone(); }; G.chefTm = setTimeout(run, Math.max(0, G.chefEnd - Date.now())); timers.push(G.chefTm); }
  // Phiếu đơn: người chơi (hoặc phục vụ) ghi đơn xong thì phiếu gắn lên bảng 订单板 trong bếp; đầu bếp thuê sẵn thì tự lấy phiếu nấu như trước
  function postTicket() {
    if (chefAuto()) { startCook(); return; }
    G.reg = 0; G.stage = "tkt"; G.msg = ""; G.mood = "normal"; Snd.play("pop"); rescene(); render();
  }
  // Nấu xong: món lên bàn đóng gói, bấm đóng gói thì đơn tự giao đi (tính tiền, XP như cũ)
  function startPack() {
    G.stage = "pack"; G.packing = 0; G.msg = ""; G.space = "kit"; Snd.play("bell"); rescene(); render();
  }
  function doPack() {
    if (G.stage !== "pack" || G.packing || !G.c) return;
    G.packing = Date.now(); Snd.play("clink"); rescene(); renderPlay();
    later(() => { G.packing = 0; if (G.stage !== "pack" || !G.c) return; G.stage = "order"; handOver(); }, 1200);
  }
  // Giao đơn: không còn phục vụ bưng món, tính tiền ngay
  function handOver() { finishCustomer(); }
  function chefDone() {
    if (G.stage !== "chef" || !G.c || !host || G.spoil) return;
    const chefs = staffN("daubep"), p = Math.max(0.03, 0.09 - 0.015 * (chefs - 1) - lv() * 0.001);
    if (!TEST && Math.random() < p) { G.spoil = { src: "chef" }; Snd.play("wrong"); rescene(); render(); return; }
    G.stage = "order"; Snd.play("ok"); handOver(); }
  function chefAssist() {
    if (G.stage !== "chef" || G.busy || G.spoil) return;
    G.chefHit++; G.chefEnd = Math.max(Date.now() + 500, G.chefEnd - 1100); Snd.play("chop"); chefTimer();
    const b = $(".qn-chefbar i"); if (b) b.style.width = Math.min(100, (Date.now() - G.chefT0) / Math.max(1, G.chefEnd - G.chefT0) * 100) + "%";
    const n = $(".qn-chefn"); if (n) n.textContent = G.chefHit;
  }
  function chefPanel() {
    const c = staffN("daubep");
    if (G.spoil) return `<div class="qn-chefp"><div class="qn-step"><b class="bad">Đầu bếp nấu nhầm, món hỏng rồi!</b></div><small>Bấm vào thùng rác trong bếp (góc phải, dưới sàn) để đổ bỏ. Đầu bếp sẽ nấu lại, nguyên liệu bị mất tính vào báo cáo cuối ngày.</small></div>`;
    return `<div class="qn-chefp"><div class="qn-step"><b>Đầu bếp đang nấu</b> <small>${c} đầu bếp · đã phụ ${"<span class=qn-chefn>" + (G.chefHit || 0) + "</span>"} lần</small></div><div class="qn-chefbar"><i style="width:0"></i></div><button class="qn-assist" data-q="assist">Phụ bếp: bấm liên tục cho món ra nhanh</button><small>Phiếu đơn đã được dán lên bảng trong bếp, đầu bếp đọc phiếu rồi nấu. Mỗi lần bấm rút ngắn thời gian chờ.</small></div>`;
  }  const curJob = () => G.jobs[G.ji], curStep = () => { const j = curJob(); return j && j.steps.find((s) => !s.dn); };
  function stepText(s) {
    if (s.k === "ves") { const v = D.vessels[s.id]; return { z: "取" + v.z, p: "qǔ " + v.p, v: "Lấy " + v.v }; }
    if (s.k === "ing") { const g = ingOf(s.id); return { z: "加" + g.z, p: "jiā " + g.p, v: "Thêm " + g.v }; }
    const t = toolOf(s.id); return { z: s.vz + " (" + t.z + ")", p: s.vp + " (" + t.p + ")", v: "Dùng " + t.v + " để " + s.vv };
  }
  // Tự nấu: nguyên liệu và dụng cụ đựng bấm theo thứ tự tùy ý; món chiên xào hấp chỉ làm sau khi đủ nguyên liệu và phải chờ chín
  const jobDone = (j) => j.steps.every((s) => s.dn);
  const readyTool = (j) => j.steps.every((s) => s.k === "tool" || s.dn);
  const needs = (kind, id) => { const j = G.stage === "cook" && G.jobs ? curJob() : null; return !!j && j.steps.some((s) => !s.dn && s.k === kind && s.id === id); };
  const hintOn = () => lv() < 10 || G.cookMiss > 0 || G.hint || !!Q().vimode;
  const cookWait = (s) => s.id === "ban" ? 1500 : s.id === "zheng" || s.id === "zhenglong" ? 5500 : 4000;
  function cookTap(kind, id) {
    if (G.busy || G.cookBusy || G.stage !== "cook") return;
    const j = curJob(); if (!j) return;
    if (G.spoil) { G.shake = "trash"; Snd.play("wrong"); G.msg = `<b class="bad">Món đã hỏng!</b> Bấm vào thùng rác trong bếp để đổ bỏ rồi nấu lại.`; renderPlay(); rescene(); later(() => { G.shake = ""; rescene(); }, 900); return; }
    const s = j.steps.find((x) => !x.dn && x.k === kind && x.id === id);
    if (s && ((kind === "tool" && toolStored(id)) || (kind === "ing" && (Q().pl || {})[id] === "store"))) {
G.shake = kind + id; Snd.play("wrong"); G.msg = `<b class="bad">Đang nằm trong kho, chưa dùng được.</b> Bấm Sắp xếp rồi lấy ra, hoặc bấm vào nhãn Trong kho ở công thức.`; renderPlay();
later(() => { G.shake = ""; const m = $(".qn-msg"); if (m && G.stage === "cook") m.innerHTML = ""; }, 1100); return;
}
if (s && s.k === "tool" && !readyTool(j)) {
      G.shake = kind + id; Snd.play("wrong"); G.msg = `<b class="bad">Chưa đủ nguyên liệu!</b> Hãy bỏ đủ nguyên liệu vào trước khi nấu.`; renderPlay();
      later(() => { G.shake = ""; const m = $(".qn-msg"); if (m && G.stage === "cook") m.innerHTML = ""; }, 1100); return;
    }
    if (kind === "ves" && G.vopen) { G.vopen = 0; rescene(); }
    if (kind === "ing" && s && (G.cabOpen != null || G.flOpen)) { G.cabOpen = null; G.flOpen = null; rescene(); }
    if (s) {
      if (s.k === "tool") { Snd.play(s.id === "ban" ? "chop" : "sizzle"); G.cookBusy = 1; G.cookEnd = Date.now() + cookWait(s); renderPlay(); later(() => { G.cookBusy = 0; fin(j, s); }, cookWait(s)); return; }
      Snd.play(s.k === "ves" ? "clink" : "drop"); fin(j, s); return;
    }
    if (j.steps.some((x) => x.dn && x.k === kind && x.id === id)) { Snd.play("tick"); return; }
    G.cookMiss++; G.shake = kind + id; Snd.play("wrong");
    const w = kind === "ing" ? ingOf(id).z : kind === "ves" ? D.vessels[id].z : toolOf(id).z; weak([w], false); noteHard([w]);
    G.spoil = { src: "self", id: j.id, qty: j.qty, why: w, ji: G.ji };
    G.msg = `<b class="bad">Hỏng rồi!</b> ${esc(w)} không có trong công thức, món bị hỏng. Bấm vào thùng rác trong bếp để đổ bỏ rồi nấu lại.`; renderPlay(); rescene();
    later(() => { G.shake = ""; }, 900);
  }
  // Món hỏng (bấm nhầm hoặc đầu bếp nấu nhầm): phải đổ vào thùng rác, mất nguyên liệu, cuối ngày tổng kết
  function trashDish() {
    const sp = G.spoil; if (!sp) return;
    const d = dayObj(), items = sp.src === "chef" ? G.tray.map((t) => ({ id: t.id, qty: t.qty })) : [{ id: sp.id, qty: sp.qty }];
    let loss = 0; const names = [];
    items.forEach((it) => { const f = food(it.id); if (f) names.push(f.z); (D.rec[it.id] || []).forEach(([g, k]) => { const ing = ingOf(g); if (!ing) return; loss += Math.round(k * it.qty * ing.cost / ing.pack); if (!TEST) consume(g, k * it.qty); d.used[g] = (d.used[g] || 0) + k * it.qty; }); });
    if (!TEST) { d.wn = (d.wn || 0) + 1; d.wc = (d.wc || 0) + loss; d[sp.src === "chef" ? "wchef" : "wself"] = (d[sp.src === "chef" ? "wchef" : "wself"] || 0) + 1; d.wl = (d.wl || []).concat(names).slice(-20); }
    G.spoil = null; Snd.play("drop");
    if (G.stage === "cook") {
      const j = G.jobs[sp.ji] || curJob(); if (j) { j.steps.forEach((s) => { s.dn = s.auto ? 1 : 0; }); j.done = j.steps.filter((s) => s.dn); j.i = j.steps.findIndex((x) => !x.dn); if (j.i < 0) j.i = j.steps.length; }
      G.ji = Math.max(0, G.jobs.indexOf(j)); G.msg = `<b>Đã đổ bỏ.</b> ${TEST ? "" : `Mất ${fm(loss)} nguyên liệu. `}Nấu lại từ đầu nhé.`; renderPlay(); rescene();
    } else { G.msg = ""; chefStart(); }
  }
  function fin(j, s) {
    s.dn = 1; G.lastFx = { k: s.k, id: s.id, t: Date.now() }; j.done.push(s); j.i = j.steps.findIndex((x) => !x.dn); if (j.i < 0) j.i = j.steps.length;
    if (jobDone(j)) {
      const nx = G.jobs.findIndex((x) => !jobDone(x));
      if (nx < 0) { G.ji = -1; startPack(); return; }
      G.ji = -1;
    }
    G.msg = ""; renderPlay(); rescene();
  }
  // ---------- Kết thúc một khách ----------
  // ---------- Khách hỏi bằng tiếng Trung lúc giao món: câu hỏi lấy từ dữ liệu người học ----------
  function askPool() {
    let ws = [];
    try {
      const hk = Q().hsk || 0;
      if (hk) { const lw = (x) => x && x.z && x.p && x.sv; let a = (Core.mistakeWords(20) || []).concat(Core.dueWords(20) || []).filter((w) => lw(w) && (w.lvl || 1) <= hk); const L = Core.level(hk).filter(lw); a = a.concat(L.sort(() => Math.random() - 0.5).slice(0, 40)); if (a.length >= 3) return a; }
      ws = ws.concat(Core.mistakeWords(10) || []);
      ws = ws.concat(Core.dueWords(10) || []);
      if (ws.length < 6) { let L = 1; for (let l = 1; l <= 7; l++) if (Core.level(l).some((w) => Core.S.mem[w.k])) L = l; ws = ws.concat(Core.level(L).filter((w) => Core.S.mem[w.k]).slice(0, 40)); }
      if (ws.length < 4) ws = ws.concat(Core.level(1).slice(0, 40));
    } catch (e) { ws = []; }
    return ws.filter((w) => w && w.z && w.p && w.sv);
  }
  function makeAsk() {
    const ws = askPool(); if (ws.length < 3) return null;
    const w = rnd(ws), L = Core.level(w.lvl || 1).filter((x) => x.sv && x.z !== w.z && x.sv !== w.sv), others = (L.length >= 2 ? L : ws.filter((x) => x.z !== w.z && x.sv !== w.sv));
    if (others.length < 2) return null;
    const d2 = []; while (d2.length < 2) { const o = rnd(others); if (!d2.includes(o)) d2.push(o); }
    const kinds = ["mean", "read"]; if (w.e && w.e.includes(w.z)) kinds.push("fill"); const kd = rnd(kinds);
    let z, p, v, opts, ans;
    if (kd === "mean") { z = `老板，“${w.z}”是什么意思？`; p = `Lǎobǎn, “${w.z}” shì shénme yìsi?`; v = `Ông chủ ơi, “${w.z}” nghĩa là gì?`; opts = [w.sv, d2[0].sv, d2[1].sv]; }
    else if (kd === "read") { z = `老板，“${w.z}”怎么读？`; p = `Lǎobǎn, “${w.z}” zěnme dú?`; v = `Ông chủ ơi, “${w.z}” đọc thế nào?`; opts = [w.p, d2[0].p, d2[1].p]; }
    else { z = `老板，这句话缺哪个词？“${w.e.replace(w.z, "＿＿")}”`; p = `Lǎobǎn, zhè jù huà quē nǎ ge cí? “${(w.ep || "")}”`; v = `Câu này thiếu từ nào? ${w.ev || ""}`; opts = [w.z, d2[0].z, d2[1].z]; }
    const order = [0, 1, 2].sort(() => Math.random() - 0.5); ans = order.indexOf(0);
    return { w, kd, z, p, v, opts: order.map((i) => opts[i]), ans, show: kd === "read" ? "p" : kd === "mean" ? "v" : "z" };
  }
  function startAsk() {
    const a = makeAsk(); if (!a) return false;
    G.ask = a; G.stage = "ask"; G.msg = ""; if (innerWidth <= 700) G.space = "ctr"; G.pat = Math.max(G.pat, G.patMax * 0.6); Snd.play("pop"); renderPlay(); return true;
  }
  function askPanel() {
    const a = G.ask, py = pyOn(); if (!a) return "";
    return `<div class="qn-ask"><div class="qn-step"><b>顾客提问 · Khách hỏi</b></div><div class="qn-zh">${esc(a.z)}</div>${py ? `<div class="qn-py">${esc(a.p)}</div>` : ""}${G.hint ? `<div class="qn-vi">${esc(a.v)}</div>` : ""}<div class="qn-ao">${a.opts.map((o, i) => `<button data-q="ask" data-v="${i}" ${G.busy ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div><small>Trả lời đúng: khách vui, tiền +50%, +3 XP. Trả lời sai: khách mất hứng, tiền -40%, có thể bị chê. Từ này được ghi vào danh sách ôn tập.</small></div>`;
  }
  function askAnswer(i) {
    const a = G.ask; if (!a || G.busy) return; const ok = i === a.ans; G.busy = 1;
    weak([a.w.z], ok); if (!ok) weak([a.w.z], false);
    G.askRes = ok ? 1 : -1; Snd.play(ok ? "ok" : "wrong");
    G.msg = ok ? `<b class="ok">Đúng rồi!</b> ${esc(a.w.z)} · ${esc(a.w.p)} · ${esc(a.w.sv)}` : `<b class="bad">Chưa đúng.</b> Đáp án: ${esc(a.opts[a.ans])} (${esc(a.w.z)} · ${esc(a.w.p)} · ${esc(a.w.sv)})`;
    document.querySelectorAll(".qn-ao button").forEach((b, k) => b.classList.add(k === a.ans ? "right" : k === i ? "wrongc" : "x"));
    const m = $(".qn-ask"); if (m) m.insertAdjacentHTML("beforeend", `<div class="qn-msg">${G.msg}</div>`);
    later(() => { G.asked = 1; G.busy = 0; G.stage = "order"; G.ask = null; finishCustomer(); }, 1900);
  }  function finishCustomer() {
    if (G.mode === "day" && !TEST && !G.asked && lv() >= 3 && Math.random() < 0.16 && startAsk()) return;
    const q = Q(), d = dayObj(), dm = G.mode === "day";
    G.busy = 1; G.mood = "happy";
    const items = G.o.items, base = items.reduce((s, it) => s + priceOf(food(it.id)) * it.qty, 0), sec = (Date.now() - G.t0) / 1000;
    const st = starsOf(G.tries, G.hint, G.cookMiss);
    G.combo++;
    if (!dm) { q.stats.perfect += G.tries === 1 && !G.hint ? 1 : 0; Core.save(); G.msg = `<b class="ok">Khách hài lòng!</b> (luyện nhanh: không tính tiền, XP) · ${"★".repeat(st)}${"☆".repeat(3 - st)}`; weak(items.map((i) => food(i.id).z), true); renderPlay(); later(practiceNext, 1500); return; }
    const fast = sec < 25 + 20 * items.length ? 1.2 : 1, tryM = [1, 1, 0.7, 0.5][Math.min(G.tries, 3)], hintM = G.hint ? 0.5 : 1, cb = 1 + Math.min(G.combo, 10) * 0.02, tip = (G.c.tip || 1) * ({ rush: 1.5, feast: 1.4, blind: 1.3, fickle: 1.3, silent: 1.3, vip: 1.4, twist: 1.8, memo: 1.7, strict: 3, flash: 2.2, resv: 1 }[G.c.chal] || 1);
    const wx = wxNow(), ev = evNow(), ice = items.some((it) => (it.mods || {}).temp === "ice"), soup = items.some((it) => food(it.id).m === "wan");
    const wxM = (wx.id === "nong" && ice ? 1.2 : 1) * ((wx.id === "lanh" || wx.id === "tuyet" || wx.id === "tuyetlon") && soup ? 1.2 : 1) * (wx.tip || 1) * (wx.lamp && lantern() ? wx.lamp : 1) * (ev ? ev.tip : 1) * fxMul(d.n, "tip");
    let gold = Math.round(base * mult() * (G.where === "vip" ? (1 + 0.3 * vipA()) * vipDecM() * (vipPerk().gold || 1) : 1) * fast * tryM * hintM * cb * tip * wxM * (G.askRes > 0 ? 1.5 : G.askRes < 0 ? 0.6 : 1) * (1 - (G.disc || 0)));
if (G.negSwap && !TEST && Math.random() < 0.6 - (G.disc || 0) * 1.5) addReview(G.c, G.disc >= 0.2 ? 3 : 2, "");
    if (G.askRes < 0 && !TEST && Math.random() < 0.4) addReview(G.c, 2, "");
    if (TEST) gold = 0;
    let rvMsg = ""; if (G.c.chal === "resv" && G.c.rv && !TEST) { const r = G.c.rv; gold += r.reward; G.rvBonusXp = 40 + Math.min(lv(), 100); const gifts = ownedIngs().filter((g) => g.id !== "bei").sort(() => Math.random() - 0.5).slice(0, 2); gifts.forEach((g) => { (q.stock[g.id] = q.stock[g.id] || []).push({ n: 10, d: d.n }); }); rvMsg = `<b class="ok">Đặt bàn VIP hoàn thành! Thưởng +${fm(r.reward)}, +${G.rvBonusXp} XP${gifts.length ? `, quà tặng: ${gifts.map((g) => `10 ${g.z}`).join(" và ")}` : ""}.</b> `; addReview(G.c, 5, ""); q.resv = null; q.rvOk = (q.rvOk || 0) + 1; }
    // tình huống bất ngờ ngay lúc tính tiền
    let surprise = rvMsg;
    if (!TEST && lv() >= 5 && !G.c.chal) {
      const r = Math.random(), guard = (staffN("thungan") ? 0.3 : 1) * (staffN("quanly") ? 0.6 : 1);
      if (r < 0.05 * guard) { surprise = `<b class="bad">Khách ăn xong rồi bỏ chạy, không trả tiền!</b> `; gold = 0; }
      else if (r < 0.05 * guard + 0.04) { surprise = `<b class="bad">Khách chê món nguội, bạn giảm nửa tiền cho êm chuyện.</b> `; gold = Math.round(gold / 2); }
      else if (r < 0.05 * guard + 0.07) { surprise = `<b class="ok">Khách hào phóng, boa gấp ba!</b> `; gold *= 3; }
    }
    if (G.where === "vip" && vipPerk().lucky && Math.random() < vipPerk().lucky) { surprise += `<b class="ok">Khách quý tặng thêm, tiền gấp đôi!</b> `; gold *= 2; }
    const nItems = items.reduce((s, it) => s + it.qty, 0);
    let xp = TEST ? 0 : (G.askRes > 0 ? 3 : 0) + Math.round((2 + Math.min(nItems, 8) * 1.2 + st * 1.5) * (G.c.picky ? 1.3 : 1) * (ev ? ev.xp : 1)) + (G.where === "vip" ? vipPerk().xp || 0 : 0) + (G.rvBonusXp || 0), up = false; G.rvBonusXp = 0;
    if (G.tries === 1 && !G.hint && G.cookMiss === 0) { q.stats.perfect++; weak(items.map((i) => food(i.id).z), true); }
    up = gainXp(xp);
    // trừ nguyên liệu
    items.forEach((it) => { (D.rec[it.id] || []).forEach(([ing, k]) => { if (!TEST) consume(ing, k * it.qty); d.used[ing] = (d.used[ing] || 0) + k * it.qty; }); d.sold[it.id] = (d.sold[it.id] || 0) + it.qty; });
    if (gold) addG(gold);
    d.rev += gold; d.served++; d.stars += st; q.stats.served++; q.stats.stars += st; q.stats.gold += gold; q.stats.combo = Math.max(q.stats.combo, G.combo);
    const rvS = reviewAfter(st);
    Core.save(); Snd.play("coin"); if (up) later(() => Snd.play("level"), 500);
    if (G.quiet) { G.bgGold = gold; return; }
    G.msg = `${surprise}<b class="ok">Khách hài lòng!</b> +${fm(gold)}${xp ? `, +${xp} XP` : ""}${up ? ` · <b>Quán lên cấp ${lv()}!</b>` : ""}${rvS ? ` · Đánh giá ${rvS}★` : ""} · ${"★".repeat(st)}${"☆".repeat(3 - st)}`;
    renderPlay();
    G.payG = gold;
    // giao xong: không còn phục vụ bưng món hay cảnh trả tiền ngoài quán, khách nhận hàng rồi đi
    later(() => { G.pay = 0; G.payPlan = null; G.carry = 0; G.kitW = 0; G.sv = 0; G.c = null; G.o = null; G.busy = 0; G.stage = "order"; rescene(); render(); }, 1800);
    
  }
  function customerLeaves(title, sub, ms) {
    if (G.mode === "day" && G.c && G.c.chal === "resv" && G.c.rv && Q().resv) sub = (sub || "") + "<br>" + rvFail(G.c.rv, G.pat <= 0 ? "khách chờ quá lâu" : "làm sai đơn");
    G.busy = 1; G.mood = "angry"; Snd.play("sad"); const d = dayObj(); if (G.mode === "day") { d.left++; if (!TEST && G.c && Math.random() < 0.8) addReview(G.c, 1, G.stage === "cook" || G.pat <= 0 ? "slow" : ""); }
    G.msg = `<b class="bad">${title}</b> ${sub || ""}`; Core.save(); renderPlay();
    later(() => { G.c = null; G.o = null; G.busy = 0; if (G.mode === "practice") practiceNext(); else { if (G.where !== "vip") G.space = "out"; rescene(); render(); } }, ms || 2400);
  }

  // ---------- Đồng hồ ----------
  function tick(ts) {
    if (!host) return;
    const dt = Math.min(500, ts - lastTs); lastTs = ts;
    if (G.paused) return;
    const d = dayObj();
    if (G.mode === "day" && d.ph === "open" && G.view === "play") {
      d.t += dt / 1000 * D.minPerSec; if (d.t > 1440) d.t = D.closeMin + 30; if (d.t > D.closeMin + 35) d.t = D.closeMin + 35;
      bgTick(dt);
      if (!d.sched) { d.sched = makeSched(d); d.si = 0; }
      // khách đến và xếp hàng
      if (!TEST) { if (d.rvAt == null) d.rvAt = Math.random() < 0.75 ? 600 + Math.floor(Math.random() * 600) : -1; if (Q().call && d.t >= 1200) { Q().rvMiss = 1; Q().call = null; rvPaint(); } if (d.rvAt > 0 && d.t >= d.rvAt && d.t < 1200 && vipA() > 0 && !Q().call && !Q().resv) { d.rvAt = -1; rvRing(); } }
      if (!G.c && !G.busy && Q().resv && Q().resv.st === "set" && Q().resv.n === d.n && d.t >= Q().resv.t) { rvStart(); return; }
      if (!G.c && !G.busy) {
        const next = d.sched[d.si];
        if (next != null && next <= d.t) {
          d.si++; const pk = G.pk && G.pk.shift(), c = pk ? pk.c : pickCust();
          if (!startCustomer(c, pk && pk.o)) { render(); } else { if (pk && pk.self) G.selfOne = 1; render(); }
        }
      }
      // có phục vụ: phục vụ ghi đơn và gắn phiếu lên bảng, người chơi không phải bấm
      if (G.c && G.o && G.stage === "order" && !G.busy && !TEST && staffV("phucvu") > 0 && !G.arr && G.wt && Date.now() - G.wt >= PIN0 + PIND) { G.tray = G.o.items.map((i) => JSON.parse(JSON.stringify(i))); serveOrder(); }
      // kiên nhẫn
      if (G.c && !G.busy) { G.pat -= dt; const b = $(".qn-patf"); if (b) { b.style.width = Math.max(0, G.pat / G.patMax * 100) + "%"; b.classList.toggle("low", G.pat / G.patMax < 0.3); } if (G.pat <= 0) { const bad = G.stage === "cook" ? "Khách chờ lâu quá, bỏ đi." : "Khách hết kiên nhẫn, bỏ đi."; customerLeaves(bad, "", 2200); } else if (d.t >= D.closeMin + 30) { G.pat = 0; customerLeaves("Đã quá 22:30, quán đóng cửa. Khách đứng dậy ra về.", "Bạn mất khoản tiền món này và bị đánh giá thấp.", 2600); } }
      const ck = $(".qn-clk"); if (ck) ck.textContent = fmtT(d.t);
      paintClock(); chatTick(); { if (G.stage === "chef" && G.c) { const cb = $(".qn-chefbar i"); if (cb) cb.style.width = Math.min(100, (Date.now() - G.chefT0) / Math.max(1, G.chefEnd - G.chefT0) * 100) + "%"; } } { const ql = qLen(); if (ql !== G.lastQ) { G.lastQ = ql; rescene(); const pb = $(".qn-pbar"); if (pb) renderPlay(); } }
      if (d.t < D.closeMin) G.lateT = 0; else if (!G.lateT) { G.lateT = Date.now(); rescene(); later(() => rescene(), 2700); }
      if (d.t >= D.closeMin && !G.c && !G.busy && !(G.bg || []).length) { let queued = d.sched.slice(d.si).filter((x) => x <= d.t).length; if (queued && d.t >= D.closeMin + 30) { d.left += queued; d.si += queued; G.pk = []; queued = 0; } if (!queued) { if (!G.leaveT) { G.leaveT = Date.now(); rescene(); } if (Date.now() - G.leaveT >= 2600) { G.leaveT = 0; closeDay(); return; } } else { const c = pickCust(); d.si++; startCustomer(c) ; render(); } }
    } else if (d.ph === "night") {
      d.t += dt / 1000 * D.minPerSec;
      const ck = $(".qn-clk"); if (ck) ck.textContent = fmtT(d.t);
      if (d.t >= D.nextOpenMin) { if (Q().loan && Q().loan.fatal) { bankrupt(true); return; } nextDay(); }
    }
  }
  function loop(ts) { tick(ts); if (host) tickId = requestAnimationFrame(loop); }
  // rAF chạy chậm khi tab ẩn, dùng thêm interval để đồng hồ vẫn chạy
  let iv = 0;

  function openShop() {
    const d = dayObj(); if (d.ph !== "prep") return;
    { const need = [["daubep", "đầu bếp"], ["phubep", "phụ bếp"]].filter(([id]) => staffMax(id) > 0 && staffV(id) < 1).map((x) => x[1]); if (need.length && !TEST) { alert("Cần thuê ít nhất 1 " + need.join(" và 1 ") + " trước khi mở cửa quán. Vào mục Nhân viên để thuê."); return; } }
    d.ph = "open"; G.bg = []; G.hv = []; G.chefFree = []; d.t = D.openMin; d.sched = makeSched(d); d.si = 0; G.view = "play"; G.mode = "day"; G.c = null; G.o = null; G.paused = 0;
    Core.save(); render();
  }
  // Số nhân viên tối đa mở dần theo cấp quán; giá thuê tăng theo số người đã có
  const STAFF_LV = { phucvu: [20, 28, 36, 44, 52, 60, 70, 80, 90, 100], quanly: [30, 60, 90], phubep: [35, 45, 55, 65, 75, 85, 95], shipper: [15, 30, 45, 60, 75, 90], daubep: [45, 60, 75, 90, 100], thungan: [55, 70, 85, 100], letan: [25], vipbao: [20, 30, 40, 50, 60] };
  const staffMax = (id) => (STAFF_LV[id] || []).filter((x) => x <= lv()).length;
  const staffNext = (id, n) => (STAFF_LV[id] || [])[n];
  const staffFee = (s) => { const r = Q().rush; return Math.round(s.fee * (1 + 0.5 * staffN(s.id)) * (r && r.id === s.id && dayObj().n <= r.until ? 1.5 : 1) / 1000) * 1000; };
  function wagePerDay() { const q = Q(), l = q.leave, paid = l && l.paid && q.day && q.day.n >= l.from && q.day.n <= l.until ? (D.staff.find((x) => x.id === l.id) || { wage: 0 }).wage : 0; return D.staff.reduce((s, x) => s + staffN(x.id) * x.wage, 0) + paid + Object.keys(q.vipW || {}).filter((k) => q.vipW[k] && (q.vip || []).includes(k)).length * vipWWage(); }
  function closeDay() {
    const q = Q(), d = dayObj();
    if (staffN("letan")) { const a = q.rvDay || [], lines = a.map((x) => `Đã nhận đặt bàn của ${x.cn} lúc ${fmtT(x.t)} ngày ${x.n}: thưởng ${fm(x.reward)}, phạt nếu hỏng ${fm(x.pen)}.`); if (q.call || q.rvMiss) lines.push("Có một cuộc gọi đặt bàn VIP chưa ai nghe nên đã bị lỡ."); q.rvMiss = 0; if (q.resv && q.resv.n > d.n && !a.length) lines.push(`Vẫn còn đặt bàn của ${q.resv.cn} lúc ${fmtT(q.resv.t)} ngày mai, nhớ nhập đủ hàng.`); q.rvSum = lines.length ? lines : null; } else q.rvSum = null; q.rvDay = [];
    { const rv = q.resv; q.call = null; if (rv && rv.n <= d.n) { if (rv.st === "set" || rv.st === "run") G.rvMsg = rvFail(rv, "khách không được đón tiếp"); else q.resv = null; } }
    const otMin = Math.max(0, Math.min(d.t, D.closeMin + 35) - D.closeMin); d.ph = "report"; G.bg = []; G.chefFree = []; d.t = D.closeMin; G.leaveT = 0; G.lateT = 0; G.c = null; G.o = null; G.pk = []; G.chat = null;
    runOnline(d); netDaily(d); netQ().hist = d.online || null;
    q.avgRev = q.avgRev ? Math.round(q.avgRev * 0.6 + d.rev * 0.4) : d.rev; d.wage = wagePerDay(); d.ot = otMin; if (otMin > 0 && d.wage) d.wage += Math.round(d.wage * 1.5 * (otMin / 60) / 8 / 1000) * 1000; if (d.wage && !TEST) addG(-Math.min(d.wage, gold())); d.fin = TEST ? null : financeDaily(d);
    const cost = d.cost + d.spoil + d.wage, profit = d.rev - cost;
    const top = Object.entries(d.sold).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const rep = { n: d.n, w: weatherOf(d.n).id, rev: d.rev, cost: d.cost, spoil: d.spoil, wage: d.wage, profit, served: d.served, left: d.left, nolack: d.nolack, stars: d.served ? Math.round(d.stars / d.served * 10) / 10 : 0, top, hard: d.hard.slice(), waste: d.wn ? { n: d.wn, c: d.wc || 0, self: d.wself || 0, chef: d.wchef || 0, l: (d.wl || []).slice() } : null, book: gold(), online: d.online || null, fin: d.fin || null };
    if (!TEST && d.served) gainXp(profit > 0 ? 15 : 6);
    q.rep = q.rep.filter((x) => x.n !== d.n); q.rep.push(rep); q.rep = q.rep.slice(-60);
    q.lastBuy = Object.assign({}, d.bought); q.usedY = Object.assign({}, d.used); q.stats.days = Math.max(q.stats.days, d.n);
    G.repView = d.n; Core.save(); render();
  }
  // ---------- Sự cố bất ngờ (xảy ra sau mỗi ngày bán, người chơi chọn cách xử lý) ----------
  const sc = () => 1 + lv() / 10, mk = (x) => Math.round(x * sc() / 1000) * 1000;
  const fxMul = (n, key) => (Q().fx || []).filter((f) => n >= f.from && n <= f.to).reduce((s, f) => s * (f[key] || 1), 1);
  const pay = (x) => { x = Math.min(x, gold()); if (!TEST) addG(-x); return x; };
  const staffTotal = () => D.staff.reduce((s, x) => s + staffN(x.id), 0);
  const addFx = (days, o) => { const q = Q(), n = dayObj().n + 1; q.fx = (q.fx || []).filter((f) => f.to >= n); q.fx.push(Object.assign({ from: n, to: n + days - 1 }, o)); };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const addRevs = (k, s, why) => { for (let i = 0; i < k; i++) addReview(rnd(D.custs), s, why); };
  const clearFx = (tag) => { const q = Q(); q.fx = (q.fx || []).filter((f) => f.tag !== tag); };
  const staffList = () => D.staff.filter((x) => (Q().staff[x.id] || 0) > 0);
  const lose = (id, n) => { const q = Q(); q.staff[id] = Math.max(0, (q.staff[id] || 0) - 1); q.rush = { id, until: dayObj().n + 4 }; };
  const RAND_ITEMS = ["bình trà cổ", "bức thư pháp", "chuông đồng cổ", "tượng ngọc nhỏ", "bộ ấm chén men xanh"];
  // "shock": xảy ra ngay lúc nhận, người chơi chỉ chọn cách xử lý hậu quả. Không có "shock": là cơ hội để chọn. Lựa chọn cuối luôn là bỏ qua.
  const INC = [
    { id: "bomat", t: "Nhân viên ôm tiền bỏ trốn!", ok: () => staffTotal() > 0 && gold() > mk(40000) && (!staffN("quanly") || Math.random() < 0.4),
      pre: (c) => { const s = rnd(staffList()); c.who = s.id; c.wn = s.name; c.loss = Math.min(Math.round(gold() * 0.12 / 1000) * 1000, mk(300000)); },
      shock: (c) => { lose(c.who); pay(c.loss); return `Sáng nay một ${c.wn} biến mất cùng ${fm(c.loss)} trong két! Muốn tuyển người mới phải trả thêm 50% phí tuyển gấp trong mấy ngày tới. (Có Quản lý phụ canh két thì ít bị hơn, nhưng vẫn có thể xảy ra.)`; },
      txt: (c) => c.sm,
      opts: [{ t: "Báo công an", sub: () => `Tốn ${fm(mk(15000))}, 55% lấy lại phần lớn`, run: (c) => { pay(mk(15000)); if (Math.random() < 0.55) { const b = Math.round(c.loss * 0.7 / 1000) * 1000; addG(b); return `Công an bắt được người đó, lấy lại ${fm(b)}.`; } return "Không tìm được người."; } },
        { t: "Bỏ qua", sub: () => "Coi như mất", run: () => "Bạn nuốt giận cho qua." }] },
    { id: "dem_nham", t: "Thu ngân đếm nhầm tiền", ok: () => staffN("thungan") > 0,
      pre: (c) => { c.loss = mk(60000); },
      shock: (c) => { pay(c.loss); return `Cuối ngày két thiếu ${fm(c.loss)}: thu ngân đếm nhầm và trả thừa tiền cho khách.`; }, txt: (c) => c.sm,
      opts: [{ t: "Kiểm lại sổ sách", sub: () => `Tốn ${fm(mk(10000))}, có thể lấy lại một nửa`, run: (c) => { pay(mk(10000)); if (Math.random() < 0.6) { addG(Math.round(c.loss / 2000) * 1000); return `Tìm ra chỗ nhầm, lấy lại ${fm(Math.round(c.loss / 2000) * 1000)}.`; } return "Không tìm ra chỗ nhầm."; } },
        { t: "Cho thôi việc", sub: () => "Mất một thu ngân, tuyển lại tốn thêm", run: () => { lose("thungan"); return "Đã cho thu ngân nghỉ việc."; } },
        { t: "Nhắc nhở rồi bỏ qua", sub: () => "Không làm gì thêm", run: () => "Bạn chỉ nhắc nhở." }] },
    { id: "bep_nham", t: "Đầu bếp nêm nhầm món", ok: () => staffN("daubep") > 0,
      pre: () => {},
      shock: () => { addRevs(2, 2, "salty"); addFx(1, { m: 0.85, tag: "scandal" }); return "Hôm nay đầu bếp lỡ tay nêm quá mặn. Có khách chê trên đánh giá, ngày mai khách giảm 15%."; }, txt: (c) => c.sm,
      opts: [{ t: "Xin lỗi, tặng món đền bù", sub: () => `Tốn ${fm(mk(40000))}, xoá ảnh hưởng`, run: () => { pay(mk(40000)); clearFx("scandal"); gainXp(5); return "Khách cảm kích, chuyện êm xuôi. +5 XP."; } },
        { t: "Im lặng", sub: () => "Ngày mai khách giảm 15%", run: () => "Bạn không nói gì." }] },
    { id: "muachuoc", t: "Đầu bếp bị đối thủ mua chuộc!", ok: () => staffN("daubep") > 0 && lv() >= 20,
      pre: () => {},
      shock: () => { addRevs(3, 1, "weird"); addFx(3, { m: 0.7, tag: "scandal" }); return "Tin đồn lan nhanh: đối thủ mua chuộc đầu bếp bỏ thứ lạ vào món. Ba khách chê nặng, 3 ngày tới khách giảm 30%."; }, txt: (c) => c.sm,
      opts: [{ t: "Công khai xin lỗi, sa thải đầu bếp", sub: () => `Tốn ${fm(mk(60000))}, mất một đầu bếp, giảm thiệt hại`, run: () => { pay(mk(60000)); lose("daubep"); clearFx("scandal"); addFx(2, { m: 0.9, tag: "scandal" }); return "Quán lấy lại uy tín dần. Khách còn hơi ngại 2 ngày."; } },
        { t: "Tự điều tra", sub: () => `Tốn ${fm(mk(20000))}, 50% làm rõ được`, run: () => { pay(mk(20000)); if (Math.random() < 0.5) { clearFx("scandal"); return "Điều tra ra thủ phạm bên ngoài, uy tín được giữ."; } return "Không tìm ra gì, tin đồn vẫn lan."; } },
        { t: "Im lặng", sub: () => "Khách giảm 30% trong 3 ngày", run: () => "Bạn chọn im lặng." }] },
    { id: "nghi", t: "Nhân viên xin nghỉ phép", ok: () => staffTotal() > 0,
      pre: (c) => { const s = rnd(staffList()), r = rnd([["bị ốm", 1, 2], ["về quê dự đám cưới", 2, 3], ["đưa mẹ đi khám bệnh", 1, 2], ["về quê thăm gia đình", 2, 3]]); c.who = s.id; c.wn = s.name; c.why = r[0]; c.days = r[1] + Math.floor(Math.random() * (r[2] - r[1] + 1)); },
      txt: (c) => `Một ${c.wn} đến xin nghỉ ${c.days} ngày vì ${c.why}. Bạn quyết định thế nào? Duyệt thì họ biết ơn, từ chối thì có thể sinh chuyện.`,
      opts: [{ t: "Duyệt, nghỉ có lương", sub: (c) => `Vẫn trả lương những ngày đó, người đó tận tâm hơn (boa +5% trong 3 ngày)`, run: (c) => { const n = dayObj().n; Q().leave = { id: c.who, from: n + 1, until: n + c.days, paid: 1 }; addFx(3, { tip: 1.05 }); return `${c.wn} nghỉ ${c.days} ngày có lương, rất cảm kích và hứa sẽ làm tốt hơn.`; } },
        { t: "Duyệt, nghỉ không lương", sub: (c) => `Không trả lương những ngày nghỉ, thiếu một người ${c.days} ngày`, run: (c) => { const n = dayObj().n; Q().leave = { id: c.who, from: n + 1, until: n + c.days }; return `${c.wn} nghỉ ${c.days} ngày không lương. Quán tạm thiếu một người.`; } },
        { t: "Hoãn, nghỉ vào ngày vắng khách", sub: (c) => `80% họ đồng ý, nghỉ sau 2 ngày; 20% giận dỗi làm kém 2 ngày`, run: (c) => { const n = dayObj().n; if (Math.random() < 0.8) { Q().leave = { id: c.who, from: n + 3, until: n + 2 + c.days }; return `${c.wn} đồng ý nghỉ từ ngày ${n + 3}, đến hết ngày ${n + 2 + c.days}.`; } addFx(2, { m: 0.95 }); return `${c.wn} không hài lòng và làm việc ủ rũ 2 ngày (khách -5%).`; } },
        { t: "Không duyệt", sub: (c) => `55% họ làm miễn cưỡng, 30% tự ý nghỉ, 15% nghỉ việc luôn`, run: (c) => { const r = Math.random(), n = dayObj().n; if (r < 0.55) { addFx(2, { m: 0.93, tag: "grumpy" }); return `${c.wn} đi làm với vẻ mặt không vui, khách thấy phục vụ ủ rũ (khách -7% trong 2 ngày).`; } if (r < 0.85) { Q().leave = { id: c.who, from: n + 1, until: n + c.days }; return `${c.wn} tự ý nghỉ ${c.days} ngày không báo, quán thiếu người.`; } lose(c.who); return `${c.wn} nghỉ việc luôn! Tuyển người mới phải trả thêm phí gấp.`; } }] },    { id: "vesinh", t: "Đoàn kiểm tra vệ sinh bất ngờ", ok: () => lv() >= 4, pre: () => {},
      shock: () => { if (Math.random() < 0.55) { gainXp(10); return "Đoàn kiểm tra khen quán sạch sẽ. +10 XP."; } pay(mk(100000)); return `Đoàn kiểm tra phát hiện bếp còn bừa, phạt ${fm(mk(100000))}.`; }, txt: (c) => c.sm, opts: [] },
    { id: "matdien", t: "Mất điện cả khu phố", ok: () => lv() >= 3 && Object.values(Q().stock).some((a) => a && a.length), pre: () => {},
      shock: () => { Object.keys(Q().stock).forEach((k) => (Q().stock[k] || []).forEach((b) => { b.n = Math.floor(b.n * 0.75); })); return "Đêm qua cả phố mất điện, tủ lạnh ngừng chạy. Khoảng 25% nguyên liệu tươi hỏng."; }, txt: (c) => c.sm,
      opts: [{ t: "Thắp nến, trang trí lãng mạn", sub: () => `Tốn ${fm(mk(20000))}, mai boa +15%`, run: () => { pay(mk(20000)); addFx(1, { tip: 1.15 }); return "Quán lung linh ánh nến, khách thích thú."; } },
        { t: "Bỏ qua", sub: () => "Không làm gì", run: () => "Bạn chỉ dọn dẹp." }] },
    { id: "trom", t: "Kẻ trộm đột nhập kho", ok: () => Object.values(Q().stock).some((a) => a && a.length), pre: (c) => { c.lost = {}; },
      shock: (c) => { Object.keys(Q().stock).forEach((k) => (Q().stock[k] || []).forEach((b) => { const l = Math.floor(b.n * 0.35); b.n -= l; c.lost[k] = (c.lost[k] || 0) + l; })); return "Sáng ra thấy kho bị lục tung, khoảng 35% nguyên liệu biến mất."; }, txt: (c) => c.sm,
      opts: [{ t: "Báo công an", sub: () => `Tốn ${fm(mk(15000))}, 45% lấy lại hàng`, run: (c) => { pay(mk(15000)); if (Math.random() < 0.45) { Object.keys(c.lost).forEach((k) => { if (c.lost[k] > 0) Q().stock[k] = (Q().stock[k] || []).concat([{ n: c.lost[k], d: dayObj().n }]); }); return "Bắt được kẻ trộm, lấy lại hàng!"; } return "Không bắt được kẻ trộm."; } },
        { t: "Bỏ qua", sub: () => "Coi như mất", run: () => "Bạn mua khóa mới." }] },
    { id: "ngodoc", t: "Khách nghi ngộ độc thực phẩm", ok: () => lv() >= 10, pre: () => {},
      shock: () => { addRevs(2, 1, "weird"); addFx(2, { m: 0.8, tag: "scandal" }); return "Một nhóm khách đau bụng sau bữa ăn và đăng lên mạng. Hai khách chê nặng, 2 ngày tới khách giảm 20%."; }, txt: (c) => c.sm,
      opts: [{ t: "Mời bác sĩ, đền bù", sub: () => `Tốn ${fm(mk(50000))}, xoá ảnh hưởng`, run: () => { pay(mk(50000)); clearFx("scandal"); gainXp(8); return "Nguyên nhân không phải từ quán. Khách xin lỗi. +8 XP."; } },
        { t: "Bỏ qua", sub: () => "Khách giảm 20% trong 2 ngày", run: () => "Bạn chọn bỏ qua." }] },
    { id: "thue", t: "Quan thu thuế đột xuất", ok: () => gold() > mk(60000), pre: (c) => { c.tax = Math.min(Math.round(gold() * 0.08 / 1000) * 1000, mk(200000)); },
      shock: (c) => { pay(c.tax); return `Quan thu thuế ghé qua, đòi nộp ${fm(c.tax)}.`; }, txt: (c) => c.sm,
      opts: [{ t: "Xin giảm, biếu trà", sub: () => `Tốn ${fm(mk(10000))}, có thể được giảm một nửa`, run: (c) => { pay(mk(10000)); if (Math.random() < 0.5) { addG(Math.round(c.tax / 2000) * 1000); return `Quan đồng ý giảm, hoàn lại ${fm(Math.round(c.tax / 2000) * 1000)}.`; } return "Quan không đồng ý."; } },
        { t: "Nộp đủ", sub: () => "Không làm gì thêm", run: () => "Bạn nộp đủ." }] },
    { id: "doithu", t: "Quán đối thủ khai trương bên cạnh", ok: () => lv() >= 8, pre: () => {},
      shock: () => { addFx(3, { m: 0.85, tag: "rival" }); return "Quán mới mở sát bên treo biển giảm giá rầm rộ. 3 ngày tới khách giảm 15%."; }, txt: (c) => c.sm,
      opts: [{ t: "Khuyến mãi", sub: () => "Khách giữ nguyên, boa -15% trong 3 ngày", run: () => { clearFx("rival"); addFx(3, { tip: 0.85 }); return "Khách vẫn đông nhưng bạn lời ít hơn."; } },
        { t: "Giữ nguyên giá", sub: () => "Khách giảm 15%", run: () => "Bạn giữ nguyên giá." }] },
    // ----- Cơ hội và tin vui -----
    { id: "tangluong", t: "Phục vụ đòi tăng lương", ok: () => staffN("phucvu") > 0, pre: () => {}, txt: () => "Người phục vụ giỏi nhất đến gặp bạn, nói có quán khác trả cao hơn.",
      opts: [{ t: "Thưởng và tăng lương", sub: () => `Thưởng ${fm(mk(30000))}, người đó ở lại`, run: () => { pay(mk(30000)); gainXp(5); return "Cả quán cảm động. +5 XP."; } },
        { t: "Từ chối", sub: () => "Người đó nghỉ việc", run: () => { lose("phucvu"); return "Một phục vụ đã nghỉ việc."; } }] },
    { id: "tiec", t: "Có người muốn đặt tiệc lớn ngày mai", ok: () => lv() >= 6, pre: () => {}, txt: () => "Một đoàn lữ hành hỏi đặt cả quán vào ngày mai.",
      opts: [{ t: "Nhận tiệc, nhập thêm hàng", sub: () => "Mai khách đông +50%, boa +20%", run: () => { addFx(1, { m: 1.5, tip: 1.2 }); return "Ngày mai khách đông hơn nhiều. Nhớ nhập đủ nguyên liệu!"; } },
        { t: "Từ chối khéo", sub: () => "Không có gì thay đổi", run: () => "Bạn từ chối khéo đoàn khách." }] },
    { id: "phuong", t: "Phú ông tặng quà", ok: () => lv() >= 3, pre: () => {}, shock: () => { addG(mk(80000)); return `Một vị phú ông từng ăn ở quán gửi tặng phong bao ${fm(mk(80000))}. Nhớ viết thư cảm ơn bằng tiếng Trung nhé!`; }, txt: (c) => c.sm, opts: [] },
    { id: "tour", t: "Đoàn du lịch xin ghé quán", ok: () => lv() >= 5, pre: () => {}, txt: () => "Hướng dẫn viên gọi hỏi có thể giữ chỗ cho một đoàn khách du lịch vào ngày mai không.",
      opts: [{ t: "Đồng ý đón đoàn", sub: () => "Mai khách đông +60%, boa +10%", run: () => { addFx(1, { m: 1.6, tip: 1.1 }); return "Đoàn khách hứa sẽ đến. Hãy nhập thật nhiều hàng!"; } },
        { t: "Xin lỗi, hết chỗ", sub: () => "Không có gì thay đổi", run: () => "Bạn từ chối khéo." }] },
    { id: "ganhhat", t: "Gánh hát rong xin diễn nhờ", ok: () => lv() >= 7, pre: () => {}, txt: () => "Một gánh hát rong muốn diễn trước quán để đổi lấy bữa ăn.",
      opts: [{ t: "Mời ăn và cho diễn", sub: () => `Tốn ${fm(mk(20000))}, khách +25% trong 2 ngày`, run: () => { pay(mk(20000)); addFx(2, { m: 1.25 }); return "Tiếng đàn tiếng hát thu hút rất nhiều người qua đường."; } },
        { t: "Từ chối", sub: () => "Không có gì thay đổi", run: () => "Gánh hát đi tiếp." }] },
    { id: "blogger", t: "Người nổi tiếng ghé quán", ok: () => lv() >= 10, pre: () => {}, txt: () => "Một người nổi tiếng đang đi ngang qua và dừng lại trước quán.",
      opts: [{ t: "Mời món đặc biệt", sub: () => `Tốn ${fm(mk(15000))}, khách +35% trong 2 ngày`, run: () => { pay(mk(15000)); addFx(2, { m: 1.35 }); return "Họ rất thích và đăng bài khen quán. 2 ngày tới khách đông hơn."; } },
        { t: "Phục vụ bình thường", sub: () => "Khách +10% ngày mai", run: () => { addFx(1, { m: 1.1 }); return "Họ ăn xong, cười chào rồi đi."; } }] },
    // ----- Đấu giá, đầu tư: thắng thì lời, thua thì mất -----
    { id: "daugia", t: "Phiên đấu giá cổ vật", ok: () => lv() >= 8 && gold() > mk(130000), pre: (c) => { c.item = rnd(RAND_ITEMS); }, txt: (c) => `Chợ đêm có phiên đấu giá ${c.item}. Người thắng có thể bán lại với giá cao, nhưng thua thì mất tiền đặt cọc.`,
      opts: [{ t: "Ra giá thấp", sub: () => `Đặt ${fm(mk(40000))}, 40% thắng, thắng được ×2,1`, run: (c) => { pay(mk(40000)); if (Math.random() < 0.4) { const w = Math.round(mk(40000) * 2.1 / 1000) * 1000; addG(w); return `Bạn thắng ${c.item} và bán lại được ${fm(w)}!`; } return `Có người trả giá cao hơn, bạn mất ${fm(mk(40000))} đặt cọc.`; } },
        { t: "Ra giá cao", sub: () => `Đặt ${fm(mk(120000))}, 60% thắng, thắng được ×2,2`, run: (c) => { pay(mk(120000)); if (Math.random() < 0.6) { const w = Math.round(mk(120000) * 2.2 / 1000) * 1000; addG(w); return `Bạn thắng ${c.item} và bán lại được ${fm(w)}!`; } return `Món đồ hoá ra là đồ giả. Bạn mất ${fm(mk(120000))}.`; } },
        { t: "Chỉ xem", sub: () => "Không mạo hiểm", run: () => "Bạn chỉ đi xem cho vui." }] },
    { id: "hungvon", t: "Hùn vốn lô hàng với thương nhân", ok: () => lv() >= 10 && gold() > mk(220000), pre: () => {}, txt: () => "Một thương nhân rủ bạn hùn vốn mua lô hàng, có thể lời lớn nhưng cũng có thể lỗ. Tiền về sau vài ngày.",
      opts: [{ t: "Góp ít, về sau 2 ngày", sub: () => `Góp ${fm(mk(80000))}, 50% thắng, thắng được ×1,9`, run: () => { pay(mk(80000)); const q = Q(); (q.invs = q.invs || []).push({ due: dayObj().n + 2, amt: Math.round(mk(80000) * 1.9 / 1000) * 1000, win: Math.random() < 0.5, put: mk(80000) }); return "Bạn đã góp vốn. Kết quả sẽ có sau 2 ngày."; } },
        { t: "Góp nhiều, về sau 3 ngày", sub: () => `Góp ${fm(mk(200000))}, 50% thắng, thắng được ×2,2`, run: () => { pay(mk(200000)); const q = Q(); (q.invs = q.invs || []).push({ due: dayObj().n + 3, amt: Math.round(mk(200000) * 2.2 / 1000) * 1000, win: Math.random() < 0.5, put: mk(200000) }); return "Bạn đã góp vốn lớn. Kết quả sẽ có sau 3 ngày."; } },
        { t: "Không góp", sub: () => "An toàn", run: () => "Bạn từ chối khéo." }] }
  ];
  function settleInv(n) {
    const q = Q(), done = (q.invs || []).filter((x) => x.due <= n); if (!done.length) return;
    q.invs = q.invs.filter((x) => x.due > n);
    const m = done.map((x) => { if (x.win) { addG(x.amt); return `Vụ hùn vốn thành công, nhận ${fm(x.amt)}!`; } return `Vụ hùn vốn thất bại, mất ${fm(x.put)} đã góp.`; }).join(" ");
    q.incRes = { t: "Kết quả đầu tư", m: (q.incRes ? q.incRes.m + " " : "") + m };
  }
  function rollIncident() {
    const q = Q(), d = dayObj(); if (TEST || d.n < 3 || q.inc || Math.random() > 0.55) return;
    const l = INC.filter((x) => x.id !== q.incLast && x.ok()); if (!l.length) return;
    const e = rnd(l), c = {}; e.pre(c); q.incLast = e.id;
    if (e.shock) { c.sm = e.shock(c); Snd.play(e.id === "phuong" ? "coin" : "sad"); }
    if (e.opts.length) q.inc = { id: e.id, c }; else q.incRes = { t: e.t, m: c.sm };
  }
  const incDef = () => { const i = Q().inc; return i && INC.find((x) => x.id === i.id); };
  function resolveInc(k) { const q = Q(), e = incDef(); if (!e) { q.inc = null; return; } const o = e.opts[k] || e.opts[e.opts.length - 1]; const m = o.run(q.inc.c); q.incRes = { t: e.t, m: (e.shock ? q.inc.c.sm + " → " : "") + m }; q.inc = null; Snd.play("tick"); Core.save(); render(); }
  function incHtml() {
    const q = Q(), e = incDef(); let h = "";
    if (q.incRes) h += `<div class="qn-ban plain"><b>Kết quả: ${esc(q.incRes.t)}</b><span>${esc(q.incRes.m)}</span><button class="qn-chip" data-q="incok" data-v="1">Đã hiểu</button></div>`;
    if (e) h += `<div class="qn-inc ${e.shock ? "shock" : ""}"><b>${e.shock ? "Bất ngờ! " : "Cơ hội: "}${esc(e.t)}</b><span>${esc(e.txt(q.inc.c))}</span><div>${e.opts.map((o, i) => `<button data-q="inc" data-v="${i}"><b>${esc(o.t)}</b><small>${esc(o.sub(q.inc.c))}</small></button>`).join("")}</div></div>`;
    const lv0 = q.leave && q.day && q.day.n <= q.leave.until ? q.leave : null;
    if (lv0) h += `<div class="qn-ban plain"><b>Nhân viên xin nghỉ</b><span>${esc((D.staff.find((x) => x.id === lv0.id) || {}).name || "")} nghỉ từ ngày ${lv0.from} đến ngày ${lv0.until} (${lv0.paid ? "có lương" : "không lương"}).</span></div>`;
    return h;
  }  function toNight() { const d = dayObj(); d.ph = "night"; rollIncident(); d.t = D.closeMin; G.view = "hub"; G.repView = 0; Core.save(); render(); }
  function nextDay() {
    const q = Q(), n = dayObj().n + 1;
    if (q.inc) { const e = incDef(); if (e) resolveInc(e.opts.length - 1); } q.day = newDay(n, q); settleInv(n); q.pendBought = {}; q.pendCost = 0; G.view = "hub"; G.c = null; Core.save(); render();
  }

  // ---------- Vẽ ----------
  // Hình từng nguyên liệu (vẽ trong ô 24x26 giữa lọ, gốc ở giữa ô)
  const INGART = {
    mi: `<ellipse cx="0" cy="8" rx="11" ry="3.5" fill="#00000022" stroke="none"/><path d="M-11 0 h22 q0 10 -11 10 q-11 0 -11 -10z" fill="#d9503a"/><path d="M-11 0 h22" stroke="#a8321e" stroke-width="1.4"/><path d="M-9 0 q2 -9 9 -9 q7 0 9 9z" fill="#fffdf4"/><g stroke="#e3d9bb" stroke-width="1" fill="none"><path d="M-5 -2 l2 -3 M0 -3 l2 -3 M4 -1 l2 -3 M-3 -6 l2 -2"/></g><path d="M-6 -4 q2 -4 5 -5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    mianfen: `<path d="M-10 9 q-1 -17 4 -19 h12 q5 2 4 19z" fill="#f2e6c8"/><path d="M-6 -10 h12 l-1 -4 h-10z" fill="#e6d8b4"/><rect x="-7" y="-3" width="14" height="8" rx="1.5" fill="#fff"/><path d="M-4 1 h8 M-3 3.2 h6" stroke="#d1a24a" stroke-width="1.2"/><path d="M-8 -6 l1 12" stroke="#fff" stroke-width="1.6" fill="none"/>`,
    miantiao: `<g transform="scale(.82)"><g fill="none" stroke-linecap="round"><path d="M-10 -12 q-2.2 6 0 12 q2.2 6 0 12 M-6 -12 q2.2 6 0 12 q-2.2 6 0 12 M-2 -12 q-2.2 6 0 12 q2.2 6 0 12 M2 -12 q2.2 6 0 12 q-2.2 6 0 12 M6 -12 q-2.2 6 0 12 q2.2 6 0 12 M10 -12 q2.2 6 0 12 q-2.2 6 0 12 " stroke="#a9791f" stroke-width="3.6"/><path d="M-10 -12 q-2.2 6 0 12 q2.2 6 0 12 M-6 -12 q2.2 6 0 12 q-2.2 6 0 12 M-2 -12 q-2.2 6 0 12 q2.2 6 0 12 M2 -12 q2.2 6 0 12 q-2.2 6 0 12 M6 -12 q-2.2 6 0 12 q2.2 6 0 12 M10 -12 q2.2 6 0 12 q-2.2 6 0 12 " stroke="#f3d273" stroke-width="2.1"/><path d="M-10 -12 q-2.2 6 0 12 q2.2 6 0 12 M-6 -12 q2.2 6 0 12 q-2.2 6 0 12 M-2 -12 q-2.2 6 0 12 q2.2 6 0 12 M2 -12 q2.2 6 0 12 q-2.2 6 0 12 M6 -12 q-2.2 6 0 12 q2.2 6 0 12 M10 -12 q2.2 6 0 12 q-2.2 6 0 12 " stroke="#fff2b8" stroke-width=".7" transform="translate(-.6 0)"/></g><rect x="-12" y="-2.5" width="24" height="5" rx="2" fill="#c8362b"/><path d="M-12 0 h24" stroke="#f3b8ae" stroke-width=".8"/></g>`,
    niurou: `<path d="M-12 -2 q-1 -8 7 -9 q8 -2 14 2 q5 4 2 11 q-3 8 -12 8 q-10 0 -11 -12z" fill="#e9c9bd"/><path d="M-10 -1 q-1 -6 6 -7 q7 -1 12 2 q3 3 1 9 q-3 6 -10 6 q-8 0 -9 -10z" fill="#b8312f"/><path d="M-6 -4 q4 -3 9 -1 M-7 1 q6 3 12 -2 M-3 5 q4 1 8 -2" stroke="#f5d3c8" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-8 -6 q3 -2 6 -2" stroke="#ff9d90" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    zhurou: `<ellipse cx="0" cy="10" rx="12" ry="3" fill="#0000001c" stroke="none"/><path d="M-11 -2 q-1 -9 8 -10 q9 -2 14 3 q3 6 0 12 q-4 8 -12 7 q-9 -1 -10 -12z" fill="#f6c6bd"/><path d="M-10 0 q-1 -8 7 -9 q8 -1 12 3 q-3 -2 -9 0 q-8 3 -10 6z" fill="#fff3ea" stroke="none"/><path d="M9 -7 q4 6 1 12 q-4 8 -12 7 q8 0 11 -8 q2 -6 0 -11z" fill="#fde9df" stroke="none"/><path d="M-7 -1 q4 -2 8 0 q4 2 8 0 M-8 4 q5 2 9 0 q3 -1 6 1" stroke="#e58f87" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="-3" cy="6" r="1.1" fill="#fff0e8" stroke="none"/><circle cx="4" cy="1" r="1" fill="#fff0e8" stroke="none"/><path d="M-6 -7 q3 -2 6 -2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    jidan: `<ellipse cx="0" cy="9" rx="12" ry="3" fill="#0000001c" stroke="none"/><path d="M-3 -10 q-8 0 -8 10 q0 10 8 10 q8 0 8 -10 q0 -10 -8 -10z" fill="#e0b27a"/><path d="M5 -8 q-6 -1 -7 8 q0 9 7 10 q7 0 7 -9 q0 -9 -7 -9z" fill="#f2d5a5"/><path d="M-7 -6 q-2 3 -2 7" stroke="#fff3da" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M2 -5 q-1 3 -1 6" stroke="#fffaf0" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    cong: `<g transform="translate(0 -3) scale(.78)"><g transform="rotate(-14 0 12)"><path d="M-1.6 12 q-.5 -10 -1 -14 q1.6 -14 3.2 0 q-.5 4 -1 14z" fill="#43a047" transform="translate(0 -6) scale(1 1.5)"/><path d="M-2.6 12 v-9 q2.6 -3 5.2 0 v9 q-2.6 2 -5.2 0z" fill="#fbfff2"/><path d="M-1 11 v-7" stroke="#dfeccb" stroke-width=".8" fill="none"/><path d="M-1.5 13 q-.5 2 -2 3 M0 13.5 v3 M1.5 13 q.5 2 2 3" stroke="#b9b49a" stroke-width=".8" fill="none"/></g><g transform="rotate(0 0 12)"><path d="M-1.6 12 q-.5 -10 -1 -14 q1.6 -14 3.2 0 q-.5 4 -1 14z" fill="#43a047" transform="translate(0 -6) scale(1 1.5)"/><path d="M-2.6 12 v-9 q2.6 -3 5.2 0 v9 q-2.6 2 -5.2 0z" fill="#fbfff2"/><path d="M-1 11 v-7" stroke="#dfeccb" stroke-width=".8" fill="none"/><path d="M-1.5 13 q-.5 2 -2 3 M0 13.5 v3 M1.5 13 q.5 2 2 3" stroke="#b9b49a" stroke-width=".8" fill="none"/></g><g transform="rotate(14 0 12)"><path d="M-1.6 12 q-.5 -10 -1 -14 q1.6 -14 3.2 0 q-.5 4 -1 14z" fill="#43a047" transform="translate(0 -6) scale(1 1.5)"/><path d="M-2.6 12 v-9 q2.6 -3 5.2 0 v9 q-2.6 2 -5.2 0z" fill="#fbfff2"/><path d="M-1 11 v-7" stroke="#dfeccb" stroke-width=".8" fill="none"/><path d="M-1.5 13 q-.5 2 -2 3 M0 13.5 v3 M1.5 13 q.5 2 2 3" stroke="#b9b49a" stroke-width=".8" fill="none"/></g></g>`,
    lajiao: `<path d="M-9 -9 q4 -4 9 -1 q9 6 6 21 q-1 3 -3 0 q-1 -9 -8 -14 q-4 -3 -4 -6z" fill="#d7261b"/><path d="M-4 -8 q9 4 10 16 q.5 3 -1 3 q-1 -9 -9 -15z" fill="#a8160f" stroke="none"/><path d="M-5 -6 q5 1 8 6" stroke="#ff8a78" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-9 -9 q-2 -3 0 -5 q3 -1 5 1 q-1 3 -5 4z" fill="#2f8a3a"/><path d="M-9 -12 q-3 -3 -5 -3" stroke="#2f8a3a" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M1 -3 q5 -3 9 1 q6 5 2 16 q-1 2 -2 0 q1 -8 -4 -12 q-3 -3 -5 -5z" fill="#e8402a" transform="translate(1 -1)"/>`,
    baicai: `<g transform="scale(.84)"><path d="M-9 11 q-5 -10 -2 -20 q4 -5 11 -4 q7 -1 11 4 q3 10 -2 20z" fill="#9fd47a"/><path d="M-7 11 q-3 -9 -1 -18 q3 -3 8 -3 q5 0 8 3 q2 9 -1 18z" fill="#e8f5c4"/><path d="M-2.4 11 v-20 M2.4 11 v-20" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M-7 -4 q3 2 4 6 M7 -4 q-3 2 -4 6" stroke="#bfe08c" stroke-width="1.2" fill="none"/><path d="M-9 -3 q-2 -5 2 -7 M9 -3 q2 -5 -2 -7" stroke="#6aa84f" stroke-width="1.6" fill="none"/></g>`,
    jiangyou: `<rect x="-6" y="-6" width="12" height="16" rx="3" fill="#3a2418"/><rect x="-3" y="-10" width="6" height="5" fill="#b23a2e"/><rect x="-4" y="0" width="8" height="5" rx="1" fill="#f6e8d0"/>`,
    you: `<rect x="-6" y="-6" width="12" height="16" rx="3" fill="#e8b83c"/><rect x="-3" y="-10" width="6" height="5" fill="#8a6a20"/><path d="M-2 -1 q2 4 0 7" stroke="#fff6c8" stroke-width="2" fill="none"/>`,
    doufu: `<path d="M-11 -1 l6 -6 h16 l-6 6z" fill="#fffef8"/><path d="M-11 -1 h16 v11 h-16z" fill="#fff8e6"/><path d="M5 -1 l6 -6 v11 l-6 6z" fill="#efe3c4"/><path d="M-8 2 q3 -1 6 0" stroke="#e6d8b0" stroke-width="1.2" fill="none"/><path d="M-9 -2.4 l3 -3" stroke="#fff" stroke-width="1.6" fill="none"/>`,
    pingguo: `<path d="M0 -6 q-12 -5 -11 7 q2 10 11 9 q9 1 11 -9 q1 -12 -11 -7z" fill="#d6352b"/><path d="M0 -7 q0 -4 3 -6" stroke="#5b3a1e" stroke-width="2" fill="none"/><path d="M2 -9 q5 -3 7 0 q-4 3 -7 0z" fill="#4f9a45"/>`,
    taozi: `<path d="M0 -8 q-12 -2 -11 8 q2 10 11 10 q9 0 11 -10 q1 -10 -11 -8z" fill="#f7b3a8"/><path d="M0 -8 q-2 10 0 18" stroke="#e9857a" fill="none"/><path d="M2 -9 q6 -4 9 -1 q-5 4 -9 1z" fill="#4f9a45"/>`,
    xigua: `<path d="M-11 -4 h22 q0 14 -11 14 q-11 0 -11 -14z" fill="#e0443d"/><path d="M-11 -4 h22" stroke="#fff" stroke-width="2"/><path d="M-11 -4 q0 14 11 14 q11 0 11 -14" stroke="#3f8a45" stroke-width="3" fill="none"/><g fill="#222"><circle cx="-4" cy="1" r="1"/><circle cx="2" cy="3" r="1"/><circle cx="5" cy="0" r="1"/></g>`,
    chengzi: `<circle cx="0" cy="2" r="9.5" fill="#f5961e"/><path d="M-3 -4 q3 -3 7 0" stroke="#fcc27a" stroke-width="2" fill="none"/><path d="M0 -7 q1 -4 5 -4 q-1 4 -5 4z" fill="#4f9a45"/>`,
    shanzha: `<circle cx="-4" cy="2" r="6" fill="#c4301c"/><circle cx="5" cy="0" r="6" fill="#d6402a"/><circle cx="1" cy="-3" r="1" fill="#f8d2a8"/><circle cx="-5" cy="1" r="1" fill="#f8d2a8"/>`,
    chaye: `<path d="M-11 5 q-2 -14 12 -13 q0 13 -12 13z" fill="#5fb04e"/><path d="M0 9 q-1 -14 12 -12 q1 13 -12 12z" fill="#43933a"/><path d="M-10 4 l9 -9 M1 8 l10 -10" stroke="#2d6a2a" stroke-width="1.3" fill="none"/><path d="M-7 -3 q3 -3 6 -3" stroke="#a8e090" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    niunai: `<path d="M-7 -12 l-3 5 v17 q0 2 2 2 h12 q2 0 2 -2 v-17 l-3 -5z" fill="#fff"/><path d="M-10 -3 h14 v13 q0 2 -2 2 h-10 q-2 0 -2 -2z" fill="#f8fbff"/><rect x="-10" y="0" width="16" height="6" fill="#4f9fd6"/><path d="M-7 -12 h8 l3 5 h-14z" fill="#e1ecf4"/><path d="M-8 -6 l0 14" stroke="#fff" stroke-width="1.6"/>`,
    huangdou: `<path d="M-11 -2 q3 -9 11 -7 q7 2 9 9 q-3 3 -8 1 q-9 4 -12 -3z" fill="#7ab648"/><circle cx="-5" cy="-3" r="2.4" fill="#a8d878" stroke="#5a8a34"/><circle cx="0" cy="-4" r="2.4" fill="#a8d878" stroke="#5a8a34"/><circle cx="5" cy="-1" r="2.4" fill="#a8d878" stroke="#5a8a34"/><ellipse cx="-4" cy="7" rx="4.6" ry="3.6" fill="#f0cc6a"/><ellipse cx="4" cy="8" rx="4.6" ry="3.6" fill="#e8bf55"/><path d="M-6 5.6 q2 -1 4 0" stroke="#fff4c4" stroke-width="1.2" fill="none"/>`,
    tang: `<path d="M-11 0 l8 -4 l8 4 v9 l-8 4 l-8 -4z" fill="#fff"/><path d="M-11 0 l8 4 l8 -4 M-3 4 v9" stroke="#d6d6d6" stroke-width="1" fill="none"/><path d="M-11 0 l8 -4 l8 4 l-8 4z" fill="#ffffff"/><path d="M-3 4 l8 -4 v9 l-8 4z" fill="#e4e8ee"/><path d="M1 -8 l7 -3.4 l7 3.4 v7 l-7 3.4 l-7 -3.4z" fill="#fff" transform="translate(-3 -1) scale(.8)"/><circle cx="-6" cy="-1" r="1.2" fill="#fff" stroke="none"/>`,
    zhenzhu: `<g><circle cx="-6" cy="3" r="4.6" fill="#3a2418"/><circle cx="5" cy="5" r="4.6" fill="#2a1a14"/><circle cx="-1" cy="-5" r="4.6" fill="#34201a"/><circle cx="8" cy="-3" r="3.8" fill="#2a1a14"/><circle cx="-7.4" cy="1.6" r="1.4" fill="#8a766a" stroke="none"/><circle cx="-2.4" cy="-6.4" r="1.4" fill="#8a766a" stroke="none"/><circle cx="3.8" cy="3.6" r="1.4" fill="#8a766a" stroke="none"/></g>`,
    dousha: `<path d="M-12 1 h24 q0 11 -12 11 q-12 0 -12 -11z" fill="#f2efe6"/><path d="M-12 1 h24" stroke="#c9c1ac" stroke-width="1.4"/><path d="M-10 1 q1 -9 10 -9 q9 0 10 9z" fill="#7a2f2a"/><ellipse cx="-4" cy="-3" rx="2.2" ry="1.5" fill="#a04a40"/><ellipse cx="3" cy="-4" rx="2.2" ry="1.5" fill="#a04a40"/><ellipse cx="1" cy="0" rx="2" ry="1.3" fill="#8f3b34"/><path d="M-7 -5 q3 -3 6 -3" stroke="#d98a7e" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
    bei: `<path d="M-9 -9 h18 l-2.2 18 q-.3 2.4 -2.6 2.4 h-8.4 q-2.3 0 -2.6 -2.4z" fill="#dff0fa" fill-opacity=".85"/><path d="M-8 -1 h16 l-1.2 10 q-.3 2 -2.4 2 h-8.8 q-2.1 0 -2.4 -2z" fill="#8cc9ea"/><path d="M-6 -7 l1 14" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M9 -5 q7 0 7 6 q0 5 -7.5 5" stroke="#9cc4da" stroke-width="2" fill="none"/><ellipse cx="0" cy="-9" rx="9" ry="2" fill="#f3fafe"/>`,
    qianzi: `<path d="M-8 10 l12 -22 M-2 10 l12 -22 M-14 10 l12 -22" stroke="#d9b36a" stroke-width="2.2" stroke-linecap="round"/><g fill="#c4301c"><circle cx="2" cy="-4" r="3"/></g>`
  };
  const jar = (g, on) => { const cl = { gao: "#f6edd2", thit: "#fbe3de", rau: "#e6f3dc", qua: "#fdebd6", uong: "#efe4d3", dc: "#e3f0f7" }[g.cat] || "#f3f0e6"; return `<svg viewBox="0 0 48 52" class="qn-jar"><ellipse cx="24" cy="46" rx="15" ry="3" fill="#0000001c"/><circle cx="24" cy="25" r="21" fill="${cl}" stroke="#00000014" stroke-width="1.5"/><g transform="translate(24 26) scale(1.55)" stroke="#4a2e1f" stroke-opacity=".55" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round">${INGART[g.id] || `<text y="5" font-size="13" font-weight="700" text-anchor="middle" fill="#7a1f1a" style="${HAN}">${g.z}</text>`}</g></svg>`; };
  const PZ_PAUSE = `<svg viewBox="0 0 24 24" width="20" height="20"><rect x="6" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" fill="currentColor"/></svg>`, PZ_PLAY = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 4.5 L19 12 L7 19.5z" fill="currentColor"/></svg>`;
  function paintPz() { const qe = document.getElementById("qn"); if (qe) qe.classList.toggle("qpaused", !!G.paused); const pen = document.querySelector(".qn-pen"); if (pen) pen.style.display = G.view === "play" && G.mode === "day" ? "none" : ""; const b = document.querySelector(".qn-pz"); if (!b) return; const on = G.view === "play" && G.mode === "day" && dayObj().ph === "open"; b.style.display = on ? "" : "none"; b.innerHTML = G.paused ? PZ_PLAY : PZ_PAUSE; b.setAttribute("aria-label", G.paused ? "Tiếp tục" : "Tạm dừng"); const tp = document.querySelector(".qn-tp"); if (tp) { tp.style.display = on ? "" : "none"; const d = dayObj(); if (on && tp.dataset.n !== String(d.n)) { tp.dataset.n = d.n; tp.innerHTML = `<small>Ngày ${d.n}</small><span class="qn-clkw">${ic("timer")}<i class="qn-clk">${fmtT(d.t)}</i></span>`; } } }
  // Hộp thư ngoài trời: bấm vào để đọc tờ báo có thời tiết và sự kiện hôm nay
  function mailHtml() {
    const d = dayObj(), w = weatherOf(d.n), nw = weatherOf(d.n + 1), ev = evOf(d.n);
    return `<div class="qn-mailw"><div class="qn-news"><button class="qn-newsx" aria-label="Đóng"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button><div class="qn-nh"><b>取经日报</b><small>Nhật báo Thủ Kinh · Ngày ${d.n}</small></div><div class="qn-nb"><h4>Thời tiết hôm nay: ${esc(w.name)}, ${w.temp}°C</h4><p>${esc(w.txt)}</p>${ev ? `<h4>Sự kiện: ${esc(ev.name)} ${esc(ev.zh)}</h4><p>${esc(ev.txt)}</p>` : ""}${(() => { const a = dishAdvice(w, ev), b = dishAdvice(nw, evOf(d.n + 1)); return `<h4>Nên nấu hôm nay</h4><p>${a.up.length ? esc(a.up.join(", ")) : "Món nào cũng được, khách gọi đều."}</p>${a.dn.length ? `<h4>Ít người gọi hôm nay</h4><p>${esc(a.dn.join(", "))}</p>` : ""}<h4>Dự báo ngày mai: ${esc(nw.name)}, ${nw.temp}°C</h4><p>${esc(nw.txt)}</p>${b.up.length ? `<p><b>Nên chuẩn bị:</b> ${esc(b.up.join(", "))}.</p>` : ""}${b.dn.length ? `<p><b>Nên bớt:</b> ${esc(b.dn.join(", "))}.</p>` : ""}`; })()}</div></div></div>`;
  }
  function showMail(on) { document.querySelectorAll(".qn-mailw").forEach((e) => e.remove()); if (on) { document.body.insertAdjacentHTML("beforeend", mailHtml()); const m = document.querySelector(".qn-mailw"); m.addEventListener("click", (e) => { if (e.target === m || e.target.closest(".qn-newsx")) showMail(0); }); } }  function top() {
    const d = dayObj(), w = weatherOf(d.n), ph = d.ph === "prep" ? "Chuẩn bị" : d.ph === "open" ? "Đang bán" : d.ph === "report" ? "Tổng kết" : "Đêm";
    const night = d.ph === "night";
    if (d.ph === "open" && G.view === "play" && G.mode === "day") return "";   // đang bán: ẩn thanh trên cùng, thời tiết xem ở hộp thư ngoài trời, tạm dừng ở góc cảnh
    return `<div class="qn-top wx ${w.id}"><div class="qn-td"><b>Ngày ${d.n}</b><span class="qn-clkw">${ic("timer")}<i class="qn-clk">${fmtT(d.t)}</i></span><small>${ph} · ${w.name} ${w.temp}°C${evOf(d.n) ? " · " + evOf(d.n).name : ""}</small></div><div class="qn-tn"><b>${esc(qName())}</b><span class="qn-gold">${ic("coins")}<b>${TEST ? "∞" : fm(gold())}</b></span></div><div class="qn-tr">${night ? `<button data-q="skip" class="qn-skip">Bỏ qua đêm</button>` : G.view === "play" && G.mode === "day" ? `<button data-q="pause" class="qn-skip">Tạm dừng</button>` : ""}</div><div class="qn-twx" title="${esc(w.txt)}">${esc(w.txt)}</div></div>`;
  }
  function hud() {
    const l = lv(), a = need(l), b = l < D.maxLevel ? need(l + 1) : a, xp = Q().xp || 0, pct = b > a ? Math.min(100, Math.round((xp - a) / (b - a) * 100)) : 100;
    return `<div class="qn-hud"><div class="qn-lv"><b>Cấp ${l}${TEST ? " (thử)" : ""}</b><small>${TEST ? "Chế độ thử" : l < D.maxLevel ? `${xp - a}/${b - a} XP` : "Tối đa"}</small></div><div class="qn-bar"><i style="width:${pct}%"></i></div></div>`;
  }
  const paintCust = () => { if (G.space === "kit" || G.space === "ctr" || (G.c && (G.space === "in" || G.space === "out") && G.space === G.where)) rescene(); };
  const sceneState = () => { const q = Q(); return { tables: tables(), lantern: lantern(), decor: q.decor }; };
  // ---- Cảnh trong quán / ngoài trời: khách, phục vụ, bàn ghế vẽ ngay trong cảnh (rộng 720) ----
  const awn = () => Q().up.awn || 0;
  const AWN = [{ n: "Mái hiên che mưa", v: "Có mái hiên thì trời mưa khách vẫn ngồi ngoài sân.", cost: 600000, lvl: 6 }, { n: "Vách che gió bão", v: "Lắp thêm vách chắn thì bão lớn khách vẫn ngồi ngoài sân.", cost: 1500000, lvl: 12 }];
  const darkNow = () => { const t = dayObj().t % 1440; return t >= 1170 || t < 360; };
  const nowOutdoorOk = () => !darkNow() && awn() >= (weatherOf(dayObj().n).out || 0);
  const nIn = () => Math.min(10, tables() * 2), nOut = () => Math.min(6, tables() + 1);
  const tbs = () => rnCol("tbl");
  const chairSvg = (cx, c0, side) => { const T = tbs(), c = T[4]; return `<rect x="${side < 0 ? cx - 11 : cx + 6}" y="182" width="5" height="22" rx="2" fill="${c}"/><rect x="${cx - 11}" y="204" width="22" height="6" rx="2" fill="${c}"/><rect x="${cx - 10}" y="201" width="20" height="4" rx="2" fill="${T[5]}"/><rect x="${cx - 9}" y="210" width="3" height="14" fill="${c}"/><rect x="${cx + 6}" y="210" width="3" height="14" fill="${c}"/>`; };
  const tableTop = (c) => { const T = tbs(), id = rnId("tbl"); return `<rect x="${c - 26}" y="194" width="52" height="8" rx="2" fill="${T[0]}"/><rect x="${c - 26}" y="194" width="52" height="2" fill="${T[1]}" opacity=".8"/><rect x="${c - 26}" y="200" width="52" height="2" fill="${T[2]}"/><rect x="${c - 3}" y="202" width="6" height="22" fill="${T[3]}"/>` + (id === "cloth" ? `<path d="M${c - 28} 194 H${c + 28} V206 L${c + 20} 210 L${c + 10} 206 L${c} 210 L${c - 10} 206 L${c - 20} 210 L${c - 28} 206Z" fill="${T[0]}" stroke="${T[2]}"/><path d="M${c - 28} 200 H${c + 28}" stroke="#b23a2e" stroke-width="2"/>` : id === "bamboo" ? `<path d="M${c - 18} 194 v8 M${c - 6} 194 v8 M${c + 6} 194 v8 M${c + 18} 194 v8" stroke="${T[2]}" stroke-width="1.2"/>` : id === "marble" ? `<path d="M${c - 16} 195 l8 5 M${c + 4} 195 l10 4" stroke="#b8b4a8" stroke-width="1"/>` : ""); };
  const qLen = () => { const d = dayObj(); return G.mode === "day" && d.ph === "open" && d.sched && d.t < D.closeMin + 30 ? d.sched.slice(d.si).filter((x) => x <= d.t).length : 0; };
  const custSvg = (c, id, mood, st) => `<g transform="translate(${c - 23} 225) scale(.8) translate(${23 - c} -225)">` + A.figure(id || G.c.id, mood || G.mood).replace('class="qn-fig"', "").replace("viewBox=\"0 0 100 152\"", "viewBox=\"0 0 100 130\"").replace("<svg ", `<svg x="${c - 40}" y="${st ? 163 : 154}" width="34" height="44.2" `) + (st ? `<g><rect x="${c - 32}" y="203" width="7.5" height="20" rx="3" fill="#3b2d25"/><rect x="${c - 23.5}" y="203" width="7.5" height="20" rx="3" fill="#4a3a30"/><ellipse cx="${c - 28.2}" cy="224" rx="6.6" ry="2.8" fill="#2a1f18"/><ellipse cx="${c - 19.8}" cy="224" rx="6.6" ry="2.8" fill="#2a1f18"/></g>` : `<g><rect x="${c - 22}" y="199" width="6" height="25" rx="2.5" fill="#3b2d25"/><rect x="${c - 31}" y="195" width="21" height="7" rx="3" fill="#4a3a30"/><rect x="${c - 16}" y="199" width="6" height="25" rx="2.5" fill="#4a3a30"/><ellipse cx="${c - 19}" cy="225" rx="6" ry="2.6" fill="#2a1f18"/><ellipse cx="${c - 13}" cy="225" rx="6" ry="2.6" fill="#2a1f18"/></g>`) + `</g>`;
  const custStand = (c, id, mood) => custSvg(c, id, mood, 1);
  // ---- Nhân viên có mặt mũi, tóc, đổ bóng khối (chân đặt ở y = 0, cao khoảng 78) ----
  // Văn hóa theo kiểu nhà: đồng phục nhân viên và trang phục người đi đường
  const SK_AS = ["#f0c7a0", "#e9bd94", "#f2c9a3"], SK_EU = ["#f6d9c0", "#f2c9a3", "#ecc09a"], SK_MIX = ["#f2c9a3", "#d9a074", "#a8764a", "#7a5034"], HR_AS = ["#241812"], HR_EU = ["#241812", "#6a4328", "#d8b45a", "#a8461e"];
  const CUL = {
    japan: { sk: SK_AS, hr: HR_AS, tops: ["#2a3a6a", "#a8322b", "#5a7a6a", "#8a5a9a", "#c88a2a"], staff: { waiter: { top: "#2a3a6a", top2: "#1a2548", apron: "#f2f0e6", hat: "band", band: "#f2f0e6" }, chef: { hat: "band", band: "#f2f0e6" } } },
    korea: { sk: SK_AS, hr: HR_AS, tops: ["#f2a0b0", "#7ab8d8", "#f0d070", "#9ad0a8", "#c0a0d8"], staff: { waiter: { top: "#7ab8d8", top2: "#4a88a8", apron: "#fff6dc", hat: "", style: "bun" }, chef: {} } },
    uk: { sk: SK_EU, hr: HR_EU, tops: ["#3a4a6a", "#8a3a3a", "#4a6a4a", "#6a6a72", "#c8c0b0"], staff: { waiter: { top: "#2a2a32", top2: "#15151a", apron: "#f8f5ee", hat: "cap", band: "#2a2a32", style: "short" }, chef: {} } },
    france: { sk: SK_EU, hr: HR_EU, tops: ["#2a2a3a", "#f4f0e6", "#a83a4a", "#4a6a9a", "#7a7a86"], staff: { waiter: { top: "#f8f5ee", top2: "#d8d2c5", apron: "#1f1f26", hat: "", style: "short" }, chef: {} } },
    italy: { sk: SK_EU, hr: HR_EU, tops: ["#a8322b", "#2f6f4a", "#f4f0e6", "#d4a53a", "#3a5a8a"], staff: { waiter: { top: "#f8f5ee", top2: "#d8d2c5", apron: "#2f6f4a", hat: "", style: "short" }, chef: {} } },
    usa: { sk: SK_MIX, hr: HR_EU, tops: ["#2f6fb5", "#c0402a", "#4a4a52", "#f4f0e6", "#d4a53a"], staff: { waiter: { top: "#c0402a", top2: "#8a2a1a", apron: "#fff", hat: "cap", band: "#c0402a" }, chef: { hat: "cap", band: "#fff" } } },
    greece: { sk: SK_EU, hr: HR_EU, tops: ["#f4f0e6", "#2f6fb5", "#d8c8a0", "#9ac0d8"], staff: { waiter: { top: "#2f6fb5", top2: "#1f4a80", apron: "#fff", hat: "", style: "short" }, chef: {} } },
    mexico: { sk: SK_MIX, hr: HR_AS, tops: ["#c4301c", "#2f8a4a", "#d4a53a", "#7a4a9a", "#2f6fb5"], staff: { waiter: { top: "#2f8a4a", top2: "#1f6a34", apron: "#fff6dc", hat: "band", band: "#d4a53a" }, chef: {} } }
  };
  const culOf = () => CUL[rnId("style")] || null;  let ppN = 0;
  function personSvg(o) {
    o = o || {};
    const id = "pp" + (ppN++ % 99999), sk = o.skin || "#f2c9a3", sk2 = o.skin2 || "#d89f77", hr = o.hair || "#241812", hr2 = o.hair2 || "#4b3326", top = o.top || "#2f6fb5", top2 = o.top2 || "#1d4a80", st = o.style || "short", pants = o.pants || "#3a3a48";
    let s = `<defs><radialGradient id="${id}h" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${sk}"/><stop offset="1" stop-color="${sk2}"/></radialGradient><linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${top2}"/></linearGradient><linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hr2}"/><stop offset="1" stop-color="${hr}"/></linearGradient></defs>`;
    s += `<ellipse cx="0" cy="0" rx="15" ry="3.6" fill="#000" opacity=".2"/>`;
    if (st === "pony") s += `<path d="M7 -66 q13 4 9 24 q-3 -9 -10 -12z" fill="url(#${id}r)"/>`;
    if (st === "long") s += `<path d="M-11.5 -64 q-4 26 3 32 h17 q7 -6 3 -32z" fill="url(#${id}r)"/>`;
    s += `<g class="qn-lg1"><rect x="-7.5" y="-22" width="7" height="19" rx="2.5" fill="${pants}"/><ellipse cx="-4.5" cy="-2.5" rx="6.4" ry="3" fill="#2a2018"/></g><g class="qn-lg2"><rect x="0.5" y="-22" width="7" height="19" rx="2.5" fill="${pants}"/><ellipse cx="4.5" cy="-2.5" rx="6.4" ry="3" fill="#2a2018"/></g>`;
    s += `<g class="qn-bd">`;
    s += `<g class="qn-arm1"><rect x="-16" y="-50" width="7" height="22" rx="3.5" fill="url(#${id}t)"/><circle cx="-12.5" cy="-27" r="3.7" fill="url(#${id}h)"/></g><g class="qn-arm2"><rect x="9" y="-50" width="7" height="22" rx="3.5" fill="url(#${id}t)"/><circle cx="12.5" cy="-27" r="3.7" fill="url(#${id}h)"/></g>`;
    s += `<path d="M-11.5 -48 q0 -4 5 -4 h13 q5 0 5 4 v28 q0 3 -3 3 h-17 q-3 0 -3 -3z" fill="url(#${id}t)"/><path d="M-11.5 -46 q0 -2 2 -2 v26 h-2z" fill="#fff" opacity=".12"/>`;
    if (o.apron) s += `<path d="M-7.5 -45 h15 v26 h-15z" fill="${o.apron}"/><path d="M-7.5 -45 h15" stroke="#0003"/><rect x="-5" y="-33" width="10" height="6" rx="1.5" fill="#0000000f"/>`;
    s += `<rect x="-3" y="-54" width="6" height="6" rx="2" fill="${sk2}"/>`;
    s += `<g class="qn-hd">`;
    s += `<circle cx="-10.8" cy="-61" r="2.8" fill="${sk2}"/><circle cx="10.8" cy="-61" r="2.8" fill="${sk2}"/><circle cx="0" cy="-61" r="11.2" fill="url(#${id}h)"/>`;
    const fr = `M-11.6 -62 q0 -13 11.6 -13 q11.6 0 11.6 13 q-3 -6.5 -11.6 -6.5 q-8.6 0 -11.6 6.5z`;
    if (st === "bob") s += `<path d="${fr}" fill="url(#${id}r)"/><path d="M-11.6 -62 q-1 10 2 13 q1 -6 1 -12z M11.6 -62 q1 10 -2 13 q-1 -6 -1 -12z" fill="url(#${id}r)"/>`;
    else if (st === "bun") s += `<circle cx="0" cy="-77" r="5.2" fill="url(#${id}r)"/><path d="${fr}" fill="url(#${id}r)"/>`;
    else if (st === "long") s += `<path d="${fr}" fill="url(#${id}r)"/><path d="M-11.6 -62 q-1 8 1 14 q2 -6 2 -13z M11.6 -62 q1 8 -1 14 q-2 -6 -2 -13z" fill="url(#${id}r)"/>`;
    else s += `<path d="${fr}" fill="url(#${id}r)"/>`;
    s += `<ellipse cx="-4.2" cy="-60.5" rx="1.7" ry="2.2" fill="#2a1a14"/><ellipse cx="4.2" cy="-60.5" rx="1.7" ry="2.2" fill="#2a1a14"/><circle cx="-4.7" cy="-61.3" r=".7" fill="#fff"/><circle cx="3.7" cy="-61.3" r=".7" fill="#fff"/>`;
    s += `<path d="M-6.4 -64.4 q2.2 -1.2 4.4 0 M2 -64.4 q2.2 -1.2 4.4 0" stroke="#3a261c" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M0 -59 q.9 1.5 0 2" stroke="#b9805c" stroke-width=".8" fill="none"/><path d="M-3 -55.2 q3 2.9 6 0" stroke="#8a3a30" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="-7" cy="-56.8" r="2.2" fill="#ee8a8a" opacity=".35"/><circle cx="7" cy="-56.8" r="2.2" fill="#ee8a8a" opacity=".35"/>`;
    if (o.hat === "toque") s += `<ellipse cx="-5.5" cy="-79" rx="6" ry="5.5" fill="#fff"/><ellipse cx="5.5" cy="-79" rx="6" ry="5.5" fill="#fff"/><ellipse cx="0" cy="-82" rx="7" ry="5.8" fill="#fff"/><rect x="-10.5" y="-76.5" width="21" height="5" rx="1.8" fill="#f1efe9" stroke="#d6d2c8" stroke-width=".6"/>`;
    if (o.hat === "band") s += `<path d="M-11.4 -66 q11.4 -4 22.8 0 v3 q-11.4 -4 -22.8 0z" fill="${o.band || "#b23a2e"}"/>`;
    if (o.hat === "cap") s += `<path d="M-11.8 -64 q0 -13 11.8 -13 q11.8 0 11.8 13z" fill="${o.band || "#2f2f3a"}"/><path d="M-11.8 -64 h26" stroke="${o.band || "#2f2f3a"}" stroke-width="3" stroke-linecap="round"/>`;
    return `<g class="qn-person">${s}</g></g></g>`;
  }
  const STAFF0 = {
    vipbao: { top: "#7a1f1a", top2: "#4a1210", apron: "", style: "short", hat: "cap", band: "#d9b45a", pants: "#23232d" },
    waiter: { top: "#2f6f78", top2: "#1c4a52", apron: "#f8f5ee", style: "pony", hat: "band", band: "#b23a2e" },
    chef: { top: "#f6f3ec", top2: "#d9d3c5", apron: "#ffffff", style: "short", hat: "toque", pants: "#2e2e38" },
    helper: { top: "#5a8a52", top2: "#3c6637", apron: "#f1e6cc", style: "bun", hat: "", skin: "#e9bd94" },
    manager: { top: "#33384a", top2: "#1f2230", style: "short", hat: "", pants: "#23232d", skin: "#e4b78c" },
    shipper: { top: "#e08a1e", top2: "#b06a10", style: "short", hat: "cap", band: "#e08a1e", pants: "#2e2e38", skin: "#e9bd94" },
    cashier: { top: "#a8322b", top2: "#7a1f1a", apron: "", style: "long", hat: "", skin: "#f0c7a0" },
    cashier2: { top: "#2f6f78", top2: "#1c4a52", apron: "", style: "short", hat: "", skin: "#e9bd94" }
  };
  const STAFF = new Proxy(STAFF0, { get: (o, k) => { const c = culOf(); if (!c || !o[k]) return o[k]; const i = Object.keys(o).indexOf(k); return Object.assign({}, o[k], { skin: c.sk[i % c.sk.length], hair: c.hr[i % c.hr.length] }, c.staff[k] || {}); } });
  // Món đã đặt lên bàn (sau khi phục vụ bưng tới) và khách đang ăn
  // Hàng chờ tính tiền: mỗi thu ngân một hàng, khách đông thì xếp hàng; khách ăn xong đứng vào cuối hàng, tới quầy trả tiền rồi ra cửa
  const payLanes = () => { const nc = staffV("thungan"), nl = staffV("letan") ? 1 : 0, nn = Math.min(5, nc + nl), W = Math.max(100, 76 + 50 * nn), px = 660 - W; return { px, W, xs: nc > 0 ? [0, 1, 2, 3].slice(0, Math.min(4, nc)).map((i) => px + 62 + (nl + i) * 50) : [px + Math.round(W / 2)] }; };
  const ambQ = () => { const n = payLanes().xs.length, A = Math.min(n, qLen()); return Array.from({ length: n }, (_, j) => (j < A ? 1 : 0)); };
  const PAYU = 700;
  function payPlan(quick) { const L = payLanes(), amb = quick ? [0] : ambQ(), j = amb.indexOf(Math.min.apply(null, amb)), k = Math.min(3, amb[j]), W1 = quick ? 600 : 1300, Tadv = Math.max(W1, PAYU * k); return { j, k, amb, Tadv, W1, x: L.xs[j] != null ? L.xs[j] : L.xs[0], total: Tadv + 2400 }; }
  const pcnt = (t, T) => (t / T * 100).toFixed(2) + "%";
  const kfs = (nm, T, pts) => `@keyframes ${nm}{${pts.map(([t, dx, dy, o]) => `${pcnt(t, T)}{transform:translate(${dx}px,${dy}px);opacity:${o}}`).join("")}}`;
  const served = () => !!(G.carry && G.c && Date.now() - (G.wt || 0) >= 2300);
  const dishesOn = (x, y = 193) => { if (!served() || !G.o) return ""; const its = G.o.items.slice(0, 3), w = 46 / its.length; return its.map((it, i) => { const px = x - 23 + w * (i + 0.5); return `<g class="qn-dsh"><ellipse cx="${px}" cy="${y}" rx="${Math.min(11, w / 2)}" ry="2.8" fill="#fff" stroke="#c9ccd2"/><g transform="translate(${px - 8} ${y - 15}) scale(.8)">${A.foodSvg(food(it.id), "").replace('class="qn-food "', 'width="20" height="20"')}</g><g class="qn-steam"><path d="M${px} ${y - 16} q-3 -5 0 -10" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/></g></g>`; }).join(""); };
  const eatFx = (c) => { const P = [[c - 8, 191], [c - 3, 192], [c - 17, 184], [c - 21, 181], [c - 21, 181], [c - 17, 184], [c - 8, 191]], kt = "0;.15;.45;.6;.75;.9;1", D = "2.4s"; return `<g><line x1="${c - 22}" y1="190" x2="${P[0][0]}" y2="${P[0][1]}" stroke="#e8b98c" stroke-width="2.6" stroke-linecap="round"><animate attributeName="x2" values="${P.map((q) => q[0]).join(";")}" keyTimes="${kt}" dur="${D}" repeatCount="indefinite"/><animate attributeName="y2" values="${P.map((q) => q[1]).join(";")}" keyTimes="${kt}" dur="${D}" repeatCount="indefinite"/></line><g transform="translate(${P[0][0]} ${P[0][1]})"><animateTransform attributeName="transform" type="translate" values="${P.map((q) => q.join(" ")).join(";")}" keyTimes="${kt}" dur="${D}" repeatCount="indefinite"/><path d="M0 0 l5 -5" stroke="#aeb2ba" stroke-width="1" stroke-linecap="round"/><ellipse cx="-.5" cy=".5" rx="3" ry="1.9" fill="#d6d9df" stroke="#8a8d95" stroke-width=".5"/><ellipse cx="-.5" cy="-.3" rx="2" ry="1.1" fill="#c9822b"><animate attributeName="opacity" values="0;1;1;1;0;0;0" keyTimes="${kt}" dur="${D}" repeatCount="indefinite"/></ellipse></g></g>`; };
  const guestG = (x) => `<g class="${served() ? "qn-eating" : ""}">${custSvg(x)}${served() ? eatFx(x) : ""}</g>`;
  // Phục vụ có chân: đi từ cửa tới bàn khách (hx -> dx), chân vung khi đang đi, tới nơi thì đứng yên
  // Mỗi nhân viên bưng tối đa 2 món (mỗi tay một món); nhiều món hơn thì có thêm nhân viên bưng theo
  const platesOf = () => { const a = []; (G.o ? G.o.items : []).forEach((it) => { for (let k = 0; k < (it.qty || 1) && a.length < 6; k++) a.push(it.id); }); return a.length ? a : []; };
  const waiterSvg = (hx, dx, el, oy, serving, carry, still, scn) => { const tot = Math.min(12, Math.max(1, staffV("phucvu"))), n = carry && serving ? Math.max(1, Math.ceil(platesOf().length / 2)) : 1; let h = ""; if (serving) for (let k = 0; k < n; k++) { const ek = el - k * 700; if (k > 0 && (ek < 0 || ek >= 5900)) continue; h += waiterSvg0(hx, dx, ek, oy, serving, carry, still, k); } else if (still) h += waiterSvg0(hx, dx, el, oy, serving, carry, still, 0);
    if (scn === "in") { const idle = Math.max(0, tot - (serving ? n : G.c && G.where === "out" ? 1 : 0)); for (let k = 0; k < idle; k++) h += `<g transform="translate(${Math.round(110 + (k + 0.5) * 510 / idle) - hx} 0)">${waiterSvg0(hx, dx, 0, 52, false, false, true, k)}</g>`; }
    return (G.leaveT || staffLv()) && h ? `<g class="qn-lv" style="--dx:260px">${h}</g>` : h; };
  function waiterSvg0(hx, dx, el, oy = 0, serving, carry, still, trip = 0) {
    if (offDuty() || staffGone()) return "";
    const dd = dx - hx, T = 2300, S = G.sv ? 1300 : 3200;   // đi tới bàn, đứng ghi món, đi về quầy, rồi đi lượn lau bàn
    let st, cls = "", pose = "";
    if (!serving && still) { st = ""; cls = ""; }
    else if (!serving) { st = `animation:qnLoiter 16s linear infinite;animation-delay:-${Date.now() % 16000}ms;--dx:90px`; cls = "qn-walking"; }
    else if (el < T) { st = `animation:qnWalk ${T}ms ease-in-out forwards;animation-delay:-${el}ms;--dx:${dd}px`; cls = "qn-walking"; }
    else if (el < T + S) { st = `transform:translateX(${dd}px)`; pose = "qn-working"; }
    else if (el < 2 * T + S) { st = `animation:qnWalk ${T}ms ease-in-out reverse forwards;animation-delay:-${el - T - S}ms;--dx:${dd}px`; cls = "qn-walking"; }
    else if (still) { st = ""; cls = ""; }
    else { st = `animation:qnLoiter 16s linear infinite;animation-delay:-${Date.now() % 16000}ms;--dx:90px`; cls = "qn-walking"; }
    const hold = serving && !carry && el < T + S ? `<path d="M-9 -66 L-19 -58" stroke="#e9bd94" stroke-width="4" stroke-linecap="round"/><g transform="translate(-22 -58)"><g style="animation:qnFdOut 300ms linear ${Math.round(T + S * 0.45 - el)}ms both"><rect x="-9" y="-14" width="18" height="24" rx="2" fill="#b3261e" stroke="#f5d98a" stroke-width="1.2"/><text y="2" font-size="8" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">菜单</text></g><g style="opacity:0;animation:qnFdIn 300ms linear ${Math.round(T + S * 0.45 - el)}ms both"><rect x="-8" y="-13" width="16" height="22" rx="1.5" fill="#fffdf4" stroke="#8a7a5a"/><path d="M-5 -7 h10 M-5 -2 h10 M-5 3 h7" stroke="#8a7a5a" stroke-width="1"/><path d="M6 -14 L11 -4" stroke="#c0392b" stroke-width="2" stroke-linecap="round"/></g></g>` : "";
    const next = !serving ? 0 : el < T ? T - el : el < T + S ? T + S - el : el < 2 * T + S ? 2 * T + S - el : 0;
    if (next) { clearTimeout(G.wtm); G.wtm = setTimeout(() => { if (host && host.isConnected) rescene(); }, next + 30); }
    return `<g style="${st}"><g class="${cls} ${pose}" transform="translate(${hx} ${224 + oy}) scale(.64)">${personSvg(STAFF.waiter)}${carry && serving && el < T ? [0, 1].map((h) => { const id = platesOf()[trip * 2 + h]; return id ? `<path d="M${h ? 9 : -9} -66 L${h ? 19 : -19} -58" stroke="#e9bd94" stroke-width="4" stroke-linecap="round"/><g transform="translate(${h ? 20 : -20} -58)"><ellipse cx="0" cy="3" rx="13" ry="3.4" fill="#fff" stroke="#c9ccd2"/><g transform="translate(-10 -17)">${A.foodSvg(food(id), "").replace('class="qn-food "', 'width="20" height="20"')}</g></g>` : ""; }).join("") : ""}${hold}</g></g>`;
  }
  const loiterOn = () => 0;
    function seatLayers(n, xs, sp, oys) {
    let html = "", seatC = null, seatO = 0, k = 0;
    fillPk(); const exN = sp === "out" && darkNow() ? 0 : qLen(), seatIdx = G.c && G.where === sp ? G.seat % n : -1;
    xs.slice(0, n).map((x, i) => ({ x, i, o: (oys && oys[i]) || 0 })).sort((a, b) => a.o - b.o).forEach(({ x, i, o }) => {
      const tm = mvOf((sp === "in" ? "tbi" : "tbo") + i), bgj = (G.bg || []).find((j) => j.where === sp && j.seat % n === i); let g = `<ellipse cx="${x}" cy="226" rx="38" ry="5" fill="#0002"/>${chairSvg(x - 23, "#4a2e1f", -1)}${chairSvg(x + 23, "#4a2e1f", 1)}`;
      if (G.c && G.where === sp && G.seat % n === i) { if (!G.pay) g += `<g class="qn-peek" data-q="peek" data-v="cur">${guestG(x)}</g>` + (G.chat && G.chat.who === "cur" && !G.chat.open ? chatBub(x) : ""); seatC = x + tm.x; seatO = o + tm.y; }
      else if (bgj) { g += `<g class="qn-peek">${custSvg(x, bgj.c.id, "normal")}</g>`; }
      else if (k < exN && i !== seatIdx && (i + (sp === "in" ? 0 : 1)) % 2 === 0 || (k < exN && i !== seatIdx && exN > n / 2)) { const pq = G.pk && G.pk[k]; g += `<g class="qn-peek"${pq ? ` data-q="peek" data-v="${k}"` : ""}>${custSvg(x, pq ? pq.c.id : D.custs[(k * 3 + dayObj().n) % D.custs.length].id, "normal")}</g>`; if (G.chat && G.chat.who === k && !G.chat.open) g += chatBub(x); k++; }
      html += `<g transform="translate(0 ${o})"><g data-mv="${sp === "in" ? "tbi" : "tbo"}${i}"${mvSel((sp === "in" ? "tbi" : "tbo") + i)} transform="translate(${tm.x} ${tm.y})">${g}${tableTop(x)}${G.c && G.where === sp && G.seat % n === i && !G.pay ? dishesOn(x) : ""}</g></g>`;
    });
    return { html, seatC, seatO };
  }  function indoorSvg() {
    const q = Q(), n = nIn(), xs = Array.from({ length: 10 }, (_, i) => 70 + Math.floor(i / 2) * 120 + (i % 2) * 60), oys = Array.from({ length: 10 }, (_, i) => (i % 2 ? 22 : -6)), L = seatLayers(n, xs, "in", oys);
    let s = `<svg viewBox="0 0 720 330" class="qn-svg" role="img" aria-label="Gian trong quán"><rect width="720" height="330" fill="${rnCol("iwall")[0]}"/><g transform="translate(0 40)"><defs><linearGradient id="qfl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${rnCol("floor")[0]}"/><stop offset="1" stop-color="${rnCol("floor")[1]}"/></linearGradient><linearGradient id="qwl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ead0"/><stop offset="1" stop-color="#e9d6aa"/></linearGradient><radialGradient id="qvg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#3a2210" stop-opacity="0"/><stop offset="1" stop-color="#3a2210" stop-opacity=".32"/></radialGradient></defs><rect y="150" width="720" height="140" fill="url(#qfl)"/><rect y="104" width="720" height="46" fill="${rnCol("band")[0]}" opacity=".55"/><rect y="104" width="720" height="3" fill="#4a2e1f" opacity=".5"/>`;
    const fp = rnId("fpat");
    if (fp === "lines") for (let i = 0; i < 18; i++) s += `<line x1="${i * 45}" y1="150" x2="${i * 45 - 30}" y2="250" stroke="#8a5a30" stroke-opacity=".28" stroke-width="1.5"/>`;
    else if (fp === "tiles") for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) if ((r + c) % 2 === 0) s += `<rect x="${c * 56}" y="${152 + r * 28}" width="56" height="28" fill="#000" opacity=".09"/>`;
    else if (fp === "planks") for (let r = 0; r < 14; r++) s += `<line x1="0" y1="${158 + r * 10}" x2="720" y2="${158 + r * 10}" stroke="#000" stroke-opacity=".12"/>`;
    if (fp === "herring") for (let r = 0; r < 7; r++) { let d = `M0 ${152 + r * 20}`; for (let x = 0; x < 720; x += 20) d += " l10 10 l10 -10"; s += `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.6"/>`; }
    else if (fp === "diamond") for (let r = 0; r < 5; r++) for (let c = 0; c < 17; c++) s += `<path d="M${c * 44 + (r % 2) * 22} ${152 + r * 28} l22 14 l-22 14 l-22 -14z" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="1.4"/>`;
    else if (fp === "mosaic") for (let r = 0; r < 6; r++) for (let c = 0; c < 31; c++) s += `<circle cx="${c * 24 + (r % 2) * 12}" cy="${160 + r * 22}" r="8" fill="#000" opacity="${(r + c) % 2 ? .1 : .05}"/>`;
    else if (fp === "carpet") s += `<rect x="190" y="152" width="340" height="136" fill="#a8322b" opacity=".4"/><rect x="200" y="158" width="320" height="124" fill="none" stroke="#e8c15a" stroke-width="3" opacity=".7"/>`;
    const wp = rnId("wpat");
    if (wp === "stripe") for (let i = 0; i < 26; i++) s += `<rect x="${i * 28}" y="0" width="14" height="104" fill="#000" opacity=".05"/>`;
    else if (wp === "brick") for (let r = 0; r < 8; r++) for (let c = 0; c < 14; c++) s += `<rect x="${c * 54 + (r % 2) * 27}" y="${r * 13}" width="52" height="11" fill="#000" opacity=".05"/>`;
    else if (wp === "wave") for (let r = 0; r < 6; r++) { let d = `M0 ${16 + r * 15}`; for (let x = 0; x < 720; x += 28) d += " q7 -9 14 0 q7 9 14 0"; s += `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.6"/>`; }
    else if (wp === "bamboo") for (let i = 0; i < 15; i++) { s += `<rect x="${20 + i * 48}" y="0" width="6" height="104" fill="#4f9a45" opacity=".28"/>`; for (let k = 0; k < 4; k++) s += `<rect x="${19 + i * 48}" y="${14 + k * 26}" width="8" height="2.5" fill="#2f6a30" opacity=".35"/>`; s += `<ellipse cx="${34 + i * 48}" cy="${30 + (i % 3) * 20}" rx="9" ry="3" fill="#4f9a45" opacity=".3"/>`; }
    else if (wp === "lattice") { for (let x = 0; x <= 720; x += 20) s += `<line x1="${x}" y1="0" x2="${x}" y2="104" stroke="#000" stroke-opacity=".1" stroke-width="1.5"/>`; for (let y = 0; y <= 104; y += 20) s += `<line x1="0" y1="${y}" x2="720" y2="${y}" stroke="#000" stroke-opacity=".1" stroke-width="1.5"/>`; }
    else if (wp === "dots") for (let r = 0; r < 5; r++) for (let c = 0; c < 31; c++) s += `<circle cx="${c * 24 + (r % 2) * 12}" cy="${12 + r * 22}" r="2.4" fill="#000" opacity=".16"/>`;
    else if (wp === "dado") s += `<rect x="0" y="58" width="720" height="46" fill="#000" opacity=".09"/><rect x="0" y="56" width="720" height="4" fill="#000" opacity=".16"/>`;
    else if (wp === "panel") for (let i = 0; i < 13; i++) s += `<rect x="${i * 56 + 6}" y="12" width="44" height="86" rx="3" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/>`;
    s += `<rect x="0" y="146" width="720" height="8" fill="${rnCol("band")[0]}"/>`;
    [170, 400].forEach((x) => { s += `<rect x="${x}" y="34" width="70" height="60" rx="5" fill="#bfe3f2" stroke="#7a1f1a" stroke-width="4"/><line x1="${x + 35}" y1="34" x2="${x + 35}" y2="94" stroke="#7a1f1a" stroke-width="3"/><line x1="${x}" y1="64" x2="${x + 70}" y2="64" stroke="#7a1f1a" stroke-width="3"/>`; });
    s += doorG("kit", doorArt("swing", 14, 66, 50, 82) + doorPlate(39, 38, "厨房", "Vào bếp"), "Vào nhà bếp");
    s += doorG("vip", `<g opacity="${vipN() > 0 ? 1 : 0.55}">` + doorArt("wood", 288, 66, 50, 82) + doorPlate(313, 38, "贵宾", vipN() > 0 ? "Phòng VIP" : "Chưa xây", vipN() > 0 ? "#3a2410" : "#555") + `</g>`, vipN() > 0 ? "Vào phòng VIP" : "Phòng VIP chưa xây");
    s += doorG("out", doorArt("red", 662, 66, 50, 82) + doorPlate(687, 38, "出口", "Ra ngoài", "#6a1a10"), "Ra ngoài trời");    const di = q.decorIn;
    if (di.tranh) s += mvw("tranh", `<rect x="40" y="36" width="56" height="72" rx="3" fill="#fff8e6" stroke="#5b3a1e" stroke-width="4"/><path d="M48 96 Q60 66 72 84 T90 76" stroke="#333" stroke-width="3" fill="none"/>`);
    if (di.shufa) [112, 140].forEach((x, si) => { s += mvw("shufa" + si, `<rect x="${x}" y="30" width="18" height="84" rx="2" fill="#B23A2E" stroke="#D4A53A" stroke-width="2"/><text x="${x + 9}" y="62" font-size="13" font-weight="700" text-anchor="middle" fill="#D4A53A" style="font-family:var(--hanzi)">${x < 120 ? "福" : "寿"}</text>`); });
    if (di.shan) s += mvw("shan", `<path d="M285 100 L300 40 L345 40 L360 100 Z" fill="#fff3d6" stroke="#6e4a2c" stroke-width="3"/><path d="M300 100 L322 40 M345 100 L322 40" stroke="#c9a36a" stroke-width="2"/>`);
    if (di.den) [490, 560].forEach((x, i) => { s += mvw("den" + i, `<g class="qn-sway ${i ? "b" : ""}" style="transform-origin:${x}px 0"><line x1="${x}" y1="0" x2="${x}" y2="26" stroke="#333" stroke-width="2"/><ellipse cx="${x}" cy="40" rx="14" ry="17" fill="#B23A2E" stroke="#D4A53A" stroke-width="3"/></g>`); });
    if (di.hoa) s += mvw("hoa", `<rect x="598" y="124" width="22" height="24" rx="4" fill="#c4603a"/><circle cx="604" cy="114" r="8" fill="#e8607a"/><circle cx="616" cy="118" r="7" fill="#f2b705"/><circle cx="610" cy="106" r="7" fill="#e8607a"/>`);
    if (di.hulu) s += mvw("hulu", `<line x1="640" y1="0" x2="640" y2="46" stroke="#333" stroke-width="2"/><circle cx="640" cy="56" r="9" fill="#d9a21b"/><circle cx="640" cy="72" r="13" fill="#d9a21b"/><path d="M636 46 q4 -8 10 0" stroke="#4e9a52" stroke-width="3" fill="none"/>`);
    s += yardSvg("in");
    let payS = "";
    // quầy thu ngân: nhân viên đứng sau quầy, khách ra tính tiền thì đi tới quầy và trả tiền
    { const nc = staffV("thungan"), nl = staffV("letan") ? 1 : 0, nn = Math.min(5, nc + nl), W = Math.max(100, 76 + 50 * nn), paying = !!(G.pay && G.c), px = 660 - W, py = 84, PL = paying ? (G.payPlan || (G.payPlan = payPlan())) : null, amb = PL ? PL.amb : ambQ(), elp = G.pay ? Date.now() - G.pay : 0;
      s += mvw("cashd", `<g transform="translate(${px} ${py})">` + (nl ? `<g data-q="rv" data-v="auto" style="cursor:pointer"><rect x="40" y="-14" width="44" height="14" rx="7" fill="${Q().rvAuto ? "#3a9a52" : "#8a8a8a"}" stroke="#fff" stroke-width="1"/><text x="62" y="-4" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">${Q().rvAuto ? "自动 开" : "自动 关"}</text><g class="${G.rvNote || Q().call ? "qn-working" : ""}" transform="translate(62 50) scale(.62)">${personSvg(STAFF.cashier2)}</g></g>` : "") + Array.from({ length: Math.max(0, nn - nl) }, (_, i) => i).map((i) => `<g class="${amb[i] > 0 || (PL && PL.j === i) ? "qn-working" : ""}" transform="translate(${62 + (nl + i) * 50} 50) scale(.62)">${personSvg(i % 2 ? STAFF.cashier2 : STAFF.cashier)}</g>`).join("") + `${recepFx(nl)}<rect x="0" y="28" width="${W}" height="48" rx="3" fill="#7a2a22" stroke="#4a1a14" stroke-width="2"/><rect x="0" y="28" width="${W}" height="6" fill="#c4584a"/><rect x="${W - 42}" y="14" width="30" height="16" rx="2" fill="#2f2f36"/><rect x="${W - 39}" y="17" width="24" height="7" fill="#9ad0a8"/>${rvPhone()}<text x="${Math.round(W / 2 + 14)}" y="56" font-size="12" font-weight="700" text-anchor="middle" fill="#f3d36a" style="font-family:var(--hanzi)">收银</text>${paying ? `<g style="animation:qnPayC ${PL.total}ms linear ${-elp}ms both"><text class="qn-coin" x="${W - 27}" y="10" font-size="13" font-weight="700" text-anchor="middle" fill="#ffd54a" stroke="#7a4a00" stroke-width=".6">+${esc(fm(G.payG || 0))}</text></g>` : ""}</g>`);
      { const lx = payLanes().xs, nD = D.custs.length, dn = dayObj().n, U = PAYU; let css = "";
        amb.forEach((cnt, j) => { if (!(PL && PL.j === j) && cnt > 0) { const SS = 2600, LL = (cnt + 1) * SS, nm = `qnAq${j}`, x = lx[j], SP = (mm) => [0, -62 + mm * 18], pt = (t, mm, o) => [t, SP(mm)[0], SP(mm)[1], o], a = [pt(0, cnt - 1, 0)]; for (let i = 0; i < cnt; i++) { const t0 = i * SS, mm = cnt - 1 - i; if (i === 0) a.push(pt(300, mm, 1)); else a.push(pt(t0, mm + 1, 1), pt(t0 + 600, mm, 1)); } a.push(pt(cnt * SS, 0, 1), [cnt * SS + 1500, 687 - x, -77, 1], [cnt * SS + 1800, 687 - x, -77, 0], [LL, 687 - x, -77, 0]); css += kfs(nm, LL, a); for (let k = 0; k <= cnt; k++) s += `<g style="animation:${nm} ${LL}ms linear infinite;animation-delay:${-(k * SS + Date.now() % LL)}ms">${custStand(x, D.custs[(j * 7 + k * 3 + dn) % nD].id, "normal")}</g>`; return; } for (let m = 0; m < cnt; m++) { const x = lx[j], dxM = 0, dyM = -62 + m * 18, id = D.custs[(j * 7 + m * 3 + dn) % nD].id; if (PL && PL.j === j) { const T = PL.total, nm = `qnAm${j}_${m}`, a = [[0, dxM, dyM, 1]]; if (m > 0) a.push([U * m, dxM, dyM, 1], [U * m + 300, 0, -62, 1]); a.push([U * (m + 1), 0, -62, 1], [U * (m + 1) + 1000, 687 - x, -77, 0]); css += kfs(nm, T, a); s += `<g style="animation:${nm} ${T}ms linear ${-elp}ms both">${custStand(x, id, "normal")}</g>`; } else s += `<g transform="translate(${dxM} ${dyM})">${custStand(x, id, "normal")}</g>`; } });
        if (paying) { const sx = G.where === "in" && L.seatC != null ? L.seatC : 690, sy = G.where === "in" ? L.seatO : 0, T = PL.total, dxT = PL.x - sx, dxF = dxT, dyT = -62 + PL.k * 18 - sy, dyF = -62 - sy, A = PL.Tadv; css += kfs("qnPy", T, [[0, 0, 0, 1], [PL.W1, dxT, dyT, 1], [A, dxT, dyT, 1], [A + 300, dxF, dyF, 1], [A + 1400, dxF, dyF, 1], [T, 687 - sx, -77 - sy, 0]]) + `@keyframes qnPayC{0%{opacity:0}${pcnt(A + 300, T)}{opacity:0}${pcnt(A + 340, T)}{opacity:1}${pcnt(A + 1400, T)}{opacity:1}${pcnt(A + 1440, T)}{opacity:0}100%{opacity:0}}`; payS += `<g transform="translate(0 ${sy})"><g style="animation:qnPy ${T}ms ease-in-out ${-elp}ms both">${custStand(sx, G.c.id, "happy")}</g></g>`; }
        { const nW = Math.min(8, Math.max(0, qLen() - lx.length)); for (let w = nW - 1; w >= 0; w--) s += `<g transform="translate(${-36 * (w + 1)} -62)">${custStand(lx[0], D.custs[(w * 5 + dn + 3) % nD].id, "normal")}</g>`; }
        if (css) s += `<style>${css}</style>`; } }    s += L.html + payS;    const el = Date.now() - (G.wt || 0);
    if (G.kitW && G.c && G.where === "in" && el < 1500) s += `<g style="animation:qnDoor 1500ms forwards;animation-delay:-${el}ms"><rect x="17" y="69" width="44" height="79" fill="#241408"/><path d="M17 69 L31 75 V142 L17 148Z" fill="#c9a063" stroke="#5b3a1e" stroke-width="1.5"/><path d="M61 69 L47 75 V142 L61 148Z" fill="#c9a063" stroke="#5b3a1e" stroke-width="1.5"/></g>`;
    s += vipLeg1() + vipLeg2() + vipLeg3();
    s += waiterSvg(G.kitW ? 40 : 702, G.c && G.where === "in" && L.seatC != null ? L.seatC + 48 : 702, G.c && G.where === "in" ? el : 0, G.c && G.where === "in" ? L.seatO : 0, !!(G.c && G.where === "in"), !!G.carry, 0, "in");
    return s + `</g></g>${dayTint("in")}<rect width="720" height="330" fill="url(#qvg)"/></svg>`;
  }  // Hình minh họa nhỏ cho dụng cụ, đồ trang trí, bàn, đèn lồng (không để ô trống)
  function itemArt(id) {
    const W = {
      cat: `<ellipse cx="24" cy="32" rx="12" ry="11" fill="#fff"/><path d="M13 22 l3 -10 l7 5 h2 l7 -5 l3 10z" fill="#fff"/><circle cx="19" cy="25" r="1.6" fill="#222"/><circle cx="29" cy="25" r="1.6" fill="#222"/><path d="M22 29 q2 2 4 0" stroke="#c33" fill="none"/><rect x="18" y="34" width="12" height="7" rx="2" fill="#e8b83c"/><path d="M32 28 l6 -6" stroke="#e8b83c" stroke-width="4" stroke-linecap="round"/>`,
      bonsai: `<path d="M12 44 h24 l-3 -9 h-18z" fill="#a8603a"/><rect x="22" y="22" width="4" height="14" fill="#6e4a2c"/><circle cx="24" cy="16" r="10" fill="#4f9a45"/><circle cx="15" cy="24" r="7" fill="#5fae52"/><circle cx="33" cy="24" r="7" fill="#5fae52"/>`,
      scroll: `<rect x="10" y="6" width="28" height="36" rx="2" fill="#f7efd8" stroke="#a8603a" stroke-width="2"/><path d="M16 14 h16 M16 20 h16 M16 26 h10" stroke="#222" stroke-width="2.4" stroke-linecap="round"/><rect x="8" y="4" width="32" height="4" rx="2" fill="#6e4a2c"/><rect x="8" y="40" width="32" height="4" rx="2" fill="#6e4a2c"/>`,
      chime: `<rect x="10" y="6" width="28" height="4" rx="2" fill="#6e4a2c"/><path d="M14 10 v14 M24 10 v20 M34 10 v10" stroke="#aaa" stroke-width="1.5"/><rect x="11" y="24" width="6" height="14" rx="3" fill="#6ab5d9"/><rect x="21" y="30" width="6" height="14" rx="3" fill="#8fd0e8"/><rect x="31" y="20" width="6" height="12" rx="3" fill="#6ab5d9"/>`,
      flags: `<path d="M6 12 q18 8 36 0" stroke="#6e4a2c" fill="none" stroke-width="2"/><path d="M10 14 l5 14 l5 -12z" fill="#b23a2e"/><path d="M20 16 l5 16 l5 -14z" fill="#e8b83c"/><path d="M30 14 l5 14 l5 -12z" fill="#4f9a45"/>`,
      blossom: `<path d="M6 40 q14 -8 18 -22 q4 -8 18 -10" stroke="#6e4a2c" stroke-width="3" fill="none"/><g fill="#f7a8c0"><circle cx="24" cy="18" r="5"/><circle cx="36" cy="12" r="5"/><circle cx="14" cy="32" r="5"/><circle cx="32" cy="24" r="4"/></g><g fill="#e8b83c"><circle cx="24" cy="18" r="1.6"/><circle cx="36" cy="12" r="1.6"/><circle cx="14" cy="32" r="1.6"/></g>`,
      gourd: `<circle cx="24" cy="14" r="7" fill="#d9942a"/><ellipse cx="24" cy="31" rx="12" ry="12" fill="#c8801c"/><rect x="22" y="3" width="4" height="5" fill="#4f9a45"/><path d="M20 12 q4 -3 8 0" stroke="#fff" opacity=".4" fill="none" stroke-width="2"/><path d="M24 20 v-12" stroke="#a8321e" stroke-width="2" opacity=".0"/>`,
      tranh: `<rect x="9" y="6" width="30" height="36" fill="#f7efd8" stroke="#6e4a2c" stroke-width="3"/><path d="M12 36 l8 -14 l6 8 l5 -9 l6 15z" fill="#3a4a55"/><circle cx="31" cy="14" r="4" fill="#c33"/>`,
      hoa: `<path d="M14 44 h20 l-3 -12 h-14z" fill="#c4584a"/><path d="M24 32 v-14" stroke="#4f9a45" stroke-width="3"/><circle cx="24" cy="14" r="5" fill="#f7a8c0"/><circle cx="17" cy="20" r="4" fill="#f4d35e"/><circle cx="31" cy="20" r="4" fill="#f7a8c0"/>`,
      shufa: `<rect x="6" y="6" width="12" height="38" fill="#b23a2e"/><rect x="30" y="6" width="12" height="38" fill="#b23a2e"/><path d="M12 12 v6 M12 24 v6 M36 12 v6 M36 24 v6" stroke="#f4d35e" stroke-width="3" stroke-linecap="round"/>`,
      shan: `<path d="M24 40 L6 18 q18 -12 36 0z" fill="#f7efd8" stroke="#b23a2e" stroke-width="2"/><path d="M24 40 L14 16 M24 40 L24 13 M24 40 L34 16" stroke="#b23a2e" stroke-width="1.2"/><circle cx="24" cy="42" r="3" fill="#6e4a2c"/>`,
      den: `<rect x="20" y="4" width="8" height="5" fill="#e8b83c"/><ellipse cx="24" cy="24" rx="15" ry="14" fill="#c4301c"/><path d="M24 10 v28 M14 12 q-4 12 0 24 M34 12 q4 12 0 24" stroke="#8f1f12" fill="none" stroke-width="1.5"/><rect x="19" y="37" width="10" height="4" fill="#e8b83c"/><path d="M24 41 v5" stroke="#e8b83c" stroke-width="2"/>`,
      hulu: `<circle cx="24" cy="14" r="7" fill="#d9942a"/><ellipse cx="24" cy="31" rx="12" ry="12" fill="#c8801c"/><rect x="22" y="3" width="4" height="5" fill="#4f9a45"/>`,
      awning: `<path d="M6 12 h36 l4 14 h-44z" fill="#b23a2e"/><path d="M14 12 l-2 14 M24 12 v14 M34 12 l2 14" stroke="#fff6dc" stroke-width="4"/><rect x="8" y="26" width="3" height="18" fill="#6e4a2c"/><rect x="37" y="26" width="3" height="18" fill="#6e4a2c"/><path d="M18 36 l2 4 M26 34 l2 4 M33 37 l2 4" stroke="#6ab5d9" stroke-width="2"/>`,
      table: `<rect x="6" y="16" width="36" height="6" rx="2" fill="#9b6a3d"/><rect x="10" y="22" width="4" height="18" fill="#6e4a2c"/><rect x="34" y="22" width="4" height="18" fill="#6e4a2c"/><rect x="4" y="30" width="6" height="12" rx="2" fill="#b23a2e"/>`,
      lantern: `<rect x="20" y="4" width="8" height="5" fill="#e8b83c"/><ellipse cx="24" cy="24" rx="15" ry="14" fill="#c4301c"/><path d="M24 10 v28" stroke="#8f1f12" stroke-width="1.5"/><rect x="19" y="37" width="10" height="4" fill="#e8b83c"/>`
    };
    if (W[id]) return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">${W[id]}</svg>`;
    if (D.tools.some((x) => x.id === id)) return `<svg viewBox="-30 96 60 54" width="46" height="42" aria-hidden="true">${toolSprite(id, 0, false)}</svg>`;
    return ic("gift");
  }  // Gian bếp: tủ nguyên liệu (hiện đủ hàng đã nhập), các bàn bếp, đầu bếp đi lại giữa các bước, phụ bếp, phục vụ ra vào nhận đơn
  const SHELF_ID = (id) => D.ing.findIndex((i) => i.id === id);
  const KDEFS = `<defs><linearGradient id="qkM" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6c737d"/><stop offset=".25" stop-color="#e9edf1"/><stop offset=".55" stop-color="#aeb5bd"/><stop offset="1" stop-color="#6a7079"/></linearGradient><linearGradient id="qkMv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset="1" stop-color="#8d949d"/></linearGradient><linearGradient id="qkB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5b64"/><stop offset="1" stop-color="#1c1c21"/></linearGradient><linearGradient id="qkBh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2a30"/><stop offset=".3" stop-color="#6a6b75"/><stop offset="1" stop-color="#1e1e23"/></linearGradient><linearGradient id="qkCu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c4f26"/><stop offset=".3" stop-color="#f3a86c"/><stop offset="1" stop-color="#a85a2b"/></linearGradient><linearGradient id="qkWd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b377"/><stop offset="1" stop-color="#9c6b3a"/></linearGradient><linearGradient id="qkBam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a87a3c"/><stop offset=".35" stop-color="#e8c47e"/><stop offset="1" stop-color="#a1713a"/></linearGradient><linearGradient id="qkClay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e3a1e"/><stop offset=".3" stop-color="#d28f5c"/><stop offset="1" stop-color="#6a361b"/></linearGradient><linearGradient id="qkSt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8f98"/><stop offset=".3" stop-color="#d6dade"/><stop offset="1" stop-color="#7d838c"/></linearGradient><radialGradient id="qkFl" cx=".5" cy=".8" r=".7"><stop offset="0" stop-color="#fff6b0"/><stop offset=".5" stop-color="#ffa63a"/><stop offset="1" stop-color="#e2561e" stop-opacity="0"/></radialGradient></defs>`;
  function toolSprite(id, x, on) {
    const fl = (cx, w) => `<path d="M${cx - w} -2 q${w * 0.3} -10 ${w} -4 q${w * 0.3} 6 ${w} 4 q${w * 0.2} -6 ${w} 0z" fill="url(#qkFl)" opacity="${on ? 1 : 0.35}"/>`;
    const g = { zao: `<ellipse cx="0" cy="1" rx="26" ry="3" fill="#000" opacity=".25"/><rect x="-26" y="-12" width="52" height="12" rx="3" fill="url(#qkB)"/><rect x="-26" y="-12" width="52" height="2.5" fill="#8e909a" opacity=".6"/><circle cx="-16" cy="-5" r="2.6" fill="url(#qkMv)"/><circle cx="16" cy="-5" r="2.6" fill="url(#qkMv)"/><path d="M-20 -12 h40 l-3 -3 h-34z" fill="#3a3b42"/>${fl(-12, 8)}<path d="M-23 -29 Q-22 -13 0 -13 Q22 -13 23 -29 Z" fill="url(#qkBh)"/><ellipse cx="0" cy="-29" rx="23" ry="5.5" fill="#15151a"/><ellipse cx="0" cy="-29" rx="23" ry="5.5" fill="none" stroke="url(#qkM)" stroke-width="2"/><ellipse cx="-4" cy="-30" rx="13" ry="2.4" fill="#4a3a28" opacity=".7"/><path d="M22 -30 L44 -36 L45 -33 L24 -26z" fill="url(#qkWd)"/><path d="M-23 -30 q-6 -1 -6 3" stroke="url(#qkM)" stroke-width="3" fill="none"/><path d="M-14 -22 q8 7 28 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".22"/>`,
      zheng: `<ellipse cx="0" cy="0" rx="22" ry="3.5" fill="#000" opacity=".25"/><path d="M-22 -4 h44 l-2 -11 h-40z" fill="url(#qkSt)"/><ellipse cx="0" cy="-4" rx="22" ry="3.5" fill="url(#qkM)" opacity=".8"/><g><path d="M-19 -15 h38 v11 h-38z" fill="url(#qkBam)"/><path d="M-19 -11 h38 M-19 -7.5 h38" stroke="#7a5426" stroke-width=".8" opacity=".6"/><ellipse cx="0" cy="-15" rx="19" ry="3.2" fill="#f0d79a" stroke="#8a6030"/></g><g><path d="M-19 -27 h38 v11 h-38z" fill="url(#qkBam)"/><path d="M-19 -23 h38 M-19 -19.5 h38" stroke="#7a5426" stroke-width=".8" opacity=".6"/><ellipse cx="0" cy="-27" rx="19" ry="3.2" fill="#f0d79a" stroke="#8a6030"/></g><path d="M-20 -29 q20 -17 40 0 z" fill="url(#qkBam)"/><ellipse cx="0" cy="-29" rx="20" ry="3.4" fill="#d8b36a" stroke="#8a6030"/><path d="M-12 -33 q12 -9 24 0" stroke="#7a5426" stroke-width="1" fill="none"/><circle cx="0" cy="-42" r="3.2" fill="#8a5a28"/><path d="M-19 -15 v11 M-6 -15 v11 M7 -15 v11 M19 -15 v11" stroke="#7a5426" stroke-width=".6" opacity=".5"/>`,
      ban: `<ellipse cx="0" cy="0" rx="27" ry="3" fill="#000" opacity=".22"/><path d="M-26 -10 h52 l-2 10 h-48z" fill="#7d5128"/><path d="M-26 -10 h52 v-3 h-52z" fill="url(#qkWd)"/><path d="M-22 -11 h44" stroke="#8a5a2c" stroke-width=".7" opacity=".7"/><path d="M-20 -8 q10 -2 20 0 t22 0" stroke="#8a5a2c" stroke-width=".6" fill="none" opacity=".6"/><ellipse cx="-10" cy="-17" rx="6" ry="4.4" fill="#e8742e"/><path d="M-14 -20 l-3 -4 M-10 -21 l0 -5 M-6 -20 l3 -4" stroke="#4f9a45" stroke-width="1.6"/><g><rect x="-2" y="-17" width="9" height="3" rx="1.5" fill="#6aa857" transform="rotate(-8 3 -15)"/><rect x="0" y="-14.6" width="9" height="3" rx="1.5" fill="#7bbd68"/></g><path d="M9 -18 L26 -19 L26 -13 L9 -13.5z" fill="url(#qkMv)" stroke="#6a7079" stroke-width=".6"/><rect x="25" y="-19.6" width="10" height="7" rx="3" fill="#5a3a22"/><circle cx="29" cy="-16" r="1" fill="#e8c15a"/>`,
      tang: `<ellipse cx="0" cy="0" rx="23" ry="3.5" fill="#000" opacity=".25"/><path d="M-20 -3 V-27 H20 V-3 Q20 0 17 0 H-17 Q-20 0 -20 -3Z" fill="url(#qkM)"/><path d="M-20 -22 H20" stroke="#fff" stroke-width=".8" opacity=".5"/><ellipse cx="0" cy="-27" rx="20" ry="4.4" fill="#5a606a"/><ellipse cx="0" cy="-27" rx="17" ry="3.2" fill="#d4a24a"/><ellipse cx="-4" cy="-27.5" rx="9" ry="1.3" fill="#f2cf86" opacity=".8"/><rect x="-27" y="-24" width="8" height="4" rx="2" fill="url(#qkB)"/><rect x="19" y="-24" width="8" height="4" rx="2" fill="url(#qkB)"/><path d="M12 -29 L30 -50" stroke="url(#qkM)" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="31" cy="-52" rx="4" ry="2.6" fill="url(#qkM)" transform="rotate(-40 31 -52)"/>`,
      chao: `<ellipse cx="0" cy="1" rx="26" ry="3" fill="#000" opacity=".22"/><rect x="-24" y="-6" width="48" height="6" rx="2.5" fill="url(#qkB)"/><rect x="-24" y="-6" width="48" height="1.6" fill="#8e909a" opacity=".5"/><ellipse cx="0" cy="-6" rx="19" ry="3" fill="#22344a"/><ellipse cx="0" cy="-6" rx="14" ry="2" fill="none" stroke="#4aa0ff" stroke-width="1.2" opacity="${on ? 1 : 0.6}"/><path d="M-21 -18 Q-20 -8 0 -8 Q20 -8 21 -18Z" fill="url(#qkBh)"/><ellipse cx="0" cy="-18" rx="21" ry="5" fill="#101014"/><ellipse cx="0" cy="-18" rx="21" ry="5" fill="none" stroke="url(#qkM)" stroke-width="1.8"/><ellipse cx="-4" cy="-18.5" rx="12" ry="2.2" fill="#3a2e22" opacity=".8"/><path d="M20 -19 L46 -23 L47 -20 L21 -16z" fill="url(#qkB)"/><circle cx="42" cy="-21.5" r="1.4" fill="#aaa"/>`,
      mo: `<ellipse cx="0" cy="0" rx="22" ry="3.4" fill="#000" opacity=".25"/><path d="M-20 -3 h40 v-8 h-40z" fill="#8f949c"/><ellipse cx="0" cy="-3" rx="20" ry="3.4" fill="#6f747c"/><path d="M-20 -11 h40 v-9 h-40z" fill="url(#qkSt)"/><ellipse cx="0" cy="-11" rx="20" ry="3.6" fill="#7c828b"/><ellipse cx="0" cy="-20" rx="20" ry="3.8" fill="#d2d6db"/><path d="M-9 -20 L-5 -34 H5 L9 -20z" fill="#a6abb3"/><ellipse cx="0" cy="-34" rx="5" ry="1.6" fill="#555a63"/><path d="M14 -19 h10 v-14 l4 -2" stroke="url(#qkWd)" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="29" cy="-35" r="2.4" fill="#8a5a28"/><circle cx="-10" cy="-6" r="1" fill="#555"/><circle cx="10" cy="-14" r="1" fill="#555"/>`,
      you: `<ellipse cx="0" cy="0" rx="22" ry="3.5" fill="#000" opacity=".25"/><path d="M-20 -2 V-22 H20 V-2 Q20 0 18 0 H-18 Q-20 0 -20 -2Z" fill="url(#qkM)"/><rect x="-14" y="-18" width="28" height="3" rx="1.5" fill="#d84a3a"/><circle cx="12" cy="-16.5" r="1.2" fill="#fff"/><ellipse cx="0" cy="-22" rx="20" ry="4.6" fill="#7d838c"/><ellipse cx="0" cy="-22" rx="17" ry="3.4" fill="#e1a52b"/><ellipse cx="-4" cy="-22.6" rx="8" ry="1.2" fill="#ffe08a" opacity=".85"/><circle cx="6" cy="-23" r="1.6" fill="#ffe9a8" opacity=".8"/><circle cx="-9" cy="-21.5" r="1.1" fill="#ffe9a8" opacity=".8"/><path d="M-10 -24 L-34 -36" stroke="#444" stroke-width="2" stroke-linecap="round"/><rect x="-42" y="-40" width="10" height="4" rx="2" fill="#2a2a30" transform="rotate(-30 -37 -38)"/><path d="M-12 -22 h20 l-3 6 h-14z" fill="none" stroke="#9aa0a8" stroke-width="1" opacity=".7"/>`,
      kao: `<ellipse cx="0" cy="1" rx="29" ry="3" fill="#000" opacity=".25"/><path d="M-26 -3 L-22 -18 H22 L26 -3 Q26 0 23 0 H-23 Q-26 0 -26 -3Z" fill="url(#qkB)"/><path d="M-22 -18 H22" stroke="#a0a2ab" stroke-width="2"/><rect x="-21" y="-17" width="42" height="7" rx="1.5" fill="#d9532e" opacity=".9"/><rect x="-21" y="-17" width="42" height="7" rx="1.5" fill="url(#qkFl)" opacity="${on ? 0.9 : 0.5}"/><path d="M-20 -23 H20 M-20 -27 H20 M-20 -31 H20" stroke="#b9bcc4" stroke-width="1.6"/><rect x="-22" y="-32" width="2" height="15" fill="#8d949d"/><rect x="20" y="-32" width="2" height="15" fill="#8d949d"/><g><rect x="-14" y="-26" width="22" height="2.4" rx="1.2" fill="#a24a22"/><circle cx="-10" cy="-27" r="2.6" fill="#c85a2a"/><circle cx="-3" cy="-27" r="2.6" fill="#e0793a"/><circle cx="4" cy="-27" r="2.6" fill="#b04a22"/><path d="M-16 -27 h26" stroke="#d9bd8a" stroke-width=".8"/></g><circle cx="-14" cy="-7" r="1.4" fill="#ffd27a"/><circle cx="2" cy="-8" r="1.2" fill="#ffd27a"/><circle cx="16" cy="-6" r="1.4" fill="#ffd27a"/>`,
      sha: `<ellipse cx="0" cy="1" rx="23" ry="3" fill="#000" opacity=".25"/><rect x="-18" y="-6" width="36" height="6" rx="2.5" fill="url(#qkB)"/>${fl(-9, 6)}<path d="M-18 -9 Q-20 -23 -12 -26 H12 Q20 -23 18 -9 Q18 -6 14 -6 H-14 Q-18 -6 -18 -9Z" fill="url(#qkClay)"/><path d="M-13 -22 Q0 -18 13 -22" stroke="#fff" stroke-width="1.4" fill="none" opacity=".25"/><path d="M-15 -27 Q0 -35 15 -27 L12 -25 H-12Z" fill="url(#qkClay)"/><ellipse cx="0" cy="-27" rx="15" ry="2.6" fill="#8a4a24"/><circle cx="0" cy="-33" r="2.6" fill="#5a2c14"/><path d="M-19 -17 q-6 0 -6 4 q0 3 6 3" stroke="#6e3a1e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M19 -17 q6 0 6 4 q0 3 -6 3" stroke="#6e3a1e" stroke-width="3" fill="none" stroke-linecap="round"/>` }[id] || "";
    return `<g transform="translate(${x} 146) scale(.78)">${KDEFS}${g}${on ? `<g class="qn-steam"><path d="M-6 -46 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g><g class="qn-steam s2"><path d="M6 -46 q6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g><rect x="-30" y="-48" width="60" height="50" rx="6" fill="none" stroke="#e8b83c" stroke-width="2" opacity=".8"/>` : ""}</g>`;
  }
  // Quầy nước: thiết bị riêng cho từng loại đồ uống đã mở, tự dàn ra theo số lượng
  function drinkDev(f, i) {
    const lab = f.z.length > 2 ? 7 : 9, col = f.c1 || "#cfe6f2";
    const dev = {
      cha: `<rect x="-12" y="-34" width="24" height="34" rx="4" fill="url(#qkM)"/><ellipse cx="0" cy="-34" rx="12" ry="3.4" fill="#aeb5bd"/><rect x="-3" y="-41" width="6" height="7" rx="2" fill="#6a7079"/><rect x="11" y="-14" width="9" height="4" rx="1.5" fill="url(#qkMv)"/><rect x="18" y="-12" width="3" height="5" fill="#6a7079"/><rect x="-7" y="-26" width="14" height="9" rx="1.5" fill="#fff8e6" opacity=".9"/><text x="0" y="-18.4" font-size="8" font-weight="700" text-anchor="middle" fill="#8a5a2a" style="font-family:var(--hanzi)">茶</text><circle cx="-8" cy="-9" r="1.8" fill="#d8453a"/>`,
      shui: `<rect x="-9" y="-16" width="18" height="16" rx="2" fill="url(#qkB)"/><rect x="-6" y="-12" width="5" height="3" fill="#3a8ad8"/><rect x="1" y="-12" width="5" height="3" fill="#d8453a"/><path d="M-9 -16 q9 -4 18 0z" fill="#aeb5bd"/><rect x="-8" y="-42" width="16" height="26" rx="6" fill="#9fd3ee" opacity=".75" stroke="#6aa6c6"/><rect x="-4" y="-47" width="8" height="6" rx="2" fill="#7fb6d6"/><path d="M-5 -34 H5" stroke="#fff" opacity=".7"/>`,
      doujiang: `<path d="M-12 0 V-24 q12 -10 24 0 V0z" fill="#f6f2e6" stroke="#cfc6ae" stroke-width="1.2"/><path d="M-13 -25 q13 -9 26 0 v4 h-26z" fill="url(#qkM)"/><circle cx="0" cy="-33" r="2.6" fill="#6a7079"/><rect x="11" y="-12" width="8" height="3.4" rx="1.4" fill="url(#qkMv)"/><text x="0" y="-8" font-size="10" font-weight="700" text-anchor="middle" fill="#a8892c" style="font-family:var(--hanzi)">豆</text>`,
      naicha: `<rect x="-14" y="-26" width="28" height="26" rx="3" fill="url(#qkM)"/><rect x="-10" y="-22" width="20" height="9" rx="1.5" fill="#1f2630"/><text x="0" y="-15" font-size="6.5" font-weight="700" text-anchor="middle" fill="#9fe0ff">奶茶</text><rect x="-3" y="-10" width="6" height="3" fill="#555"/><path d="M-6 0 l1.4 -9 h9.2 l1.4 9z" fill="#fbe9d0" stroke="#c9a46a" stroke-width=".8"/><circle cx="-2" cy="-2" r="1.2" fill="#3a2418"/><circle cx="2" cy="-3" r="1.2" fill="#3a2418"/><path d="M1 -9 l3 -10" stroke="#e8576a" stroke-width="1.6"/>`,
      guozhi: `<rect x="-11" y="-11" width="22" height="11" rx="2" fill="url(#qkB)"/><circle cx="6" cy="-5" r="1.6" fill="#d8453a"/><path d="M-9 -11 l-2 -26 h22 l-2 26z" fill="#ffe1a8" opacity=".85" stroke="#cfa860"/><path d="M-9.5 -22 h19 l-.6 11 h-18z" fill="#f59a2e"/><rect x="-12" y="-40" width="24" height="4" rx="1.5" fill="#3a3f47"/>`
    }[f.id] || `<path d="M-9 0 q-2 -22 2 -30 h14 q4 8 2 30z" fill="#e8f2f8" stroke="#aeb5bd"/><path d="M-8 -12 h16 l-.8 12 h-14.4z" fill="${col}"/><rect x="-9" y="-33" width="18" height="3" rx="1.4" fill="#9aa1aa"/>`;
    return dev;
  }
  function drinkBar() {
    const ds = D.foods.filter((f) => f.cat === "drink" && Q().foods[f.id]).slice(0, 10), n = Math.max(1, ds.length), slot = Math.min(44, 250 / n), w =Math.round(n * slot + 28), x0 = 14;
    let o = `<g><ellipse cx="${x0 + w / 2}" cy="289" rx="${w / 2 + 4}" ry="4" fill="#000" opacity=".22"/><rect x="${x0}" y="232" width="${w}" height="56" rx="3" fill="url(#qkc)" stroke="#4a2e1f" stroke-width="1.2"/><rect x="${x0 - 3}" y="226" width="${w + 6}" height="9" rx="3" fill="url(#qkMv)"/><rect x="${x0 - 3}" y="226" width="${w + 6}" height="1.8" fill="#fff" opacity=".8"/><rect x="${x0}" y="278" width="${w}" height="10" fill="#241610"/>`;
    ds.forEach((f, i) => {
      const cx = x0 + 14 + slot * (i + 0.5), sc = Math.min(1, slot / 38);
      o += `<g transform="translate(${cx} 226) scale(${sc})">${drinkDev(f, i)}</g><rect x="${cx - slot / 2 + 3}" y="240" width="${slot - 6}" height="34" rx="2" fill="#b98550" stroke="#7a4f28" stroke-width=".8"/><text x="${cx}" y="262" font-size="${f.z.length > 2 ? 8 : 11}" font-weight="700" text-anchor="middle" fill="#fff4d6" style="font-family:var(--hanzi)">${f.z}</text>`;
    });
    o += `<text x="${x0 + w / 2}" y="286.5" font-size="9" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi);letter-spacing:6px">水 吧 · 饮 品</text>`;
    for (let k = 0; k < 3; k++) o += `<path d="M${x0 + w - 18 + k * 5} 226 l1 -10 h6 l1 10z" fill="#f4f6f8" stroke="#aeb5bd" stroke-width=".6"/>`;
    o += `</g>`;
    return { svg: o, dx: Math.max(0, x0 + w + 6 - 72) };
  }
  const COLDING = ["niurou", "zhurou", "jidan", "cong", "lajiao", "baicai", "doufu", "pingguo", "taozi", "xigua", "chengzi", "shanzha", "niunai"];
  function kitItem(g) {
    if (g.id === "bei") return `<g transform="translate(0 0)"><ellipse cx="19" cy="38" rx="17" ry="3" fill="#000" opacity=".15"/><path d="M5 14 h14 l-2 24 h-10z" fill="#f4f6f8" stroke="#aeb5bd" stroke-width="1"/><path d="M6 20 h12 l-.4 5 h-11z" fill="#d8453a"/><path d="M19 8 h14 l-2 30 h-10z" fill="#f4f6f8" stroke="#aeb5bd" stroke-width="1"/><path d="M20 15 h12 l-.4 5 h-11z" fill="#3a8ad8"/><path d="M12 4 h14 l-2 34 h-10z" fill="#fff" stroke="#9aa1aa" stroke-width="1"/><path d="M13 12 h12 l-.4 5 h-11z" fill="#4aa86a"/><ellipse cx="19" cy="4" rx="7" ry="1.6" fill="#e3e7ea" stroke="#9aa1aa" stroke-width=".8"/></g>`;
    if (g.id === "qianzi") return `<g><ellipse cx="19" cy="38" rx="13" ry="3" fill="#000" opacity=".15"/><path d="M8 22 h22 l-2 16 h-18z" fill="url(#qkWd)" stroke="#7a5426" stroke-width="1"/><path d="M12 22 L10 4 M16 22 L15 2 M20 22 L20 1 M24 22 L25 3 M28 22 L30 5" stroke="#d9b36a" stroke-width="2" stroke-linecap="round"/><path d="M12 22 L10 4 M20 22 L20 1" stroke="#fff" stroke-width=".6" opacity=".5"/><rect x="8" y="26" width="22" height="2.4" fill="#a8322b"/></g>`;
    return jar(g).replace('class="qn-jar"', 'x="0" y="0" width="38" height="41"');
  }
  function kitchenGeo() {
    const q = Q(), tl = D.tools.filter((t) => q.tools[t.id] && !toolStored(t.id)), st = {};
    tl.forEach((t, i) => { st[t.id] = 46 + i * 54; });
    // xếp chỗ theo mức dùng (hôm qua + số món đang bán cần nó): hay dùng thì lên kệ/tủ lạnh, ít dùng thì vào tủ gỗ
    const use = (id) => { let u = (q.usedY[id] || 0) * 2; D.foods.forEach((f) => { if (q.foods[f.id] && (D.rec[f.id] || []).some((r) => r[0] === id)) u += 1; }); return u; };
    // người chơi tự xếp (q.pl[id] = "shelf" | "cab") được ưu tiên trước cách xếp tự động
    const pl = q.pl || {}, nc = cabN(), us = (id) => use(id) + (pl[id] === "shelf" ? 1000 : 0);
    const all = D.ing.filter((i) => stockOf(i.id) > 0), stored = all.filter((g) => pl[g.id] === "store");
    const floor = { sack: all.filter((g) => pl[g.id] === "floor" && !COLDING.includes(g.id)).slice(0, 2), crate: all.filter((g) => pl[g.id] === "floor" && COLDING.includes(g.id)).slice(0, 2) }, onFloor = new Set(floor.sack.concat(floor.crate).map((g) => g.id));
    const have = all.filter((g) => pl[g.id] !== "store" && !onFloor.has(g.id)).sort((a, b) => us(b.id) - us(a.id)), jx = {}, slot = {};
    const fc = have.filter((g) => pl[g.id] === "cab").slice(0, nc * 2), fcs = new Set(fc.map((g) => g.id)), rem = have.filter((g) => !fcs.has(g.id));
    const cd = rem.filter((g) => COLDING.includes(g.id)), dr = rem.filter((g) => !COLDING.includes(g.id));
    const cold = cd.slice(0, capCold()), dry = dr.slice(0, capDry()), rest = fc.concat(cd.slice(capCold()).concat(dr.slice(capDry())).sort((a, b) => use(b.id) - use(a.id)));
    const cabs = [], cabOf = {};
    // tủ gỗ còn chỗ thì cất thêm mấy thứ ít dùng nhất (kệ chỉ giữ hàng hay dùng)
    cold.concat(dry).filter((g) => use(g.id) <= 2 && pl[g.id] !== "shelf").sort((a, b) => use(a.id) - use(b.id)).forEach((g) => { if (rest.length >= nc * 2) return; rest.push(g); const z = COLDING.includes(g.id) ? cold : dry; z.splice(z.indexOf(g), 1); });
    rest.sort((a, b) => (fcs.has(b.id) ? 1 : 0) - (fcs.has(a.id) ? 1 : 0) || use(b.id) - use(a.id));
    for (let i = 0; i < nc; i++) { cabs.push(rest.slice(i * 2, i * 2 + 2)); cabs[i].forEach((g) => { cabOf[g.id] = i; jx[g.id] = 22 + i * 54 + 24; }); }
    // hàng thừa quá số tủ (người chơi cũ còn tồn nhiều): vẫn đặt lên kệ, thu nhỏ để không bị mất khỏi bếp
    rest.slice(nc * 2).forEach((g) => stored.push(g));
    const cols = Math.max(capDry() > 14 ? 9 : 7, Math.ceil(dry.length / 2)), gap = Math.min(49, 244 / cols), dsc = Math.min(1, gap / 49 + 0.02);
    dry.forEach((g, i) => { jx[g.id] = 30 + (i % cols) * gap; slot[g.id] = { x: 30 + (i % cols) * gap, y: i < cols ? 60 : 112, sc: dsc }; });
    cold.forEach((g, i) => { jx[g.id] = 454 + (i % 5) * 34; slot[g.id] = { x: 454 + (i % 5) * 34, y: [40, 74, 108][Math.floor(i / 5)], sc: 0.72 }; });
    floor.sack.forEach((g) => { jx[g.id] = 200; }); floor.crate.forEach((g) => { jx[g.id] = 260; });
    return { tl, st, have, jx, slot, cold, dry, cabs, cabOf, stored, floor, onFloor };
  }

  // Hoạt cảnh nấu thật: người trong bếp đi lấy nguyên liệu (mở hũ), mang tới dụng cụ, mở nắp rồi nấu
  // Hiệu ứng khi dùng dụng cụ: chiên xào lửa bùng và dầu bắn, thái có dao, hầm hấp sôi bong bóng
  const toolFx = (id, x) => {
    if (id === "chao" || id === "you" || id === "kao") return `<ellipse cx="${x}" cy="138" rx="16" ry="5" fill="#ff8a2a" opacity=".7"><animate attributeName="ry" values="3;7;3" dur=".35s" repeatCount="indefinite"/></ellipse>` + [-10, 0, 10].map((d, i) => `<circle cx="${x + d}" cy="118" r="1.8" fill="#ffd27a"><animate attributeName="cy" values="122;102;122" dur="${0.5 + i * 0.12}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;.2;1" dur="${0.5 + i * 0.12}s" repeatCount="indefinite"/></circle>`).join("");
    if (id === "ban") return `<g transform="translate(${x + 4} 126)"><g><animateTransform attributeName="transform" type="rotate" values="-28;10;-28" dur=".45s" repeatCount="indefinite"/><rect x="-1" y="-24" width="3" height="22" fill="#d9dce2"/><rect x="-5" y="-33" width="10" height="9" rx="2" fill="#6b4a2a"/></g></g>`;
    return [-8, 0, 8].map((d, i) => `<circle cx="${x + d}" cy="126" r="2" fill="#fff" opacity=".8"><animate attributeName="cy" values="128;112;128" dur="${0.8 + i * 0.2}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0;.9" dur="${0.8 + i * 0.2}s" repeatCount="indefinite"/></circle>`).join("");
  };
  // Phụ bếp: ra bảng rút phiếu đơn, đưa đầu bếp xem, lúc món xong thì bưng ra bàn phục vụ
  function helperAnim(base) {
    if (G.stage !== "chef" || !(G.chefPost > 0)) return null;
    const carry = G.chefCarry === "h";
    const total = Math.max(3000, Math.round(G.chefEnd - G.chefT0)), el = Math.max(0, Date.now() - G.chefT0), pre = G.chefPre, post = G.chefPost, xb = 650, xc = 205, xp = 487, e = Math.max(pre + 1100, total - post - 500), pc = (v) => (Math.min(1, v / total) * 100).toFixed(2) + "%";
    const A = `animation:NAME ${total}ms linear ${-el}ms both`;
    const tk = `@keyframes qnHt{0%{opacity:0}${pc(1500)}{opacity:0}${pc(1540)}{opacity:1}${pc(2560)}{opacity:1}${pc(2600)}{opacity:0}100%{opacity:0}}`;
    const css = kfs("qnHm", total, [[0, 0, 0, 1], [1100, xb - base, 0, 1], [1500, xb - base, 0, 1], [2300, xc - base, 0, 1], [pre, xc - base, 0, 1], [pre + 1000, 0, 0, 1], ...(carry ? [[e, 0, 0, 1], [e + 500, xc - base, 0, 1], [e + 501, xc - base, 0, 0], [total, xc - base, 0, 0]] : [[total, 0, 0, 1]])])
      + kfs("qnHf", total, [[0, 0, 0, 0], [total - post, 0, 0, 0], [total - post + 1, 0, 0, 1], [total - post + 1100, xp - xc, 0, 1], [total, xp - xc, 0, 1]]) + tk;
    const items = (G.o ? G.o.items : []).slice(0, 3);
    const tray = `<g transform="translate(14 -48)"><ellipse cx="0" cy="3" rx="16" ry="4" fill="#cfd2d8" stroke="#8a8d95"/>${items.map((it, i) => `<g transform="translate(${-12 + i * 9} -14)">${A_foodSvg(it)}</g>`).join("")}</g>`;
    return {
      move: `animation:qnHm ${total}ms ease-in-out ${-el}ms both`, css, ov: "",
      carry: `<g style="${A.replace("NAME", "qnHt")}"><g transform="translate(14 -50)"><rect x="-8" y="-6" width="16" height="12" rx="1.5" fill="#fffdf4" stroke="#a8322b"/><path d="M-5 -2 h10 M-5 2 h7" stroke="#aaa"/></g></g>`,
      front: !carry ? "" : `<g style="animation:qnHf ${total}ms ease-in-out ${-el}ms both"><g transform="translate(${xc} 262) scale(.8)">${personSvg(STAFF.helper)}${tray}</g></g>`
    };
  }
  const A_foodSvg = (it) => A.foodSvg(food(it.id), "").replace('class="qn-food "', 'width="20" height="20"');
  function cookWps(K, who, src) {
    const w = [], seen = {};
    (src || (G.tray || []).slice(0, 3)).forEach((t) => { buildJob(t).steps.forEach((s) => {
      if (s.k === "ing" && !s.mod && !seen["i" + s.id]) { seen["i" + s.id] = 1; w.push({ k: "ing", id: s.id, x: (K.jx[s.id] || 250) + mvOf("kj_" + s.id).x }); }
      else if (s.k === "tool" && K.st[s.id] != null && !seen["t" + s.id]) { seen["t" + s.id] = 1; w.push({ k: "tool", id: s.id, x: K.st[s.id] + mvOf("kt_" + s.id).x }); }
    }); });
    if (who < 0) return w.slice(0, 6);
    const h = w.filter((_, n) => n % 2 === (who + 1) % 2).slice(0, 4);
    return h.length ? h : w.slice(0, 2);
  }
  function cookAnim(key, base, wps, K, amb) {
    if (!wps.length || (G.stage !== "chef" && !amb)) return null;
    const total = amb ? amb.T : Math.max(3000, Math.round(G.chefEnd - G.chefT0)), el = amb ? amb.el : Math.max(0, Date.now() - G.chefT0), n = wps.length, WK = 0.7, DW = 1.1, BK = 0.9, U = n * (WK + DW) + BK, pre = G.chefPre || 0, post = G.chefPost || 0, Wd = Math.max(1500, total - pre - post), f = (u) => (pre + u / U * Wd) / total;
    const pc = (v) => (v * 100).toFixed(2) + "%", win = (nm, a, b) => `@keyframes ${nm}{0%{opacity:0}${pc(a)}{opacity:0}${pc(a + 0.002)}{opacity:1}${pc(b)}{opacity:1}${pc(b + 0.002)}{opacity:0}100%{opacity:0}}`;
    const run = (nm, ease) => `animation:${nm} ${total}ms ${ease || "linear"} ${-el}ms ${amb ? "infinite" : "both"}`;
    let t = 0; const pts = pre ? [[0, 0], [pre / total, 0]] : [[0, 0]], mk = [];
    wps.forEach((p) => { const a = t + WK, b = a + DW; pts.push([f(a), p.x - base], [f(b), p.x - base]); mk.push({ p, a: f(a), b: f(b) }); t = b; });
    pts.push([f(U), 0], [1, 0]);
    let css = `@keyframes qnR${key}{${pts.map(([p, dx]) => `${pc(p)}{transform:translateX(${dx}px)}`).join("")}}`, ov = "", carry = "";
    mk.forEach((m, k) => {
      css += win(`qnR${key}o${k}`, m.a, m.b);
      if (m.p.k === "ing") {
        const sl = K.slot[m.p.id], y = sl ? sl.y - 42 * sl.sc : 100, g = D.ing.find((x) => x.id === m.p.id), nx = mk.slice(k + 1).find((z) => z.p.k === "tool");
        ov += `<g style="${run(`qnR${key}o${k}`)};pointer-events:none"><g transform="translate(${m.p.x + 10} ${y - 2}) rotate(-24)"><ellipse rx="11" ry="3.4" fill="#d9b45a" stroke="#7a5a2a"/><circle cy="-3.6" r="1.8" fill="#7a5a2a"/></g><path d="M${m.p.x - 14} ${y - 8} l-4 -5 M${m.p.x} ${y - 12} v-6 M${m.p.x + 14} ${y - 8} l4 -5" stroke="#fff3b0" stroke-width="1.8" stroke-linecap="round"/></g>`;
        if (g) { const b2 = nx ? nx.b : Math.min(0.995, m.b + 0.08); css += win(`qnR${key}c${k}`, m.b, b2); carry += `<g style="${run(`qnR${key}c${k}`)}"><g transform="translate(14 -50) scale(.42)">${kitItem(g)}</g></g>`; }
      } else {
        ov += `<g style="${run(`qnR${key}o${k}`)};pointer-events:none"><g transform="translate(${m.p.x + 12} 102) rotate(-16)"><ellipse rx="17" ry="4" fill="#a3a8b0" stroke="#4a4e55" stroke-width="1.2"/><circle cy="-4.5" r="2.4" fill="#4a4e55"/></g>${toolFx(m.p.id, m.p.x)}<g class="qn-steam"><path d="M${m.p.x - 8} 112 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g><g class="qn-steam s2"><path d="M${m.p.x + 4} 112 q6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g></g>`;
      }
    });
    if (key === "c0" && pre) { css += win(`qnR${key}r`, Math.max(0, pre - 800) / total, pre / total); carry += `<g style="${run(`qnR${key}r`)}"><g transform="translate(0 -96)"><rect x="-10" y="-7" width="20" height="14" rx="2" fill="#fffdf4" stroke="#a8322b"/><path d="M-6 -3 h12 M-6 1 h8" stroke="#aaa"/></g></g>`; }
    let move = run(`qnR${key}`, "ease-in-out"), front = "";
    // phụ bếp đang bận thì đầu bếp tự bưng món ra bàn phục vụ
    if (key === "c0" && G.chefCarry === "c" && post) {
      css += `@keyframes qnRc0o{0%{opacity:1}${pc(total - post)}{opacity:1}${pc(total - post + 1)}{opacity:0}100%{opacity:0}}` + kfs("qnRcf", total, [[0, 0, 0, 0], [total - post, 0, 0, 0], [total - post + 1, 0, 0, 1], [total - post + 1100, 487 - base, 0, 1], [total, 487 - base, 0, 1]]);
      move += `, qnRc0o ${total}ms linear ${-el}ms both`;
      const tray = `<g transform="translate(14 -48)"><ellipse cx="0" cy="3" rx="16" ry="4" fill="#cfd2d8" stroke="#8a8d95"/>${(G.o ? G.o.items : []).slice(0, 3).map((it, i) => `<g transform="translate(${-12 + i * 9} -14)">${A_foodSvg(it)}</g>`).join("")}</g>`;
      front = `<g style="animation:qnRcf ${total}ms ease-in-out ${-el}ms both"><g transform="translate(${base} 262) scale(.8)">${personSvg(STAFF.chef)}${tray}</g></g>`;
    }
    return { move, css, ov, carry, front };
  }
  function chefTarget() {
    const G2 = kitchenGeo();
    if (!G.c || G.mode !== "day") return 330;
    if (G.stage === "order") return 590;
    const s = curStep(); if (!s) return 590;
    if (s.k === "tool") return (G2.st[s.id] || 330) + mvOf("kt_" + s.id).x;
    if (s.k === "ing") return (G2.jx[s.id] || 250) + mvOf("kj_" + s.id).x;
    return 560;
  }
  // Quầy: nhìn thẳng mặt khách. Khách đứng bên trái, lời thoại bên phải có thanh kiên nhẫn, hàng khách chờ ở phía trên
  // Cửa nhận đơn giữa tường bếp (kiểu quầy xe bán đồ ăn): thấy khách đang đứng và hàng chờ qua khung cửa, bấm để sang Quầy
  function hatchSvg() {
    const c = G.c, pk = (G.pk || []).slice(0, 3), wantsOrder = !!c && G.stage === "order";
    let s = `<g${G.edit ? "" : ` data-q="space" data-v="ctr" style="cursor:pointer"`}><title>Cửa nhận đơn: bấm để sang Quầy</title><rect x="296" y="2" width="128" height="112" rx="4" fill="#6e4a2c" stroke="#3a2210" stroke-width="2"/><rect x="304" y="30" width="112" height="70" rx="2" fill="#bfe3f2"/><rect x="304" y="66" width="112" height="34" fill="#d8c8a8"/>`;
    pk.slice().reverse().forEach((p, i) => { const n = pk.length - 1 - i; s += figAt(p.c.id, "normal", 382 - n * 26 - 4, 44, 30, 46); });
    if (c) s += figAt(c.id, G.mood === "angry" ? "angry" : G.mood, 322, 36, 44, 67);
    s += `<rect x="304" y="30" width="112" height="70" rx="2" fill="none" stroke="#3a2210" stroke-width="2"/><path d="M304 100 L416 30" stroke="#fff" stroke-width="2" opacity=".12"/>`;
    s += `<rect x="298" y="98" width="124" height="10" rx="2" fill="#a77540" stroke="#5a3a1e"/><rect x="298" y="98" width="124" height="2.4" fill="#fff" opacity=".35"/>`;
    for (let i = 0; i < 8; i++) s += `<rect x="${290 + i * 18}" y="6" width="9" height="22" fill="#d9362b"/><rect x="${299 + i * 18}" y="6" width="9" height="22" fill="#fffdf4"/><path d="M${290 + i * 18} 28 q9 9 18 0" fill="${i % 2 ? "#fffdf4" : "#d9362b"}"/>`;
    s += `<rect x="290" y="2" width="144" height="5" rx="2" fill="#3a2210"/><rect x="322" y="106" width="76" height="9" rx="2" fill="#3a2410" stroke="#e8c15a" stroke-width=".8"/><text x="360" y="113.4" font-size="7.5" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">取单口 · Nhận đơn</text>`;
    if (wantsOrder) s += `<circle cx="412" cy="22" r="9" fill="#e5412f" stroke="#fff" stroke-width="1.5"><animate attributeName="r" values="8;10.5;8" dur="1s" repeatCount="indefinite"/></circle><text x="412" y="26" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">!</text>`;
    return s + `</g>`;
  }
  const figAt = (id, mood, x, y, w, h) => A.figure(id, mood).replace('class="qn-fig"', "").replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
  // Quầy dạng dọc cho điện thoại (400x640): lời khách ở trên cùng, khách và máy tính tiền ở dưới; bấm máy tính tiền để mở bảng ghi đơn
  function ctrPortrait(b, pk) {
    const c = G.c, ord = !!c && G.stage === "order" && staffV("phucvu") < 1, tot = G.tray.reduce((a, t) => a + priceOf(food(t.id)) * t.qty, 0);
    let s = `<svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMin meet" class="qn-svg qn-ptr" role="img" aria-label="Quầy"><defs><linearGradient id="qcs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9def0"/><stop offset="1" stop-color="#f6efdc"/></linearGradient><linearGradient id="qcw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98550"/><stop offset="1" stop-color="#7a4f28"/></linearGradient></defs><rect width="400" height="640" fill="url(#qcs)"/>`;
    s += `<rect y="470" width="400" height="170" fill="#d8c8a8"/>`;
    for (let i = 0; i < 10; i++) s += `<rect x="${i * 40}" y="0" width="20" height="28" fill="#a8322b"/><rect x="${i * 40 + 20}" y="0" width="20" height="28" fill="#fffdf4"/><path d="M${i * 40} 28 q10 11 20 0 q10 11 20 0" fill="${i % 2 ? "#fffdf4" : "#a8322b"}"/>`;
    s += `<text x="16" y="62" font-size="11" font-weight="700" fill="#7a5a3a">Hàng chờ${qLen() > pk.length ? ` (+${qLen() - pk.length})` : ""}</text>`;
    pk.forEach((p, i) => { const cx = 30 + i * 40, id = "qcq" + i; s += `<g data-q="peek" data-v="${i}" style="cursor:pointer"><clipPath id="${id}"><circle cx="${cx}" cy="84" r="16"/></clipPath><circle cx="${cx}" cy="84" r="16" fill="#fffdf4" stroke="${p.self ? "#a8322b" : "#c9a063"}" stroke-width="2"/><g clip-path="url(#${id})">${figAt(p.c.id, "normal", cx - 17, 70, 34, 52)}</g></g>`; });
    s += `<path d="M110 282 l-6 26 l36 -26z" fill="#fffdf4" stroke="#c9a063" stroke-width="3" stroke-linejoin="round"/><rect x="12" y="108" width="376" height="176" rx="16" fill="#fffdf4" stroke="#c9a063" stroke-width="3"/><rect x="108" y="280" width="30" height="6" fill="#fffdf4"/>`;
    s += `<foreignObject x="18" y="112" width="364" height="168"><div xmlns="http://www.w3.org/1999/xhtml" class="qn-bub qn-cbub">${b}</div></foreignObject>`;
    if (c) s += figAt(c.id, G.mood === "angry" ? "angry" : G.mood, 14, 312, 170, 258);
    s += `<ellipse cx="200" cy="540" rx="220" ry="6" fill="#000" opacity=".15"/><rect x="0" y="530" width="400" height="18" fill="url(#qcw)"/><rect x="0" y="530" width="400" height="3" fill="#fff" opacity=".35"/><rect x="0" y="548" width="400" height="92" fill="#8a5a2c"/>`;
    s += `<rect x="24" y="568" width="190" height="46" rx="6" fill="#3a2410" stroke="#e8b83c" stroke-width="2"/><text x="119" y="599" font-size="22" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi);letter-spacing:4px">点餐 · 菜单</text>`;
    s += `<g${G.edit ? "" : ` data-q="regopen" style="cursor:pointer"`} transform="translate(236 462) scale(1.55)"><rect x="-14" y="-36" width="108" height="104" fill="transparent"/><ellipse cx="38" cy="42" rx="44" ry="5" fill="#000" opacity=".18"/><path d="M0 40 L8 14 H68 L76 40z" fill="#4a4f58" stroke="#2a2d33" stroke-width="1.5"/><rect x="14" y="-4" width="48" height="20" rx="3" fill="#2a2d33"/><rect x="18" y="0" width="40" height="12" rx="2" fill="#9fe8c0"/><text x="54" y="9.6" font-size="9" font-weight="700" text-anchor="end" fill="#1a4a30" style="font-family:monospace">${fm(tot)}</text>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${12 + (i % 3) * 18}" y="${20 + Math.floor(i / 3) * 10}" width="14" height="7" rx="1.5" fill="#d9dce2"/>`).join("")}<text x="38" y="52" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">收银机</text></g>`;
    if (ord && !G.reg) s += `<g data-q="regopen" style="cursor:pointer"><rect x="222" y="418" width="156" height="26" rx="13" fill="#a8322b"><animate attributeName="opacity" values="1;.6;1" dur="1s" repeatCount="indefinite"/></rect><text x="300" y="436" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">Bấm máy tính để ghi đơn</text></g>`;
    return s + `</svg>`;
  }
  function counterSvg() {
    const c = G.c, o = G.o, py = pyOn(), wait = staffV("phucvu") > 0, pk = (G.pk || []).slice(0, 6), inOrder = G.stage === "order";
    let s = `<svg viewBox="0 0 720 330" class="qn-svg" role="img" aria-label="Quầy"><defs><linearGradient id="qcs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9def0"/><stop offset="1" stop-color="#f6efdc"/></linearGradient><linearGradient id="qcw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98550"/><stop offset="1" stop-color="#7a4f28"/></linearGradient></defs><rect width="720" height="330" fill="url(#qcs)"/>`;
    [[20, 120, 70, 90, "#d9c9a6"], [100, 100, 60, 110, "#cdbb94"], [560, 110, 80, 100, "#d6c6a2"], [640, 130, 70, 80, "#cdbb94"]].forEach(([x, y, w, h, f]) => { s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" opacity=".7"/><path d="M${x - 6} ${y} h${w + 12} l-8 -12 h${-w + 4}z" fill="#a8322b" opacity=".55"/>`; });
    s += `<rect y="196" width="720" height="134" fill="#d8c8a8"/><rect y="196" width="720" height="4" fill="#b8a684"/>`;
    for (let i = 0; i < 18; i++) s += `<rect x="${i * 40}" y="0" width="20" height="30" fill="#a8322b"/><rect x="${i * 40 + 20}" y="0" width="20" height="30" fill="#fffdf4"/><path d="M${i * 40} 30 q10 12 20 0 q10 12 20 0" fill="${i % 2 ? "#fffdf4" : "#a8322b"}"/>`;
    s += `<rect y="0" width="720" height="5" fill="#6e4a2c"/>`;
    [34, 686].forEach((x) => { s += `<path d="M${x} 42 v14" stroke="#6e4a2c" stroke-width="2"/><ellipse cx="${x}" cy="70" rx="14" ry="17" fill="#d9362b" stroke="#8a1f1a" stroke-width="1.5"/><text x="${x}" y="75" font-size="14" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">福</text>`; });
    if (c) s += figAt(c.id, G.mood === "angry" ? "angry" : G.mood, 60, 64, 160, 243);
    // hàng khách chờ
    s += `<text x="276" y="52" font-size="10" font-weight="700" fill="#7a5a3a">Hàng chờ${qLen() > pk.length ? ` (+${qLen() - pk.length})` : ""}</text>`;
    pk.forEach((p, i) => { const cx = 292 + i * 40, id = "qcq" + i; s += `<g data-q="peek" data-v="${i}" style="cursor:pointer"><clipPath id="${id}"><circle cx="${cx}" cy="76" r="16"/></clipPath><circle cx="${cx}" cy="76" r="16" fill="#fffdf4" stroke="${p.self ? "#a8322b" : "#c9a063"}" stroke-width="2"/><g clip-path="url(#${id})">${figAt(p.c.id, "normal", cx - 17, 62, 34, 52)}</g></g>`; });
    // bong bóng lời thoại
    s += `<path d="M268 150 l-26 14 l28 6z" fill="#fffdf4" stroke="#c9a063" stroke-width="3" stroke-linejoin="round"/><rect x="266" y="94" width="440" height="156" rx="16" fill="#fffdf4" stroke="#c9a063" stroke-width="3"/><rect x="262" y="154" width="8" height="14" fill="#fffdf4"/>`;
    let b;
    if (!c) b = `<div class="qn-say"><span class="qn-hid">Chưa có khách. Đồng hồ đang chạy.</span></div>`;
    else {
      const t = o.text, hid = !G.show, vm = !!Q().vimode;
      const head = `<div class="qn-name">${esc(c.name)} <span>${esc(c.zh)}</span>${c.picky ? `<em>khó tính</em>` : ""}${c.chal ? `<em class="chal">${CHAL[c.chal]}</em>` : ""}</div>`;
      const zhb = hid ? `<span class="qn-hid">Khách đang nói... bấm Nghe</span>` : `<div class="qn-zh${vm ? " sm" : ""}">${esc(t.z)}</div>${py && c.chal !== "silent" ? `<div class="qn-py">${esc(t.p)}</div>` : ""}`;
      const say = (vm ? `<div class="qn-vi big">${esc(t.v)}</div>` : "") + zhb + (!vm && G.hint ? `<div class="qn-vi">${esc(t.v)}</div>` : "");
      const btns = `<div class="qn-cbtn"><button data-q="say">${ic("volume-2")} Nghe</button><button data-q="py" class="${py ? "on" : ""}">Pinyin</button><button data-q="hint" class="${G.hint ? "on" : ""}">${ic("lightbulb")} Nghĩa</button><button data-q="vimode" class="${vm ? "on" : ""}">Tiếng Việt</button>${hid ? `<button data-q="reveal">Hiện chữ</button>` : ""}</div>`;
      b = head + `<div class="qn-say">${say}</div>` + btns + (G.mode === "day" ? `<div class="qn-pat"><small>KIÊN NHẪN</small><div><i class="qn-patf" style="width:${Math.max(0, G.pat / G.patMax * 100)}%"></i></div></div>` : "");
    }
    if (innerWidth <= 700) return ctrPortrait(b, pk);
    s += `<foreignObject x="272" y="98" width="430" height="148"><div xmlns="http://www.w3.org/1999/xhtml" class="qn-bub qn-cbub">${b}</div></foreignObject>`;
    // mặt quầy
    s += `<ellipse cx="360" cy="252" rx="380" ry="6" fill="#000" opacity=".15"/><rect x="0" y="246" width="720" height="16" fill="url(#qcw)"/><rect x="0" y="246" width="720" height="3" fill="#fff" opacity=".35"/><rect x="0" y="262" width="720" height="68" fill="#8a5a2c"/><rect x="0" y="262" width="720" height="5" fill="#000" opacity=".2"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${12 + i * 80}" y="274" width="68" height="46" rx="4" fill="#a77540" stroke="#5a3a1e" stroke-width="1.2"/>`;
    s += `<rect x="270" y="276" width="180" height="42" rx="6" fill="#3a2410" stroke="#e8b83c" stroke-width="2"/><text x="360" y="304" font-size="22" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi);letter-spacing:4px">点餐 · 菜单</text>`;
    s += `<g transform="translate(560 232)"><ellipse cx="0" cy="14" rx="16" ry="4" fill="#000" opacity=".2"/><path d="M-14 12 q0 -18 14 -18 q14 0 14 18z" fill="#e8c15a" stroke="#7a5a1a" stroke-width="1.5"/><rect x="-2" y="-12" width="4" height="6" fill="#7a5a1a"/></g>`;
    s += `<g transform="translate(610 206)"><ellipse cx="38" cy="42" rx="44" ry="5" fill="#000" opacity=".18"/><path d="M0 40 L8 14 H68 L76 40z" fill="#4a4f58" stroke="#2a2d33" stroke-width="1.5"/><rect x="14" y="-4" width="48" height="20" rx="3" fill="#2a2d33"/><rect x="18" y="0" width="40" height="12" rx="2" fill="#9fe8c0"/><text x="54" y="9.6" font-size="9" font-weight="700" text-anchor="end" fill="#1a4a30" style="font-family:monospace">${fm(G.tray.reduce((a, t) => a + priceOf(food(t.id)) * t.qty, 0))}</text>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${12 + (i % 3) * 18}" y="${20 + Math.floor(i / 3) * 10}" width="14" height="7" rx="1.5" fill="#d9dce2"/>`).join("")}<text x="38" y="52" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">收银机</text></g>`;
    return s + `${dayTint("kit")}</svg>`;
  }
  function kitchenSvg() {
    const personSvg = () => "";
    const q = Q(), K = kitchenGeo(), d = dayObj(), cur = G.stage === "cook" ? curStep() : null;
    let s = `<svg viewBox="0 0 720 330" class="qn-svg" role="img" aria-label="Gian bếp"><defs><radialGradient id="qvg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#3a2210" stop-opacity="0"/><stop offset="1" stop-color="#3a2210" stop-opacity=".3"/></radialGradient><linearGradient id="qkw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ead6"/><stop offset="1" stop-color="#e3d6b8"/></linearGradient><linearGradient id="qkf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8f7a"/><stop offset="1" stop-color="#7d725f"/></linearGradient><linearGradient id="qkc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b6a3d"/><stop offset="1" stop-color="#6e4a2c"/></linearGradient></defs>${KDEFS}<rect width="720" height="330" fill="url(#qkw)"/><g transform="translate(0 40)">`;
    for (let r = 0; r < 11; r++) for (let c = 0; c < 26; c++) s += `<rect x="${c * 30 - (r % 2 ? 15 : 0) + 1}" y="${r * 14 + 1}" width="28" height="12" rx="1.5" fill="#fffdf6" opacity=".82"/><rect x="${c * 30 - (r % 2 ? 15 : 0) + 2}" y="${r * 14 + 2}" width="26" height="3" rx="1.5" fill="#fff" opacity=".7"/>`;
    s += `<rect x="10" y="116" width="604" height="32" fill="url(#qkMv)"/><path d="M10 124 H614 M10 132 H614 M10 140 H614" stroke="#fff" stroke-opacity=".35"/><rect x="10" y="116" width="604" height="2.5" fill="#6a7079"/>`;

    s += `<rect y="150" width="720" height="140" fill="url(#qkf)"/>`;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if ((r + c) % 2 === 0) s += `<rect x="${c * 54 - r * 10}" y="${216 + r * 15}" width="54" height="15" fill="#000" opacity=".09"/>`;
    s += `<ellipse cx="300" cy="262" rx="260" ry="14" fill="#fff" opacity=".07"/>`;
    // kệ nguyên liệu: hiện đủ hàng đã nhập kèm số lượng
    [60, 112].forEach((y) => { s += `<rect x="14" y="${y}" width="276" height="6" rx="2" fill="url(#qkWd)"/><rect x="14" y="${y}" width="276" height="1.6" fill="#fff" opacity=".4"/><rect x="14" y="${y + 6}" width="276" height="3" fill="#000" opacity=".16"/><path d="M40 ${y + 9} v8 l8 -8 M262 ${y + 9} v8 l-8 -8" stroke="#6a7079" stroke-width="3" fill="none"/>`; });
    // tủ lạnh kính gắn tường: đồ tươi sống (thịt, trứng, rau, trái cây, sữa) để trong này
    s += `<rect x="428" y="2" width="182" height="114" rx="7" fill="url(#qkM)"/><rect x="436" y="9" width="166" height="100" rx="4" fill="#cfe6f2"/><rect x="436" y="9" width="166" height="100" rx="4" fill="#9fc8de" opacity=".35"/><rect x="436" y="9" width="30" height="100" fill="#fff" opacity=".22"/>`;
    [42, 76, 110].forEach((y) => { s += `<rect x="436" y="${y}" width="166" height="3.5" fill="#dfe6ea"/><rect x="436" y="${y + 3.5}" width="166" height="2" fill="#6a7079" opacity=".35"/>`; });
    s += `<rect x="597" y="30" width="5" height="52" rx="2.5" fill="url(#qkMv)"/><rect x="462" y="-1" width="114" height="8" rx="3" fill="#3a3f47"/><text x="519" y="5.6" font-size="7" font-weight="700" text-anchor="middle" fill="#9fe0ff" style="font-family:var(--hanzi)">冷藏 4°C</text>`;
    s += hatchSvg();
    s += clockSvg(d.t);
    { const sto = cur && cur.k === "tool" && toolStored(cur.id) ? D.tools.find((t) => t.id === cur.id) : null; if (sto) s += `<g data-q="ktput" data-v="${sto.id}" style="cursor:pointer"><rect x="120" y="26" width="360" height="22" rx="6" fill="#a8322b"/><text x="300" y="41" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">Cần dụng cụ ${sto.z} (${sto.v}) đang nằm trong kho. Bấm vào đây để lấy ra.</text></g>`; }
{ const need = cur && cur.k === "ing" ? K.stored.find((g) => g.id === cur.id) : null; if (need) s += `<g data-q="fetch" data-v="${need.id}" style="cursor:pointer"><rect x="120" y="26" width="360" height="22" rx="6" fill="#a8322b"/><text x="300" y="41" font-size="12" font-weight="700" text-anchor="middle" fill="#fff">Cần ${need.z} (${need.v}) đang nằm trong kho. Bấm vào đây để lấy ra.</text></g>`; }
    if (!K.have.length) s +=`<text x="190" y="62" font-size="14" text-anchor="middle" fill="#7a5a3a">Kho trống. Hãy nhập nguyên liệu ở màn Chuẩn bị.</text>`;
    K.have.forEach((g) => {
      const sl = K.slot[g.id]; if (!sl) return;
      const qn = stockOf(g.id), hot = needs("ing", g.id), sc = sl.sc;
      s += mvw("kj_" + g.id, `<g transform="translate(${sl.x - 18 * sc} ${sl.y - 42 * sc}) scale(${sc})"${G.stage === "cook" && !G.edit ? ` data-q="cook" data-k="ing" data-v="${g.id}" style="cursor:pointer"` : ""}>${kitItem(g)}<circle cx="31" cy="6" r="8" fill="#a8322b"/><text x="31" y="9.5" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${qn}</text>${hot ? `<rect x="-3" y="-3" width="44" height="47" rx="7" fill="none" stroke="#e8b83c" stroke-width="2.5"/>` : ""}</g>`);
    });
    // người làm bếp đứng sau quầy: nửa thân dưới bị tủ che
    const cx = G.chefX == null ? 330 : G.chefX, work = G.cookBusy ? " qn-working" : ""; let ovR = "", hFront = "";
    // bếp có khách xếp hàng chờ: nhân viên vẫn đi lấy nguyên liệu, nấu trên bếp (hoạt cảnh nền) chứ không đứng yên
    const ambOn = !offDuty() && !staffGone() && G.stage !== "chef" && G.mode === "day" && dayObj().ph === "open" && ((G.pk || []).length > 0 || (G.bg || []).length > 0), srcAmb = (G.bg || []).concat(G.pk || []).slice(0, 2).flatMap((x) => (x.o && x.o.items) || []).slice(0, 3);
    const ambA = (key, base, i, who) => { if (!ambOn) return null; const T = 9000 + (i % 4) * 1500; return cookAnim(key, base, cookWps(K, who, srcAmb), K, { T, el: (Date.now() + i * 2300) % T }); };
    if (!offDuty()) { const ch = `<g class="qn-chef" style="transform:translate(${cx}px,0);transition:transform .9s ease-in-out"><g class="${G.stage === "cook" && cur && cur.k === "tool" ? "qn-working" : ""}" transform="translate(0 158) scale(.9)">${personSvg(STAFF.chef)}</g></g>`; s += G.leaveT ? `<g class="qn-lv" style="--dx:${Math.max(120, 670 - cx)}px">${ch}</g>` : ch; }
    for (let i = 0; i < Math.min(5, staffV("daubep")); i++) { const an = i === 0 && G.stage === "chef" ? cookAnim("c0", 150 + mvOf("kdb0").x, cookWps(K, -1), K) : ambA("c" + i, 150 + i * 96 + mvOf("kdb" + i).x, i, -1); if (an) { ovR += `<style>${an.css}</style>` + an.ov; hFront += an.front || ""; } s += mvw("kdb" + i, an ? `<g style="${an.move}"><g class="qn-working" transform="translate(${150 + i * 96} 156) scale(.8)">${personSvg(STAFF.chef)}${an.carry}</g></g>` : `<g ${i === 0 && G.stage === "chef" ? `class="qn-chefwalk" style="--dx:${430 - i * 96}px;animation-duration:${Math.max(3000, Math.round(G.chefEnd - G.chefT0))}ms;animation-delay:-${Date.now() - G.chefT0}ms"` : ""}><g class="${chefAuto() ? "qn-working" : ""}" transform="translate(${150 + i * 96} 156) scale(.8)">${personSvg(STAFF.chef)}</g></g>`); }
    const nh = Math.min(8, staffV("phubep")), hs = nh > 4 ? Math.round(470 / (nh - 1)) : 100, hsc = nh > 4 ? 0.7 : 0.82;
    for (let i = 0; i < nh; i++) { if (i === 0 && (G.hv || []).length) continue; const ha = i === 0 ? helperAnim(120 + mvOf("khb0").x) : null, an = ha || (G.stage === "chef" ? cookAnim("h" + i, 120 + i * hs + mvOf("khb" + i).x, cookWps(K, i), K) : ambA("h" + i, 120 + i * hs + mvOf("khb" + i).x, i + 1, i)); if (ha) hFront += ha.front; if (an) ovR += `<style>${an.css}</style>` + an.ov; s += mvw("khb" + i, an ? `<g style="${an.move}"><g class="qn-working" transform="translate(${120 + i * hs} 156) scale(${hsc})">${personSvg(STAFF.helper)}<g transform="scale(1)">${an.carry}</g></g></g>` : `<g class="qn-working" transform="translate(${120 + i * hs} 156) scale(${hsc})">${personSvg(STAFF.helper)}</g>`); }
    // đầu bếp đưa món cho phụ bếp: phụ bếp đi sau dãy tủ (che chân), vòng ra đặt món lên bàn phục vụ rồi quay về chỗ cũ
    let hvB = "";
    (G.hv || []).slice(0, 4).forEach((h) => { const cx0 = h.cx, nm = "qnHo" + h.id, X1 = 640 - cx0, X2 = 578 - cx0, it = h.it, H0 = 120 + mvOf("khb0").x - cx0, hsc0 = Math.min(8, staffV("phubep")) > 4 ? 0.7 : 0.82;
      const P = [[0, H0, 0], [900, 36, 0], [1300, 36, 0], [2300, X1, 0], [2301, X1, 0], [2900, X1, 76], [HO, X2, 76], [HO + 700, X1, 76], [HO + 1300, X1, 0], [HO + 1301, X1, 0], [HV, H0, 0]], bh = (p) => p[0] > 2300 && p[0] < HO + 1301;
      const body = `<g class="${h.e > HO + 1300 || h.e < 900 ? "" : "qn-working"}" transform="translate(${cx0} 156) scale(${hsc0})">${personSvg(STAFF.helper)}</g>${it ? `<g style="animation:${nm}p ${HV}ms linear ${-h.e}ms both"><g transform="translate(${cx0 - 4} 118)"><ellipse cx="14" cy="22" rx="14" ry="3.6" fill="#fff" stroke="#c9ccd2"/><g transform="translate(4 2)">${A.foodSvg(food(it.id), "").replace("class=\"qn-food \"", "width=\"20\" height=\"20\"")}</g></g></g>` : ""}`;
      const lay = (k, vis) => `<style>${kfs(nm + k, HV, P.map((p, i) => [p[0], p[1], p[2], vis(p) ? 1 : 0]))}</style><g style="animation:${nm}${k} ${HV}ms linear ${-h.e}ms both">${body}</g>`;
      s += `<style>${kfs(nm + "p", HV, [[0, 0, 0, 1], [HO - 1, 0, 0, 1], [HO, 0, 0, 0], [HV, 0, 0, 0]])}</style>` + lay("a", (p) => !bh(p)); hvB += lay("b", (p) => bh(p)); });

    // bàn bếp
    s += `<rect x="10" y="146" width="604" height="11" rx="3" fill="url(#qkMv)"/><rect x="10" y="146" width="604" height="2" rx="1" fill="#fff" opacity=".8"/><rect x="10" y="157" width="604" height="3" fill="#000" opacity=".25"/><rect x="14" y="160" width="596" height="56" fill="url(#qkc)"/><rect x="14" y="208" width="596" height="8" fill="#241610"/>`;
    const canCab = !G.edit;
    for (let i = 0; i < 11; i++) {
      const cx0 = 22 + i * 54, unl = i < K.cabs.length, items = unl ? K.cabs[i] : [], lockHere = i < 9 && !unl, glow = unl && items.some((g) => needs("ing", g.id)) && G.cabOpen !== i;
      s += `<g${unl && canCab ? ` data-q="cabopen" data-v="${i}" style="cursor:pointer"` : ""}><rect x="${cx0}" y="164" width="48" height="42" rx="3" fill="#a77540" stroke="#5a3a1e" stroke-width="1.2"/><rect x="${cx0 + 4}" y="169" width="40" height="32" rx="2" fill="#b98550" stroke="#7a4f28" stroke-width=".8"/><rect x="${cx0 + 4}" y="169" width="40" height="4" rx="2" fill="#fff" opacity=".18"/><rect x="${cx0 + 20}" y="180" width="8" height="2.4" rx="1.2" fill="url(#qkM)"/>`;
      if (unl) s += `<rect x="${cx0 + 6}" y="186" width="36" height="13" rx="2" fill="#3a2410" opacity=".88"/>` + (items.length ? items.map((g, k) => `<text x="${cx0 + 14 + k * 20}" y="196" font-size="${g.z.length > 2 ? 7 : 10}" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${g.z.slice(0, 3)}</text>`).join("") : `<text x="${cx0 + 24}" y="196" font-size="7" text-anchor="middle" fill="#c9b27a">trống</text>`) + (glow ? `<rect x="${cx0 - 1}" y="163" width="50" height="44" rx="4" fill="none" stroke="#e8b83c" stroke-width="2.6"/>` : "");
      else if (lockHere) s += `<rect x="${cx0}" y="164" width="48" height="42" rx="3" fill="#000" opacity=".34"/>` + (i === K.cabs.length ? `<text x="${cx0 + 24}" y="188" font-size="8" font-weight="700" text-anchor="middle" fill="#f5d98a">Cấp</text><text x="${cx0 + 24}" y="199" font-size="10" font-weight="700" text-anchor="middle" fill="#f5d98a">${cabLv(i)}</text>` : "");
      s += `</g>`;
    }
    K.tl.forEach((t) => { const on = cur && cur.k === "tool" && cur.id === t.id && G.cookBusy; s += mvw("kt_" + t.id, `<g${G.stage === "cook" && !G.edit ? ` data-q="cook" data-k="tool" data-v="${t.id}" style="cursor:pointer"` : ""}>` + toolSprite(t.id, K.st[t.id], on) + (needs("tool", t.id) ? `<rect x="${K.st[t.id] - 26}" y="96" width="52" height="54" rx="6" fill="none" stroke="#e8b83c" stroke-width="2.6" pointer-events="none"/>` : "") + `</g>` + `<rect x="${K.st[t.id] - 21}" y="147" width="42" height="11" rx="2.5" fill="#3a2410" stroke="#d9b45a" stroke-width=".9"/><circle cx="${K.st[t.id] - 18}" cy="152.5" r=".8" fill="#d9b45a"/><circle cx="${K.st[t.id] + 18}" cy="152.5" r=".8" fill="#d9b45a"/><text x="${K.st[t.id]}" y="155.8" font-size="${t.z.length > 2 ? 8 : 9.5}" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${t.z}</text>`); });
    s += ovR;
    // tủ đựng bát, đĩa, cốc: hai cánh tủ cuối bàn bếp, mở ra rồi mới bấm lấy
    { const vx = 22 + 9 * 54, vw = 102, can = !G.edit, take = G.stage === "cook" && !G.edit, open = can && G.vopen;
      const ico = (id, x, y) => vesIcon(id).replace('class="qn-jar"', `x="${x}" y="${y}" width="30" height="26"`);
      if (!open) {
        if (["bei", "wan", "pan"].some((id) => needs("ves", id))) s += `<rect x="${vx - 1}" y="163" width="${vw + 2}" height="44" rx="4" fill="none" stroke="#e8b83c" stroke-width="2.6" pointer-events="none"/>`;
        s += `<g${can ? ` data-q="vopen" style="cursor:pointer"` : ""}><rect x="${vx}" y="164" width="${vw}" height="42" fill="#fff" opacity="0"/><rect x="${vx + vw / 2 - 21}" y="147" width="42" height="11" rx="2.5" fill="#3a2410" stroke="#d9b45a" stroke-width=".9"/><circle cx="${vx + vw / 2 - 18}" cy="152.5" r=".8" fill="#d9b45a"/><circle cx="${vx + vw / 2 + 18}" cy="152.5" r=".8" fill="#d9b45a"/><text x="${vx + vw / 2}" y="155.8" font-size="8" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">餐具柜</text><rect x="${vx + 8}" y="186" width="${vw - 16}" height="13" rx="2" fill="#3a2410" opacity=".88"/><text x="${vx + vw / 2}" y="196" font-size="10" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">杯 碗 盘</text><text x="${vx + vw / 2}" y="203" font-size="7" font-weight="700" text-anchor="middle" fill="#f5d98a">cốc · bát · đĩa</text>${can ? `<path d="M${vx + 10} 200 l4 3 l4 -3" fill="none" stroke="#f5d98a" stroke-width="1.6" opacity=".8"/>` : ""}</g>`;
      } else {
        s += `<g><rect x="${vx}" y="164" width="${vw}" height="42" rx="2" fill="#2a1a0e" data-q="vopen" style="cursor:pointer"/><path d="M${vx} 164 l-11 4 v34 l11 4z" fill="#a77540" stroke="#5a3a1e"/><path d="M${vx + vw} 164 l11 4 v34 l-11 4z" fill="#a77540" stroke="#5a3a1e"/><rect x="${vx + 3}" y="188" width="${vw - 6}" height="3" fill="#8a5a2c"/>`
          + [["bei", "杯"], ["wan", "碗"], ["pan", "盘"]].map(([id, lb], k) => `<g${take ? ` data-q="cook" data-k="ves" data-v="${id}" style="cursor:pointer"` : ""}><rect x="${vx + 3 + k * 33}" y="166" width="32" height="38" rx="3" fill="#fff" opacity="0"/>${ico(id, vx + 4 + k * 33, 162)}${needs("ves", id) ? `<rect x="${vx + 2 + k * 33}" y="163" width="34" height="42" rx="4" fill="none" stroke="#e8b83c" stroke-width="2.6"/>` : ""}<text x="${vx + 19 + k * 33}" y="202" font-size="9" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${lb}</text></g>`).join("") + `</g>`;
      } }
    if (canCab && G.cabOpen != null && K.cabs[G.cabOpen]) {
      const i = G.cabOpen, items = K.cabs[i], pw = 118, px = Math.max(12, Math.min(500, 22 + i * 54 + 24 - pw / 2));
      s += `<g><rect x="${px}" y="158" width="${pw}" height="52" rx="4" fill="#2a1a0e" stroke="#e8b83c" stroke-width="1.6" data-q="cabopen" data-v="${i}" style="cursor:pointer"/><path d="M${px} 158 l-9 4 v42 l9 4z M${px + pw} 158 l9 4 v42 l-9 4z" fill="#a77540" stroke="#5a3a1e"/><rect x="${px + 3}" y="192" width="${pw - 6}" height="3" fill="#8a5a2c"/>`;
      items.forEach((g, k) => { const gx = px + 8 + k * 56, hot = needs("ing", g.id); s += `<g transform="translate(${gx} 160) scale(.88)"${G.stage === "cook" ? ` data-q="cook" data-k="ing" data-v="${g.id}" style="cursor:pointer"` : ""}>${kitItem(g)}<circle cx="31" cy="6" r="8" fill="#a8322b"/><text x="31" y="9.5" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${stockOf(g.id)}</text>${hot ? `<rect x="-3" y="-3" width="44" height="47" rx="7" fill="none" stroke="#e8b83c" stroke-width="2.5"/>` : ""}</g>`; });
      if (!items.length) s += `<text x="${px + pw / 2}" y="188" font-size="10" text-anchor="middle" fill="#c9b27a">Tủ trống</text>`;
      s += `</g>`;
    }
    s += hFront;

    const floorUi = (kind, cx) => {
      if (G.edit) return "";
      const fi = K.floor[kind], can = G.stage === "cook";
      let o = `<g data-q="flopen" data-v="${kind}" style="cursor:pointer"><rect x="${cx - 32}" y="226" width="64" height="62" fill="#fff" opacity="0"/>`;
      if (fi.length) o += `<circle cx="${cx + 24}" cy="236" r="9" fill="#a8322b"/><text x="${cx + 24}" y="239.5" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${fi.length}</text><rect x="${cx - 30}" y="284" width="60" height="11" rx="3" fill="#3a2410" opacity=".9"/><text x="${cx}" y="292.5" font-size="8" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${fi.map((g) => g.z.slice(0, 2)).join(" ")}</text>`;
      if (fi.some((g) => needs("ing", g.id)) && G.flOpen !== kind) o += `<rect x="${cx - 33}" y="224" width="66" height="66" rx="6" fill="none" stroke="#e8b83c" stroke-width="2.6"/>`;
      o += `</g>`;
      if (G.flOpen === kind) {
        const pw = 118, px = cx - pw / 2;
        o += `<g><rect x="${px}" y="172" width="${pw}" height="52" rx="4" fill="#2a1a0e" stroke="#e8b83c" stroke-width="1.6" data-q="flopen" data-v="${kind}" style="cursor:pointer"/>`;
        fi.forEach((g, k) => { const gx = px + 8 + k * 56, hot = needs("ing", g.id); o += `<g transform="translate(${gx} 176) scale(.88)"${can ? ` data-q="cook" data-k="ing" data-v="${g.id}" style="cursor:pointer"` : ""}>${kitItem(g)}<circle cx="31" cy="6" r="8" fill="#a8322b"/><text x="31" y="9.5" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${stockOf(g.id)}</text>${hot ? `<rect x="-3" y="-3" width="44" height="47" rx="7" fill="none" stroke="#e8b83c" stroke-width="2.5"/>` : ""}</g>`; });
        if (!fi.length) o += `<text x="${cx}" y="203" font-size="10" text-anchor="middle" fill="#c9b27a">Trống (xếp đồ ở màn Kho)</text>`;
        o += `</g>`;
      }
      return o;
    };
    // quản lý đứng sau các thiết bị dưới sàn (thiết bị che chân)
    for (let i = 0, nq = Math.min(3, staffV("quanly")); i < nq; i++) s += mvw("kman" + i, `<g transform="translate(${560 + i * 50} 252) scale(.8)">${personSvg(STAFF.manager)}</g>`);
    // đồ đặt dưới sàn: bình nước, bao gạo, thùng rau, thùng đá, thùng rác
    const DB = drinkBar(); s += DB.svg; s += `<g transform="translate(${DB.dx} 0)">`;
    s += `<g><ellipse cx="96" cy="289" rx="30" ry="4.5" fill="#000" opacity=".22"/><path d="M70 287 q-5 -30 0 -48 q4 -8 12 -10 h28 q8 2 12 10 q5 18 0 48 q-26 5 -52 0z" fill="#ead9ac" stroke="#a88a52" stroke-width="1.4"/><path d="M72 246 h48 M71 256 h50 M71 266 h50 M71 276 h50 M72 284 h48 M80 232 v52 M90 230 v56 M102 230 v56 M112 232 v52" stroke="#c9b27a" stroke-width=".7" opacity=".55"/><path d="M80 232 q16 -9 32 0 l-3 8 q-13 -5 -26 0z" fill="#d9c58f" stroke="#a88a52" stroke-width="1.2"/><path d="M84 239 q12 5 24 0" stroke="#8a5a2c" stroke-width="2.6" fill="none"/><path d="M92 241 l-3 8 M100 241 l3 8" stroke="#8a5a2c" stroke-width="2" fill="none"/><rect x="79" y="252" width="34" height="27" rx="3" fill="#fbf3dc" stroke="#a8322b" stroke-width="1.2"/><text x="96" y="272" font-size="20" font-weight="700" text-anchor="middle" fill="#a8322b" style="font-family:var(--hanzi)">米</text><text x="96" y="277.5" font-size="5.5" font-weight="700" text-anchor="middle" fill="#7a4f28">25 KG</text><path d="M74 248 q-1 14 0 30" stroke="#fff" stroke-width="3" fill="none" opacity=".45"/></g>` + floorUi("sack", 96);
    s += `<g><ellipse cx="156" cy="289" rx="32" ry="4.5" fill="#000" opacity=".22"/><circle cx="141" cy="250" r="10" fill="#7cc26a" stroke="#4f9a45" stroke-width="1.2"/><path d="M135 247 q6 5 12 0 M141 240 v20 M134 253 q7 -3 14 0" stroke="#4f9a45" stroke-width="1" fill="none"/><path d="M168 260 l5 -18 l5 18z" fill="#f08a2a" stroke="#c4661a" stroke-width=".8"/><path d="M173 242 l-4 -8 M173 242 l4 -8 M173 242 v-10" stroke="#4f9a45" stroke-width="2" fill="none"/><circle cx="157" cy="252" r="8" fill="#e5412f" stroke="#a82a1c" stroke-width=".8"/><path d="M153 245 q4 -3 8 0" stroke="#4f9a45" stroke-width="2" fill="none"/><circle cx="154" cy="250" r="2" fill="#fff" opacity=".55"/><ellipse cx="149" cy="257" rx="6" ry="4" fill="#7a3d8f" stroke="#55286a" stroke-width=".8"/><rect x="128" y="258" width="56" height="29" rx="2" fill="#b98550" stroke="#6e4a2c" stroke-width="1.6"/><path d="M129 268 H183 M129 277.5 H183" stroke="#6e4a2c" stroke-width="1.4"/><path d="M129 263 H183 M129 272.5 H183 M129 282 H183" stroke="#d6a56c" stroke-width=".8" opacity=".6"/><rect x="128" y="258" width="5" height="29" fill="#8a5a2c" stroke="#6e4a2c"/><rect x="179" y="258" width="5" height="29" fill="#8a5a2c" stroke="#6e4a2c"/><rect x="145" y="266" width="22" height="13" rx="2" fill="#f5e6c0" stroke="#6e4a2c" stroke-width=".9"/><text x="156" y="277" font-size="11" font-weight="700" text-anchor="middle" fill="#3f7a35" style="font-family:var(--hanzi)">菜</text></g>` + floorUi("crate", 156); s += `</g>`;
    s += `<g transform="translate(60 0)"><ellipse cx="540" cy="289" rx="36" ry="4.5" fill="#000" opacity=".22"/><path d="M527 228 q-3 -6 0 -11 M540 228 q3 -6 0 -11 M553 228 q-3 -6 0 -11" stroke="#bfe6ff" stroke-width="2" fill="none" opacity=".75"/><rect x="508" y="246" width="64" height="38" rx="4" fill="#e8eef3" stroke="#8a97a3" stroke-width="1.4"/><rect x="506" y="238" width="68" height="11" rx="4" fill="#cfd8e0" stroke="#8a97a3" stroke-width="1.4"/><rect x="526" y="233" width="28" height="5" rx="2.5" fill="#5b6670"/><path d="M512 242 q6 -3 12 0" stroke="#fff" stroke-width="2" fill="none"/><rect x="513" y="254" width="54" height="25" rx="2" fill="#d7e3ee" stroke="#a9b8c6"/><path d="M524 260 v14 M517 267 h14 M519 262 l10 10 M529 262 l-10 10" stroke="#4aa3d8" stroke-width="1.4"/><text x="547" y="271" font-size="14" font-weight="700" text-anchor="middle" fill="#2a6a9a" style="font-family:var(--hanzi)">冰</text><rect x="554" y="257" width="11" height="5" rx="1" fill="#12303f"/><text x="559.5" y="261" font-size="4" text-anchor="middle" fill="#7fffd0">-18C</text><rect x="512" y="284" width="9" height="4" rx="1" fill="#3a3f47"/><rect x="559" y="284" width="9" height="4" rx="1" fill="#3a3f47"/></g>`;
    s += `<g transform="translate(70 0)"><g${G.spoil ? ` data-q="trash" class="qn-trashglow${G.shake === "trash" ? " shake" : ""}" style="cursor:pointer"` : ""}>${G.spoil ? `<rect x="570" y="226" width="52" height="66" fill="#fff" opacity="0"/><text x="596" y="238" font-size="11" font-weight="700" text-anchor="middle" fill="#e5412f">🗑 Đổ bỏ</text>` : ""}<ellipse cx="596" cy="288" rx="14" ry="3" fill="#000" opacity=".2"/><path d="M584 286 l-2 -32 h28 l-2 32z" fill="#4a4f58"/><rect x="580" y="250" width="32" height="6" rx="2" fill="#6a7079"/><path d="M590 262 v18 M596 262 v18 M602 262 v18" stroke="#2a2d33" stroke-width="1.4"/></g></g>`;
    // cửa ra quán nằm ngay dưới bảng đơn (góc phải bếp)

    s += hvB;
    // bàn phục vụ (取餐台) đứng trên sàn, cạnh cửa
    // bàn đóng gói (打包台): nấu xong thì bấm vào đây để đóng gói, đóng gói xong đơn tự được giao đi
    { const pkOn = G.stage === "pack" && G.o, packing = !!G.packing, can = pkOn && !packing && !G.edit;
      s += `<g${can ? ` data-q="pack" style="cursor:pointer"` : ""}><ellipse cx="487" cy="291" rx="80" ry="4.5" fill="#000" opacity=".22"/><rect x="412" y="238" width="150" height="20" rx="3" fill="#5a7a8a"/><rect x="412" y="238" width="150" height="4" rx="2" fill="url(#qkMv)"/><rect x="416" y="258" width="142" height="30" fill="#4a6a7a"/><rect x="416" y="258" width="142" height="6" fill="#6a8a9a"/><rect x="424" y="266" width="126" height="18" rx="3" fill="#3a5666" stroke="#2a4050"/><text x="487" y="279" font-size="12" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi);letter-spacing:3px">打包台</text><rect x="416" y="286" width="5" height="5" fill="#1a2a34"/><rect x="553" y="286" width="5" height="5" fill="#1a2a34"/>`;
      if (pkOn && !packing) G.o.items.slice(0, 6).forEach((it, i) => { const px = 440 + (i % 3) * 47, py = i < 3 ? 243 : 252; s += `<ellipse cx="${px}" cy="${py}" rx="15" ry="3.6" fill="#fff" stroke="#c9ccd2"/><g transform="translate(${px - 10} ${py - 19})">${A.foodSvg(food(it.id), "").replace('class="qn-food "', 'width="20" height="20"')}</g>${it.qty > 1 ? `<text x="${px + 13}" y="${py - 1}" font-size="8" font-weight="700" fill="#a8322b" stroke="#fff" stroke-width=".4">x${it.qty}</text>` : ""}<g class="qn-steam"><path d="M${px} ${py - 20} q-4 -6 0 -12" stroke="#fff" stroke-width="2" fill="none" opacity=".85"/></g>`; });
      if (pkOn && packing) s += `<g><rect x="457" y="220" width="60" height="22" rx="2" fill="#e8c58a" stroke="#8a6a3a" stroke-width="1.5"/><g><animateTransform attributeName="transform" type="translate" values="0 -24;0 0" dur=".5s" fill="freeze"/><rect x="453" y="212" width="68" height="10" rx="2" fill="#d9b070" stroke="#8a6a3a" stroke-width="1.5"/></g><text x="487" y="235" font-size="11" font-weight="700" text-anchor="middle" fill="#a8322b" style="font-family:var(--hanzi)">外卖</text></g>`;
      if (can) s += `<rect x="408" y="206" width="158" height="86" rx="8" fill="none" stroke="#e8b83c" stroke-width="2.8"><animate attributeName="opacity" values="1;.35;1" dur="1.1s" repeatCount="indefinite"/></rect><rect x="437" y="200" width="100" height="16" rx="8" fill="#a8322b"/><text x="487" y="211.5" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">Bấm để đóng gói</text>`;
      s += `</g>`; }

    // món đã nấu xong nằm trên bàn phục vụ cho tới khi phục vụ vào bếp bưng ra bàn khách

    // bảng đơn trong bếp: phiếu đơn của khách hiện tại và các khách đang chờ
    { const tk = G.c && G.o, qn = Math.min(6, qLen());
      s += `<g><rect x="616" y="0" width="100" height="76" rx="4" fill="#5b3a1e" stroke="#3a2210" stroke-width="2"/><rect x="621" y="13" width="90" height="59" rx="2" fill="#e9dcb8"/><text x="666" y="10" font-size="9" font-weight="700" text-anchor="middle" fill="#f5e6c0" style="font-family:var(--hanzi)">订单板</text>`;
      for (let i = 0; i < qn; i++) { const cx = 625 + (i % 3) * 29, cy = 51 + Math.floor(i / 3) * 12; s += `<g${G.pk && G.pk[i] ? ` data-q="peek" data-v="${i}" style="cursor:pointer"` : ""}><rect x="${cx}" y="${cy}" width="25" height="10" fill="#fffdf4" stroke="${G.pk && G.pk[i] && G.pk[i].self ? "#a8322b" : "#c9b27a"}"${G.pk && G.pk[i] && G.pk[i].self ? ' stroke-width="2"' : ""}/><path d="M${cx + 3} ${cy + 3.5} h14 M${cx + 3} ${cy + 7} h9" stroke="#aaa" stroke-width="1.1"/></g>`; }
      const pinOk = !!(tk && G.stage === "order" && !TEST && G.mode === "day" && !G.arr && G.wt && staffV("phucvu") > 0), pe = pinOk ? Date.now() - G.wt - PIN0 : 9e9, pinNow = pinOk && pe >= 0 && pe < PIND;
      if (pinOk && pe < PIND) { clearTimeout(G.pktm); G.pktm = setTimeout(() => { if (host && host.isConnected) rescene(); }, (pe < 0 ? -pe : PIND - pe) + 40); timers.push(G.pktm); }
      const posted = ["tkt", "cook", "pack", "chef"].includes(G.stage), tkt = G.stage === "tkt";
      if (tk && (posted || (pinOk && pe >= 0)) && !(G.tkPick && Date.now() >= G.tkPick)) { s += (pinNow ? `<style>${kfs("qnTkP", PIND, [[0, 0, -12, 0], [900, 0, -12, 0], [1300, 0, 0, 1], [PIND, 0, 0, 1]])}${kfs("qnPW", PIND, [[0, 0, -30, 0], [80, 0, -30, 1], [600, 0, 0, 1], [2000, 0, 0, 1], [PIND, 0, -30, 0]])}</style>` : "") + (G.tkPick ? `<style>@keyframes qnTkF{0%,99%{opacity:1}100%{opacity:0}}</style>` : "") + `<g data-q="${tkt ? "opentk" : "peek"}" data-v="cur" style="cursor:pointer${pinNow ? `;animation:qnTkP ${PIND}ms linear ${-pe}ms both` : ""}${G.tkPick ? `;animation:qnTkF ${Math.max(1, G.tkPick - G.chefT0)}ms linear ${-(Date.now() - G.chefT0)}ms both` : ""}"><rect x="627" y="16" width="78" height="32" rx="2" fill="#fffdf4" stroke="${tkt ? "#e8b83c" : "#a8322b"}" stroke-width="1.6">${tkt ? `<animate attributeName="stroke-width" values="1.6;4.5;1.6" dur="1s" repeatCount="indefinite"/>` : ""}</rect><circle cx="666" cy="17" r="2.6" fill="#a8322b"/>`; G.o.items.slice(0, 4).forEach((it, i) => { s += `<g transform="translate(${630 + i * 19} 21)">${A.foodSvg(food(it.id), "").replace('class="qn-food "', 'width="15" height="15"')}</g><text x="${637.5 + i * 19}" y="44" font-size="7" font-weight="700" text-anchor="middle" fill="#a8322b">×${it.qty}</text>`; }); s += `</g>`; }
      if (pinNow) s += `<g transform="translate(667 198)" pointer-events="none"><g style="animation:qnPW ${PIND}ms linear ${-pe}ms both"><g class="qn-working" transform="scale(.8)">${personSvg(STAFF.waiter)}</g></g></g>`;
      s += `</g>`; }    // người: đầu bếp (người chơi) di chuyển có hiệu ứng, phụ bếp, quản lý, thu ngân, phục vụ đi lại

    return s + `</g>${dayTint("kit")}<rect width="720" height="330" fill="url(#qvg)"/></svg>`;
  }
  // Bếp dọc cho điện thoại: dụng cụ, nguyên liệu, chén đĩa và bàn đóng gói nằm gọn trong một khung hình, không phải vuốt ngang
  function kitchenPhone(kz = 1) {
    const K = kitchenGeo(), cur = G.stage === "cook" ? curStep() : null, can = G.stage === "cook" && !G.edit, W = 400, P = 6;
    const hot = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="none" stroke="#e8b83c" stroke-width="2.6" pointer-events="none"/>`;
    const bar = (yy, txt, q, v) => `<g data-q="${q}" data-v="${v}" style="cursor:pointer"><rect x="${P}" y="${yy}" width="${W - 2 * P}" height="20" rx="6" fill="#a8322b"/><text x="${W / 2}" y="${yy + 14}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">${txt}</text></g>`;
    let s = "", y = 168;
    const sec = (title) => { const o = `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="15" rx="4" fill="#3a2410"/><text x="${P + 8}" y="${y + 11}" font-size="10" font-weight="700" fill="#f5d98a">${title}</text>`; y += 19; return o; };
    // ô nhận đơn (bấm sang Quầy) và bảng đơn
    s += `<g transform="translate(0 46)"><g transform="translate(6 4) scale(.78) translate(-292 0)">${hatchSvg()}</g>`;
    const tk = G.c && G.o, posted = tk && ["tkt", "cook", "pack", "chef"].includes(G.stage), tkt = G.stage === "tkt", qn = Math.min(8, qLen());
    s += `<rect x="124" y="6" width="270" height="88" rx="6" fill="#5b3a1e" stroke="#3a2210" stroke-width="2"/><rect x="130" y="22" width="258" height="66" rx="3" fill="#e9dcb8"/><text x="259" y="17" font-size="11" font-weight="700" text-anchor="middle" fill="#f5e6c0" style="font-family:var(--hanzi)">订单板</text>`;
    for (let i = 0; i < qn; i++) { const cx = 226 + (i % 4) * 40, cy = 28 + Math.floor(i / 4) * 30, pk = G.pk && G.pk[i]; s += `<g${pk ? ` data-q="peek" data-v="${i}" style="cursor:pointer"` : ""}><rect x="${cx}" y="${cy}" width="36" height="26" fill="#fffdf4" stroke="${pk && pk.self ? "#a8322b" : "#c9b27a"}"${pk && pk.self ? ' stroke-width="2"' : ""}/><path d="M${cx + 5} ${cy + 9} h20 M${cx + 5} ${cy + 16} h13" stroke="#aaa" stroke-width="1.4"/></g>`; }
    if (posted) { const its = (G.o.items || []).slice(0, 3); s += `<g data-q="${tkt ? "opentk" : "peek"}" data-v="cur" style="cursor:pointer"><rect x="136" y="26" width="84" height="58" rx="3" fill="#fffdf4" stroke="${tkt ? "#e8b83c" : "#a8322b"}" stroke-width="2">${tkt ? `<animate attributeName="stroke-width" values="2;5;2" dur="1s" repeatCount="indefinite"/>` : ""}</rect>${its.map((it, i) => `<text x="142" y="${42 + i * 13}" font-size="11" font-weight="700" fill="#2d2416" style="font-family:var(--hanzi)">${esc(food(it.id).z)} ×${it.qty}</text>`).join("")}${tkt ? `<text x="178" y="80" font-size="8" font-weight="700" text-anchor="middle" fill="#a8322b">Bấm để mở phiếu</text>` : ""}</g>`; }
    s += "</g>";
    if (G.stage === "cook" && cur && hintOn()) { const tx = stepText(cur); s += `<g pointer-events="none"><rect x="${P}" y="144" width="388" height="20" rx="10" fill="#3a2410" opacity=".92"/><text x="200" y="158" font-size="11" font-weight="700" text-anchor="middle" fill="#f5d98a">${esc(tx.z)} · ${esc(tx.v)}</text></g>`; }
    { const sto = cur && cur.k === "tool" && toolStored(cur.id) ? D.tools.find((t) => t.id === cur.id) : null; if (sto) { s += bar(y, `Cần ${sto.z} (${sto.v}) đang trong kho. Bấm để lấy ra`, "ktput", sto.id); y += 24; } }
    { const nd = cur && cur.k === "ing" ? K.stored.find((g) => g.id === cur.id) : null; if (nd) { s += bar(y, `Cần ${nd.z} (${nd.v}) đang trong kho. Bấm để lấy ra`, "fetch", nd.id); y += 24; } }
    // dụng cụ
    if (K.tl.length) {
      s += sec("Dụng cụ 工具");
      const cols = Math.min(5, K.tl.length), cw = (W - 2 * P) / cols, sc = Math.min(1 + (kz - 1) * 0.5, cw / 56), rh = Math.round(66 * kz), rows = Math.ceil(K.tl.length / cols);
      s += `<rect x="${P}" y="${y - 2}" width="${W - 2 * P}" height="${rows * rh + 2}" rx="6" fill="url(#qkc)"/>`;
      K.tl.forEach((t, i) => { const cx = P + (i % cols + 0.5) * cw, ry = y + Math.floor(i / cols) * rh, by = ry + 52 + Math.round((rh - 66) / 2), on = cur && cur.k === "tool" && cur.id === t.id && G.cookBusy;
        s += `<g${can ? ` data-q="cook" data-k="tool" data-v="${t.id}" style="cursor:pointer"` : ""}><rect x="${cx - cw / 2}" y="${ry}" width="${cw}" height="${rh - 4}" fill="#fff" opacity="0"/><g transform="translate(${cx} ${by}) scale(${sc}) translate(0 -146)">${toolSprite(t.id, 0, on)}</g>${needs("tool", t.id) ? hot(cx - cw / 2 + 2, ry + 1, cw - 4, rh - 6) : ""}<rect x="${cx - 24}" y="${by + 4}" width="48" height="13" rx="3" fill="#3a2410" stroke="#d9b45a" stroke-width=".9"/><text x="${cx}" y="${by + 14}" font-size="${t.z.length > 2 ? 8 : 10}" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${t.z}</text></g>`; });
      y += rows * rh + 4;
    }
    // nguyên liệu: tủ lạnh, kệ khô, tủ gỗ và đồ dưới sàn đều trải ra cho bấm thẳng
    const zones = [["Tủ lạnh 冷藏", K.cold, "#cfe6f2"], ["Kệ khô 干货", K.dry, "#e6d3a8"], ["Tủ gỗ & dưới sàn", K.cabs.flat().concat(K.floor.sack, K.floor.crate), "#d9c7a0"], ["Kho (cần lấy ra mới dùng)", K.stored, "#bdb6a6"]].filter((z) => z[1].length);
    const nIng = zones.reduce((a, z) => a + z[1].length, 0), cols = nIng <= 28 ? 7 : nIng <= 40 ? 9 : 10, cw = (W - 2 * P) / cols, sc = Math.min(0.92 + (kz - 1) * 0.5, cw / 46), rh = Math.round(46 * kz);
    if (!zones.length) { s += `<text x="${W / 2}" y="${y + 24}" font-size="13" text-anchor="middle" fill="#7a5a3a">Kho trống. Hãy nhập nguyên liệu ở màn Chuẩn bị.</text>`; y += 40; }
    zones.forEach(([title, list, col]) => {
      s += sec(title); const rows = Math.ceil(list.length / cols);
      s += `<rect x="${P}" y="${y - 2}" width="${W - 2 * P}" height="${rows * rh + 2}" rx="6" fill="${col}" opacity=".92"/>`;
      list.forEach((g, i) => { const cx = P + (i % cols + 0.5) * cw, ry = y + Math.floor(i / cols) * rh, by = ry + rh - 4 - Math.round((rh - 46) / 2), stored = title.startsWith("Kho"), needF = stored && cur && cur.k === "ing" && cur.id === g.id;
        const act = stored ? (needF ? ` data-q="fetch" data-v="${g.id}"` : "") : can ? ` data-q="cook" data-k="ing" data-v="${g.id}"` : "";
        s += `<g${act}${act ? ' style="cursor:pointer"' : ""}><rect x="${cx - cw / 2}" y="${ry}" width="${cw}" height="${rh}" fill="#fff" opacity="0"/><g transform="translate(${cx - 18 * sc} ${by - 42 * sc}) scale(${sc})"${stored ? ' opacity=".55"' : ""}>${kitItem(g)}<circle cx="31" cy="6" r="8" fill="#a8322b"/><text x="31" y="9.5" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff">${stockOf(g.id)}</text></g>${(!stored && needs("ing", g.id)) || needF ? hot(cx - cw / 2 + 1, ry, cw - 2, rh - 1) : ""}</g>`; });
      y += rows * rh + 4;
    });
    // chén đĩa cốc, bàn sản phẩm (món được dựng ngay trên bàn: chén, nguyên liệu rơi vào, nồi đổ ra) và hộp đóng gói
    const b0 = y + 30, pkOn = G.stage === "pack" && G.o, packing = !!G.packing, canP = pkOn && !packing && !G.edit, px0 = 182, pw = 212, sy = b0 + 40, vcx = px0 + 64;
    const fx = G.lastFx && Date.now() - G.lastFx.t < 1300 ? G.lastFx : null;
    s += `<rect x="${P}" y="${b0}" width="170" height="76" rx="6" fill="url(#qkc)"/>`;
    [["wan", "碗"], ["pan", "盘"], ["bei", "杯"]].forEach(([id, lb], k) => { const cx = P + 30 + k * 54;
      s += `<g${can ? ` data-q="cook" data-k="ves" data-v="${id}" style="cursor:pointer"` : ""}><rect x="${cx - 26}" y="${b0 + 2}" width="52" height="72" fill="#fff" opacity="0"/>${vesIcon(id).replace('class="qn-jar"', `x="${cx - 18}" y="${b0 + 8}" width="36" height="31"`)}<rect x="${cx - 16}" y="${b0 + 46}" width="32" height="15" rx="3" fill="#3a2410" stroke="#d9b45a" stroke-width=".9"/><text x="${cx}" y="${b0 + 58}" font-size="11" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">${lb}</text>${needs("ves", id) ? hot(cx - 25, b0 + 2, 50, 72) : ""}</g>`; });
    const foodImg = (id, x, y2, sz) => `<g transform="translate(${x} ${y2})">${A.foodSvg(food(id), "").replace('class="qn-food "', `width="${sz}" height="${sz}"`)}</g>`;
    const miniIng = (g, sc) => { try { return `<g transform="scale(${sc})"><g transform="translate(-18 -42)">${kitItem(g)}</g></g>`; } catch (e) { return ""; } };
    const box = (bx, lid) => `<g><rect x="${bx}" y="${sy - 22}" width="32" height="22" rx="2" fill="#e8c58a" stroke="#8a6a3a" stroke-width="1.5"/>${lid ? `<g><animateTransform attributeName="transform" type="translate" values="0 -24;0 0" dur=".5s" fill="freeze"/><rect x="${bx - 2}" y="${sy - 30}" width="36" height="9" rx="2" fill="#d9b070" stroke="#8a6a3a" stroke-width="1.5"/></g>` : `<rect x="${bx - 2}" y="${sy - 30}" width="36" height="9" rx="2" fill="#d9b070" stroke="#8a6a3a" stroke-width="1.5" transform="rotate(-24 ${bx - 2} ${sy - 21})"/>`}<text x="${bx + 16}" y="${sy - 7}" font-size="9" font-weight="700" text-anchor="middle" fill="#a8322b" style="font-family:var(--hanzi)">外卖</text></g>`;
    const jb = G.stage === "cook" && G.ji >= 0 && G.jobs ? curJob() : null;
    s += `<g${canP ? ` data-q="pack" style="cursor:pointer"` : ""}><rect x="${px0}" y="${sy}" width="${pw}" height="22" rx="3" fill="#5a7a8a"/><rect x="${px0}" y="${sy}" width="${pw}" height="4" rx="2" fill="url(#qkMv)"/><rect x="${px0 + 6}" y="${sy + 22}" width="${pw - 12}" height="24" fill="#4a6a7a"/><text x="${px0 + pw / 2}" y="${sy + 39}" font-size="13" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi);letter-spacing:4px">打包台</text>`;
    if (jb) {
      const ves = jb.steps.find((x) => x.k === "ves" && x.dn), fin1 = jobDone(jb);
      if (ves) s += vesIcon(ves.id).replace('class="qn-jar"', `x="${vcx - 30}" y="${sy - 52}" width="60" height="52"`);
      if (!fin1) jb.steps.filter((x) => x.k === "ing" && x.dn).forEach((x, i) => { const g = ingOf(x.id); if (!g) return; const last = fx && fx.k === "ing" && fx.id === x.id; s += `<g transform="translate(${vcx - 18 + (i % 4) * 12} ${sy - 12 - Math.floor(i / 4) * 11})"><g${last ? ' style="animation:qnDrop .7s ease-out both"' : ""}>${miniIng(g, 0.34)}</g></g>`; });
      else s += foodImg(jb.id, vcx - 17, sy - 46, 34);
      const cs = G.cookBusy && cur && cur.k === "tool" ? cur : null;
      if (cs) s += `<g transform="translate(${px0 + 170} ${sy + 2}) scale(.8) translate(0 -146)">${toolSprite(cs.id, 0, true)}</g><rect x="${px0 + 8}" y="${sy + 24}" width="${pw - 16}" height="5" rx="2.5" fill="#1a2a34"/><rect x="${px0 + 8}" y="${sy + 24}" width="0" height="5" rx="2.5" fill="#e8b83c"><animate attributeName="width" from="0" to="${pw - 16}" dur="${Math.max(300, (G.cookEnd || 0) - Date.now())}ms" fill="freeze"/></rect>`;
      if (fx && fx.k === "tool") s += `<g transform="translate(${vcx + 44} ${sy - 66})"><g><animateTransform attributeName="transform" type="rotate" values="0;-38;-38;0" keyTimes="0;.3;.8;1" dur="1.2s" fill="freeze"/><g transform="scale(.7) translate(0 -146)">${toolSprite(fx.id, 0, false)}</g></g></g><path d="M${vcx + 10} ${sy - 62} q-5 20 0 40" stroke="#f3d27a" stroke-width="4" fill="none" stroke-linecap="round"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.3;.8;1" dur="1.2s" fill="freeze"/></path>`;
    }
    if (G.stage === "cook") (G.jobs || []).filter((j2) => jobDone(j2)).slice(0, 4).forEach((j2, i) => { s += foodImg(j2.id, px0 + 130 + (i % 2) * 36, sy - 30 - Math.floor(i / 2) * 0, 30); });
    if (pkOn && !packing) { G.o.items.slice(0, 3).forEach((it, i) => { const px = px0 + 24 + i * 36; s += `<ellipse cx="${px}" cy="${sy + 1}" rx="16" ry="4" fill="#fff" stroke="#c9ccd2"/>${foodImg(it.id, px - 12, sy - 26, 24)}${it.qty > 1 ? `<text x="${px + 12}" y="${sy - 1}" font-size="9" font-weight="700" fill="#a8322b" stroke="#fff" stroke-width=".4">x${it.qty}</text>` : ""}<g class="qn-steam"><path d="M${px} ${sy - 27} q-4 -6 0 -12" stroke="#fff" stroke-width="2" fill="none" opacity=".85"/></g>`; }); if (G.o.items.length > 3) s += `<text x="${px0 + 122}" y="${sy - 4}" font-size="10" font-weight="700" text-anchor="end" fill="#a8322b">+${G.o.items.length - 3}</text>`; s += `<g>${box(px0 + 128, 0)}${box(px0 + 170, 0)}</g>`; }
    if (pkOn && packing) s += `<g>${box(px0 + 128, 1)}${box(px0 + 170, 1)}</g>`;
    if (canP) s += `<rect x="${px0 - 4}" y="${b0 - 4}" width="${pw + 8}" height="${sy + 50 - b0}" rx="8" fill="none" stroke="#e8b83c" stroke-width="2.8"><animate attributeName="opacity" values="1;.35;1" dur="1.1s" repeatCount="indefinite"/></rect><rect x="${px0 + pw / 2 - 62}" y="${b0 - 22}" width="124" height="16" rx="8" fill="#a8322b"/><text x="${px0 + pw / 2}" y="${b0 - 10.5}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">Bấm hộp để đóng gói</text>`;
    s += `</g>`;    let H = b0 + 96;
    if (G.spoil) { s += `<g data-q="trash" class="qn-trashglow" style="cursor:pointer"><rect x="${P}" y="${H}" width="${W - 2 * P}" height="22" rx="6" fill="#a8322b"/><text x="${W / 2}" y="${H + 15}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">Đổ bỏ đồ hỏng</text></g>`; H += 28; }
    H += 6;
    let pop = "";
    if (G.stage === "cook" && G.jobs && G.ji < 0 && !G.spoil) {
      const bh = 40, ph = 56 + G.jobs.length * (bh + 8), py = 200;
      pop += `<rect x="30" y="${py}" width="340" height="${ph}" rx="14" fill="#fffaf0" stroke="#c9a063" stroke-width="3"/><text x="200" y="${py + 28}" font-size="14" font-weight="700" text-anchor="middle" fill="#3a2410">Chọn món muốn nấu</text>`;
      G.jobs.forEach((x, n) => { const dn2 = jobDone(x), by2 = py + 44 + n * (bh + 8); pop += `<g${dn2 ? "" : ` data-q="jobsel" data-v="${n}" style="cursor:pointer"`}><rect x="46" y="${by2}" width="308" height="${bh}" rx="10" fill="${dn2 ? "#d8d2c0" : "#f6e7a7"}" stroke="#d9b45a" stroke-width="2"/><text x="200" y="${by2 + 26}" font-size="17" font-weight="700" text-anchor="middle" fill="#2d2416" style="font-family:var(--hanzi)">${dn2 ? "✓ " : ""}${esc(food(x.id).z)} ×${x.qty}${Q().vimode ? " · " + esc(food(x.id).v) : ""}</text></g>`; });
    } else if (G.msg && G.stage === "cook") {
      pop += `<g><rect x="24" y="190" width="352" height="110" rx="14" fill="#fffaf0" stroke="#c9a063" stroke-width="3"/><foreignObject x="36" y="198" width="296" height="96"><div xmlns="http://www.w3.org/1999/xhtml" style="font:13px/1.35 system-ui,sans-serif;color:#2d2416;overflow:auto;max-height:94px">${G.msg}</div></foreignObject><g data-q="msgx" style="cursor:pointer"><circle cx="356" cy="206" r="14" fill="#a8322b"/><path d="M350 200 L362 212 M362 200 L350 212" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g></g>`;
    }
    const defs = `<defs><linearGradient id="qkw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ead6"/><stop offset="1" stop-color="#e3d6b8"/></linearGradient><linearGradient id="qkf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8f7a"/><stop offset="1" stop-color="#7d725f"/></linearGradient><linearGradient id="qkc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b6a3d"/><stop offset="1" stop-color="#6e4a2c"/></linearGradient><pattern id="qkt" width="30" height="14" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="28" height="12" rx="1.5" fill="#fffdf6" opacity=".82"/></pattern></defs>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="qn-svg" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Gian bếp">${defs}${KDEFS}<rect width="${W}" height="${H}" fill="url(#qkw)"/><rect width="${W}" height="${H}" fill="url(#qkt)"/><rect y="${b0 - 10}" width="${W}" height="${H - b0 + 10}" fill="url(#qkf)"/>${s}${dayTint("kit").replace('width="720" height="330"', `width="${W}" height="${H}"`)}${pop}</svg>`;
  }
  // chạy hoạt ảnh đầu bếp đi tới bước hiện tại
  function kitchenMove() {
    const el = $(".qn-chef"); if (!el || G.space !== "kit") return;
    const tx = chefTarget(); G.chefX = tx;
    void el.getBoundingClientRect();
    requestAnimationFrame(() => { el.style.transform = `translate(${tx}px,0)`; });
  }  // Ngoài trời: bầu trời, đồi cây, mặt tiền quán có cửa và biển hiệu, bàn ngoài sân (khách ngồi), đèn lồng, đồ trang trí
  // Đồ có thể kéo thả hoặc cất kho ngoài trời: x, y là độ lệch so với chỗ gốc, s=1 là đang cất
  const MVN = { menu: "Bảng menu", ship: "Quầy shipper và xe", tree: "Cây", lion: "Sư tử đá", plant: "Chậu cây", lan: "Đèn lồng lớn", tbo: "Bàn ngoài sân", tbi: "Bàn trong quán", tranh: "Bức tranh", shufa: "Câu đối", shan: "Quạt giấy", den: "Đèn lồng", hoa: "Bình hoa", hulu: "Hồ lô", kdb: "Đầu bếp phụ", khb: "Phụ bếp", kcash: "Thu ngân", kman: "Quản lý", yd: "Đồ sân vườn", yi: "Đồ nội thất" };
  const MVOUT = ["menu", "ship", "tree", "lion", "plant", "lan", "tbo", "yd"];
  const mvBase = (id) => id.replace(/\d+$/, ""), mvSp = (id) => (/^k/.test(id) ? "kit" : MVOUT.includes(mvBase(id)) ? "out" : "in"), mvNoStore = (id) => /^(tb|kt_|kj_)/.test(id);
  const mvName = (id) => { if (/^y[di]/.test(id)) { const y = yardOf(id); return y ? yardCat(y.sp)[y.k][0] : "Đồ trang trí"; } if (/^kt_/.test(id)) { const t = D.tools.find((x) => x.id === id.slice(3)); return "Dụng cụ " + (t ? t.z : ""); } if (/^kj_/.test(id)) { const g = D.ing.find((x) => x.id === id.slice(3)); return "Hũ " + (g ? g.z : ""); } const m = /\d+$/.exec(id); return MVN[mvBase(id)] + (m && !/^tb/.test(id) ? " " + (+m[0] + 1) : m ? " " + (+m[0] + 1) : ""); };
  const mvOf = (id) => { const m = (Q().mv = Q().mv || {}); return m[id] || { x: 0, y: 0, s: 0 }; };
  const mvSet = (id, p) => { const m = (Q().mv = Q().mv || {}); m[id] = Object.assign({ x: 0, y: 0, s: 0 }, m[id], p); };
  const mvSel = (id) => (G.edit && G.sel === id ? " data-sel=\"1\"" : "");
  const mvw = (id, inner) => (mvOf(id).s ? "" : `<g data-mv="${id}"${mvSel(id)} transform="translate(${mvOf(id).x} ${mvOf(id).y})">${(G.leaveT || staffLv()) && /^k(db|hb|man|cash)/.test(id) ? `<g class="qn-lv" style="--dx:260px">${inner}</g>` : inner}</g>`);
  const ZIN = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>`, ZOUT = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/></svg>`;
  function mvBar() {
    if (!G.edit) return `<div class="qn-mvbar r"><button class="qn-guide qn-tri" data-q="hidep" title="${G.hidep ? "Hiện bảng điều khiển" : "Ẩn bảng điều khiển"}" aria-label="Ẩn hiện bảng điều khiển" aria-expanded="${G.hidep ? "false" : "true"}"><i>${G.hidep ? "▶" : "▼"}</i></button></div>`;
    const m = Q().mv || {}, stored = Object.keys(m).filter((k) => m[k].s && mvSp(k) === G.space), sel = G.sel && mvSp(G.sel) === G.space ? G.sel : null;
    return `<div class="qn-mvbar on"><button class="qn-chip on" data-q="mvedit">Xong</button><small>Kéo bất kỳ đồ nào để dời chỗ (nhà và tòa nhà chính thì không dời được). Bấm vào đồ để chọn. Chuyển qua Ngoài trời, Trong quán, Nhà bếp thì sắp xếp tiếp được.</small>${sel ? `<span class="qn-mvi"><b>Đang chọn: ${mvName(sel)}</b>${mvNoStore(sel) ? kitStoreBtns(sel) : `<button class="qn-chip" data-q="mvstore" data-v="${sel}">Cất kho</button>`}<button class="qn-chip" data-q="mvreset" data-v="${sel}">Về chỗ cũ</button>${/^y[di]/.test(sel) ? `<button class="qn-chip" data-q="mvdel" data-v="${sel}">Bỏ đi (hoàn 50%)</button>` : ""}</span>` : ""}${stored.length ? `<span class="qn-mvi"><b>Trong kho:</b>${stored.map((k) => `<button class="qn-chip" data-q="mvput" data-v="${k}">Đặt ra: ${mvName(k)}</button>`).join("")}</span>` : ""}${kitStoredHtml()}<button class="qn-chip" data-q="mvall">Đưa tất cả về chỗ cũ</button></div>`;
  }
  // Biển hiệu: tên, kiểu dáng và màu do người chơi chọn
  function signSvg(cx, y, w, h, fs, shapeOv) {
    const q = Q(), nm = String(q.signName || D.sign || "取经小馆").slice(0, 12), shape = shapeOv || rnId("sshape"), pl = rnCol("plaque")[0], tc = rnCol("stxt")[0], bc = rnCol("sbord")[0];
    const cjk = /[\u3400-\u9fff]/.test(nm), n = [...nm].length, per = cjk ? fs + 4 : fs * 0.6 + 1, f2 = Math.min(fs, fs * (w - 24) / Math.max(1, n * per)), x0 = cx - w / 2, x1 = cx + w / 2;
    const st = `fill="${pl}" stroke="${bc}" stroke-width="3"`;
    let b;
    if (shape === "plain") b = `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="2" fill="${pl}" stroke="${bc}" stroke-width="1.6"/>`;
    else if (shape === "scroll") b = `<rect x="${x0 + 6}" y="${y + 2}" width="${w - 12}" height="${h - 4}" fill="${pl}" stroke="${bc}" stroke-width="1.6"/><rect x="${x0}" y="${y - 3}" width="9" height="${h + 6}" rx="4.5" fill="${bc}"/><rect x="${x1 - 9}" y="${y - 3}" width="9" height="${h + 6}" rx="4.5" fill="${bc}"/>`;
    else if (shape === "arch") b = `<path d="M${x0} ${y + h} V${y + 12} Q${cx} ${y - 14} ${x1} ${y + 12} V${y + h}Z" ${st} stroke-linejoin="round"/>`;
    else if (shape === "ribbon") b = `<path d="M${x0} ${y} H${x1} L${x1 - 12} ${y + h / 2} L${x1} ${y + h} H${x0} L${x0 + 12} ${y + h / 2}Z" ${st} stroke-linejoin="round"/>`;
    else if (shape === "round") b = `<ellipse cx="${cx}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2 + 2}" ${st}/>`;
    else if (shape === "lantern") b = `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${st}/><path d="M${x0 + 10} ${y + h} v8 M${cx} ${y + h} v10 M${x1 - 10} ${y + h} v8" stroke="${bc}" stroke-width="2"/>`;
    else if (shape === "hex") b = `<path d="M${x0 + 12} ${y} H${x1 - 12} L${x1} ${y + h / 2} L${x1 - 12} ${y + h} H${x0 + 12} L${x0} ${y + h / 2}Z" ${st} stroke-linejoin="round"/>`;
    else b = `<rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="5" ${st}/><rect x="${x0 + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="3" fill="none" stroke="${bc}" stroke-width="1" opacity=".7"/>`;
    return b + `<text x="${cx}" y="${y + h / 2 + f2 * 0.36}" font-size="${f2.toFixed(1)}" font-weight="700" text-anchor="middle" fill="${tc}" style="font-family:var(--hanzi),var(--serif),serif;letter-spacing:${cjk ? 4 : 1}px">${esc(nm)}</text>`;
  }  // Mặt tiền quán: nhiều kiểu dáng, đều dùng màu mái, tường, cột, biển hiệu mà người chơi đã chọn
  function facadePalace() {
    let s = "";    // Tòa nhà hai tầng kiểu cung đình: nền đá, cột son, mái ngói hai lớp mạ vàng, biển hiệu lớn, sư tử đá, đèn lồng
    s += `<ellipse cx="360" cy="176" rx="250" ry="9" fill="#00000018"/><rect x="132" y="162" width="456" height="12" rx="3" fill="#cbbd9e" stroke="#9c8e70" stroke-width="1.5"/><rect x="296" y="172" width="128" height="6" fill="#bfb090" stroke="#9c8e70"/><rect x="306" y="177" width="108" height="5" fill="#b3a484" stroke="#9c8e70"/>`;
    s += `<rect x="176" y="106" width="368" height="58" fill="${rnCol("wall")[0]}"/><rect x="176" y="106" width="368" height="58" fill="none" stroke="#6e4a2c" stroke-width="2.5"/><rect x="176" y="152" width="368" height="12" fill="#e3c88f"/>`;
    s += `<rect x="204" y="50" width="312" height="50" fill="${rnCol("wall")[0]}" stroke="#6e4a2c" stroke-width="2.5"/>`;
    [[228, 62], [450, 62]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="42" height="26" rx="13" fill="#bfe3f2" stroke="${rnCol("pillar")[0]}" stroke-width="3"/><line x1="${x + 21}" y1="${y}" x2="${x + 21}" y2="${y + 26}" stroke="${rnCol("pillar")[0]}" stroke-width="2"/><line x1="${x}" y1="${y + 13}" x2="${x + 42}" y2="${y + 13}" stroke="${rnCol("pillar")[0]}" stroke-width="2"/>`; });
    // biển hiệu vẽ sau cùng để không bị mái che
    // cột son, cửa sổ hoa văn, cửa chính hai cánh
    [172, 262, 340, 368, 448, 536].forEach((x, i) => { if (i === 2 || i === 3) return; s += `<rect x="${x}" y="110" width="12" height="54" fill="${rnCol("pillar")[0]}" stroke="#7a1f1a" stroke-width="1.5"/><rect x="${x - 2}" y="110" width="16" height="6" fill="#D4A53A"/><rect x="${x - 2}" y="158" width="16" height="6" fill="#D4A53A"/>`; });
    [[190, 120], [446, 120]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="70" height="32" rx="3" fill="#bfe3f2" stroke="${rnCol("pillar")[0]}" stroke-width="3"/><path d="M${x + 35} ${y} V${y + 32} M${x} ${y + 16} H${x + 70} M${x + 17} ${y} V${y + 32} M${x + 53} ${y} V${y + 32}" stroke="${rnCol("pillar")[0]}" stroke-width="1.6" fill="none"/><rect x="${x}" y="${y}" width="70" height="32" rx="3" fill="#fff" opacity=".14"/><rect x="${x - 4}" y="${y + 32}" width="78" height="6" rx="2" fill="#6e4a2c"/>`; });
    s += `<path d="M322 164 V128 Q322 112 360 112 Q398 112 398 128 V164Z" fill="${rnCol("pillar")[0]}" stroke="#D4A53A" stroke-width="3"/><path d="M328 164 V130 Q328 118 360 118 Q392 118 392 130 V164Z" fill="${rnCol("pillar")[0]}" fill-opacity=".85"/><line x1="360" y1="118" x2="360" y2="164" stroke="#D4A53A" stroke-width="2"/>`;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) s += `<circle cx="${338 + c * 44 - (c ? 0 : 0)}" cy="${132 + r * 8}" r="1.8" fill="#D4A53A"/>`;
    s += `<circle cx="354" cy="146" r="3" fill="#D4A53A"/><circle cx="366" cy="146" r="3" fill="#D4A53A"/>`;
    s += `<g class="qn-steam"><path d="M214 118 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g><g class="qn-steam s2"><path d="M490 118 q6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g>`;
    // mái ngói hai lớp, cong ở hai đầu, viền vàng
    const roof = (y, x0, x1, h, col) => { let t = `<path d="M${x0 - 20} ${y + 6} Q${x0 + 8} ${y + 4} ${x0 + 24} ${y - h * 0.4} L${x0 + 40} ${y - h} H${x1 - 40} L${x1 - 24} ${y - h * 0.4} Q${x1 - 8} ${y + 4} ${x1 + 20} ${y + 6} L${x1 + 8} ${y + 14} H${x0 - 8}Z" fill="${col}" stroke="#7a1f1a" stroke-width="3" stroke-linejoin="round"/>`; for (let i = 0; i < 16; i++) { const x = x0 + 14 + i * ((x1 - x0 - 28) / 15); t += `<line x1="${x}" y1="${y - h * 0.75}" x2="${x + (i - 7.5) * 2.2}" y2="${y + 12}" stroke="#8f2820" stroke-width="1.6" opacity=".7"/>`; } t += `<path d="M${x0 - 8} ${y + 13} H${x1 + 8}" stroke="#D4A53A" stroke-width="3.5"/><path d="M${x0 + 40} ${y - h} H${x1 - 40}" stroke="#D4A53A" stroke-width="3.5"/>`; [x0 - 20, x1 + 20].forEach((ex, k) => { t += `<path d="M${ex} ${y + 6} q${k ? 8 : -8} -2 ${k ? 6 : -6} -12" stroke="#D4A53A" stroke-width="3.5" fill="none" stroke-linecap="round"/>`; }); return t; };
    s += roof(104, 150, 570, 14, rnCol("roof")[0]);
    s += roof(54, 196, 524, 28, rnCol("roof")[1]);
    s += signSvg(360, 64, 156, 32, 22);
    s += `<path d="M350 28 q10 -16 20 0 q-10 6 -20 0Z" fill="#D4A53A"/><circle cx="360" cy="12" r="4" fill="#D4A53A"/><rect x="358" y="12" width="4" height="14" fill="#D4A53A"/>`;
    return s;
  }
  const fcSign = (cx, y, w, h, fs) => signSvg(cx, y, w, h, fs);
  const fcWin = (x, y, w, h, fr) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#bfe3f2" stroke="${fr}" stroke-width="3"/><path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${fr}" stroke-width="1.6"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#fff" opacity=".14"/>`;
  const fcRoof = (y, x0, x1, h, c1, c2) => `<path d="M${x0 - 20} ${y + 6} Q${x0 + 8} ${y + 4} ${x0 + 24} ${y - h * 0.4} L${x0 + 40} ${y - h} H${x1 - 40} L${x1 - 24} ${y - h * 0.4} Q${x1 - 8} ${y + 4} ${x1 + 20} ${y + 6} L${x1 + 8} ${y + 14} H${x0 - 8}Z" fill="${c1}" stroke="#5a2a1a" stroke-width="3" stroke-linejoin="round"/><path d="M${x0 - 6} ${y + 6} H${x1 + 6}" stroke="${c2}" stroke-width="3"/><path d="M${x0 + 40} ${y - h} H${x1 - 40}" stroke="#D4A53A" stroke-width="3.5"/>` + Array.from({ length: 12 }, (_, i) => { const x = x0 + 18 + i * ((x1 - x0 - 36) / 11); return `<line x1="${x}" y1="${y - h * 0.7}" x2="${x + (i - 5.5) * 2}" y2="${y + 11}" stroke="${c2}" stroke-width="1.5" opacity=".6"/>`; }).join("");
  function facadeAlt(st) {
    const R0 = rnCol("roof")[0], R1 = rnCol("roof")[1], W = rnCol("wall")[0], P = rnCol("pillar")[0];
    let s = `<ellipse cx="360" cy="176" rx="250" ry="9" fill="#00000018"/>`;
    if (st === "rustic") {
      s += `<rect x="146" y="160" width="428" height="8" rx="2" fill="#b9ad92" stroke="#8f8468"/><rect x="160" y="96" width="400" height="66" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      for (let i = 1; i < 20; i++) s += `<line x1="${160 + i * 20}" y1="98" x2="${160 + i * 20}" y2="160" stroke="#6e4a2c" stroke-opacity=".16"/>`;
      [160, 262, 452, 552].forEach((x) => { s += `<rect x="${x}" y="96" width="8" height="66" fill="${P}" stroke="#4a2a1a"/>`; });
      s += `<path d="M118 108 L212 46 H508 L602 108 Z" fill="${R0}" stroke="#4a2a1a" stroke-width="3" stroke-linejoin="round"/><rect x="118" y="104" width="484" height="9" rx="2" fill="${R1}" stroke="#4a2a1a" stroke-width="2"/>`;
      for (let r = 0; r < 4; r++) s += `<path d="M${200 - r * 18 + 6} ${58 + r * 12} H${520 + r * 18 - 6}" stroke="${R1}" stroke-width="2" opacity=".7"/>`;
      s += `<path d="M212 46 H508" stroke="#D4A53A" stroke-width="4"/>`;
      s += fcSign(360, 60, 150, 30, 20);
      s += fcWin(190, 118, 56, 34, P) + fcWin(474, 118, 56, 34, P);
      [188, 472].forEach((x) => { s += `<rect x="${x}" y="152" width="60" height="9" rx="2" fill="#7a4a2a"/><circle cx="${x + 12}" cy="150" r="6" fill="#e8607a"/><circle cx="${x + 30}" cy="149" r="6" fill="#f2b705"/><circle cx="${x + 48}" cy="150" r="6" fill="#e8607a"/>`; });
      s += `<rect x="324" y="114" width="72" height="48" rx="2" fill="#7a4a2a" stroke="${P}" stroke-width="3"/><path d="M360 114 V162 M332 122 H352 M368 122 H388" stroke="#4a2a1a" stroke-width="2"/><circle cx="354" cy="140" r="2.5" fill="#d4a53a"/><circle cx="366" cy="140" r="2.5" fill="#d4a53a"/>`;
      s += `<rect x="470" y="22" width="22" height="30" fill="#8a7a6a" stroke="#4a3a2a" stroke-width="2"/><g class="qn-steam"><path d="M481 20 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g>`;
    } else if (st === "pagoda") {
      s += `<rect x="176" y="160" width="368" height="8" rx="2" fill="#cbbd9e" stroke="#9c8e70" stroke-width="1.5"/><rect x="196" y="116" width="328" height="46" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="244" y="72" width="232" height="42" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="290" y="32" width="140" height="38" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      [200, 268, 452, 512].forEach((x) => { s += `<rect x="${x}" y="116" width="10" height="46" fill="${P}" stroke="#4a2a1a"/>`; });
      [250, 462].forEach((x) => { s += `<rect x="${x}" y="72" width="8" height="42" fill="${P}" stroke="#4a2a1a"/>`; });
      s += fcWin(222, 128, 40, 26, P) + fcWin(458, 128, 40, 26, P) + fcWin(316, 40, 30, 24, P) + fcWin(374, 40, 30, 24, P);
      s += fcSign(360, 80, 124, 26, 17);
      s += `<path d="M326 162 V136 Q326 120 360 120 Q394 120 394 136 V162Z" fill="${P}" stroke="#D4A53A" stroke-width="3"/><line x1="360" y1="122" x2="360" y2="162" stroke="#D4A53A" stroke-width="2"/>`;
      s += fcRoof(118, 170, 550, 16, R0, R1) + fcRoof(74, 220, 500, 16, R0, R1) + fcRoof(34, 266, 454, 16, R0, R1);
      s += `<rect x="358" y="2" width="4" height="14" fill="#D4A53A"/><circle cx="360" cy="2" r="4" fill="#D4A53A"/>`;
    } else if (st === "modern") {
      s += `<rect x="168" y="58" width="384" height="104" fill="${W}" stroke="#8a8a8a" stroke-width="2"/><rect x="150" y="40" width="420" height="12" rx="2" fill="#3a3a42"/><rect x="140" y="52" width="440" height="6" fill="${R0}"/>`;
      s += fcWin(184, 70, 96, 30, P) + fcWin(440, 70, 96, 30, P);
      s += fcSign(360, 66, 150, 34, 24);
      s += `<rect x="168" y="108" width="384" height="54" fill="#bfe3f2" stroke="${P}" stroke-width="3"/>`;
      for (let i = 1; i < 10; i++) s += `<line x1="${168 + i * 38.4}" y1="108" x2="${168 + i * 38.4}" y2="162" stroke="${P}" stroke-width="2"/>`;
      s += `<rect x="168" y="108" width="384" height="54" fill="#fff" opacity=".18"/><rect x="326" y="114" width="68" height="48" fill="#a9d3e6" stroke="${P}" stroke-width="3"/><line x1="360" y1="114" x2="360" y2="162" stroke="${P}" stroke-width="3"/><rect x="352" y="132" width="3" height="14" fill="#555"/><rect x="365" y="132" width="3" height="14" fill="#555"/>`;
      s += `<rect x="296" y="104" width="128" height="7" fill="${R0}"/>`;
      [168, 520].forEach((x) => { s += `<rect x="${x}" y="108" width="32" height="54" fill="#9b6a3d"/>`; for (let i = 1; i < 6; i++) s += `<line x1="${x + i * 5.3}" y1="108" x2="${x + i * 5.3}" y2="162" stroke="#6e4a2c" stroke-width="1"/>`; });
    } else if (st === "bamboo") {
      s += `<rect x="146" y="156" width="428" height="10" rx="2" fill="#b98a52" stroke="#7a5a30" stroke-width="1.5"/><rect x="170" y="92" width="380" height="64" fill="${W}" opacity=".92" stroke="#7a5a30"/>`;
      for (let i = 0; i < 20; i++) s += `<path d="M${170 + i * 19} 92 l9.5 32 l-9.5 32 M${189 + i * 19} 92 l-9.5 32 l9.5 32" stroke="#7a5a30" stroke-opacity=".35" fill="none"/>`;
      s += `<rect x="300" y="128" width="120" height="28" rx="3" fill="#9b6a3d" stroke="#5b3a1e" stroke-width="2"/><rect x="306" y="120" width="26" height="8" rx="2" fill="#f7efd8"/><rect x="340" y="116" width="14" height="12" rx="3" fill="#c4603a"/><rect x="366" y="118" width="14" height="10" rx="3" fill="#c4603a"/>`;
      [168, 254, 340, 380, 466, 552].forEach((x) => { s += `<rect x="${x}" y="56" width="9" height="102" fill="#8dbb5a" stroke="#5b8a35" stroke-width="1.5"/>`; for (let k = 0; k < 4; k++) s += `<rect x="${x - 1}" y="${74 + k * 24}" width="11" height="3" fill="#5b8a35"/>`; });
      s += `<path d="M112 74 Q360 8 608 74 L592 90 Q360 34 128 90Z" fill="${R0}" stroke="#6a4a1a" stroke-width="3" stroke-linejoin="round"/><path d="M128 90 Q360 34 592 90" stroke="${R1}" stroke-width="4" fill="none"/>`;
      for (let i = 0; i < 26; i++) { const x = 130 + i * 18.4, y = 88 - Math.sin(Math.PI * (x - 128) / 464) * 54; s += `<path d="M${x} ${y} l-3 11" stroke="${R1}" stroke-width="2.2" stroke-linecap="round"/>`; }
      s += `<line x1="330" y1="62" x2="330" y2="72" stroke="#6e4a2c" stroke-width="2"/><line x1="390" y1="62" x2="390" y2="72" stroke="#6e4a2c" stroke-width="2"/>` + fcSign(360, 70, 136, 26, 18);
    } else {
      s += `<rect x="130" y="108" width="460" height="54" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="122" y="100" width="476" height="9" rx="2" fill="${R0}" stroke="#5a2a1a" stroke-width="2"/>`;
      for (let i = 0; i < 29; i++) s += `<path d="M${126 + i * 16.4} 109 q4 6 8 0" stroke="${R1}" stroke-width="2" fill="none"/>`;
      s += `<circle cx="196" cy="86" r="22" fill="#2f6f4a"/><circle cx="520" cy="84" r="24" fill="#2f6f4a"/><circle cx="176" cy="96" r="16" fill="#3a8058"/><circle cx="548" cy="94" r="16" fill="#3a8058"/>`;
      s += `<rect x="238" y="60" width="244" height="44" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>` + fcRoof(60, 220, 500, 18, R0, R1) + fcSign(360, 72, 130, 26, 18);
      [244, 470].forEach((x) => { s += `<rect x="${x}" y="64" width="8" height="40" fill="${P}"/>`; });
      s += `<circle cx="360" cy="136" r="30" fill="#e8d6a8" stroke="${P}" stroke-width="6"/><circle cx="360" cy="136" r="24" fill="#2f5a3a"/><circle cx="352" cy="140" r="9" fill="#4f9a45"/><circle cx="368" cy="132" r="8" fill="#5fae52"/><path d="M336 154 H384" stroke="#9c8e70" stroke-width="3"/>`;
      [226, 494].forEach((x) => { s += `<circle cx="${x}" cy="134" r="13" fill="#e8d6a8" stroke="${P}" stroke-width="4"/><path d="M${x - 13} ${134} H${x + 13} M${x} ${121} V${147} M${x - 9} ${125} L${x + 9} ${143} M${x + 9} ${125} L${x - 9} ${143}" stroke="${P}" stroke-width="1.5"/>`; });
      [128, 592].forEach((x) => { s += `<rect x="${x - 7}" y="96" width="14" height="66" fill="${P}" stroke="#4a2a1a"/><rect x="${x - 10}" y="92" width="20" height="6" fill="#D4A53A"/>`; });
    }
    return s;
  }
  function facadeAlt2(st) {
    const R0 = rnCol("roof")[0], R1 = rnCol("roof")[1], W = rnCol("wall")[0], P = rnCol("pillar")[0];
    let s = `<ellipse cx="360" cy="176" rx="250" ry="9" fill="#00000018"/>`;
    if (st === "hoian") {
      s += `<rect x="186" y="58" width="348" height="104" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="186" y="104" width="348" height="6" fill="#00000014"/>`;
      s += `<path d="M160 62 L236 24 H484 L560 62 Z" fill="${R0}" stroke="#4a2a1a" stroke-width="3" stroke-linejoin="round"/>`;
      for (let r = 0; r < 3; r++) s += `<path d="M${200 - r * 8} ${36 + r * 9} H${520 + r * 8}" stroke="${R1}" stroke-width="2" opacity=".7"/>`;
      s += `<path d="M168 108 H552 l-12 14 H180Z" fill="${R1}" stroke="#4a2a1a" stroke-width="2"/>`;
      [[204, 66], [468, 66]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="48" height="36" rx="2" fill="#bfe3f2" stroke="${P}" stroke-width="3"/><rect x="${x - 12}" y="${y}" width="12" height="36" fill="#3a8058" stroke="#2a5a3a"/><rect x="${x + 48}" y="${y}" width="12" height="36" fill="#3a8058" stroke="#2a5a3a"/><path d="M${x - 12} ${y + 36} h72" stroke="${P}" stroke-width="3"/>` + Array.from({ length: 7 }, (_, i) => `<line x1="${x - 8 + i * 10}" y1="${y + 36}" x2="${x - 8 + i * 10}" y2="${y + 44}" stroke="${P}" stroke-width="1.4"/>`).join(""); });
      s += fcSign(360, 70, 130, 28, 19);
      s += `<path d="M326 162 V138 Q326 124 360 124 Q394 124 394 138 V162Z" fill="#7a4a2a" stroke="${P}" stroke-width="3"/><line x1="360" y1="124" x2="360" y2="162" stroke="${P}" stroke-width="2"/>`;
      [[206, 132], [468, 132]].forEach(([x, y]) => { s += `<path d="M${x} ${y + 30} V${y + 12} Q${x} ${y} ${x + 23} ${y} Q${x + 46} ${y} ${x + 46} ${y + 12} V${y + 30}Z" fill="#bfe3f2" stroke="${P}" stroke-width="3"/>`; });
    } else if (st === "gate") {
      s += `<rect x="140" y="92" width="440" height="70" fill="${W}" stroke="#4a4a4a" stroke-width="2.5"/>`;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 18; c++) s += `<rect x="${140 + c * 24.4 + (r % 2) * 12}" y="${94 + r * 11.5}" width="22" height="9.5" fill="#000" opacity=".06"/>`;
      for (let i = 0; i < 19; i++) s += `<rect x="${140 + i * 24}" y="80" width="14" height="12" fill="${W}" stroke="#4a4a4a" stroke-width="1.5"/>`;
      s += `<rect x="262" y="36" width="196" height="46" fill="${W}" stroke="#4a4a4a" stroke-width="2.5"/>` + fcRoof(38, 240, 480, 16, R0, R1);
      s += fcWin(282, 46, 34, 26, P) + fcWin(404, 46, 34, 26, P);
      s += fcSign(360, 46, 70, 28, 14);
      s += `<path d="M314 162 V132 Q314 108 360 108 Q406 108 406 132 V162Z" fill="${P}" stroke="#D4A53A" stroke-width="4"/><line x1="360" y1="108" x2="360" y2="162" stroke="#D4A53A" stroke-width="2.5"/>`;
      for (let r = 0; r < 4; r++) [336, 384].forEach((x) => { s += `<circle cx="${x}" cy="${128 + r * 8}" r="1.8" fill="#D4A53A"/>`; });
      [[190, 120], [490, 120]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="40" height="22" rx="2" fill="#2a3a4a" stroke="${P}" stroke-width="3"/>`; });
    } else if (st === "temple") {
      [[210, 162, 300], [226, 156, 268], [242, 150, 236]].forEach(([x, y, w]) => { s += `<rect x="${x}" y="${y}" width="${w}" height="8" fill="#d8d2c2" stroke="#9c9684"/>`; });
      s += `<rect x="250" y="94" width="220" height="56" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      [250, 304, 414, 462].forEach((x) => { s += `<rect x="${x}" y="94" width="10" height="56" fill="${P}" stroke="#4a2a1a"/>`; });
      s += `<path d="M322 150 V120 Q322 104 360 104 Q398 104 398 120 V150Z" fill="${P}" stroke="#D4A53A" stroke-width="3"/><line x1="360" y1="106" x2="360" y2="150" stroke="#D4A53A" stroke-width="2"/>`;
      s += fcWin(268, 112, 30, 22, P) + fcWin(422, 112, 30, 22, P);
      s += `<rect x="290" y="44" width="140" height="26" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>` + fcRoof(44, 270, 450, 16, R0, R1) + fcRoof(96, 218, 502, 18, R0, R1);
      s += fcSign(360, 70, 120, 22, 16);
      s += `<rect x="358" y="10" width="4" height="12" fill="#D4A53A"/><circle cx="360" cy="8" r="4" fill="#D4A53A"/>`;
      [[190, 150], [530, 150]].forEach(([x, y]) => { s += `<rect x="${x - 7}" y="${y - 6}" width="14" height="8" fill="#b9b2a2"/><rect x="${x - 4}" y="${y - 20}" width="8" height="14" fill="#c9c3b3"/><rect x="${x - 9}" y="${y - 32}" width="18" height="12" fill="#c9c3b3"/><path d="M${x - 12} ${y - 32} L${x} ${y - 42} L${x + 12} ${y - 32}Z" fill="#8f897a"/><g class="qn-steam"><path d="M${x} ${y - 44} q-5 -8 0 -16" stroke="#fff" stroke-width="2.5" fill="none" opacity=".9"/></g>`; });
    } else if (st === "stilt") {
      s += `<rect x="120" y="152" width="480" height="16" rx="3" fill="#5fb0d4" opacity=".85"/>`;
      for (let i = 0; i < 10; i++) s += `<path d="M${140 + i * 48} 158 q8 -4 16 0" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/>`;
      [170, 230, 300, 420, 490, 550].forEach((x) => { s += `<rect x="${x}" y="126" width="7" height="42" fill="#7a5a30" stroke="#4a3a1e"/>`; });
      s += `<rect x="150" y="122" width="420" height="8" rx="2" fill="#b98a52" stroke="#7a5a30" stroke-width="1.5"/><rect x="330" y="130" width="60" height="38" fill="#b98a52" stroke="#7a5a30"/>`;
      for (let i = 0; i < 6; i++) s += `<line x1="330" y1="${138 + i * 5.5}" x2="390" y2="${138 + i * 5.5}" stroke="#7a5a30" stroke-opacity=".6"/>`;
      s += `<rect x="190" y="72" width="340" height="50" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      [190, 258, 330, 390, 452, 522].forEach((x) => { s += `<rect x="${x - 3}" y="72" width="8" height="50" fill="${P}" stroke="#4a2a1a"/>`; });
      s += fcWin(212, 84, 42, 28, P) + fcWin(466, 84, 42, 28, P);
      s += `<path d="M334 122 V96 Q334 84 360 84 Q386 84 386 96 V122Z" fill="#7a4a2a" stroke="${P}" stroke-width="3"/>`;
      s += fcRoof(72, 160, 560, 26, R0, R1) + fcSign(360, 50, 124, 22, 16);
      s += `<path d="M190 122 h340" stroke="${P}" stroke-width="3"/>`;
    } else {
      s += `<rect x="124" y="150" width="472" height="14" rx="2" fill="#efe9dc" stroke="#b8b2a0" stroke-width="1.5"/>`;
      for (let i = 0; i < 24; i++) s += `<rect x="${130 + i * 19.6}" y="140" width="6" height="12" fill="#efe9dc" stroke="#b8b2a0"/>`;
      s += `<rect x="150" y="102" width="420" height="40" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="206" y="58" width="308" height="40" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/><rect x="288" y="26" width="144" height="28" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      for (let i = 0; i < 12; i++) s += `<rect x="${160 + i * 36}" y="102" width="9" height="40" fill="${P}" stroke="#4a2a1a"/>`;
      [210, 270, 438, 498].forEach((x) => { s += `<rect x="${x}" y="58" width="8" height="40" fill="${P}" stroke="#4a2a1a"/>`; });
      s += fcRoof(100, 130, 590, 18, R0, R1) + fcRoof(56, 186, 534, 20, R0, R1) + fcRoof(24, 268, 452, 16, R0, R1);
      s += fcSign(360, 66, 124, 24, 17);
      s += `<path d="M330 142 V122 Q330 112 360 112 Q390 112 390 122 V142Z" fill="${P}" stroke="#D4A53A" stroke-width="3"/><path d="M346 164 H374 L380 142 H340Z" fill="#a8322b"/><path d="M330 142 H390 M334 146 H386 M338 150 H382" stroke="#e8e0cc" stroke-width="2"/>`;
      s += `<rect x="358" y="0" width="4" height="12" fill="#D4A53A"/>`;
    }
    return s;
  }  function facadeAlt3(st) {
    const R0 = rnCol("roof")[0], R1 = rnCol("roof")[1], W = rnCol("wall")[0], P = rnCol("pillar")[0];
    let s = `<ellipse cx="360" cy="176" rx="250" ry="9" fill="#00000018"/>`;
    if (st === "jiangnan") {
      s += `<rect x="176" y="70" width="368" height="92" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      s += `<path d="M150 76 L216 44 H504 L570 76 Z" fill="${R0}" stroke="#2a2a2a" stroke-width="3" stroke-linejoin="round"/><rect x="150" y="72" width="420" height="7" fill="${R1}" stroke="#2a2a2a" stroke-width="2"/>`;
      for (let r = 0; r < 3; r++) s += `<path d="M${200 - r * 10} ${52 + r * 8} H${520 + r * 10}" stroke="${R1}" stroke-width="2" opacity=".7"/>`;
      s += `<path d="M164 162 V60 H182 V48 H200 V36 H218 V162Z" fill="${W}" stroke="#2a2a2a" stroke-width="2.5"/><path d="M556 162 V60 H538 V48 H520 V36 H502 V162Z" fill="${W}" stroke="#2a2a2a" stroke-width="2.5"/>`;
      [[236, 88], [440, 88]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="44" height="30" rx="2" fill="#bfe3f2" stroke="#2a2a2a" stroke-width="3"/>` + Array.from({ length: 4 }, (_, i) => `<line x1="${x + 11 * (i + 1)}" y1="${y}" x2="${x + 11 * (i + 1)}" y2="${y + 30}" stroke="#2a2a2a"/>`).join("") + `<path d="M${x - 4} ${y - 4} H${x + 48}" stroke="#2a2a2a" stroke-width="3"/>`; });
      s += fcSign(360, 80, 120, 26, 17);
      s += `<rect x="326" y="120" width="68" height="42" fill="#5a3a22" stroke="${P}" stroke-width="3"/><path d="M360 120 V162" stroke="${P}" stroke-width="2"/><path d="M318 118 H402 L396 108 H324Z" fill="${R1}" stroke="#2a2a2a"/>`;
      [[212, 128], [466, 128]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="36" height="22" rx="2" fill="#bfe3f2" stroke="#2a2a2a" stroke-width="3"/>`; });
    } else if (st === "tulou") {
      s += `<rect x="170" y="74" width="380" height="88" rx="44" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      s += `<ellipse cx="360" cy="74" rx="190" ry="30" fill="${R0}" stroke="#4a2a1a" stroke-width="3"/><ellipse cx="360" cy="72" rx="150" ry="18" fill="${R1}"/><ellipse cx="360" cy="70" rx="104" ry="10" fill="#3a3a3a" opacity=".55"/>`;
      for (let i = 0; i < 9; i++) s += `<rect x="${196 + i * 36}" y="${100 + (i % 2) * 2}" width="12" height="14" rx="2" fill="#2a2a2a" opacity=".75"/>`;
      for (let i = 0; i < 6; i++) s += `<rect x="${214 + i * 56}" y="${126}" width="12" height="14" rx="2" fill="#2a2a2a" opacity=".6"/>`;
      s += fcSign(360, 84, 130, 22, 15);
      s += `<path d="M328 162 V140 Q328 120 360 120 Q392 120 392 140 V162Z" fill="${P}" stroke="#D4A53A" stroke-width="3"/><line x1="360" y1="122" x2="360" y2="162" stroke="#D4A53A" stroke-width="2"/>`;
    } else if (st === "cabin") {
      s += `<rect x="190" y="94" width="340" height="68" fill="${W}" stroke="#4a2a1a" stroke-width="2.5"/>`;
      for (let i = 0; i < 6; i++) s += `<line x1="190" y1="${106 + i * 11}" x2="530" y2="${106 + i * 11}" stroke="#4a2a1a" stroke-opacity=".5" stroke-width="2"/>`;
      for (let i = 0; i < 6; i++) s += `<circle cx="190" cy="${100 + i * 11}" r="4.5" fill="${W}" stroke="#4a2a1a"/><circle cx="530" cy="${100 + i * 11}" r="4.5" fill="${W}" stroke="#4a2a1a"/>`;
      s += `<path d="M164 98 L360 30 L556 98 Z" fill="${R0}" stroke="#4a2a1a" stroke-width="3" stroke-linejoin="round"/>`;
      for (let r = 0; r < 4; r++) s += `<path d="M${200 + r * 24} ${84 - r * 14} H${520 - r * 24}" stroke="${R1}" stroke-width="2.2" opacity=".8"/>`;
      s += `<rect x="460" y="34" width="26" height="40" fill="#8a8a82" stroke="#5a5a52" stroke-width="2"/><g class="qn-steam"><path d="M473 32 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g>`;
      s += fcSign(360, 62, 110, 24, 16);
      s += fcWin(212, 112, 48, 30, P) + fcWin(460, 112, 48, 30, P);
      s += `<rect x="326" y="114" width="68" height="48" fill="#7a4a2a" stroke="${P}" stroke-width="3"/><path d="M360 114 V162" stroke="#4a2a1a" stroke-width="2"/><circle cx="354" cy="140" r="2.5" fill="#d4a53a"/><circle cx="366" cy="140" r="2.5" fill="#d4a53a"/>`;
    } else {
      s += `<rect x="190" y="116" width="340" height="46" fill="${W}" stroke="#6e4a2c" stroke-width="2.5"/>`;
      [200, 270, 330, 390, 450, 510].forEach((x) => { s += `<rect x="${x}" y="64" width="9" height="52" fill="${P}" stroke="#4a2a1a"/>`; });
      s += `<rect x="204" y="94" width="312" height="22" fill="none" stroke="${P}" stroke-width="3"/>`;
      for (let i = 0; i < 15; i++) s += `<line x1="${210 + i * 21}" y1="94" x2="${210 + i * 21}" y2="116" stroke="${P}" stroke-width="2"/>`;
      s += fcRoof(64, 170, 550, 22, R0, R1) + fcRoof(120, 160, 560, 14, R0, R1);
      s += fcSign(360, 72, 130, 22, 16);
      for (let i = 0; i < 14; i++) { const x = 176 + i * 28; s += `<line x1="${x}" y1="128" x2="${x}" y2="134" stroke="#333"/><ellipse cx="${x}" cy="141" rx="7" ry="9" fill="#c4301c" stroke="#D4A53A"/>`; }
      s += `<path d="M330 162 V146 Q330 134 360 134 Q390 134 390 146 V162Z" fill="${P}" stroke="#D4A53A" stroke-width="3"/>`;
    }
    return s;
  }  function facadeAlt4(st) {
    const R0 = rnCol("roof")[0], R1 = rnCol("roof")[1], W = rnCol("wall")[0], P = rnCol("pillar")[0];
    let s = `<ellipse cx="360" cy="176" rx="250" ry="9" fill="#00000018"/>`;
    if (st === "japan") {
      s += `<rect x="176" y="158" width="368" height="7" fill="#b9ad92" stroke="#8f8468"/><rect x="190" y="112" width="340" height="48" fill="${W}" stroke="#4a2a1a" stroke-width="2.5"/><rect x="230" y="70" width="260" height="42" fill="${W}" stroke="#4a2a1a" stroke-width="2.5"/>`;
      for (let i = 0; i < 5; i++) s += `<rect x="${238 + i * 50}" y="78" width="40" height="26" fill="#fff8e6" stroke="${P}" stroke-width="2"/><line x1="${258 + i * 50}" y1="78" x2="${258 + i * 50}" y2="104" stroke="${P}"/><line x1="${238 + i * 50}" y1="91" x2="${278 + i * 50}" y2="91" stroke="${P}"/>`;
      [200, 450].forEach((x) => { for (let i = 0; i < 2; i++) s += `<rect x="${x + i * 40}" y="120" width="40" height="38" fill="#fff8e6" stroke="${P}" stroke-width="2"/><line x1="${x + 20 + i * 40}" y1="120" x2="${x + 20 + i * 40}" y2="158" stroke="${P}"/><line x1="${x + i * 40}" y1="139" x2="${x + 40 + i * 40}" y2="139" stroke="${P}"/>`; });
      s += fcRoof(112, 168, 552, 12, R0, R1) + fcRoof(70, 208, 512, 18, R0, R1) + fcSign(360, 40, 120, 22, 16);
      s += `<rect x="318" y="122" width="84" height="12" fill="#1f2f5a"/>` + [0, 1, 2].map((i) => `<path d="M${322 + i * 28} 134 h24 v26 h-24z" fill="#1f2f5a" stroke="#0f1a3a"/><circle cx="${334 + i * 28}" cy="146" r="4" fill="#fff" opacity=".85"/>`).join("");
      [[212, 120], [508, 120]].forEach(([x, y]) => { s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 6}" stroke="#333"/><ellipse cx="${x}" cy="${y + 15}" rx="8" ry="11" fill="#c4301c" stroke="#7a1f1a"/>`; });
    } else if (st === "korea") {
      s += `<rect x="160" y="150" width="400" height="14" fill="#b9b2a2" stroke="#8d8676"/><rect x="190" y="104" width="340" height="48" fill="${W}" stroke="#5a3a22" stroke-width="2.5"/>`;
      for (let i = 0; i < 6; i++) { s += `<rect x="${196 + i * 54}" y="110" width="50" height="40" fill="#fff8e6" stroke="#7a4a2a" stroke-width="2"/>`; for (let k = 1; k < 5; k++) s += `<line x1="${196 + i * 54 + k * 10}" y1="110" x2="${196 + i * 54 + k * 10}" y2="150" stroke="#7a4a2a" stroke-width="1"/>`; s += `<line x1="${196 + i * 54}" y1="130" x2="${246 + i * 54}" y2="130" stroke="#7a4a2a"/>`; }
      [190, 244, 298, 352, 406, 460, 514].forEach((x) => { s += `<rect x="${x}" y="104" width="6" height="48" fill="${P}"/>`; });
      s += `<path d="M120 100 Q150 98 176 76 L212 42 H508 L544 76 Q570 98 600 100 L584 112 H136Z" fill="${R0}" stroke="#2a2a2a" stroke-width="3" stroke-linejoin="round"/>`;
      for (let i = 0; i < 20; i++) s += `<line x1="${180 + i * 18}" y1="50" x2="${176 + i * 19}" y2="100" stroke="${R1}" stroke-width="1.5" opacity=".6"/>`;
      s += `<path d="M212 42 H508" stroke="#D4A53A" stroke-width="4"/>`;
      ["#2f6fb5", "#a8322b", "#2f8a4a", "#e8c15a"].forEach((c, i) => { s += `<rect x="${140 + i * 0}" y="0" width="0" height="0"/>`; });
      for (let i = 0; i < 24; i++) s += `<rect x="${150 + i * 18}" y="104" width="14" height="6" fill="${["#2f6fb5", "#a8322b", "#2f8a4a", "#e8c15a"][i % 4]}" opacity=".9"/>`;
      s += fcSign(360, 56, 130, 24, 17);
    } else if (st === "uk") {
      s += `<rect x="176" y="112" width="368" height="50" fill="${W}" stroke="#4a2a1a" stroke-width="2.5"/>`;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) s += `<rect x="${178 + c * 24.4 + (r % 2) * 12}" y="${114 + r * 9.6}" width="22" height="8" fill="#000" opacity=".1"/>`;
      s += `<rect x="190" y="60" width="340" height="52" fill="#f6efe0" stroke="#4a2a1a" stroke-width="2.5"/>`;
      [190, 250, 310, 400, 460, 520].forEach((x) => { s += `<rect x="${x}" y="60" width="9" height="52" fill="${P}"/>`; });
      s += `<path d="M190 60 L250 112 M310 60 L250 112 M400 60 L460 112 M520 60 L460 112" stroke="${P}" stroke-width="5" opacity=".8"/><rect x="190" y="84" width="340" height="6" fill="${P}"/>`;
      s += fcWin(266, 66, 36, 24, "#2a2a2a") + fcWin(418, 66, 36, 24, "#2a2a2a");
      s += `<path d="M170 64 L360 20 L550 64 Z" fill="${R0}" stroke="#2a2a2a" stroke-width="3" stroke-linejoin="round"/>`;
      for (let r = 0; r < 3; r++) s += `<path d="M${200 + r * 20} ${52 - r * 12} H${520 - r * 20}" stroke="${R1}" stroke-width="2" opacity=".7"/>`;
      s += `<rect x="470" y="14" width="22" height="34" fill="#a85a3a" stroke="#6a3a22" stroke-width="2"/><g class="qn-steam"><path d="M481 12 q-6 -9 0 -18" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/></g>`;
      s += `<rect x="326" y="120" width="68" height="42" fill="#2f5a46" stroke="#1a3a2a" stroke-width="3"/><circle cx="386" cy="142" r="2.5" fill="#d4a53a"/><path d="M360 120 V162" stroke="#1a3a2a" stroke-width="2"/>`;
      s += fcWin(200, 124, 56, 28, "#2a2a2a") + fcWin(464, 124, 56, 28, "#2a2a2a");
      s += `<line x1="430" y1="98" x2="470" y2="98" stroke="#333" stroke-width="2"/>` + fcSign(520, 100, 70, 26, 13).replace(/x="/g, 'x="');
    } else if (st === "france") {
      s += `<rect x="176" y="62" width="368" height="100" fill="${W}" stroke="#6a6a5a" stroke-width="2.5"/>`;
      s += `<path d="M156 66 L204 24 H516 L564 66 Z" fill="${R0}" stroke="#3a3a42" stroke-width="3" stroke-linejoin="round"/>`;
      [250, 360, 470].forEach((x) => { s += `<path d="M${x - 16} 66 V44 Q${x} 30 ${x + 16} 44 V66Z" fill="${R1}" stroke="#3a3a42" stroke-width="2"/><rect x="${x - 8}" y="46" width="16" height="16" fill="#bfe3f2" stroke="#3a3a42"/>`; });
      [214, 322, 430].forEach((x) => { s += `<rect x="${x}" y="76" width="36" height="46" fill="#bfe3f2" stroke="${P}" stroke-width="3"/><line x1="${x + 18}" y1="76" x2="${x + 18}" y2="122" stroke="${P}"/><path d="M${x - 4} 108 h44" stroke="#2a2a2a" stroke-width="2.5"/>` + Array.from({ length: 6 }, (_, i) => `<line x1="${x + i * 8}" y1="108" x2="${x + i * 8}" y2="122" stroke="#2a2a2a" stroke-width="1.2"/>`).join(""); });
      s += `<path d="M176 126 H544 V134 H176Z" fill="${R1}" stroke="#3a3a42" stroke-width="2"/>`;
      for (let i = 0; i < 12; i++) s += `<path d="M${176 + i * 30.7} 134 h30.7 l-4 16 h-22.7z" fill="${i % 2 ? "#fff" : "#a8322b"}" stroke="#7a1f1a" stroke-width=".6"/>`;
      s += fcSign(360, 36, 0, 0, 0) + `<rect x="316" y="136" width="52" height="26" fill="#2a2a32"/>`;
      s += fcSign(360, 100, 120, 22, 15);
      s += `<rect x="330" y="146" width="60" height="16" fill="${P}"/><rect x="336" y="150" width="20" height="12" fill="#bfe3f2"/><rect x="364" y="150" width="20" height="12" fill="#bfe3f2"/>`;
    } else if (st === "italy") {
      s += `<rect x="176" y="70" width="368" height="92" fill="${W}" stroke="#8a6a4a" stroke-width="2.5"/><path d="M160 74 L232 36 H488 L560 74 Z" fill="${R0}" stroke="#7a3a1f" stroke-width="3" stroke-linejoin="round"/>`;
      for (let r = 0; r < 3; r++) s += `<path d="M${190 + r * 12} ${46 + r * 8} H${530 - r * 12}" stroke="${R1}" stroke-width="2" opacity=".7"/>`;
      [[206, 86], [458, 86]].forEach(([x, y]) => { s += `<path d="M${x} ${y + 36} V${y + 12} Q${x} ${y} ${x + 18} ${y} Q${x + 36} ${y} ${x + 36} ${y + 12} V${y + 36}Z" fill="#bfe3f2" stroke="#8a6a4a" stroke-width="2.5"/><rect x="${x - 14}" y="${y + 4}" width="12" height="32" fill="#3a8058" stroke="#2a5a3a"/><rect x="${x + 38}" y="${y + 4}" width="12" height="32" fill="#3a8058" stroke="#2a5a3a"/>`; });
      s += `<path d="M334 100 V84 Q334 74 360 74 Q386 74 386 84 V100Z" fill="#bfe3f2" stroke="#8a6a4a" stroke-width="2.5"/>` + fcSign(360, 104, 100, 20, 14);
      s += `<path d="M322 162 V140 Q322 126 360 126 Q398 126 398 140 V162Z" fill="#7a4a2a" stroke="#8a6a4a" stroke-width="3"/>`;
      [[200, 130], [478, 130]].forEach(([x, y]) => { s += `<path d="M${x} ${y + 30} V${y + 14} Q${x} ${y} ${x + 20} ${y} Q${x + 40} ${y} ${x + 40} ${y + 14} V${y + 30}Z" fill="#bfe3f2" stroke="#8a6a4a" stroke-width="2.5"/><rect x="${x - 4}" y="${y + 28}" width="48" height="8" fill="#a8603a"/>` + [0, 1, 2, 3].map((i) => `<circle cx="${x + 6 + i * 10}" cy="${y + 26}" r="4" fill="${["#e8607a", "#f2b705", "#e8607a", "#fff"][i]}"/>`).join(""); });
      [[176, 70], [530, 70]].forEach(([x, y]) => { s += `<circle cx="${x + 2}" cy="${y + 12}" r="12" fill="#3a8a40"/><circle cx="${x + 6}" cy="${y + 34}" r="10" fill="#4a9a50"/><circle cx="${x - 2}" cy="${y + 52}" r="9" fill="#3a8a40"/>`; });
    } else if (st === "usa") {
      s += `<rect x="160" y="94" width="400" height="68" fill="${W}" stroke="#555" stroke-width="2.5"/><rect x="152" y="86" width="416" height="12" fill="${R0}" stroke="#555" stroke-width="2"/>`;
      for (let i = 0; i < 26; i++) s += `<rect x="${152 + i * 16}" y="86" width="8" height="12" fill="#fff" opacity=".8"/>`;
      for (let i = 0; i < 25; i++) s += `<rect x="${160 + i * 16}" y="${150 + (i % 2) * 6}" width="16" height="6" fill="${i % 2 ? "#fff" : "#222"}"/>`;
      s += `<rect x="176" y="106" width="150" height="38" fill="#bfe3f2" stroke="#9aa" stroke-width="3"/><rect x="394" y="106" width="150" height="38" fill="#bfe3f2" stroke="#9aa" stroke-width="3"/><rect x="176" y="106" width="150" height="38" fill="#fff" opacity=".16"/><rect x="394" y="106" width="150" height="38" fill="#fff" opacity=".16"/>`;
      [[200, 128], [264, 128], [418, 128], [482, 128]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="36" height="12" rx="4" fill="${R1}"/>`; });
      s += `<rect x="340" y="108" width="40" height="54" fill="#bfe3f2" stroke="#9aa" stroke-width="3"/><line x1="360" y1="108" x2="360" y2="162" stroke="#9aa" stroke-width="2"/><rect x="346" y="120" width="28" height="10" rx="2" fill="#c4301c"/><text x="360" y="128" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">OPEN</text>`;
      s += `<rect x="352" y="48" width="4" height="40" fill="#777"/><rect x="364" y="48" width="4" height="40" fill="#777"/>` + fcSign(360, 30, 170, 34, 22);
      s += `<rect x="190" y="32" width="80" height="22" rx="4" fill="#222" stroke="#e8c15a"/><text x="230" y="48" font-size="11" font-weight="700" text-anchor="middle" fill="#ff5a7a">DINER</text><rect x="450" y="32" width="80" height="22" rx="4" fill="#222" stroke="#e8c15a"/><text x="490" y="48" font-size="10" font-weight="700" text-anchor="middle" fill="#5ae0ff">COFFEE</text>`;
    } else if (st === "greece") {
      s += `<rect x="186" y="96" width="348" height="66" fill="${W}" stroke="#9aa" stroke-width="2.5"/><rect x="246" y="58" width="228" height="38" fill="${W}" stroke="#9aa" stroke-width="2.5"/><rect x="306" y="34" width="108" height="24" fill="${W}" stroke="#9aa" stroke-width="2.5"/>`;
      s += `<path d="M312 34 A48 36 0 0 1 408 34Z" fill="${R0}" stroke="${R1}" stroke-width="3"/><rect x="358" y="-6" width="4" height="10" fill="#e8e0cc"/>`;
      [[206, 108], [480, 108]].forEach(([x, y]) => { s += `<path d="M${x} ${y + 34} V${y + 12} Q${x} ${y} ${x + 17} ${y} Q${x + 34} ${y} ${x + 34} ${y + 12} V${y + 34}Z" fill="${P}" stroke="#fff" stroke-width="2"/>`; });
      [[262, 66], [440, 66]].forEach(([x, y]) => { s += `<rect x="${x}" y="${y}" width="22" height="24" rx="10" fill="${P}" stroke="#fff" stroke-width="2"/>`; });
      s += fcSign(360, 66, 100, 22, 14);
      s += `<path d="M324 162 V132 Q324 114 360 114 Q396 114 396 132 V162Z" fill="${P}" stroke="#fff" stroke-width="3"/><line x1="360" y1="116" x2="360" y2="162" stroke="#fff" stroke-width="2"/>`;
      [[196, 100], [518, 100], [240, 56]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="7" fill="#e8508a"/><circle cx="${x + 8}" cy="${y + 6}" r="6" fill="#f06aa0"/><circle cx="${x - 5}" cy="${y + 8}" r="5" fill="#d8407a"/>`; });
    } else {
      s += `<rect x="150" y="90" width="420" height="72" fill="${W}" stroke="#7a4a2a" stroke-width="2.5"/><rect x="140" y="82" width="440" height="12" fill="${R0}" stroke="#7a3a1f" stroke-width="2"/>`;
      for (let i = 0; i < 29; i++) s += `<path d="M${140 + i * 15.2} 94 q7.6 8 15.2 0" fill="${R1}"/>`;
      s += `<path d="M300 90 V50 H320 V40 H400 V50 H420 V90Z" fill="${W}" stroke="#7a4a2a" stroke-width="2.5"/><path d="M336 90 V68 Q336 56 360 56 Q384 56 384 68 V90Z" fill="#3a2a22"/><path d="M356 70 q4 -8 8 0 v10 h-8z" fill="#d4a53a"/><rect x="296" y="36" width="128" height="6" fill="${R0}"/>`;
      [[170, 108], [260, 108], [440, 108], [530, 108]].forEach(([x, y]) => { s += `<path d="M${x} ${y + 54} V${y + 14} Q${x} ${y} ${x + 18} ${y} Q${x + 36} ${y} ${x + 36} ${y + 14} V${y + 54}Z" fill="#3a2a22" stroke="${P}" stroke-width="4"/>`; });
      s += `<path d="M334 162 V132 Q334 116 360 116 Q386 116 386 132 V162Z" fill="#7a4a2a" stroke="${P}" stroke-width="4"/><rect x="154" y="86" width="0" height="0"/>`;
      s += fcSign(360, 96, 90, 18, 12);
      for (let i = 0; i < 24; i++) { const x = 146 + i * 18, y = 70 + Math.sin(i / 3.8 * Math.PI) * 2; s += `<path d="M${x} ${y} h14 l-7 12z" fill="${["#e8408a", "#f2b705", "#2f8a4a", "#2f6fb5", "#fff"][i % 5]}"/>`; }
      s += `<path d="M146 70 H574" stroke="#555" stroke-width="1"/>`;
      s += `<g fill="#3f8a45"><rect x="590" y="108" width="8" height="54" rx="4"/><rect x="580" y="124" width="6" height="22" rx="3"/><rect x="600" y="118" width="6" height="22" rx="3"/></g>`;
    }
    return s;
  }  const facade = (st) => (st === "palace" || !st ? facadePalace() : ["rustic", "pagoda", "modern", "bamboo", "garden"].includes(st) ? facadeAlt(st) : ["hoian", "gate", "temple", "stilt", "imperial"].includes(st) ? facadeAlt2(st) : ["jiangnan", "tulou", "cabin", "denlau"].includes(st) ? facadeAlt3(st) : facadeAlt4(st));  function outdoorSvg() {
    const q = Q(), n = nOut(), lan = lantern(), w = weatherOf(dayObj().n), wet = ["mua", "bao", "sam", "muada"].includes(w.id), snow = w.id === "tuyet" || w.id === "tuyetlon", dark = w.id === "bao" || w.id === "sam" || w.id === "tuyetlon", ev = evOf(dayObj().n);
    const PH = dayPh(dayObj().t), sky0 = w.id === "cuc" ? ["#0b1a3a", "#2c5a74"] : snow ? ["#a9b8c6", "#eef3f7"] : w.id === "bui" ? ["#d9b46a", "#f3e2b8"] : w.id === "thu" ? ["#8fc3e6", "#fbe8c6"] : w.id === "xuan" ? ["#a6d6f0", "#fdeef0"] : dark ? ["#6f7f8f", "#aab6c2"] : wet ? ["#8fa6b8", "#d3dde5"] : ["#7ec8ec", "#eaf7fb"], sky = PH.sky && w.id !== "cuc" ? (wet || dark || snow ? sky0.map((c, i) => PH.night ? ["#2b3345", "#4a5568"][i] : sky0[i]) : PH.sky) : sky0;
    const xs = Array.from({ length: 6 }, (_, i) => 70 + i * 118);
    let s = `<svg viewBox="0 0 720 330" class="qn-svg" role="img" aria-label="Ngoài trời"><defs><radialGradient id="qvg" cx=".5" cy=".5" r=".8"><stop offset=".6" stop-color="#2a3a20" stop-opacity="0"/><stop offset="1" stop-color="#2a3a20" stop-opacity=".22"/></radialGradient><linearGradient id="qsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="720" height="330" fill="url(#qsk)"/><g transform="translate(0 40)">`;
    { const tt = dayObj().t, fr = Math.max(0, Math.min(1, (tt - 360) / 750)), sx = Math.round(90 + fr * 540), sy = Math.round(140 - 112 * Math.sin(Math.PI * fr)), sc = tt >= 1020 && tt < 1200 ? "#ff8a3a" : "#ffd54a";
      if (PH.night) { for (let i = 0; i < 22; i++) s += `<circle cx="${(i * 97 + 31) % 700 + 8}" cy="${(i * 53 + 11) % 100 + 4}" r="${i % 3 ? 1 : 1.6}" fill="#fff" opacity="${i % 2 ? .9 : .6}"/>`; if (!wet && !snow) s += `<g><circle cx="610" cy="40" r="17" fill="#f4f1d8"/><circle cx="603" cy="35" r="17" fill="${sky[0]}"/><circle cx="610" cy="40" r="26" fill="#f4f1d8" opacity=".12"/></g>`; }
      else if (!wet && !snow && w.id !== "bui" && w.id !== "cuc") s += `<g class="qn-sun"><circle cx="${sx}" cy="${sy}" r="20" fill="${sc}"/><circle cx="${sx}" cy="${sy}" r="28" fill="${sc}" opacity=".25"/></g>`; }
    s += `<g class="qn-cloud"><ellipse cx="90" cy="40" rx="30" ry="10" fill="#fff" opacity=".9"/><ellipse cx="110" cy="33" rx="20" ry="10" fill="#fff" opacity=".9"/></g><g class="qn-cloud c2"><ellipse cx="480" cy="24" rx="26" ry="8" fill="#fff" opacity=".85"/><ellipse cx="496" cy="18" rx="16" ry="8" fill="#fff" opacity=".85"/></g>`;
    s += `<path d="M0 140 L70 84 L120 118 L200 60 L270 124 L340 96 L420 130 L520 70 L600 120 L660 92 L720 126 V150 H0Z" fill="#a9bfd2" opacity=".55"/><path d="M0 146 L50 110 L110 140 L190 100 L260 142 L400 118 L480 146 L580 106 L650 140 L720 112 V152 H0Z" fill="#8fa9bf" opacity=".5"/>`;
    if (w.id === "cauvong") { s += `<g fill="none" stroke-width="7" opacity=".55">`; ["#e0443a", "#f08a2a", "#f4d03a", "#4cae5a", "#3e8ed0", "#7a52b8"].forEach((c, i) => { s += `<path d="M${40 + i * 7} 150 A${320 - i * 7} ${170 - i * 7} 0 0 1 ${680 - i * 7} 150" stroke="${c}"/>`; }); s += `</g>`; }
    s += `<path d="M0 150 Q90 100 195 140 T390 130 T600 135 T720 120 V170 H0Z" fill="#9ccf8a"/><path d="M0 160 Q135 128 270 156 T540 150 T720 150 V172 H0Z" fill="#7fbf6c"/>`;
    [[142, 128], [578, 128], [110, 134], [612, 134]].forEach(([x, y], ti) => { s += mvw("tree" + ti, `<rect x="${x - 3}" y="${y + 16}" width="6" height="26" fill="#7a5a3a"/><circle cx="${x}" cy="${y + 8}" r="17" fill="#4e9a52"/><circle cx="${x - 9}" cy="${y + 18}" r="12" fill="#5fae60"/>`); });
    s += `<rect y="170" width="720" height="120" fill="#e3d2a8"/><rect y="170" width="720" height="6" fill="#c9b684"/>`;
    for (let i = 0; i < 20; i++) s += `<rect x="${i * 36 + 4}" y="${180 + (i % 3) * 20}" width="22" height="2" fill="#cdbb8e"/>`;
    s += facade(rnId("style"));
    // sư tử đá, chậu cây
    [[298, 1], [422, -1]].forEach(([x, f], li) => { s += mvw("lion" + li, `<rect x="${x - 11}" y="152" width="22" height="10" rx="2" fill="#b9b2a2" stroke="#8d8676"/><ellipse cx="${x}" cy="146" rx="9" ry="8" fill="#d7d0bf" stroke="#8d8676"/><circle cx="${x + f * 3}" cy="134" r="7" fill="#d7d0bf" stroke="#8d8676"/><circle cx="${x + f * 3 - 2}" cy="133" r="1.2" fill="#333"/><circle cx="${x + f * 3 + 3}" cy="133" r="1.2" fill="#333"/><path d="M${x + f * 3 - 4} 127 q4 -6 8 0" stroke="#8d8676" fill="none" stroke-width="1.5"/>`); });
    [156, 564].forEach((x, pi) => { s += mvw("plant" + pi, `<path d="M${x - 9} 150 h18 l-3 14 h-12Z" fill="#c4603a" stroke="#7a3a1f"/><circle cx="${x}" cy="142" r="11" fill="#4e9a52"/><circle cx="${x - 7}" cy="148" r="7" fill="#5fae60"/><circle cx="${x + 7}" cy="148" r="7" fill="#5fae60"/>`); });
    // đèn lồng lớn treo dưới mái
    const L2 = [[196, 112], [524, 112], [360, 114]].slice(0, lan >= 3 ? 3 : 2);
    L2.forEach(([x, y], i) => { s += mvw("lan" + i, `<g class="qn-sway ${i % 2 ? "b" : ""}" style="transform-origin:${x}px ${y - 8}px"><line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y}" stroke="#333" stroke-width="2"/><ellipse cx="${x}" cy="${y + 15}" rx="13" ry="16" fill="#B23A2E" stroke="#D4A53A" stroke-width="2"/><line x1="${x - 13}" y1="${y + 15}" x2="${x + 13}" y2="${y + 15}" stroke="#D4A53A" stroke-width=".8" opacity=".8"/><text x="${x}" y="${y + 20}" font-size="13" font-weight="700" text-anchor="middle" fill="#D4A53A" style="font-family:var(--hanzi)">${i % 2 ? "吉" : "福"}</text><rect x="${x - 3}" y="${y + 30}" width="6" height="3" fill="#D4A53A"/><line x1="${x}" y1="${y + 33}" x2="${x}" y2="${y + 40}" stroke="#D4A53A" stroke-width="1.5"/></g>`); });
    // phố xá hai bên: nhà dân xa xa, tiệm trà bên trái, tiệm thuốc hai tầng bên phải
    const bg = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="${150 - y}" fill="${c}" opacity=".85"/><path d="M${x - 4} ${y} L${x + w / 2} ${y - 14} L${x + w + 4} ${y}Z" fill="#8a6a5a" opacity=".85"/><rect x="${x + w / 2 - 4}" y="${y + 8}" width="8" height="10" fill="#6e4a2c" opacity=".7"/>`;
    s += bg(6, 126, 34, "#ead9b6") + bg(46, 132, 28, "#f1dfbd") + bg(648, 128, 34, "#ead9b6") + bg(688, 134, 28, "#f1dfbd");
    s += `<g><rect x="6" y="102" width="116" height="62" fill="#f0dcb0" stroke="#6e4a2c" stroke-width="2.5"/><path d="M-2 106 L16 86 H112 L130 106 Z" fill="#6b5545" stroke="#4a3a2c" stroke-width="2"/><path d="M-2 106 H130" stroke="#D4A53A" stroke-width="2.5"/><rect x="22" y="116" width="28" height="48" rx="2" fill="#7a4a2a" stroke="#5b3a1e" stroke-width="2"/><rect x="62" y="118" width="46" height="26" rx="2" fill="#bfe3f2" stroke="#6e4a2c" stroke-width="2"/><path d="M85 118 V144 M62 131 H108" stroke="#6e4a2c" stroke-width="1.5"/><rect x="16" y="90" width="26" height="14" rx="2" fill="#2f6f58"/><text x="29" y="101" font-size="11" font-weight="700" text-anchor="middle" fill="#f4e6b0" style="font-family:var(--hanzi)">茶馆</text><g class="qn-steam"><path d="M88 150 q-5 -8 0 -16" stroke="#fff" stroke-width="2.5" fill="none" opacity=".9"/></g><rect x="4" y="162" width="120" height="6" fill="#cbbd9e"/></g>`;
    s += `<g><rect x="600" y="76" width="114" height="88" fill="#efdcb2" stroke="#6e4a2c" stroke-width="2.5"/><path d="M592 80 L610 62 H704 L722 80 Z" fill="#5f4a3a" stroke="#4a3a2c" stroke-width="2"/><path d="M590 118 H724 L716 126 H598Z" fill="#7a5a3a" stroke="#4a3a2c"/><rect x="620" y="84" width="22" height="26" rx="10" fill="#bfe3f2" stroke="#6e4a2c" stroke-width="2"/><rect x="672" y="84" width="22" height="26" rx="10" fill="#bfe3f2" stroke="#6e4a2c" stroke-width="2"/><rect x="624" y="64" width="64" height="14" rx="2" fill="#7a1f1a" stroke="#D4A53A"/><text x="656" y="75" font-size="11" font-weight="700" text-anchor="middle" fill="#f4cf6a" style="font-family:var(--hanzi)">药铺</text><rect x="654" y="130" width="30" height="34" rx="2" fill="#7a4a2a" stroke="#5b3a1e" stroke-width="2"/><rect x="608" y="134" width="34" height="18" rx="2" fill="#bfe3f2" stroke="#6e4a2c" stroke-width="2"/><rect x="694" y="134" width="16" height="18" rx="2" fill="#bfe3f2" stroke="#6e4a2c" stroke-width="2"/><g class="qn-sway b" style="transform-origin:700px 118px"><line x1="700" y1="118" x2="700" y2="126" stroke="#333" stroke-width="2"/><ellipse cx="700" cy="134" rx="7" ry="9" fill="#B23A2E" stroke="#D4A53A"/></g><rect x="596" y="162" width="122" height="6" fill="#cbbd9e"/></g>`;
    // người đi đường: đi qua trước quán, hai chiều
    const WK = [{ top: "#3d6fa8", top2: "#274b78", style: "short", hat: "cap", band: "#2f4a6a", pants: "#3a3a48" }, { top: "#c0562f", top2: "#8a3a1f", style: "long", hat: "", skin: "#f0c7a0" }, { top: "#5a8a52", top2: "#3c6637", style: "bun", hat: "", skin: "#e9bd94" }, { top: "#8a5aa8", top2: "#5e3a7a", style: "pony", hat: "band", band: "#d4a53a", pants: "#2e2e38" }, { top: "#d4a53a", top2: "#a8801f", style: "short", hat: "cap", band: "#7a4a2a", pants: "#4a3a2a" }, { top: "#7a7a88", top2: "#55555f", style: "bun", hat: "", skin: "#e4b78c" }, { top: "#2f8a86", top2: "#1f625f", style: "short", hat: "", skin: "#f2c9a3", pants: "#2e3a48" }, { top: "#b23a4e", top2: "#7a2535", style: "long", hat: "band", band: "#f3d36a", skin: "#f0c7a0" }];
    let wkS = "";
    WK.push({ top: "#6a4a9a", top2: "#48306e", style: "long", hat: "", skin: "#f0c7a0" }, { top: "#3a7a4a", top2: "#285535", style: "short", hat: "cap", band: "#5a3a1a", pants: "#3a3a48" }, { top: "#c07a2f", top2: "#8a521f", style: "bun", hat: "", skin: "#e9bd94" }, { top: "#4a6a8a", top2: "#324a62", style: "pony", hat: "", skin: "#f2c9a3", pants: "#2e2e38" });
    // lưu lượng người đi đường và trang phục thay đổi theo thời tiết, sự kiện
    const TR = { nang: 9, may: 8, mua: 5, nong: 4, lanh: 5, suong: 5, sam: 2, bao: 1, tuyet: 4, tuyetlon: 1, muada: 1, cauvong: 10, bui: 3, thu: 9, xuan: 10, cuc: 7 };
    const rainy = ["mua", "sam", "bao", "muada"].includes(w.id), cold = ["tuyet", "tuyetlon", "lanh", "cuc"].includes(w.id), festive = !!ev && w.id !== "bao" && w.id !== "tuyetlon";
    const nWk0 = Math.min(WK.length, (TR[w.id] == null ? 6 : TR[w.id]) + (festive ? 3 : 0)), tNow = dayObj().t, nWk = offDuty() || tNow >= D.closeMin ? 0 : tNow >= 1200 ? Math.min(nWk0, 2) : tNow >= 1110 ? Math.min(nWk0, 4) : nWk0;
    const UMB = ["#b23a2e", "#2f6f98", "#d4a53a", "#5a8a52", "#8a5aa8", "#e0e0e0"];
    WK.slice(0, nWk).forEach((o0, i) => {
      let o = Object.assign({}, o0), extra = ""; { const cu = culOf(), SKS = cu ? cu.sk : SK_MIX, HRS = cu ? cu.hr : HR_EU.concat(["#241812", "#241812"]); o.skin = SKS[(i * 3 + 1) % SKS.length]; o.hair = HRS[(i * 2 + 1) % HRS.length]; if (cu) { o.top = cu.tops[i % cu.tops.length]; o.top2 = "#00000030".length ? o.top : o.top; } }
      if (rainy) { o.top = "#e6c229"; o.top2 = "#b8981a"; o.hat = "cap"; o.band = "#e6c229"; const u = UMB[i % UMB.length]; if (i % 2 === 0) extra = `<path d="M-19 -86 Q0 -112 19 -86 Q9 -91 0 -86 Q-9 -91 -19 -86Z" fill="${u}" stroke="#333" stroke-width=".8"/><line x1="0" y1="-98" x2="0" y2="-84" stroke="#333" stroke-width="1.2"/>`; }
      else if (cold) { o.top = ["#4a5a78", "#a8322b", "#2f6f78", "#6a4a3a"][i % 4]; o.top2 = "#2a3348"; o.hat = "cap"; o.band = "#f4f4f4"; o.pants = "#2a2a35"; }
      else if (w.id === "nong") { o.top = ["#f4ead0", "#fff3c4", "#e9f0f4"][i % 3]; o.top2 = "#d8cfae"; o.hat = "cap"; o.band = "#e8d070"; }
      else if (w.id === "bui") { o.top = "#c8aa72"; o.top2 = "#9a8250"; o.hat = "band"; o.band = "#c49a4a"; }
      if (festive) { if (i % 2 === 0) { o.top = ev.col; o.top2 = "#7a1f1a"; } if (i % 3 === 0) extra += `<g><line x1="15" y1="-44" x2="15" y2="-52" stroke="#333"/><ellipse cx="15" cy="-38" rx="5.5" ry="7" fill="${ev.col}" stroke="#D4A53A"/></g>`; }
      const dir = i % 2 ? "l" : "r", lane = i % 3, y = [186, 181, 177][lane], sc = [0.52, 0.45, 0.4][lane], dur = Math.round((26 + (i * 5) % 17) * (w.id === "bao" || w.id === "sam" || w.id === "muada" ? 0.6 : rainy || cold ? 0.8 : 1)), dl = -((i * 7) % 23);
      wkS += `<g class="qn-wk ${dir}" style="animation-duration:${dur}s;animation-delay:${dl}s"><g class="qn-walking" transform="translate(0 ${y}) scale(${dir === "l" ? -sc : sc} ${sc})">${personSvg(o)}${extra}</g></g>`;
    });
    // đồ trang trí đã mua (8 chỗ dọc vỉa hè)
    D.decor.filter((d) => q.decor[d.id]).forEach((d, i) => {
      const x = 28 + i * 90, y = 184, k = i % 4;
      if (k === 0) s += `<rect x="${x - 7}" y="${y + 6}" width="14" height="12" fill="#c4603a"/><circle cx="${x}" cy="${y - 2}" r="9" fill="#4e9a52"/><circle cx="${x + 6}" cy="${y + 2}" r="6" fill="#5fae60"/>`;
      else if (k === 1) s += `<line x1="${x}" y1="${y - 26}" x2="${x}" y2="${y + 18}" stroke="#5b3a1e" stroke-width="3"/><path d="M${x} ${y - 26} h22 l-5 8 5 8 h-22Z" fill="#B23A2E"/>`;
      else if (k === 2) s += `<ellipse cx="${x}" cy="${y + 8}" rx="9" ry="10" fill="#fff"/><circle cx="${x}" cy="${y - 5}" r="8" fill="#fff"/><path d="M${x - 7} ${y - 11} l3 5 M${x + 7} ${y - 11} l-3 5" stroke="#333" stroke-width="2"/><circle cx="${x}" cy="${y + 8}" r="3" fill="#D4A53A"/>`;
      else s += `<rect x="${x - 9}" y="${y + 6}" width="18" height="12" fill="#9a9a9a"/><circle cx="${x}" cy="${y - 2}" r="9" fill="#b0b0b0"/><circle cx="${x - 3}" cy="${y - 3}" r="1.5" fill="#333"/><circle cx="${x + 3}" cy="${y - 3}" r="1.5" fill="#333"/>`;
    });
    // bảng thực đơn đứng trước quán (bấm vào để chỉnh giá)
    if (!mvOf("menu").s && D.foods.some((f) => q.foods[f.id])) { s += `<g data-mv="menu"${mvSel("menu")} transform="translate(${mvOf("menu").x} ${mvOf("menu").y})">`; const all = D.foods.filter((f) => q.foods[f.id]), PER = 6, pages = Math.max(1, Math.ceil(all.length / PER)), rows = Math.min(PER, all.length), bx = 468, by = 186, bh = 18 + rows * 11 + (pages > 1 ? 7 : 0);
      s += `<g ${G.edit ? "" : 'data-q="go" data-v="menu"'} style="cursor:pointer" transform="translate(${bx} ${by + 12}) scale(1.55) translate(${-bx} ${-by})"><ellipse cx="${bx}" cy="${by + 2}" rx="30" ry="4" fill="#00000026"/><path d="M${bx - 24} ${by} L${bx - 20} ${by - bh - 8} M${bx + 24} ${by} L${bx + 20} ${by - bh - 8}" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/><rect x="${bx - 29}" y="${by - bh - 12}" width="58" height="${bh + 6}" rx="3" fill="#2f5a46" stroke="#8a5a2c" stroke-width="3"/><text x="${bx}" y="${by - bh + 1}" font-size="9" font-weight="700" text-anchor="middle" fill="#f4e6b0" style="font-family:var(--hanzi)">菜单</text><line x1="${bx - 23}" y1="${by - bh + 4}" x2="${bx + 23}" y2="${by - bh + 4}" stroke="#f4e6b0" stroke-opacity=".6"/>`;
      { const p = pages > 1 ? ((G.mpg || 0) % pages + pages) % pages : 0; s += `<g>`; all.slice(p * PER, p * PER + PER).forEach((f, i) => { s += `<text x="${bx - 24}" y="${by - bh + 14 + i * 11}" font-size="8" fill="#fff" style="font-family:var(--hanzi)">${esc(f.z.length > 4 ? f.z.slice(0, 4) : f.z)}</text><text x="${bx + 24}" y="${by - bh + 14 + i * 11}" font-size="8" font-weight="700" text-anchor="end" fill="#ffe27a">${kfmt(priceOf(f))}</text>`; }); if (pages > 1) s += `<text x="${bx}" y="${by - 5}" font-size="6" text-anchor="middle" fill="#f4e6b0">${p + 1}/${pages}</text>` + [[-1, bx - 18, "M-4 2 h8 l-4 -6z"], [1, bx + 18, "M-4 -4 h8 l-4 6z"]].map(([dv, tx, d]) => `<g ${G.edit ? "" : `data-q="mpg" data-v="${dv}"`} style="cursor:pointer" transform="translate(${tx} ${by - 7})"><rect x="-11" y="-10" width="22" height="20" rx="4" fill="#000" opacity=".3"/><path d="${d}" fill="#ffe27a" transform="scale(1.5)"/></g>`).join(""); s += `</g>`; }
      s += `</g></g>`; }
    // shipper: xe giao hàng đậu trước cửa, người đứng sau quầy nhận đơn
    if (staffV("shipper") > 0 && !mvOf("ship").s) {
      s += `<g data-mv="ship"${mvSel("ship")} transform="translate(${mvOf("ship").x} ${mvOf("ship").y})">`;
      const sx = 585, sy = 188, o = { top: "#2f6f98", top2: "#1f4a68", style: "short", hat: "cap", band: "#f4d03f", pants: "#2e2e38", skin: "#f0c7a0" };
      s += `<g class="qn-ship"><ellipse cx="${sx + 38}" cy="${sy + 2}" rx="26" ry="3.5" fill="#00000026"/>`
        + `<g transform="translate(${sx + 38} ${sy})"><circle cx="-16" cy="-6" r="6" fill="#222"/><circle cx="-16" cy="-6" r="2.4" fill="#aaa"/><circle cx="16" cy="-6" r="6" fill="#222"/><circle cx="16" cy="-6" r="2.4" fill="#aaa"/><path d="M-16 -6 L-6 -13 H8 L16 -6 M8 -13 L12 -22 H17" fill="none" stroke="#c0392b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="-10" y="-17" width="14" height="4" rx="2" fill="#333"/><rect x="-26" y="-32" width="18" height="16" rx="2" fill="#f2c230" stroke="#9a6f10" stroke-width="1"/><text x="-17" y="-21" font-size="7" font-weight="700" text-anchor="middle" fill="#7a1f1a" style="font-family:var(--hanzi)">外卖</text><rect x="-9" y="-6" width="4" height="0" fill="none"/></g>`
        + `<g transform="translate(${sx} ${sy - 3}) scale(0.5)">${personSvg(o)}</g>` + Array.from({ length: Math.min(5, staffV("shipper") - 1) }, (_, k) => `<g transform="translate(${655 + k * 12} ${sy - 3}) scale(0.42)">${personSvg(o)}</g>`).join("")
        + `<rect x="${sx - 17}" y="${sy - 18}" width="34" height="14" rx="2" fill="#8a5a2c" stroke="#5a3a1a" stroke-width="1.2"/><rect x="${sx - 19}" y="${sy - 20}" width="38" height="4" rx="1.5" fill="#b8793a"/><rect x="${sx - 12}" y="${sy - 27}" width="9" height="7" rx="1" fill="#f2c230" stroke="#9a6f10" stroke-width=".8"/><rect x="${sx + 2}" y="${sy - 25}" width="7" height="5" rx="1" fill="#fff6dc" stroke="#9a6f10" stroke-width=".8"/>`
        + `<rect x="${sx - 17}" y="${sy - 52}" width="34" height="9" rx="2" fill="#b23a2e"/><text x="${sx}" y="${sy - 45}" font-size="7" font-weight="700" text-anchor="middle" fill="#ffe27a" style="font-family:var(--hanzi)">外卖取餐</text></g></g>`;
    }
    s += yardSvg("out");
    // bàn ghế ngoài sân, khách ngồi
    const L = seatLayers(n, xs, "out");
    s += `<g transform="translate(0 12)">${L.html}`;
    const el = Date.now() - (G.wt || 0);
    s += waiterSvg(360, G.c && G.where === "out" && L.seatC != null ? L.seatC + 48 : 360, G.c && G.where === "out" ? el : 0, 0, !!(G.c && G.where === "out"), !!G.carry, 0, "out");
    s += `</g>`;
    const aw = awn(), bad = !nowOutdoorOk();
    if (wet) { s += `<g class="qn-rain" stroke="#dbeaf5" stroke-width="1.5" opacity=".7">`; for (let i = 0; i < 40; i++) s += `<line x1="${(i * 19) % 720}" y1="${(i * 37) % 200}" x2="${(i * 19) % 720 - 6}" y2="${(i * 37) % 200 + 14}"/>`; s += `</g>`; }
    if (aw) {
      xs.forEach((x, i) => { s += `<g transform="translate(${x} 0)"><rect x="-1.6" y="178" width="3.2" height="62" fill="#6e4a2c"/><path d="M-44 190 Q0 150 44 190 Q33 195 22 190 Q11 196 0 190 Q-11 196 -22 190 Q-33 195 -44 190Z" fill="${i % 2 ? "#fff6dc" : "#B23A2E"}" stroke="#7a1f1a" stroke-width="1"/><path d="M-22 190 Q-14 164 0 158 M22 190 Q14 164 0 158" stroke="#7a1f1a" stroke-width=".8" fill="none"/><circle cy="157" r="2.4" fill="#d9b45a"/></g>`; });
      if (aw >= 2) [30, 690].forEach((x) => { s += `<rect x="${x - 3}" y="170" width="6" height="68" fill="#6e4a2c"/>`; });
      if (aw >= 2) s += `<rect x="22" y="176" width="10" height="60" fill="#bfe3f2" opacity=".5"/><rect x="688" y="176" width="10" height="60" fill="#bfe3f2" opacity=".5"/>`;
    }
    s += wkS;
    if (w.id === "cuc") {
      s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#0b1a3a" opacity=".38"/>`;
      for (let i = 0; i < 26; i++) s += `<circle class="qn-star" style="animation-delay:${-(i % 7) * 0.35}s" cx="${(i * 61 + 17) % 720}" cy="${-30 + (i * 37) % 110}" r="${0.8 + (i % 3) * 0.5}" fill="#fff"/>`;
      s += `<defs><linearGradient id="qau" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dffb0" stop-opacity=".0"/><stop offset=".4" stop-color="#4ef0a0" stop-opacity=".75"/><stop offset="1" stop-color="#b070ff" stop-opacity=".0"/></linearGradient></defs>`;
      s += `<path class="qn-aur" d="M-20 20 Q120 -30 260 10 T520 0 T760 20 V90 Q620 60 480 90 T220 70 T-20 95Z" fill="url(#qau)"/><path class="qn-aur b" d="M-20 50 Q160 0 320 40 T620 30 T760 50 V110 Q600 80 440 110 T160 95 T-20 120Z" fill="url(#qau)" opacity=".7"/>`;
    }
    // hiệu ứng thời tiết: nóng, lạnh, sương, sấm sét
    if (w.id === "nong") s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#ff9a2e" opacity=".14"/><g class="qn-heat" stroke="#fff" stroke-opacity=".55" fill="none" stroke-width="2"><path d="M60 215 q8 -8 16 0 t16 0 t16 0"/><path d="M300 225 q8 -8 16 0 t16 0 t16 0"/><path d="M520 212 q8 -8 16 0 t16 0 t16 0"/></g>`;
    if (w.id === "lanh") { s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#7aa8d8" opacity=".14"/><g class="qn-wind" stroke="#fff" stroke-opacity=".8" fill="none" stroke-width="2" stroke-linecap="round"><path d="M40 90 h90 q12 0 12 -9"/><path d="M420 120 h110 q12 0 12 9"/><path d="M200 60 h70 q10 0 10 -8"/></g>`; for (let i = 0; i < 9; i++) s += `<path class="qn-leaf" style="animation-delay:${-i * 0.7}s" d="M${40 + i * 78} ${70 + (i % 3) * 30} q6 -8 12 0 q-6 8 -12 0Z" fill="${i % 2 ? "#d9822b" : "#b8352b"}"/>`; }
    if (w.id === "suong") s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#fff" opacity=".38"/><g class="qn-fog"><ellipse cx="160" cy="215" rx="190" ry="26" fill="#fff" opacity=".5"/><ellipse cx="560" cy="190" rx="210" ry="30" fill="#fff" opacity=".45"/></g>`;
    if (w.id === "sam") s += `<polygon class="qn-flash" points="610,-30 585,40 604,40 580,110 640,30 618,30 636,-30" fill="#fff6b0"/><rect class="qn-flash2" y="-40" width="720" height="330" pointer-events="none" fill="#fff" opacity="0"/>`;
    if (snow) { s += `<rect y="130" width="720" height="160" fill="#f6fafc" opacity=".72"/><path d="M0 170 Q90 150 195 168 T390 160 T600 165 T720 158 V176 H0Z" fill="#fff" opacity=".9"/>`; for (let i = 0; i < (w.id === "tuyetlon" ? 70 : 38); i++) s += `<circle class="qn-snow" style="animation-delay:${-(i % 11) * 0.55}s;animation-duration:${3 + (i % 5) * 0.7}s" cx="${(i * 47) % 720}" cy="-30" r="${1.6 + (i % 3) * 0.9}" fill="#fff"/>`; if (w.id === "tuyetlon") s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#cfdbe6" opacity=".25"/>`; }
    if (w.id === "muada") for (let i = 0; i < 26; i++) s += `<circle class="qn-hail" style="animation-delay:${-(i % 9) * 0.2}s" cx="${(i * 29) % 720}" cy="-20" r="${2 + (i % 3)}" fill="#f4fbff" stroke="#b9d3e6"/>`;
    if (w.id === "bui") { s += `<rect y="-40" width="720" height="330" pointer-events="none" fill="#d9a441" opacity=".2"/><g class="qn-wind" stroke="#b88a3a" stroke-opacity=".7" fill="none" stroke-width="2" stroke-linecap="round"><path d="M30 80 h80"/><path d="M300 130 h100"/><path d="M520 70 h90"/><path d="M180 190 h70"/></g>`; for (let i = 0; i < 14; i++) s += `<circle class="qn-leaf" style="animation-delay:${-i * 0.45}s;animation-duration:3.5s" cx="${20 + i * 50}" cy="${60 + (i % 4) * 35}" r="2" fill="#c49a4a"/>`; }
    if (w.id === "thu" || w.id === "xuan") { const cols = w.id === "thu" ? ["#d9822b", "#e0a030", "#b8352b"] : ["#f7b6c8", "#fbd2de", "#f08aa6"]; for (let i = 0; i < 16; i++) s += `<path class="qn-leaf" style="animation-delay:${-i * 0.55}s;animation-duration:${6 + (i % 4)}s" d="M${30 + i * 44} ${40 + (i % 5) * 28} q6 -8 12 0 q-6 8 -12 0Z" fill="${cols[i % 3]}"/>`; }
    // trang trí sự kiện, ngày lễ
    if (ev) {
      s += `<g class="qn-ev"><path d="M0 -4 Q360 34 720 -4" stroke="#6e4a2c" stroke-width="2" fill="none"/>`;
      for (let i = 0; i < 12; i++) { const x = 30 + i * 60, y = 3 + 20 * Math.sin(Math.PI * (x / 720)) ; s += `<path d="M${x - 9} ${y} h18 l-9 18Z" fill="${i % 2 ? ev.col : "#f3d36a"}" stroke="#7a1f1a" stroke-width=".6"/>`; }
      s += `<g transform="translate(360 -12)"><rect x="-140" y="-15" width="280" height="30" rx="6" fill="${ev.col}" stroke="#f3d36a" stroke-width="2.5"/><text y="7" font-size="17" font-weight="700" text-anchor="middle" fill="#fff6d8" style="font-family:var(--hanzi);letter-spacing:2px">${ev.zh} · ${esc(ev.name)}</text></g></g>`;
    }
    if (bad) s += `<g><rect x="170" y="268" width="380" height="30" rx="8" fill="#000" opacity=".5"/><text x="360" y="288" font-size="14" text-anchor="middle" fill="#fff">${darkNow() ? "Trời tối: khách không ngồi ngoài sân" : w.out >= 2 ? `${w.name}: cần vách che gió mới có khách ngồi ngoài` : `${w.name}: cần mái hiên mới có khách ngồi ngoài`}</text></g>`;
    s += vipGate();
    s += doorG("in", `<rect x="285" y="60" width="140" height="150" fill="#fff" opacity="0"/>${doorLbl(360, 176, "入", "Bấm để vào quán")}`, "Vào trong quán");
    s += `<g data-q="mail" style="cursor:pointer"><rect x="672" y="186" width="48" height="68" fill="#fff" opacity="0"/><ellipse cx="697" cy="253" rx="11" ry="2.6" fill="#000" opacity=".2"/><rect x="694.5" y="222" width="5" height="31" fill="#7a5a3a"/><rect x="682" y="200" width="30" height="24" rx="3" fill="#2f6fb0" stroke="#1d4a7a" stroke-width="1.4"/><rect x="682" y="200" width="30" height="5" rx="2" fill="#4a8fd0"/><rect x="688" y="209" width="18" height="3" rx="1" fill="#10304f"/><text x="697" y="221.5" font-size="7.5" font-weight="700" text-anchor="middle" fill="#f5d98a" style="font-family:var(--hanzi)">信</text><rect x="712" y="190" width="1.6" height="14" fill="#5a3a22"/><rect x="713.5" y="190" width="8" height="5.5" fill="#d9342b"/></g>`;
    return s + `</g>${dayTint("out")}<rect width="720" height="330" fill="url(#qvg)"/></svg>`;
  }  // Cửa vẽ chi tiết: cùng một kiểu cho cả hai phía của một lối đi (wood: cửa gỗ có ô kính, red: cửa đỏ đinh vàng, swing: cửa bếp có ô tròn)
  // Màu cửa đổi theo kiểu dáng quán người chơi đang dùng; kiểu cung đình/đình chùa giữ màu đỏ vàng gốc
  const DPAL = { rustic: ["#5a3a1e", "#a77540", "#3a2410"], cabin: ["#5a3a1e", "#a77540", "#3a2410"], tulou: ["#5a3a1e", "#a77540", "#3a2410"], stilt: ["#5a3a1e", "#a77540", "#3a2410"], bamboo: ["#6a7a3a", "#b9c46a", "#3e4a1e"], modern: ["#2f3540", "#59636f", "#1c2026"], garden: ["#2f4a3a", "#5f8a6a", "#1e3026"], jiangnan: ["#2f4a3a", "#5f8a6a", "#1e3026"], hoian: ["#7a5a1a", "#d9a830", "#4a3410"] };
  const doorPal = (k) => { let st = ""; try { st = rnId("style"); } catch (e) {} const o = DPAL[st]; return o || { wood: ["#4a2e1a", "#8a5a2c", "#2e1a0e"], red: ["#c9a03a", "#a8322b", "#6a1a10"], swing: ["#6e4a2c", "#d1a468", "#6e4a2c"] }[k]; };
  const doorArt = (k, x, y, w, h) => {
    const hw = w / 2, C = doorPal(k);
    let s = `<ellipse cx="${x + hw}" cy="${y + h + 1}" rx="${hw + 10}" ry="3.5" fill="#000" opacity=".28"/><rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 5}" rx="5" fill="${C[0]}" stroke="#000" stroke-opacity=".3"/>`;
    [0, 1].forEach((i) => {
      const lx = x + i * (hw + 0.5), lw = hw - 0.5;
      s += `<rect x="${lx}" y="${y}" width="${lw}" height="${h}" fill="${C[1]}" stroke="${C[2]}" stroke-width="1.2"/><rect x="${lx}" y="${y}" width="${lw}" height="3" fill="#fff" opacity=".18"/>`;
      if (k === "wood") s += `<rect x="${lx + 4}" y="${y + 6}" width="${lw - 8}" height="${h * 0.38}" rx="1.5" fill="#bfe3f2" opacity=".65" stroke="${C[2]}"/><path d="M${lx + lw / 2} ${y + 6} v${h * 0.38} M${lx + 4} ${y + 6 + h * 0.19} h${lw - 8}" stroke="${C[2]}" stroke-width="1"/><rect x="${lx + 4}" y="${y + h * 0.5}" width="${lw - 8}" height="${h * 0.42}" rx="1.5" fill="none" stroke="${C[2]}" stroke-width="1" opacity=".7"/><rect x="${lx + 7}" y="${y + h * 0.54}" width="${lw - 14}" height="${h * 0.34}" fill="#000" opacity=".06"/>`;
      else if (k === "red") for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) s += `<circle cx="${lx + 5 + c * ((lw - 10) / 2)}" cy="${y + 8 + r * ((h - 16) / 3)}" r="1.5" fill="#e8c15a"/>`;
      else s += `<circle cx="${lx + lw / 2}" cy="${y + h * 0.3}" r="${lw * 0.3}" fill="#bfe3f2" opacity=".7" stroke="#8a9098" stroke-width="2"/><rect x="${lx}" y="${y + h - 12}" width="${lw}" height="12" fill="#b4bac2" stroke="#6a7079"/>`;
    });
    s += k === "swing" ? `<rect x="${x + hw - 4}" y="${y + h * 0.5}" width="3" height="12" rx="1.5" fill="#8a9098"/><rect x="${x + hw + 1}" y="${y + h * 0.5}" width="3" height="12" rx="1.5" fill="#8a9098"/>` : `<rect x="${x + hw - 6}" y="${y + h * 0.55}" width="3.4" height="14" rx="1.7" fill="#e8c15a" stroke="#7a5a1a" stroke-width=".6"/><rect x="${x + hw + 2.6}" y="${y + h * 0.55}" width="3.4" height="14" rx="1.7" fill="#e8c15a" stroke="#7a5a1a" stroke-width=".6"/>`;
    return s + `<rect x="${x - 7}" y="${y + h}" width="${w + 14}" height="3" rx="1" fill="#2e1a0e" opacity=".6"/>`;
  };
  const doorPlate = (cx, y, zh, vi, col) => `<rect x="${cx - 29}" y="${y}" width="58" height="23" rx="4" fill="${col || "#3a2410"}" stroke="#e8c15a" stroke-width="1.5"/><text x="${cx}" y="${y + 13}" font-size="12.5" font-weight="700" text-anchor="middle" fill="#F5D98A" style="font-family:var(--hanzi)">${zh}</text><text x="${cx}" y="${y + 20.5}" font-size="6" font-weight="700" text-anchor="middle" fill="#fff">${vi}</text>`;  // Cửa đi lại giữa các khu: bấm vào cửa để chuyển (không bấm được khi đang sắp xếp đồ)
  const doorG = (v, inner, tip) => (true ? inner : `<g data-q="space" data-v="${v}" class="qn-door" style="cursor:pointer"><title>${tip}</title>${inner}</g>`);
  const doorLbl = (x, y, z, vi) => `<text x="${x}" y="${y}" font-size="13" font-weight="700" text-anchor="middle" fill="#F5D98A" style="font-family:var(--hanzi)">${z}</text><text x="${x}" y="${y + 10}" font-size="6.5" font-weight="700" text-anchor="middle" fill="#fff" opacity=".9">${vi}</text>`;
  const SPACES = [["out", "Ngoài trời"], ["in", "Trong quán"], ["vip", "Phòng VIP"], ["kit", "Nhà bếp"]];
  // Điện thoại dọc: cắt gian bếp làm hai nửa xếp chồng (trái trên, phải dưới) để thấy trọn gian bếp mà không phải vuốt ngang
  const kitchenView = () => { if (innerWidth > 700 || G.edit) return kitchenSvg(); let s = kitchenPhone(1); const h1 = +(/viewBox="0 0 400 (\d+)"/.exec(s) || [0, 0])[1], ht = 400 * innerHeight / innerWidth; if (h1 && ht > h1 + 20) s = kitchenPhone(Math.min(1.5, 1 + (ht - h1) / (0.6 * h1))); return s; };
  const sceneHtml0 = () => (G.space === "ctr" ? counterSvg() : kitchenView());
  const sceneHtml = () => { const q = Q(), add = []; (G.tryD || []).forEach((t) => { const m = t.sp === "in" ? q.decorIn : q.decor; if (!m[t.id]) { m[t.id] = 1; add.push([m, t.id]); } }); try { return sceneHtml0(); } finally { add.forEach(([m, id]) => delete m[id]); } };
  const rescene = () => { if (G.dragging) return; const s = $(".qn-scenew"); if (s) { s.dataset.sp = G.space; const sin = s.querySelector(".qn-scin"); sin.firstElementChild.outerHTML = sceneHtml(); if (G.lastSp !== G.space) { G.lastSp = G.space; const sc = s.querySelector(".qn-scr"); sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; } if (G.space === "kit") kitchenMove(); paintRc(); } };
  const tabsHtml = () => mvBar();

  const CHAL = { rush: "Khách vội, kiên nhẫn ngắn", feast: "Đặt tiệc, nhiều món", blind: "Chỉ nghe, không hiện chữ", fickle: "Hay đổi ý giữa chừng", silent: "Không có pinyin", vip: "Khách quý, boa lớn", twist: "Thử thách: đổi ý hai lần, thưởng x1,8", memo: "Thử thách: chỉ cho đọc 7 giây, nhớ đơn, thưởng x1,7", strict: "Thử thách: sai một lần là bỏ đi, thưởng x3", flash: "Thử thách: khách siêu vội, thưởng x2,2", resv: "Đã đặt bàn trước: làm đúng nhận thưởng lớn, hỏng bị phạt nặng" };
  function bubble(ctr) {
    if (!G.o) return "";
    const t = G.o.text, py = pyOn(), hid = !G.show;
    // ở Quầy lời thoại và thanh kiên nhẫn đã nằm trong cảnh, dưới cảnh chỉ còn nút điều khiển
    if (ctr) return `<div class="qn-brow qn-cctl"><div class="qn-bub"><div class="qn-msg" aria-live="polite">${G.msg}</div></div></div>`;
    const vm = !!Q().vimode;
    return `<div class="qn-brow"><div class="qn-por">${A.figure(G.c.id, G.mood)}</div><div class="qn-bub"><div class="qn-name">${esc(G.c.name)} <span>${esc(G.c.zh)}</span>${G.c.picky ? `<em>khó tính</em>` : ""}${G.c.chal ? `<em class="chal">${CHAL[G.c.chal]}</em>` : ""}</div>
      <div class="qn-say">${hid ? `<span class="qn-hid">Khách đang nói... hãy nghe</span>` : `<div class="qn-zh">${esc(t.z)}</div>${py && G.c.chal !== "silent" ? `<div class="qn-py">${esc(t.p)}</div>` : ""}`}${G.hint || vm ? `<div class="qn-vi">${esc(t.v)}</div>` : ""}</div>
      ${G.mode === "day" ? `<div class="qn-pat"><small>KIÊN NHẪN</small><div><i class="qn-patf" style="width:${Math.max(0, G.pat / G.patMax * 100)}%"></i></div></div>` : ""}
      <div class="qn-bbtns"><button data-q="say">${ic("volume-2")} Nghe</button><button data-q="py" class="${py ? "on" : ""}">Pinyin</button>${hid ? `<button data-q="reveal">${ic("eye")} Hiện chữ</button>` : ""}<button data-q="hint" class="${G.hint ? "on" : ""}">${ic("lightbulb")} Gợi ý nghĩa</button><button data-q="vimode" class="${vm ? "on" : ""}">Tiếng Việt</button></div>
      <div class="qn-msg" aria-live="polite">${G.msg}</div></div></div>`;
  }
  const outOf = (f) => G.mode === "day" && !TEST && !canMake(f.id, 1);
  const stNote = () => { const pl = Q().pl || {}, k = D.ing.filter((i) => pl[i.id] === "store" && stockOf(i.id) > 0).map((i) => i.v); return k.length ? ` Còn ${k.length} loại nguyên liệu cất trong kho sau (${k.slice(0, 4).join(", ")}${k.length > 4 ? "..." : ""}): vào <b>Sắp xếp</b> để lấy ra dùng.` : ""; };
  const noStockNote = () => { const fs = D.foods.filter((f) => Q().foods[f.id]), n = fs.filter(outOf).length; return n >= 3 && n * 2 >= fs.length ? `<div class="qn-nostock"><b>Nhiều món đã hết hàng (${n}/${fs.length}).</b> Khách gọi món hết thì không làm được đơn.${stNote()} Hàng mới chỉ nhập được sau khi hết ngày.</div>` : ""; };
  // Thực đơn để ghi đơn: có ô tìm (tiếng Trung, pinyin hoặc tiếng Việt) và tab theo loại món
  const nz = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const menuFoods = () => D.foods.filter((f) => Q().foods[f.id]);
  function menuBtn(f) { return `<button data-q="add" data-v="${f.id}" class="${outOf(f) ? "out" : ""}" ${G.busy ? "disabled" : ""}>${A.foodSvg(f)}<b>${esc(Q().vimode ? f.v : f.z)}</b>${pyOn() ? `<small>${esc(f.p)}</small>` : ""}<small class="qn-mv">${esc(Q().vimode ? f.z : f.v)}</small>${outOf(f) ? `<i>Hết</i>` : ""}</button>`; }
  function menuItems() {
    const all = menuFoods(), s = nz((G.msearch || "").trim()), cat = G.mcat || "all";
    if (s) {
      const r = all.filter((f) => nz(f.z).includes(s) || nz(f.p).replace(/\s/g, "").includes(s.replace(/\s/g, "")) || nz(f.v).includes(s));
      return `<div class="qn-menu">${r.length ? r.map(menuBtn).join("") : `<p class="qn-empty qn-msec">Không có món nào khớp "${esc(G.msearch)}".</p>`}</div>`;
    }
    if (cat !== "all") return `<div class="qn-menu">${all.filter((f) => f.cat === cat).map(menuBtn).join("")}</div>`;
    return `<div class="qn-menu">${D.cats.map(([id, nm]) => { const l = all.filter((f) => f.cat === id); return l.length ? `<h4 class="qn-msec">${esc(nm)}</h4>${l.map(menuBtn).join("")}` : ""; }).join("")}</div>`;
  }
  function menuCats() {
    const all = menuFoods(), cat = G.mcat || "all", chip = (id, nm, n) => `<button data-q="mcat" data-v="${id}" class="${cat === id && !(G.msearch || "").trim() ? "on" : ""}">${esc(nm)} <em>${n}</em></button>`;
    return chip("all", "Tất cả", all.length) + D.cats.map(([id, nm]) => chip(id, nm, all.filter((f) => f.cat === id).length)).filter((h, i) => i === 0 || !h.endsWith("<em>0</em></button>")).join("");
  }
  function menuRepaint() { const m = $(".qn-menu"), c = $(".qn-mcats"); if (m) m.outerHTML = menuItems(); if (c) c.innerHTML = menuCats(); const x = $(".qn-msx"); if (x) x.hidden = !(G.msearch || "").trim(); }
  function menuGrid() {
    return `<div class="qn-menuw">${noStockNote()}<div class="qn-msbar"><input class="qn-msi" type="search" inputmode="text" autocomplete="off" placeholder="Tìm món: tiếng Trung, pinyin hoặc tiếng Việt" value="${esc(G.msearch || "")}" aria-label="Tìm món"><button class="qn-msx" data-q="msclear" aria-label="Xóa tìm kiếm" ${(G.msearch || "").trim() ? "" : "hidden"}>×</button></div><div class="qn-mcats">${menuCats()}</div>${menuItems()}</div>`;
  }  function tray() {
    const lines = G.tray.map((t, i) => {
      const f = food(t.id), gs = applicable(f);
      return `<div class="qn-line"><div class="qn-lh">${A.foodSvg(f, "sm")}<div><b>${esc(Q().vimode ? f.v : f.z)}</b><small>${esc(Q().vimode ? f.z : f.p)}</small></div><div class="qn-qty"><button data-q="qm" data-v="${i}" aria-label="Bớt">−</button><b>${t.qty}</b><button data-q="qp" data-v="${i}" aria-label="Thêm">+</button></div><button class="qn-x" data-q="rm" data-v="${i}" aria-label="Bỏ món">${ic("x")}</button></div>
        ${gs.map((g) => `<div class="qn-mods"><span>${D.modNames[g]}</span>${g === "size" ? `<button data-q="mod" data-v="${i}|${g}|" class="${(t.mods || {})[g] ? "" : "on"}">Vừa</button>` : ""}${Object.entries(D.mods[g]).map(([k, o]) => `<button data-q="mod" data-v="${i}|${g}|${k}" class="${(t.mods || {})[g] === k ? "on" : ""}">${esc(o.tz || o.z)}${Q().vimode ? `<small>${esc(o.v)}</small>` : pyOn() ? `<small>${esc(o.tp || o.p)}</small>` : ""}</button>`).join("")}</div>`).join("")}</div>`;
    }).join("");
    return `<div class="qn-tray"><div class="qn-th">Phiếu ghi đơn <button data-q="clear" ${G.tray.length ? "" : "disabled"}>Bỏ hết</button></div>${lines || `<p class="qn-empty">Chọn món bên dưới để ghi vào phiếu.</p>`}<button class="qn-go" data-q="serve" ${G.tray.length && !G.busy ? "" : "disabled"}>${G.mode === "day" ? "Xác nhận đơn, gắn phiếu lên bảng" : "Phục vụ"}</button></div>`;
  }
  function cookPanel() {
    const j = curJob(), s = curStep();
    if (!j && G.jobs && G.jobs.length) return `<div class="qn-cook"><div class="qn-step"><b>Đơn đang mở</b>: bấm vào một món để xem công thức, nguyên liệu và dụng cụ cần dùng sẽ phát sáng trong bếp.</div><div class="qn-rct qn-pick">${G.jobs.map((x, n) => `<button data-q="jobsel" data-v="${n}" class="${jobDone(x) ? "fin" : ""}" ${jobDone(x) ? "disabled" : ""}><b>${jobDone(x) ? "✓ " : ""}${esc(Q().vimode ? food(x.id).v : food(x.id).z)}</b> ×${x.qty}${pyOn() ? `<small>${esc(food(x.id).p)}</small>` : ""}</button>`).join("")}</div></div>`;
    if (!j || !s) return "";
    const f = food(j.id), tx = stepText(s), py = pyOn(), full = true, glow = true;
    const q = Q(), jars = ownedIngs().slice(); if (lv() >= D.modUnlock.temp) jars.push(D.ice);
    const ownedTools = D.tools.filter((t) => q.tools[t.id] && !toolStored(t.id));
    const sh = (kind, id) => (G.shake === kind + id ? " shake" : "");
    return `<div class="qn-cook"><div class="qn-rcm">${boardHtml(j)}</div><div class="qn-step"><b>${j.steps.filter((x) => x.dn).length}/${j.steps.length}</b>: ${hintOn() ? `<span class="qn-sz">${esc(tx.z)}</span> ${py ? `<small>${esc(tx.p)}</small> ` : ""}<em>${esc(tx.v)}</em>` : `<em>Xem công thức trên cảnh bếp, tự tìm nguyên liệu rồi bấm. Thứ tự tùy bạn.</em>`}</div>
      <div class="qn-dish">${A.foodSvg(f, "lg")}<div class="qn-dn"><b>${esc(f.z)} × ${j.qty}</b><small>Món ${G.ji + 1}/${G.jobs.length}</small><div class="qn-chips">${j.steps.filter((x) => x.dn).map((x) => `<span class="${x.auto ? "auto" : ""}">${esc(x.k === "ves" ? D.vessels[x.id].z : x.k === "ing" ? ingOf(x.id).z : x.vz)}</span>`).join("")}</div></div>${G.cookBusy ? `<div class="qn-prog"><i style="animation-duration:${Math.max(300, (G.cookEnd || 0) - Date.now())}ms"></i></div>` : ""}</div>
      <div class="qn-vt">${Object.entries(D.vessels).map(([id, v]) => `<button data-q="cook" data-k="ves" data-v="${id}" class="${sh("ves", id)}${glow && needs("ves", id) ? " glow" : ""}"><b>${v.z}</b>${Q().vimode ? `<small>${esc(v.v)}</small>` : py ? `<small>${v.p}</small>` : ""}</button>`).join("")}${ownedTools.map((t) => `<button data-q="cook" data-k="tool" data-v="${t.id}" class="tool${sh("tool", t.id)}${glow && needs("tool", t.id) ? " glow" : ""}"><b>${t.z}</b>${Q().vimode ? `<small>${esc(t.v)}</small>` : py ? `<small>${t.p}</small>` : ""}</button>`).join("")}</div>
      <div class="qn-shelf">${jars.map((g) => `<button data-q="cook" data-k="ing" data-v="${g.id}" class="${sh("ing", g.id)}${glow && needs("ing", g.id) ? " glow" : ""}">${jar(g)}<b>${g.z}</b>${Q().vimode ? `<small>${esc(g.v)}</small>` : py ? `<small>${g.p}</small>` : ""}</button>`).join("")}</div></div>`;
  }
  // Bảng công thức dán trên cảnh bếp khi tự nấu: ô đen chưa làm, làm xong thì lên màu; bấm thẳng vào ô cũng được
  const chefAutoOk = () => G.mode === "day" && !staffGone() && staffN("daubep") > 0 && !Q().selfcook;
  const boardHtml = (j) => `<div class="qn-rcb">${chefAutoOk() ? `<button class="qn-rcx" data-q="selfcancel" aria-label="Thôi, để đầu bếp nấu" title="Thôi, để đầu bếp nấu"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button>` : ""}<div class="qn-rct">${G.jobs.map((x, n) => `<button data-q="jobsel" data-v="${n}" class="${n === G.ji ? "on" : ""}${jobDone(x) ? " fin" : ""}">${jobDone(x) ? "✓ " : ""}${esc(food(x.id).z)} ×${x.qty}</button>`).join("")}</div>${recipeStrip(j, true)}</div>`;
  // Mũi tên trái/phải ngay trên cảnh để đổi giữa Quầy (trái) và Nhà bếp (phải); chấm đỏ báo việc đang chờ
  function paintNav() {
    const l = $(".qn-nav.l"), r = $(".qn-nav.r"); if (!l || !r) return;
    const play = G.view === "play", ctr = G.space === "ctr", wait = staffV("phucvu") > 0;
    { const fs = play && innerWidth <= 700 && !G.edit; document.body.classList.toggle("qn-fsc", fs); if (host) { host.classList.toggle("qctr", fs); host.classList.toggle("qkit", fs && !ctr); } }
    l.style.display = play && !ctr ? "" : "none"; r.style.display = play && ctr ? "" : "none";
    l.innerHTML = `<span>‹</span><small>Quầy</small>${G.c && G.stage === "order" && !wait ? "<i></i>" : ""}`;
    r.innerHTML = `<small>Nhà bếp</small><span>›</span>${G.c && (G.stage === "tkt" || G.stage === "pack") ? "<i></i>" : ""}`;
  }
  function paintRc() {
    paintNav();
    const w = $(".qn-rcw"); if (!w) return;
    const j = G.stage === "cook" && G.space === "kit" && G.jobs ? curJob() : null;
    w.innerHTML = j ? boardHtml(j) : "";
  }
  // Không còn phiếu ghi đơn trong ngày bán: nhận đơn thẳng rồi vào bếp
  const acceptBox = () => `<div class="qn-accept"><p>Đọc hoặc nghe khách gọi món, rồi nhận đơn để vào bếp nấu.</p><button class="qn-go" data-q="accept" ${G.busy ? "disabled" : ""}>Nhận đơn, vào bếp nấu</button></div>`;
  // Chủ quán muốn tự nấu: đơn đang xếp hàng thì đánh dấu; đơn của khách đang ở quầy thì vào bếp nấu ngay (idx >= 0: bắt đầu từ món đó)
  function selfStart(idx) {
    const p = G.peekD; if (!p) return;
    if (!p.cur) { const e = G.pk && G.pk[p.i]; if (e) e.self = e.self ? 0 : 1; showPeek(); rescene(); return; }
    if (!G.c || !G.o || G.busy || (G.stage !== "order" && G.stage !== "chef")) return;
    G.selfOne = 1; G.peekD = null; showPeek();
    if (G.stage === "chef") { clearTimeout(G.chefTm); startCook(); }
    else { G.tray = G.o.items.map((i) => JSON.parse(JSON.stringify(i))); serveOrder(); }
    if (G.stage === "cook" && idx >= 0 && G.jobs && G.jobs[idx]) { G.ji = idx; renderPlay(); rescene(); }
  }
  // Nguyên liệu xếp thành lưới như ngăn bán hàng: số trong ô là tồn kho, ô khóa là nguyên liệu chưa có món nào dùng
  function ingGrid() {
    const use = {}; menuFoods().forEach((f) => (D.rec[f.id] || []).forEach(([g]) => { use[g] = 1; }));
    return `<div class="qn-igr">${D.ing.map((i) => { const on = use[i.id], n = stockOf(i.id); return `<div class="qn-ib ${on ? "" : "lock"} ${on && n <= 0 ? "out" : ""}" title="${esc(i.v)}"><svg viewBox="0 0 38 40" width="38" height="40">${kitItem(i)}</svg><small>${esc(i.v)}</small>${on ? `<em>${n}</em>` : `<i>${ic("lock")}</i>`}</div>`; }).join("")}</div>`;
  }
  // Phần bảng điều khiển dưới cảnh, tùy đang ở Quầy hay Nhà bếp và đơn đang ở bước nào
  const goBtn = (v, t) => `<button class="qn-go" data-q="space" data-v="${v}">${t}</button>`;
  // Máy tính tiền ở quầy: nghe khách gọi rồi tự bấm món, bấm xác nhận thì phiếu tự gắn lên bảng trong bếp
  function regPanel() {
    const tot = G.tray.reduce((s, t) => s + priceOf(food(t.id)) * t.qty, 0);
    return `<div class="qn-reg"><div class="qn-regh"><b>收银机 · Máy tính tiền</b><span class="qn-lcd">${fm(tot)}</span><button class="qn-regx" data-q="regclose" aria-label="Đóng máy tính tiền">×</button></div><p class="qn-regn">Nghe khách nói gì thì bấm đúng món, đúng số lượng. Xác nhận xong, phiếu tự gắn lên bảng 订单板 trong bếp.</p>${tray()}${menuGrid()}</div>`;
  }
  function stagePanel() {
    const st = G.stage, ctr = G.space === "ctr", wait = staffV("phucvu") > 0 && G.mode === "day" && !TEST;
    if (st === "ask") return bubble(ctr) + askPanel();
    if (st === "neg") return bubble(ctr) + negPanel();
    if (ctr) {
      if (st === "order") return bubble(1) + (wait ? `<div class="qn-accept"><p>Phục vụ đang ghi đơn cho khách và gắn phiếu lên bảng trong bếp.</p></div>` : regPanel());
      return bubble(1) + `<div class="qn-accept"><p>${st === "tkt" ? "Phiếu đơn đã gắn lên bảng 订单板 trong bếp. Vào bếp, bấm vào phiếu để mở đơn rồi nấu." : "Đơn đang được làm trong bếp."}</p>${goBtn("kit", "Vào Nhà bếp")}</div>`;
    }
    if (st === "order") return bubble() + `<div class="qn-accept"><p>${wait ? "Phục vụ đang ghi đơn, phiếu sẽ tự gắn lên bảng." : "Khách đang chờ gọi món ở Quầy. Sang Quầy, chọn món rồi xác nhận đơn để phiếu lên bảng."}</p>${wait ? "" : goBtn("ctr", "Sang Quầy")}</div>`;
    if (st === "tkt") return bubble() + `<div class="qn-accept"><p><b>Có phiếu mới trên bảng 订单板.</b> Bấm vào phiếu đang nhấp nháy ở góc phải trên của bếp để mở đơn.</p><button class="qn-go" data-q="opentk">Mở phiếu đơn</button></div>`;
    if (st === "pack") return bubble() + `<div class="qn-accept"><p><b>Món đã xong.</b> Bấm vào bàn đóng gói 打包台 (hoặc nút dưới) để đóng gói, đơn sẽ tự giao đi.</p><button class="qn-go" data-q="pack" ${G.packing ? "disabled" : ""}>${G.packing ? "Đang đóng gói..." : "Đóng gói"}</button></div>`;
    return bubble() + (st === "chef" ? chefPanel() : cookPanel());
  }
  function renderPlay() {
    const m = $(".qn-main"); if (!m) return;
    const d = dayObj(), qn = d.sched ? d.sched.slice(d.si).filter((x) => x <= d.t).length : 0;
    let h = "";
    if (G.mode === "day") h += `<div class="qn-pbar">Phục vụ ${d.served} · Bỏ đi ${d.left} · Doanh thu ${fm(d.rev)}${qn ? ` · Hàng chờ ${qn}` : ""}</div>`;
    if (!G.c) {
      h += `<div class="qn-idle"><p>${d.t >= D.closeMin ? "Đã hết giờ nhận khách. Nhân viên đã tan ca, đơn còn lại bạn tự làm." : "Chưa có khách. Đồng hồ đang chạy."}</p>${d.sched && d.si < d.sched.length ? `<button data-q="ff">Tua tới khách tiếp theo</button>` : ""}<button data-q="closeearly">${d.sched && d.si >= d.sched.length ? "Đóng cửa" : "Đóng cửa sớm"}</button></div>`;
    } else h += stagePanel();
    if (G.mode === "day" && G.space !== "ctr") h += ingGrid();
    if (G.paused) h += `<div class="qn-over"><div><h3>Tạm dừng</h3><button data-q="pause">Tiếp tục</button><button data-q="go" data-v="hub" class="ghost">Về quán (giữ nguyên ngày)</button></div></div>`;
    { const wait = staffV("phucvu") > 0 && G.mode === "day" && !TEST, tall = G.c && G.space === "ctr" && (G.stage === "ask" || G.stage === "neg" || (G.stage === "order" && !wait && G.reg)); m.classList.toggle("qnsheet", !!tall); m.classList.toggle("qnbar", (!!G.c && G.space === "ctr" && !tall) || G.space !== "ctr"); }
    m.innerHTML = h; paintCust(); paintRc(); { const ov = m.querySelector(".qn-over > div"); if (ov) centerPeek(ov); }
  }
  function renderPractice() { const m = $(".qn-main"); m.innerHTML = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><p class="qn-note qn-nx">Luyện nhanh: chỉ ghi đơn, không có nguyên liệu, không tính tiền và XP. Từ sai vẫn vào danh sách ôn.</p>` + (G.c ? bubble() + menuGrid() + tray() : ""); paintCust(); }

  // ---------- Màn chính: nhập nguyên liệu + menu ----------
  // ---------- Tài chính, thương hiệu, nhượng quyền, phòng VIP ----------
  const BRD = [["Quán địa phương", "地方小店", "dìfāng xiǎodiàn", 0, 1, 0], ["Thương hiệu khu vực", "区域品牌", "qūyù pǐnpái", 40, 15, 3.5], ["Chuỗi thành phố", "城市连锁", "chéngshì liánsuǒ", 120, 30, 4], ["Thương hiệu quốc gia", "全国品牌", "quánguó pǐnpái", 360, 55, 4], ["Thương hiệu quốc tế", "国际品牌", "guójì pǐnpái", 1000, 80, 4.2]];
  const CITIES = [["上海", "Shànghǎi", "Thượng Hải"], ["北京", "Běijīng", "Bắc Kinh"], ["广州", "Guǎngzhōu", "Quảng Châu"], ["成都", "Chéngdū", "Thành Đô"], ["西安", "Xī'ān", "Tây An"], ["杭州", "Hángzhōu", "Hàng Châu"], ["河内", "Hénèi", "Hà Nội"], ["胡志明市", "Húzhìmíng Shì", "TP. Hồ Chí Minh"], ["东京", "Dōngjīng", "Tokyo"], ["首尔", "Shǒu'ěr", "Seoul"], ["曼谷", "Màngǔ", "Bangkok"], ["新加坡", "Xīnjiāpō", "Singapore"], ["巴黎", "Bālí", "Paris"], ["伦敦", "Lúndūn", "London"], ["纽约", "Niǔyuē", "New York"], ["悉尼", "Xīní", "Sydney"]];
  const brandTier = () => Math.max(1, Math.min(5, Q().bt || 1));
  const finBase = () => Math.max(Q().avgRev || 0, 80000);
  const rnd1k = (x) => Math.round(x / 1000) * 1000;
  const frSlots = () => 2 * (brandTier() - 1);
  const loanLimit = () => Math.round(finBase() * 8 * (1 + 0.5 * (brandTier() - 1)) / 10000) * 10000;
  const cityReq = (i) => (i < 4 ? 2 : i < 8 ? 3 : i < 12 ? 4 : 5);
  const frFee = (i) => rnd1k(finBase() * (4 + 1.5 * (cityReq(i) - 2)));
  const frRoy = (i) => Math.round(finBase() * 0.06 * (1 + 0.15 * (cityReq(i) - 2)) / 100) * 100;
  const brCost = (i) => rnd1k(finBase() * (10 + 3 * (cityReq(i) - 2)));
  const brProf = (i) => Math.round(finBase() * 0.22 * (1 + 0.1 * (cityReq(i) - 2)) / 100) * 100;
  const brdCost = (t) => rnd1k(finBase() * BRD[t][3]);
  const VIPR = [["tea", "Phòng Trà", "茶室", "chá shì", 30, 15], ["dragon", "Phòng Rồng", "龙厅", "lóng tīng", 80, 30], ["jade", "Phòng Ngọc", "玉厅", "yù tīng", 120, 45], ["royal", "Phòng Hoàng Gia", "皇家厅", "huángjiā tīng", 200, 60], ["phoenix", "Phòng Phượng Hoàng", "凤厅", "fèng tīng", 350, 80]];
  const VIPP = { tea: { pat: 1.2, t: "Trà quý: khách kiên nhẫn hơn 20%." }, dragon: { gold: 1.1, t: "Rồng vàng: tiền thưởng +10%." }, jade: { pat: 1.1, gold: 1.1, t: "Ngọc quý: kiên nhẫn +10%, tiền thưởng +10%." }, royal: { gold: 1.2, xp: 2, t: "Hoàng gia: tiền thưởng +20%, mỗi khách thêm 2 XP." }, phoenix: { gold: 1.2, xp: 3, lucky: 0.2, t: "Phượng hoàng: tiền thưởng +20%, thêm 3 XP, 20% khách tặng gấp đôi tiền." } };
  const vipPerk = () => VIPP[vipSeatRoom()] || {};
  const vipN = () => (Q().vip || []).length;
  const vipCost = (r) => rnd1k(finBase() * r[4]);
  function financeDaily(d) {
    const q = Q(), f = { roy: 0, br: 0, intr: 0, pay: 0, warn: "" }, r = rating(), bad = r != null && r < 3.5;
    (q.fr || []).forEach((x) => { if (x.k === "fr") f.roy += Math.round(frRoy(x.c) * (bad ? 0.5 : 1)); else f.br += Math.round(brProf(x.c) * (staffN("quanly") ? 1 : 0.5) * (bad ? 0.7 : 1)); });
    if (bad && (q.fr || []).length) f.warn = "Điểm đánh giá dưới 3,5 nên đối tác chỉ trả một phần phí. ";
    if (f.roy + f.br) addG(f.roy + f.br);
    const L = q.loan;
    if (L) {
      f.intr = Math.round(L.p * 0.012); L.p += f.intr;
      const pay = Math.min(L.p, Math.max(1000, Math.round(L.p * 0.06)));
      if (gold() >= pay) { addG(-pay); L.p -= pay; f.pay = pay; L.miss = 0; } else { L.miss = (L.miss || 0) + 1; f.warn += `Không đủ tiền trả góp (lần ${L.miss}/4), quá 4 lần ngân hàng sẽ siết nợ. `; }
      if (L.p <= 0) q.loan = null; else if (L.miss >= 4 || L.p > loanLimit() * 2) L.fatal = 1;
    }
    return f;
  }
  function bankrupt(forced) {
    const q = Q(), keep = { legacy: (q.legacy || 0) + Math.max(1, Math.floor(lv() / 8)), bk: (q.bk || 0) + 1, mus: q.mus, snd: q.snd, signName: q.signName };
    timers.forEach(clearTimeout); timers = []; clearTimeout(G.chefTm);
    Core.S.quan = null; const n = Q(); Object.assign(n, keep);
    n.bkMsg = forced ? "Ngân hàng đã siết nợ và quán phá sản. Bạn bắt đầu lại từ đầu, nhưng được giữ Di sản nên mỗi lần phá sản thu nhập sau này càng cao hơn." : "Bạn đã tuyên bố phá sản và làm lại từ đầu. Di sản của quán cũ giúp thu nhập mới cao hơn một chút.";
    G.c = null; G.o = null; G.view = "hub"; G.busy = 0; G.pk = []; G.space = "out"; G.stage = "order"; tryClear(); Core.save(); render(); rescene();
  }
  function vipTab() {
    const q = Q(), py = pyOn(), g = gold(), own = q.vip || [];
    let h = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Phòng VIP <span class="qn-zhs">贵宾厅</span></h3><p class="qn-note qn-nx">Khách quý, tiệc lớn và khách hào phóng chỉ vào phòng VIP có <b>phục vụ riêng</b>. Mỗi phòng đang hoạt động: thưởng +30%, thêm 2 khách mỗi ngày, khách kiên nhẫn hơn 25%. Mỗi món trang trí trong phòng thêm +4% thưởng cho phòng đó. Phục vụ riêng chỉ chăm một phòng, lương ${fm(vipWWage())} mỗi ngày.</p>`;
    h += `<div class="qn-ban plain"><b>${vipA()}/${own.length} phòng đang hoạt động</b><span>${own.length ? "Phòng chưa có phục vụ riêng thì khách không vào." : "Hãy xây phòng đầu tiên bên dưới."}</span></div>`;
    VIPR.forEach((r) => {
      const has = own.includes(r[0]), w = (q.vipW || {})[r[0]], P = VIPPAL[r[0]], c = vipCost(r), dec = vipDecOf(r[0]), lk = lv() < r[5];
      h += `<div class="qn-card"><h4><span class="qn-zhs">${r[2]}</span> ${esc(r[1])}${py ? ` <small>${r[3]}</small>` : ""}${has ? ` · ${w ? "đang hoạt động" : "chưa có phục vụ"}` : ""}</h4>`;
      if (!has) { h += `<div class="qn-row"><svg class="qn-thumb sm" viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="32" fill="${P[0]}" stroke="${P[1]}" stroke-width="3"/><text x="24" y="31" font-size="14" text-anchor="middle" font-weight="700" fill="${P[1]}" style="font-family:var(--hanzi)">${r[2][0]}</text></svg><div class="qn-rt"><small>${esc(VIPP[r[0]].t)} Sau khi xây cần thuê phục vụ riêng.</small></div><button data-q="vipbuy" data-v="${r[0]}" ${lk || (!TEST && c > g) ? "disabled" : ""}>${lk ? "Mở ở cấp " + r[5] : "Xây " + fm(c)}</button></div></div>`; return; }
      h += `<p class="qn-note qn-nx">${esc(VIPP[r[0]].t)}</p><div class="qn-row"><div class="qn-rt"><b>Phục vụ riêng</b><small>${w ? `Đang chăm phòng này, lương ${fm(vipWWage())}/ngày.` : `Chỉ chăm phòng này, lương ${fm(vipWWage())}/ngày.`}</small></div><button data-q="vipw" data-v="${r[0]}" ${!w && !TEST && vipWFee() > g ? "disabled" : ""}>${w ? "Cho nghỉ" : "Thuê " + fm(vipWFee())}</button></div>`;
      h += `<div class="qn-sw">${VIPD.map((d) => { const o = dec.includes(d[0]), dc = vipDecCost(d); return `<button class="qn-swb ${o ? "on" : ""}" data-q="vipdec" data-v="${r[0]}|${d[0]}" ${!o && !TEST && dc > g ? "disabled" : ""}><span class="qn-ico"><svg viewBox="-40 -30 80 60" width="40" height="30">${d[0] === "rug" ? `<ellipse rx="30" ry="9" fill="${P[2]}" stroke="${P[1]}" stroke-width="2"/>` : `<text y="10" font-size="26" text-anchor="middle" font-weight="700" fill="${P[1]}" style="font-family:var(--hanzi)">${d[2][0]}</text>`}</svg></span><span>${esc(d[1])}</span><small>${o ? "Đã có" : fm(dc)}</small></button>`; }).join("")}</div></div>`;
    });
    return h;
  }  function bankTab() {
    const q = Q(), L = q.loan, lim = loanLimit(), avail = Math.max(0, lim - (L ? L.p : 0)), t = brandTier(), cur = BRD[t - 1], nx = BRD[t], used = (q.fr || []).length, slots = frSlots(), py = pyOn();
    let h = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Tài chính và thương hiệu</h3>`;
    h += `<div class="qn-card qn-fin"><h4>Thương hiệu: ${esc(cur[0])} <span class="qn-zhs">${cur[1]}</span>${py ? ` <small>${cur[2]}</small>` : ""}</h4><p class="qn-note">Cấp ${t}/5: tiền thưởng +${(t - 1) * 4}%, thêm ${(t - 1) * 4} khách mỗi ngày, hạn mức vay x${(1 + 0.5 * (t - 1)).toFixed(1)}, được mở tối đa ${slots} cơ sở (nhượng quyền hoặc chi nhánh).${q.legacy ? ` Di sản từ lần phá sản trước: +${Math.min(20, q.legacy)}% thưởng.` : ""}</p>`;
    if (nx) { const c = brdCost(t), okL = lv() >= nx[4], okR = !nx[5] || (rating() || 0) >= nx[5]; h += `<div class="qn-row"><div class="qn-rt"><b>Lên: ${esc(nx[0])} <span class="qn-zhs">${nx[1]}</span></b><small>Cần cấp quán ${nx[4]}${nx[5] ? `, điểm đánh giá từ ${nx[5]}★` : ""} (hiện cấp ${lv()}, ${rating() ? rating().toFixed(1) + "★" : "chưa có đánh giá"}).</small></div><button data-q="brandup" ${!okL || !okR || (!TEST && c > gold()) ? "disabled" : ""}>${fm(c)}</button></div>`; } else h += `<p class="qn-note">Thương hiệu đã đạt cấp cao nhất.</p>`;
    h += `</div>`;
    h += `<div class="qn-card qn-fin"><h4>Cơ sở của thương hiệu (${used}/${slots})</h4><p class="qn-note qn-nx">Nhượng quyền: đối tác trả phí một lần, sau đó nộp phí bản quyền mỗi ngày, bạn không phải bỏ vốn. Chi nhánh trực tiếp: bạn bỏ vốn, lợi nhuận mỗi ngày cao hơn (có Quản lý phụ thì nhận đủ, không có chỉ nhận một nửa). Điểm đánh giá dưới 3,5 thì thu nhập từ cơ sở giảm.</p>`;
    (q.fr || []).forEach((x, i) => { const c = CITIES[x.c]; h += `<div class="qn-row"><svg class="qn-thumb sm" viewBox="100 0 520 180">${facade(rnId("style"))}</svg><div class="qn-rt"><b>${c[0]} <small>${py ? c[1] + " · " : ""}${c[2]}</small></b><small>${x.k === "fr" ? `Nhượng quyền: +${fm(frRoy(x.c))} mỗi ngày` : `Chi nhánh trực tiếp: +${fm(brProf(x.c) * (staffN("quanly") ? 1 : 0.5))} mỗi ngày`}</small></div><button data-q="frclose" data-v="${i}">Đóng</button></div>`; });
    if (used < slots) CITIES.forEach((c, i) => { if (cityReq(i) > t || (q.fr || []).some((x) => x.c === i)) return; h += `<div class="qn-row"><div class="qn-rt"><b>${c[0]} <small>${py ? c[1] + " · " : ""}${c[2]}</small></b><small>Nhượng quyền: nhận ${fm(frFee(i))} ngay, +${fm(frRoy(i))}/ngày · Chi nhánh: vốn ${fm(brCost(i))}, +${fm(brProf(i))}/ngày</small></div><div class="qn-btns"><button data-q="frsell" data-v="${i}">Nhượng quyền</button><button data-q="bropen" data-v="${i}" ${!TEST && brCost(i) > gold() ? "disabled" : ""}>Mở chi nhánh</button></div></div>`; });
    else if (!slots) h += `<p class="qn-empty">Lên thương hiệu khu vực để bắt đầu mở rộng.</p>`;
    h += `</div>`;
    h += `<div class="qn-card qn-fin"><h4>Vay ngân hàng</h4><p class="qn-note">Hạn mức ${fm(lim)} (tăng theo doanh thu và thương hiệu). Lãi 1,2% mỗi ngày trên dư nợ, mỗi đêm tự trả góp 6% dư nợ. Không đủ tiền trả góp 4 lần liên tiếp thì ngân hàng siết nợ và quán phá sản.</p>${L ? `<div class="qn-row"><div class="qn-rt"><b>Dư nợ: ${fm(L.p)}</b><small>${L.miss ? `Đã lỡ trả góp ${L.miss}/4 lần.` : "Đang trả đều."}</small></div></div>` : ""}<div class="qn-btns">${[25, 50, 100].map((p) => `<button data-q="loanTake" data-v="${p}" ${avail < 1000 ? "disabled" : ""}>Vay ${fm(Math.round(avail * p / 100000) * 1000)}</button>`).join("")}</div>${L ? `<div class="qn-btns">${[25, 50, 100].map((p) => `<button data-q="loanPay" data-v="${p}" ${gold() < 1000 ? "disabled" : ""}>Trả ${p === 100 ? "hết" : p + "%"}</button>`).join("")}</div>` : ""}</div>`;
    h += `<div class="qn-card qn-fin"><h4>Phá sản</h4><p class="qn-note qn-nx">Muốn làm lại từ đầu thì tuyên bố phá sản: xóa toàn bộ quán, tiền, kho, nhân viên, chi nhánh và nợ. Đổi lại bạn nhận thêm Di sản (+1% tiền thưởng cho mỗi điểm, tối đa +20%). Hiện có ${q.legacy || 0} điểm, đã phá sản ${q.bk || 0} lần.</p><button class="qn-danger" data-q="bankrupt">Tuyên bố phá sản</button></div>`;
    return h;
  }
  // Phòng VIP: mỗi phòng cần một phục vụ riêng, khách quý chỉ ngồi phòng có người phục vụ
  const VIPD = [["lamp", "Đèn lồng cung đình", "宫灯", 0.6], ["screen", "Bình phong", "屏风", 1], ["scroll", "Tranh thư pháp", "字画", 0.8], ["qin", "Đàn cổ cầm", "古琴", 2], ["vase", "Bình hoa", "花瓶", 0.7], ["rug", "Thảm gấm", "地毯", 1.5]];
  const VIPPAL = { tea: ["#e8d9b0", "#7a4a2a", "#4a8a5a"], dragon: ["#efcfc0", "#8a2a1f", "#d4a53a"], jade: ["#d4ecdc", "#1f6a4a", "#e8d88a"], royal: ["#ddd0f0", "#4a2a7a", "#e8c15a"], phoenix: ["#f6d4dc", "#a02a4a", "#f2c15a"] };
  const vipDecOf = (id) => (Q().vipD || {})[id] || [];
  const vipDecCost = (d) => rnd1k(finBase() * d[3]);
  const vipActive = () => (staffN("vipbao") > 0 ? (Q().vip || []).filter((id) => (Q().vipW || {})[id]) : []);
  const vipA = () => vipActive().length;
  const vipSeatRoom = () => { const a = vipActive(); return a.length ? a[G.seat % a.length] : null; };
  const vipWSt = () => D.staff.find((x) => x.id === "phucvu") || { fee: 300000, wage: 40000 };
  const vipWFee = () => Math.round(vipWSt().fee * 1.5 / 1000) * 1000;
  const vipWWage = () => Math.round(vipWSt().wage * 1.5 / 1000) * 1000;
  const vipDecM = () => { const r = vipSeatRoom(); return r ? 1 + 0.04 * vipDecOf(r).length : 1; };
  function vipDecSvg(k, x0, cx, P) {
    if (k === "rug") return `<ellipse cx="${cx}" cy="230" rx="66" ry="15" fill="${P[2]}" opacity=".35" stroke="${P[1]}" stroke-width="2"/><ellipse cx="${cx}" cy="230" rx="48" ry="10" fill="none" stroke="${P[1]}" stroke-width="1.5" opacity=".6"/>`;
    if (k === "lamp") return `<line x1="${cx}" y1="52" x2="${cx}" y2="74" stroke="#333" stroke-width="2"/><ellipse cx="${cx}" cy="88" rx="15" ry="13" fill="#c4301c" stroke="${P[2]}" stroke-width="2.5"/><line x1="${cx}" y1="75" x2="${cx}" y2="101" stroke="${P[2]}" stroke-width="1.5"/><line x1="${cx - 6}" y1="101" x2="${cx - 6}" y2="112" stroke="${P[2]}" stroke-width="2"/><line x1="${cx + 6}" y1="101" x2="${cx + 6}" y2="112" stroke="${P[2]}" stroke-width="2"/>`;
    if (k === "screen") return `<rect x="${x0 + 18}" y="72" width="46" height="82" fill="#f3e6c4" stroke="${P[1]}" stroke-width="3"/><line x1="${x0 + 33}" y1="72" x2="${x0 + 33}" y2="154" stroke="${P[1]}" stroke-width="1.5"/><line x1="${x0 + 49}" y1="72" x2="${x0 + 49}" y2="154" stroke="${P[1]}" stroke-width="1.5"/><path d="M${x0 + 22} 140 q10 -26 20 -10 t20 -30" fill="none" stroke="${P[0] === "#e8d9b0" ? "#4a8a5a" : P[1]}" stroke-width="3"/>`;
    if (k === "scroll") return `<rect x="${x0 + 150}" y="64" width="26" height="62" fill="#f8f0d8" stroke="${P[1]}" stroke-width="2"/><rect x="${x0 + 147}" y="61" width="32" height="5" fill="${P[1]}"/><rect x="${x0 + 147}" y="124" width="32" height="5" fill="${P[1]}"/><text x="${x0 + 163}" y="104" font-size="20" font-weight="700" text-anchor="middle" fill="#c4301c" style="font-family:var(--hanzi)">福</text>`;
    if (k === "qin") return `<rect x="${x0 + 14}" y="214" width="60" height="9" rx="3" fill="#5a3a22" stroke="#2a1a10" stroke-width="1.5"/><line x1="${x0 + 18}" y1="217" x2="${x0 + 70}" y2="217" stroke="#e8c15a" stroke-width="1"/><rect x="${x0 + 22}" y="223" width="4" height="12" fill="#3a2414"/><rect x="${x0 + 62}" y="223" width="4" height="12" fill="#3a2414"/>`;
    if (k === "vase") return `<path d="M${x0 + 176} 196 q-12 4 -8 22 q2 12 -2 16 h28 q-4 -4 -2 -16 q4 -18 -8 -22z" fill="#2f6fb0" stroke="#fff" stroke-width="1.5"/><path d="M${x0 + 176} 196 q-10 -22 -14 -30 M${x0 + 176} 196 q2 -26 4 -34 M${x0 + 176} 196 q12 -18 18 -26" stroke="#3a7a3a" stroke-width="2" fill="none"/><circle cx="${x0 + 162}" cy="166" r="5" fill="#e85a7a"/><circle cx="${x0 + 180}" cy="162" r="5" fill="#f2c15a"/><circle cx="${x0 + 194}" cy="170" r="5" fill="#e85a7a"/>`;
    return "";
  }
  // Cửa một phòng VIP: dùng cho cửa ở hành lang và cửa ra hành lang ngay trong phòng đó (giống hệt nhau)
  const vipDoor = (dx, dw, r, P, sub, guest) => `<ellipse cx="${dx}" cy="258" rx="${dw / 2 + 8}" ry="4" fill="#000" opacity=".3"/><rect x="${dx - dw / 2 - 6}" y="86" width="${dw + 12}" height="172" rx="6" fill="${P[1]}" stroke="#000" stroke-opacity=".35" stroke-width="2"/><rect x="${dx - dw / 2}" y="94" width="${dw}" height="164" fill="${P[0]}"/><path d="M${dx} 94 V258" stroke="${P[1]}" stroke-width="2"/><rect x="${dx - dw / 2 + 7}" y="104" width="${dw / 2 - 11}" height="64" fill="none" stroke="${P[2]}" stroke-width="1.6" opacity=".8"/><rect x="${dx + 4}" y="104" width="${dw / 2 - 11}" height="64" fill="none" stroke="${P[2]}" stroke-width="1.6" opacity=".8"/><rect x="${dx - dw / 2 + 7}" y="178" width="${dw - 14}" height="64" fill="none" stroke="${P[2]}" stroke-width="1.6" opacity=".5"/><circle cx="${dx - 6}" cy="176" r="3.4" fill="${P[2]}"/><circle cx="${dx + 6}" cy="176" r="3.4" fill="${P[2]}"/><rect x="${dx - 50}" y="60" width="100" height="24" rx="4" fill="${P[1]}" stroke="${P[2]}" stroke-width="1.8"/><text x="${dx}" y="77" font-size="15" font-weight="700" text-anchor="middle" fill="${P[2]}" style="font-family:var(--hanzi);letter-spacing:3px">${r[2]}</text><text x="${dx}" y="216" font-size="${Math.min(10, Math.floor(dw / (sub.length * 0.62)))}" font-weight="700" text-anchor="middle" fill="${P[1]}">${sub}</text>${guest ? `<circle cx="${dx + dw / 2 - 4}" cy="100" r="12" fill="#e5412f" stroke="#fff" stroke-width="1.5"/><text x="${dx + dw / 2 - 4}" y="105" font-size="13" font-weight="700" text-anchor="middle" fill="#fff" style="font-family:var(--hanzi)">客</text>` : ""}`;
  // Phòng VIP: đèn lồng, thảm đỏ, chậu cây; cửa ra quán ở hành lang, còn trong phòng thì cửa giống cửa phòng đó để ra hành lang
  const vipExit = (back, id) => `<rect y="0" width="720" height="26" fill="#1a0b08"/><rect y="26" width="720" height="3" fill="#c9a03a" opacity=".8"/><rect x="250" y="3" width="220" height="22" rx="4" fill="#3a2410" stroke="#e8c15a" stroke-width="1.5"/><text x="360" y="19" font-size="14" font-weight="700" text-anchor="middle" fill="#F5D98A" style="font-family:var(--hanzi);letter-spacing:6px">贵宾长廊</text>`
    + [34, 686].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="30" stroke="#333" stroke-width="1.6"/><ellipse cx="${x}" cy="44" rx="11" ry="14" fill="#c4301c" stroke="#e8c15a" stroke-width="1.6"/><rect x="${x - 4}" y="56" width="8" height="5" fill="#e8c15a"/>`).join("")
    + `` + `<ellipse cx="708" cy="296" rx="12" ry="4" fill="#000" opacity=".3"/><path d="M700 296 l2 -22 h14 l2 22z" fill="#b55a2c" stroke="#6a3418"/><path d="M708 274 q-14 -10 -10 -26 q8 8 10 26 q10 -22 18 -24 q2 16 -18 24z" fill="#3f8a3a" stroke="#2a5a26"/>`
    + (back
      ? (() => { const r = VIPR.find((x) => x[0] === id) || VIPR[0], P = VIPPAL[r[0]] || VIPPAL.tea; return `<g data-q="vz" data-v="" class="qn-door" style="cursor:pointer"><title>Ra hành lang (xem các phòng khác)</title><g transform="translate(0 40)">${vipDoor(52, 70, r, P, "← Ra hành lang", false)}</g></g>`; })()
      : doorG("in", doorArt("wood", 14, 112, 64, 188) + doorPlate(46, 82, "出口", "Ra quán"), "Ra trong quán"));  // Khách VIP lái xe sang: xe tới trước quán, khách xuống xe, nhân viên phòng VIP ra đón rồi dẫn vào cửa, xe chạy đi
  const VIPARR = 7200, VIPT = [4800, 2200, 2400, 3600, 2600, 2600];
  const dOpen = (x, y, w, h, lf, ed) => { lf = lf || "#c9a063"; ed = ed || "#5b3a1e"; return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#241408"/><path d="M${x - 3} ${y - 3} L${x + 11} ${y + 3} V${y + h - 6} L${x - 3} ${y + h + 3}Z" fill="${lf}" stroke="${ed}" stroke-width="1.2"/><path d="M${x + w + 3} ${y - 3} L${x + w - 11} ${y + 3} V${y + h - 6} L${x + w + 3} ${y + h + 3}Z" fill="${lf}" stroke="${ed}" stroke-width="1.2"/>`; };
  // cửa chính của quán (vòm đỏ viền vàng ở giữa mặt tiền): cánh cửa mở vào trong, đúng màu cột cửa của quán
  const dOpenOut = () => { const c = rnCol("pillar")[0]; return `<g pointer-events="none"><path d="M322 164 V128 Q322 112 360 112 Q398 112 398 128 V164Z" fill="#2a1409" stroke="#D4A53A" stroke-width="3"/><path d="M330 164 V132 Q330 120 360 120 Q390 120 390 132 V164Z" fill="#ffd98a" opacity=".22"/><path d="M322 164 V128 Q322 114 331 114 L340 122 V160Z" fill="${c}" stroke="#D4A53A" stroke-width="2" stroke-linejoin="round"/><path d="M398 164 V128 Q398 114 389 114 L380 122 V160Z" fill="${c}" stroke="#D4A53A" stroke-width="2" stroke-linejoin="round"/></g>`; };
  const stFig = (id) => A.figure(id, "happy").replace('class="qn-fig"', "").replace("<svg ", '<svg x="-14.5" y="-43" width="29" height="44.1" ');
  // Chặng 2: khách và nhân viên VIP vào cửa quán, đi qua sảnh tới cửa phòng VIP
  function vipLeg2() {
    if (!(G.arr && G.arrLeg === 5 && G.c)) return "";
    const el = Date.now() - G.arrT, T = 2600, run = (nm) => `animation:${nm} ${T}ms linear ${-el}ms both`;
    const css = kfs("qnV2g", T, [[0, 0, 0, 0], [1, 0, 0, 1], [2000, -367, 0, 1], [2400, -367, 0, 0], [T, -367, 0, 0]]) + kfs("qnV2c", T, [[0, 0, 0, 0], [400, 0, 0, 0], [401, 0, 0, 1], [2000, -367, 0, 1], [2400, -367, 0, 0], [T, -367, 0, 0]]);
    return `<style>${css}</style>` + (el < 1100 ? dOpen(665, 69, 44, 77, "#b32a1c", "#5a1a10") : "") + (el >= 1300 && el < 2700 ? dOpen(291, 69, 44, 77, "#8a5a24", "#3a2410") : "")
      + `<g transform="translate(715 224)"><g style="${run("qnV2c")}">${stFig(G.c.id)}</g></g><g transform="translate(680 224)"><g style="${run("qnV2g")}"><g class="qn-walking" transform="scale(.64)">${personSvg(STAFF.vipbao)}</g></g></g>`;
  }
  function vipGate() {
    if (!(G.arr && G.c && staffV("vipbao")) || (G.arrLeg !== 1 && G.arrLeg !== 4)) return "";
    const lg = G.arrLeg, el = Math.max(0, Date.now() - (G.arrT || G.arr)), T = lg === 1 ? VIPT[0] : VIPT[3], run = (nm) => `animation:${nm} ${T}ms linear ${-el}ms both`, id = G.c.id, gr = `<g transform="scale(.8)">${personSvg(STAFF.vipbao)}</g>`;
    const fig = A.figure(id, "happy").replace('class="qn-fig"', "").replace("<svg ", '<svg x="-16.5" y="-49" width="33" height="50.2" ');
    const car = `<g transform="translate(0 248)"><ellipse cx="60" cy="46" rx="62" ry="4" fill="#000" opacity=".28"/><path d="M4 38 L4 26 Q4 21 10 20 L30 17 Q40 5 58 5 L84 5 Q98 7 106 19 L116 23 Q120 25 120 31 L120 38 Z" fill="#14141a" stroke="#d9b45a" stroke-width="1.4"/><path d="M38 17 Q45 9 58 9 L66 9 L66 19Z M70 9 L84 9 Q92 11 98 19 L70 19Z" fill="#8fb4d8"/><path d="M6 30 H118" stroke="#d9b45a" stroke-width="1.6"/><rect x="48" y="23" width="14" height="4" rx="1" fill="#d9b45a"/><circle cx="115" cy="28" r="3" fill="#ffe08a"/><circle cx="24" cy="39" r="9" fill="#0d0d10"/><circle cx="24" cy="39" r="4" fill="#bbb"/><circle cx="96" cy="39" r="9" fill="#0d0d10"/><circle cx="96" cy="39" r="4" fill="#bbb"/><text x="14" y="36" font-size="6" font-weight="700" fill="#d9b45a">VIP</text></g>`;
    if (lg === 1) {
      const css = kfs("qnVc", T, [[0, -160, 0, 1], [1900, 270, 0, 1], [3000, 270, 0, 1], [4600, 900, 0, 1], [T, 900, 0, 1]]) + kfs("qnVp", T, [[0, 0, 0, 0], [1900, 0, 0, 0], [1901, 0, 0, 1], [3000, 52, -18, 1], [T, 52, -18, 1]]);
      return `<style>${css}</style><g style="${run("qnVc")}">${car}</g><g transform="translate(335 282)"><g style="${run("qnVp")}">${fig}</g></g>`;
    }
    const css = kfs("qnV4g", T, [[0, 0, 0, 0], [100, 0, 0, 1], [1500, 48, 92, 1], [2300, 48, 92, 1], [3300, 0, 4, 1], [3400, 0, 4, 0], [T, 0, 4, 0]]) + kfs("qnV4p", T, [[0, 0, 0, 1], [2300, 0, 0, 1], [3300, -27, -88, 1], [3400, -27, -88, 0], [T, -27, -88, 0]]);
    return `<style>${css}</style>${el < 1000 || (el >= 2400 && el < 3600) ? dOpenOut() : ""}<g transform="translate(387 264)"><g style="${run("qnV4p")}">${fig}</g></g><g transform="translate(360 168)"><g style="${run("qnV4g")}">${gr}</g></g>`;
  }
  // Nhân viên VIP từ phòng đi ra sảnh: mở cửa phòng VIP ngoài sảnh rồi đi tới cửa quán
  function vipLeg3() {
    if (!(G.arr && G.arrLeg === 3 && G.c)) return "";
    const el = Date.now() - G.arrT, T = VIPT[2], css = kfs("qnV3x", T, [[0, 0, 0, 0], [100, 0, 0, 1], [2000, 374, 0, 1], [2200, 374, 0, 0], [T, 374, 0, 0]]);
    return `<style>${css}</style>` + (el < 1000 ? dOpen(291, 69, 44, 77, "#8a5a24", "#3a2410") : "") + (el >= 1600 && el < 2500 ? dOpen(665, 69, 44, 77, "#b32a1c", "#5a1a10") : "") + `<g transform="translate(313 224)"><g style="animation:qnV3x ${T}ms linear ${-el}ms both"><g class="qn-walking" transform="scale(.64)">${personSvg(STAFF.vipbao)}</g></g></g>`;
  }
  // Chặng 1 đưa món VIP: từ cửa bếp đi qua sảnh, mở cửa phòng VIP rồi vào hành lang
  function vipLeg1() {
    if (!(G.carry && G.vleg === 1 && G.where === "vip")) return "";
    const el = Date.now() - (G.wt || 0), n = Math.max(1, Math.ceil(platesOf().length / 2)); let w = "";
    for (let k = 0; k < n; k++) { const ek = el - k * 700; if (ek < 0 || ek >= 1900) continue; w += `<g style="animation:qnFdOut 300ms linear ${1500 - ek}ms both">${waiterSvg0(40, 313, ek * 2300 / 1800, 0, true, true, 0, k)}</g>`; }
    const door = (x, y, w2, h) => `<rect x="${x}" y="${y}" width="${w2}" height="${h}" fill="#241408"/><path d="M${x - 3} ${y - 3} L${x + 11} ${y + 3} V${y + h - 6} L${x - 3} ${y + h + 3}Z" fill="#c9a063" stroke="#5b3a1e" stroke-width="1.2"/><path d="M${x + w2 + 3} ${y - 3} L${x + w2 - 11} ${y + 3} V${y + h - 6} L${x + w2 + 3} ${y + h + 3}Z" fill="#c9a063" stroke="#5b3a1e" stroke-width="1.2"/>`;
    return (el < 1400 ? door(20, 69, 38, 77) : "") + (el >= 900 && el < 2100 ? door(291, 69, 44, 77) : "") + w;
  }
  const vipClosed = () => ((Q().vip || []).length && !staffN("vipbao") ? `<g pointer-events="none"><rect x="0" y="0" width="720" height="330" fill="#000" opacity=".55"/><rect x="110" y="128" width="500" height="64" rx="10" fill="#3a2410" stroke="#e8c15a" stroke-width="2"/><text x="360" y="156" font-size="15" font-weight="700" text-anchor="middle" fill="#f2c15a">Phòng VIP đang đóng cửa</text><text x="360" y="178" font-size="12" text-anchor="middle" fill="#fff">Hãy thuê Nhân viên phòng VIP ở mục Nhân viên để mở cửa đón khách.</text></g>` : "");
  function vipSvg() {
    const own = Q().vip || [], act = vipActive(), n = Math.max(1, own.length), sc = Math.min(1, 3 / n), cw = 236;
    let s = `<svg viewBox="0 0 720 330" class="qn-svg" role="img" aria-label="Phòng VIP"><defs><linearGradient id="qvf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3228"/><stop offset="1" stop-color="#4a211a"/></linearGradient><radialGradient id="qvg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#3a2210" stop-opacity="0"/><stop offset="1" stop-color="#3a2210" stop-opacity=".4"/></radialGradient></defs><rect width="720" height="330" fill="#2a1410"/><g transform="translate(0 40)"><rect y="150" width="720" height="140" fill="url(#qvf)"/><rect y="240" width="720" height="50" fill="#5a1f1a"/><rect y="240" width="720" height="3" fill="#e8c15a"/><rect y="287" width="720" height="3" fill="#e8c15a"/><path d="M0 265 H720" stroke="#e8c15a" stroke-width="1" stroke-dasharray="14 8" opacity=".6"/>` + Array.from({ length: 18 }, (_, k) => `<path d="M${20 + k * 40} 265 l8 -8 l8 8 l-8 8z" fill="none" stroke="#e8c15a" stroke-width="1" opacity=".5"/>`).join("");
    if (!own.length) s += `<text x="360" y="150" font-size="16" text-anchor="middle" fill="#e8c15a">Chưa có phòng VIP. Vào mục Phòng VIP để xây.</text>`;
    const cur = vipSeatRoom();
    const vz = G.vz && own.includes(G.vz) ? G.vz : null, zz = 1.3;
    // nhân viên bưng món: mở cửa hành lang, đi vào phòng, đặt món lên bàn rồi đi ra
    // chặng 3: nhân viên dẫn khách vào phòng qua cửa hành lang, khách ngồi vào bàn
    const arrive3 = () => {
      if (!(vz && G.arr && G.arrLeg === 6 && G.c && cur === vz)) return "";
      const cx = 14 + own.indexOf(cur) * cw + 104, tx = Math.round(300 - cx * zz), el = Date.now() - G.arrT, T = 2600, run = (nm) => `animation:${nm} ${T}ms linear ${-el}ms both`, dx0 = cx - 195;
      const css = kfs("qnV3c", T, [[0, 0, 0, 1], [1800, cx - dx0, 0, 1], [T, cx - dx0, 0, 1]]) + kfs("qnV3g", T, [[0, 0, 0, 1], [1800, cx - 52 - dx0, 0, 1], [2000, cx - 52 - dx0, 0, 1], [T, 0, 0, 0]]);
      return `<style>${css}</style>` + (el < 1000 || (el >= 1800 && el < 2700) ? `<g pointer-events="none"><rect x="20" y="118" width="52" height="176" fill="#241408"/><path d="M14 112 L32 120 V288 L14 296Z" fill="#a77540" stroke="#5a3a1e"/><path d="M78 112 L60 120 V288 L78 296Z" fill="#a77540" stroke="#5a3a1e"/></g>` : "")
        + `<g transform="translate(${tx} -37) scale(${zz})"><g transform="translate(${dx0} 224)"><g style="${run("qnV3c")}">${stFig(G.c.id)}</g></g><g transform="translate(${dx0 - 36} 224)"><g style="${run("qnV3g")}"><g class="qn-walking" transform="scale(.64)">${personSvg(STAFF.vipbao)}</g></g></g></g>`;
    };
    // chặng 2: nhân viên đang chờ trong phòng, mở cửa hành lang đi ra sảnh đón khách
    const leg2 = () => {
      if (!(vz && G.arr && G.arrLeg === 2 && G.c && cur === vz)) return "";
      const cx = 14 + own.indexOf(cur) * cw + 104, tx = Math.round(300 - cx * zz), el = Date.now() - G.arrT, T = VIPT[1], css = kfs("qnV2v", T, [[0, 0, 0, 1], [1200, -107, 0, 1], [1800, -143, 0, 1], [2100, -143, 0, 0], [T, -143, 0, 0]]);
      return `<style>${css}</style>` + (el >= 900 && el < 2200 ? `<g pointer-events="none"><rect x="20" y="118" width="52" height="176" fill="#241408"/><path d="M14 112 L32 120 V288 L14 296Z" fill="#a77540" stroke="#5a3a1e"/><path d="M78 112 L60 120 V288 L78 296Z" fill="#a77540" stroke="#5a3a1e"/></g>` : "")
        + `<g transform="translate(${tx} -37) scale(${zz})"><g transform="translate(${cx - 88} 224)"><g style="animation:qnV2v ${T}ms linear ${-el}ms both"><g class="qn-walking" transform="scale(.64)">${personSvg(STAFF.vipbao)}</g></g></g></g>`;
    };
    const serveSvg = () => {
      if (!(vz && G.c && G.where === "vip" && G.carry && G.vleg === 2 && cur === vz)) return "";
      const cx = 14 + own.indexOf(cur) * cw + 104, tx = Math.round(300 - cx * zz), elv = Date.now() - (G.wt || 0), n = Math.max(1, Math.ceil(platesOf().length / 2)); let open = false, wv = "";
      for (let k = 0; k < n; k++) { const ek = elv - k * 700; if ((ek >= -200 && ek < 1100) || (ek >= 3600 && ek < 4700)) open = true; if (ek >= 0 && ek < 5900) wv += waiterSvg0(cx - 195, cx - 52, ek, 0, true, true, 0, k); }
      return (open ? `<g pointer-events="none"><rect x="20" y="118" width="52" height="176" fill="#241408"/><path d="M14 112 L32 120 V288 L14 296Z" fill="#a77540" stroke="#5a3a1e"/><path d="M78 112 L60 120 V288 L78 296Z" fill="#a77540" stroke="#5a3a1e"/></g>` : "") + `<g transform="translate(${tx} -37) scale(${zz})">${wv}</g>`;
    };
    own.forEach((id, i) => {
      if (vz && id !== vz) return;
      const r = VIPR.find((x) => x[0] === id), P = VIPPAL[id] || VIPPAL.tea, x0 = 14 + i * cw, cx = x0 + 104, has = !!(Q().vipW || {})[id], dec = vipDecOf(id);
      if (!vz) {   // hành lang: mỗi phòng là một cánh cửa, bấm vào cửa mới thấy phòng
        const dw = Math.min(100, 620 / n - 16), dx = 92 + (i + 0.5) * (620 / n), guest = (G.c && G.where === "vip" && cur === id && !G.pay && !G.arr) || (G.bg || []).some((j) => j.where === "vip" && j.room === id);
        s += `<g class="qn-vroom qn-vdoor" data-q="vz" data-v="${id}" style="cursor:pointer"><title>Vào ${esc(r[1])}</title>${vipDoor(dx, dw, r, P, esc(r[1]), guest)}</g>`;
        return;
      }
      s += vz ? `<g transform="translate(${Math.round(300 - cx * zz)} -37) scale(${zz})">` : `<g class="qn-vroom" data-q="vz" data-v="${id}" style="cursor:zoom-in" transform="translate(0 ${Math.round((1 - sc) * 150)})"><g transform="scale(${sc})">`;
      s += `<rect x="${x0}" y="14" width="208" height="140" fill="${P[0]}" stroke="${P[1]}" stroke-width="4"/>`;
      for (let k = 1; k < 8; k++) s += `<line x1="${x0 + k * 26}" y1="14" x2="${x0 + k * 26}" y2="154" stroke="${P[1]}" stroke-opacity=".18" stroke-width="2"/>`;
      s += `<rect x="${x0 - 6}" y="8" width="220" height="12" fill="${P[1]}"/><rect x="${x0 + 54}" y="26" width="100" height="26" rx="4" fill="${P[1]}" stroke="${P[2]}" stroke-width="2.5"/><text x="${cx}" y="45" font-size="17" font-weight="700" text-anchor="middle" fill="${P[2]}" style="font-family:var(--hanzi);letter-spacing:3px">${r[2]}</text>`;
      [x0 + 14, x0 + 194].forEach((lx) => { s += `<line x1="${lx}" y1="20" x2="${lx}" y2="44" stroke="#333" stroke-width="2"/><ellipse cx="${lx}" cy="58" rx="11" ry="14" fill="#c4301c" stroke="${P[2]}" stroke-width="2"/>`; });
      s += `<rect x="${x0 + 6}" y="150" width="196" height="118" rx="6" fill="${P[1]}" opacity=".45"/><rect x="${x0 + 12}" y="156" width="184" height="106" rx="4" fill="none" stroke="${P[2]}" stroke-width="2" opacity=".8"/>`;
      if (vz) { const tx = Math.round(300 - cx * zz), y0 = (240 + 37) / zz, hh = 50 / zz; s += `<rect x="-3000" y="${y0}" width="6000" height="${hh}" fill="#5a1f1a"/><rect x="-3000" y="${y0}" width="6000" height="${3 / zz}" fill="#e8c15a"/><rect x="-3000" y="${y0 + hh - 3 / zz}" width="6000" height="${3 / zz}" fill="#e8c15a"/><path d="M-3000 ${(265 + 37) / zz} H3000" stroke="#e8c15a" stroke-width="${1 / zz}" stroke-dasharray="${14 / zz} ${8 / zz}" opacity=".6"/>` + Array.from({ length: 18 }, (_, k) => { const dx = (20 + k * 40 - tx) / zz, dy = (265 + 37) / zz, e = 8 / zz; return `<path d="M${dx} ${dy} l${e} ${-e} l${e} ${e} l${-e} ${e}z" fill="none" stroke="#e8c15a" stroke-width="${1 / zz}" opacity=".5"/>`; }).join(""); }
      ["rug", "screen", "scroll", "lamp"].forEach((k) => { if (dec.includes(k)) s += vipDecSvg(k, x0, cx, P); });
      s += `<ellipse cx="${cx}" cy="226" rx="40" ry="5" fill="#0003"/>` + chairSvg(cx - 23, P[1], -1) + chairSvg(cx + 23, P[1], 1);
      if (i < staffV("vipbao") && !(G.arr && cur === id && G.arrLeg >= 2 && G.arrLeg <= 6)) s += `<g transform="translate(${cx - 88} 224)"><g transform="scale(.64)">${personSvg(STAFF.vipbao)}</g></g>`;
      if ((G.bg || []).some((j) => j.where === "vip" && j.room === id)) s += (G.bg || []).filter((j) => j.where === "vip" && j.room === id).map((j) => `<g class="qn-peek">${custSvg(cx, j.c.id, "normal")}</g>`).join("");
      if (G.c && G.where === "vip" && cur === id && !G.pay && !G.arr) s += `<g class="qn-peek" data-q="peek" data-v="cur">${guestG(cx)}</g>` + (G.chat && G.chat.who === "cur" && !G.chat.open ? chatBub(cx) : "");
      s += `<ellipse cx="${cx}" cy="204" rx="38" ry="9" fill="${P[2]}" stroke="${P[1]}" stroke-width="2"/><rect x="${cx - 6}" y="206" width="12" height="20" fill="${P[1]}"/><circle cx="${cx - 12}" cy="202" r="4" fill="#fff"/><circle cx="${cx + 12}" cy="202" r="4" fill="#fff"/><circle cx="${cx}" cy="204" r="3.5" fill="#c4301c"/>` + (G.c && G.where === "vip" && cur === id && !G.pay && !G.arr ? dishesOn(cx, 200) : "");
      ["qin", "vase"].forEach((k) => { if (dec.includes(k)) s += vipDecSvg(k, x0, cx, P); });
      s += `<rect x="${x0 - 8}" y="14" width="14" height="150" fill="${P[1]}" opacity=".85"/><rect x="${x0 + 202}" y="14" width="14" height="150" fill="${P[1]}" opacity=".85"/>`;
      if (has) {
        const sv = cur === id && G.c && G.where === "vip", el = Date.now() - (G.wt || 0);
        s += waiterSvg(x0 + 180, sv ? cx + 40 : x0 + 180, sv ? el : 0, 0, sv, false, 1);
      } else s += `<rect x="${x0 + 54}" y="236" width="100" height="22" rx="5" fill="#000" opacity=".55"/><text x="${cx}" y="251" font-size="12" text-anchor="middle" fill="#f2c15a">Chưa có phục vụ riêng</text>`;
      s += vz ? `</g>` : `</g></g>`;
    });
    if (vz) {
      const i = own.indexOf(vz), r = VIPR.find((x) => x[0] === vz), pv = own[(i + own.length - 1) % own.length], nx = own[(i + 1) % own.length], bt = (x, y, w, tx, a) => `<g data-q="vz" data-v="${a}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${w}" height="26" rx="13" fill="#000" opacity=".6"/><text x="${x + w / 2}" y="${y + 18}" font-size="13" text-anchor="middle" fill="#f2c15a">${tx}</text></g>`;
      s += `</g>` + `<text x="710" y="26" font-size="14" text-anchor="end" fill="#f2c15a">${esc(r[1])}</text>`;
      if (own.length > 1) s += `<g data-q="vz" data-v="${pv}" style="cursor:pointer"><circle cx="40" cy="170" r="20" fill="#000" opacity=".6"/><text x="40" y="179" font-size="26" text-anchor="middle" fill="#f2c15a">‹</text></g><g data-q="vz" data-v="${nx}" style="cursor:pointer"><circle cx="680" cy="170" r="20" fill="#000" opacity=".6"/><text x="680" y="179" font-size="26" text-anchor="middle" fill="#f2c15a">›</text></g>`;
      return s + vipClosed() + vipExit(1, vz) + serveSvg() + arrive3() + leg2() + `${dayTint("vip")}<rect width="720" height="330" fill="url(#qvg)" pointer-events="none"/></svg>`;
    }
    return s + `</g>` + vipClosed() + vipExit() + `${dayTint("vip")}<rect width="720" height="330" fill="url(#qvg)" pointer-events="none"/></svg>`;
  }
  const TILES = [["buy", "download", "Nhập hàng"], ["reno", "pencil-line", "Tu sửa"], ["stock", "backpack", "Kho"], ["staff", "user-round-plus", "Nhân viên"], ["shop", "store", "Nâng cấp"], ["menu", "book-open", "Thực đơn"], ["level", "trophy", "Cấp quán"], ["reviews", "star", "Đánh giá"], ["net", "share-2", "Mạng xã hội"], ["vip", "crown", "Phòng VIP"], ["bank", "coins", "Tài chính"], ["rep", "scroll-text", "Sổ báo cáo"], ["practice", "target", "Luyện nhanh"], ["guide", "lightbulb", "Hướng dẫn"], ["mvedit", "pencil-line", "Sắp xếp"]];
  // Bảng dự báo thời tiết bằng tiếng Trung để người chơi luyện đọc và lập kế hoạch nhập hàng
  const DW = [["今天", "jīntiān", "Hôm nay"], ["明天", "míngtiān", "Ngày mai"], ["后天", "hòutiān", "Ngày kia"], ["三天后", "sān tiān hòu", "3 ngày nữa"], ["四天后", "sì tiān hòu", "4 ngày nữa"], ["五天后", "wǔ tiān hòu", "5 ngày nữa"]];
  function fcHtml() {
    const d = dayObj(), py = pyOn(), k0 = d.ph === "night" ? 1 : 0; let rows = "";
    for (let k = k0; k < k0 + 5 && k <= 5; k++) {
      const a = d.n + k, w = k === 0 ? weatherOf(a) : shownWx(d.n, k), e = evOf(a), late = k >= 1 && blockedShown(a, d.n), addLate = late && !w.ez.includes("送货");
      const zh = `${DW[k][0]}：${w.zh}。${w.ez}${e ? `有${e.zh}。` : ""}${addLate ? "送货会晚。" : ""}`;
      const pn = `${DW[k][1]}: ${w.py}. ${w.ep}${e ? ` Yǒu ${e.pz || e.zh}.` : ""}${addLate ? " Sònghuò huì wǎn." : ""}`;
      const vi = `${DW[k][2]}: ${w.name} ${w.temp}°C. ${w.txt}${e ? ` Có ${e.name}: ${e.txt}` : ""}${late ? " Hàng đặt từ xa sẽ giao chậm." : ""}`;
      rows += `<div class="qn-fr ${w.id}${late ? " late" : ""}"><b>${esc(zh)}</b>${py ? `<i>${esc(pn)}</i>` : ""}${G.fh ? `<em>${esc(vi)}</em>` : ""}${wxHint(w) ? `<small class="qn-hint">${esc(wxHint(w))}</small>` : ""}${k >= 3 ? `<small>预报可能不准 ${py ? "yùbào kěnéng bù zhǔn" : ""}${G.fh ? " (dự báo xa có thể sai)" : ""}</small>` : ""}</div>`;
    }
    if (G.fcOff) return `<div class="qn-fc"><h4 class="qn-fct" data-q="fctog" role="button" tabindex="0"><i>▶</i> 天气预报 · Dự báo thời tiết</h4></div>`;
    return `<div class="qn-fc"><h4 class="qn-fct" data-q="fctog" role="button" tabindex="0"><i>▼</i> 天气预报 · Dự báo thời tiết</h4>${rows}<div class="qn-fcb"><button class="qn-chip ${py ? "on" : ""}" data-q="py">Pinyin</button><button class="qn-chip ${G.fh ? "on" : ""}" data-q="fh">Gợi ý nghĩa</button></div><small>Dự báo từ 3 ngày trở đi có thể sai. Nguyên liệu nhập từ xa mất vài ngày mới về; gặp bão, tuyết lớn, mưa đá, giông hoặc lễ lớn thì về chậm.</small></div>`;
  }
  function shipHtml() {
    const q = Q(); let h = "";
    if ((q.arrived || []).length) h += `<div class="qn-ban plain"><b>送货到了 · Hàng đã về</b><span>${q.arrived.map((a) => `${ingOf(a.id).v} ×${a.n}${a.late > 0 ? ` (chậm ${a.late} ngày)` : ""}`).join(", ")}</span></div>`;
    if ((q.ship || []).length) h += `<div class="qn-ban plain"><b>在路上 · Hàng đang trên đường</b><span>${q.ship.map((s) => `${ingOf(s.id).v} ×${s.n} (về ngày ${s.due})`).join(", ")}</span></div>`;
    return h;
  }
  function leadInfo(i) {
    if (!i.lead) return "";
    const d = dayObj(), eta = dueFrom(i, d.n, false), sh = shipN(i.id), late = eta - d.n - i.lead;
    return `<small class="qn-ld">送货 sònghuò ${i.lead} ngày${late > 0 ? ` · nếu đặt giờ sẽ về ngày ${eta} (chậm ${late} ngày do thời tiết/lễ)` : ` · đặt giờ về ngày ${eta}`}${sh ? ` · đang về: ${sh}` : ""}</small>`;
  }  function ingRows() {
    const d = dayObj(), q = Q(), own = ownedIngs(), list = D.ing.filter((i) => i.cat === G.icat), g = TEST ? 1e9 : gold(), src = d.ph === "night" ? q.pendBought : d.bought;
    return list.map((i) => {
      if (!own.includes(i)) { const fd = D.foods.find((f) => (D.rec[f.id] || []).some((r) => r[0] === i.id)); return `<div class="qn-ir lock"><div class="qn-ij">${jar(i)}</div><div class="qn-it"><b>${i.z} <small>${i.p}</small></b><small>${i.v}</small><small>${ic("lock")} Mở khi có món ${fd ? esc(fd.z) + " (" + esc(fd.v) + ")" : "mới"}</small></div><div class="qn-is"><span class="qn-price">${fm(i.cost)}</span></div></div>`; }
      const have = stockOf(i.id), bt = src[i.id] || 0, y = q.usedY[i.id] || 0, bs = (q.stock[i.id] || []).length ? Math.min(...(q.stock[i.id] || []).map((b) => i.shelf - (d.n - b.d))) : 0;
      return `<div class="qn-ir"><div class="qn-ij">${jar(i)}</div><div class="qn-it"><b>${i.z} <small>${i.p}</small></b><small>${i.v}${i.shelf < 999 ? ` · hạn ${i.shelf} ngày` : ""}</small><small>Có ${have}${have && i.shelf < 999 ? ` (còn ${bs} ngày)` : ""} · hôm qua dùng ${y}</small>${leadInfo(i)}</div><div class="qn-is"><span class="qn-price">${ic("coins")} ${fm(i.cost)} / gói ${i.pack}</span><small>≈ ${fm(i.cost / i.pack)} mỗi phần</small><div class="qn-qty"><button data-q="ing-" data-v="${i.id}" ${bt >= i.pack ? "" : "disabled"} aria-label="Hoàn gói">−</button><input class="qn-qin" type="number" inputmode="numeric" min="0" step="1" data-ing="${i.id}" value="${bt}" aria-label="Số phần muốn mua"><button data-q="ing+" data-v="${i.id}" ${g >= i.cost ? "" : "disabled"} aria-label="Mua gói">+</button></div></div></div>`;
    }).join("") || `<p class="qn-empty">Chưa có nguyên liệu nào trong nhóm này.</p>`;
  }
  // Bảng menu hôm nay: món đang bán kèm giá bạn đã đặt (đơn vị k)
  function menuBoard() {
    const q = Q(), fs = D.foods.filter((f) => q.foods[f.id]); if (!fs.length) return "";
    return `<div class="qn-board"><h4>Menu hôm nay · 今日菜单</h4><div class="qn-bgrid">${fs.map((f) => { const r = priceOf(f) / f.price; return `<div class="qn-bi"><span>${A.foodSvg(f, "sm")}</span><b>${esc(f.z)} <small>${esc(f.v)}</small></b><i class="${r > 1.5 ? "hi" : r < 0.8 ? "lo" : ""}">${kfmt(priceOf(f))}</i></div>`; }).join("")}</div><small>Giá chỉnh ở mục Thực đơn. Màu đỏ là mắc, xanh là rẻ so với giá gốc.</small></div>`;
  }
  // Tu sửa và sơn lại quán: mỗi nhóm có danh sách [id, tên, màu, giá gốc], màu đầu tiên là mặc định (miễn phí)
  const RN = {
    style: ["Kiểu dáng nhà hàng (mặt tiền)", [["palace", "Cung đình", [], 0], ["rustic", "Nhà gỗ dân dã", [], 40000], ["garden", "Viện cổng tròn", [], 60000], ["bamboo", "Trà quán trúc", [], 50000], ["modern", "Hiện đại", [], 90000], ["pagoda", "Lầu ba tầng", [], 150000], ["hoian", "Phố cổ ban công", [], 80000], ["gate", "Thành môn gạch", [], 110000], ["temple", "Chùa núi", [], 130000], ["stilt", "Thủy tạ trên cọc", [], 120000], ["imperial", "Hoàng cung", [], 300000], ["jiangnan", "Nhà Giang Nam", [], 90000], ["tulou", "Thổ lâu tròn", [], 140000], ["cabin", "Nhà gỗ núi", [], 70000], ["denlau", "Lầu đèn lồng", [], 200000], ["japan", "Nhật Bản · Izakaya", [], 130000], ["korea", "Hàn Quốc · Hanok", [], 130000], ["uk", "Anh · Pub Tudor", [], 120000], ["france", "Pháp · Café Paris", [], 150000], ["italy", "Ý · Trattoria", [], 120000], ["usa", "Mỹ · Diner", [], 110000], ["greece", "Hy Lạp · Santorini", [], 140000], ["mexico", "Mexico · Hacienda", [], 110000]]],
    tbl: ["Kiểu bàn ghế", [["wood", "Gỗ nâu", ["#5a3a22", "#8a6038", "#3e2615", "#6b4423", "#4a2e1f", "#8a3a32"], 0], ["bamboo", "Tre trúc", ["#c8b45a", "#e3d58a", "#8f7e32", "#a89a48", "#7fa04a", "#5f8f3a"], 30000], ["lacquer", "Sơn mài đỏ", ["#a8322b", "#d4574c", "#6e1c17", "#2a2a30", "#2a2a30", "#d4a53a"], 45000], ["marble", "Đá cẩm thạch", ["#f2f0ea", "#ffffff", "#b8b4a8", "#8a8a92", "#6a6a72", "#3a6fb0"], 60000], ["ebony", "Gỗ mun", ["#2b2420", "#4a3e36", "#15100d", "#3a2e26", "#241c18", "#c4402a"], 55000], ["cloth", "Khăn trải bàn", ["#fff6dc", "#ffffff", "#c9b88a", "#6b4423", "#4a2e1f", "#b23a2e"], 25000], ["lotus", "Hồng sen", ["#f4c6d2", "#fbe0e8", "#c98fa0", "#8a5a6a", "#7a4a5a", "#4f9a45"], 40000], ["jade", "Ngọc bích", ["#7fc4a8", "#a8dcc6", "#4f8f78", "#3a6f5a", "#2f5a48", "#e8d27a"], 70000], ["gold", "Mạ vàng", ["#d8a62e", "#f0cd6a", "#8a6a14", "#7a5a10", "#6a4a0c", "#a8322b"], 120000], ["blue", "Gốm lam", ["#3a6fb0", "#6a96d0", "#244a7a", "#f2efe6", "#f2efe6", "#3a6fb0"], 60000], ["white", "Gỗ trắng", ["#f4f0e6", "#ffffff", "#c8c2b0", "#d8d2c0", "#cfc8b4", "#9a7a5a"], 45000], ["slate", "Đá xanh", ["#7a8a96", "#9aaab6", "#56646e", "#46525a", "#3a444c", "#b8a05a"], 80000]]],
    fpat: ["Hoa văn sàn", [["lines", "Vân gỗ chéo", ["repeating-linear-gradient(100deg,#0003 0 2px,transparent 2px 9px)"], 0], ["tiles", "Gạch ô vuông", ["conic-gradient(#0002 25%,transparent 0 50%,#0002 0 75%,transparent 0) 0 0/16px 16px"], 20000], ["planks", "Ván ngang", ["repeating-linear-gradient(0deg,#0003 0 2px,transparent 2px 8px)"], 15000], ["plain", "Trơn", ["#0000"], 0], ["herring", "Xương cá", ["repeating-linear-gradient(60deg,#0003 0 2px,transparent 2px 9px),repeating-linear-gradient(-60deg,#0003 0 2px,transparent 2px 9px)"], 30000], ["diamond", "Ô thoi", ["conic-gradient(from 45deg,#0003 25%,transparent 0 50%,#0003 0 75%,transparent 0) 0 0/14px 14px"], 30000], ["mosaic", "Hoa mosaic", ["radial-gradient(circle,#0004 30%,transparent 33%) 0 0/9px 9px"], 40000], ["carpet", "Thảm đỏ giữa", ["linear-gradient(90deg,transparent 25%,#a8322b 25% 75%,transparent 75%)"], 50000]]],
    wpat: ["Hoa văn tường trong quán", [["plain", "Trơn", ["#0000"], 0], ["stripe", "Sọc dọc", ["repeating-linear-gradient(90deg,#0003 0 6px,transparent 6px 14px)"], 15000], ["brick", "Gạch xây", ["conic-gradient(#0003 25%,transparent 0 50%,#0003 0 75%,transparent 0) 0 0/14px 10px"], 20000], ["panel", "Ô ván ốp", ["repeating-linear-gradient(90deg,#0003 0 2px,transparent 2px 22px)"], 25000], ["wave", "Sóng nước", ["radial-gradient(circle at 50% 100%,transparent 40%,#0003 42% 50%,transparent 52%) 0 0/12px 8px"], 30000], ["bamboo", "Trúc xanh", ["repeating-linear-gradient(90deg,#4f9a4566 0 4px,transparent 4px 12px)"], 35000], ["lattice", "Ô hoa văn", ["linear-gradient(#0003 1px,transparent 1px) 0 0/10px 10px,linear-gradient(90deg,#0003 1px,transparent 1px) 0 0/10px 10px"], 35000], ["dots", "Chấm bi", ["radial-gradient(circle,#0004 1.5px,transparent 2px) 0 0/10px 10px"], 25000], ["dado", "Ốp nửa tường", ["linear-gradient(#0000 50%,#0003 50%)"], 30000]]],
    roof: ["Mái ngói", [["red", "Đỏ cung đình", ["#b8352b", "#a02a22"], 0], ["jade", "Xanh ngọc", ["#2f8a74", "#236b5a"], 30000], ["blue", "Xanh lam", ["#3a6fb0", "#2a5490"], 30000], ["gray", "Xám đá", ["#7b8794", "#5d6874"], 25000], ["purple", "Tím", ["#7a4aa0", "#5e3580"], 40000], ["gold", "Vàng hoàng gia", ["#d8a62e", "#b8861c"], 80000], ["black", "Đen ngói", ["#3a3a42", "#26262c"], 35000], ["orange", "Cam đất nung", ["#d9742a", "#b05a1c"], 30000], ["green", "Lục thẫm", ["#2f6f4a", "#22543a"], 35000], ["pink", "Hồng đào", ["#e08aa0", "#c06a80"], 40000]]],
    wall: ["Tường ngoài", [["cream", "Kem", ["#f8e7c0"], 0], ["white", "Trắng ngà", ["#fffaf0"], 15000], ["mint", "Xanh bạc hà", ["#dff1e4"], 20000], ["pink", "Hồng phấn", ["#fbe3e3"], 20000], ["sky", "Xanh trời", ["#dcecf7"], 20000], ["sand", "Cát vàng", ["#ecd6a6"], 15000], ["peach", "Đào nhạt", ["#f6d6bf"], 20000], ["lilac", "Tím nhạt", ["#e2d6ee"], 25000], ["grey", "Xám đá", ["#cfcfd2"], 20000], ["terra", "Đất nung", ["#e0a888"], 25000], ["lemon", "Vàng chanh", ["#f5ec9c"], 20000]]],
    pillar: ["Cột, khung cửa và cửa chính", [["red", "Son đỏ", ["#a8322b"], 0], ["black", "Đen sơn mài", ["#2f2f36"], 25000], ["blue", "Xanh lam", ["#2f6f98"], 25000], ["green", "Xanh lục", ["#2f7a4d"], 25000], ["gold", "Vàng đồng", ["#c8962a"], 40000], ["white", "Trắng ngà", ["#f2efe6"], 30000], ["brown", "Nâu gỗ", ["#7a4a2a"], 20000], ["purple", "Tím", ["#6a3a8a"], 30000], ["teal", "Xanh ngọc", ["#2f8a86"], 30000]]],
    sshape: ["Kiểu dáng biển hiệu", [["board", "Bảng viền vàng", ["#c9a063"], 0], ["plain", "Bảng phẳng", ["#b8a888"], 10000], ["scroll", "Cuộn giấy", ["#e8dcb8"], 25000], ["arch", "Vòm cong", ["#d08a5a"], 25000], ["ribbon", "Dải cờ", ["#c05a5a"], 20000], ["round", "Bầu dục", ["#8aa8c8"], 15000], ["lantern", "Viên thuốc", ["#b08ad0"], 15000], ["hex", "Lục giác", ["#7ab89a"], 20000]]],
    stxt: ["Màu chữ biển hiệu", [["gold", "Vàng", ["#f4cf6a"], 0], ["ivory", "Trắng ngà", ["#fff6dc"], 8000], ["red", "Đỏ tươi", ["#ff6a5a"], 8000], ["jade", "Xanh ngọc", ["#7ee0c0"], 10000], ["sky", "Xanh trời", ["#8fd0ff"], 10000], ["pink", "Hồng", ["#ffb0c8"], 10000], ["ink", "Mực đen", ["#1a1a1a"], 10000]]],
    sbord: ["Màu viền biển hiệu", [["gold", "Vàng", ["#D4A53A"], 0], ["silver", "Bạc", ["#cfd2d8"], 10000], ["red", "Đỏ", ["#b23a2e"], 8000], ["black", "Đen", ["#222222"], 8000], ["blue", "Xanh dương", ["#2f6fb5"], 10000], ["wood", "Gỗ", ["#7a4a2a"], 8000], ["jade", "Ngọc", ["#2f8a6a"], 10000]]],
    plaque: ["Màu nền biển hiệu", [["wine", "Đỏ thẫm", ["#5e1712"], 0], ["black", "Đen", ["#222222"], 20000], ["moss", "Xanh rêu", ["#1f4a3a"], 20000], ["navy", "Xanh đêm", ["#1f3a5e"], 20000], ["violet", "Tím huyền", ["#3d2160"], 25000], ["red", "Đỏ tươi", ["#b23a2e"], 20000], ["pine", "Xanh thông", ["#2f5a46"], 20000], ["gold", "Vàng sậm", ["#8a6a1a"], 30000], ["white", "Trắng", ["#e8e4d8"], 25000]]],
    floor: ["Sàn trong quán", [["wood", "Gỗ nâu", ["#d8b583", "#b58a58"], 0], ["light", "Gỗ sáng", ["#ecd7b0", "#d4b98a"], 20000], ["stone", "Đá xám", ["#c8c8cc", "#9a9aa2"], 30000], ["brick", "Gạch đỏ", ["#d08a6a", "#a85f42"], 25000], ["dark", "Gỗ sẫm", ["#8a6340", "#5e4028"], 30000], ["jade", "Ngọc lục", ["#9cc9b4", "#6fa58e"], 40000], ["navy", "Xanh đêm", ["#5a6f8f", "#3a4a66"], 35000], ["cream", "Đá kem", ["#efe6d0", "#d8cba8"], 30000], ["cherry", "Gỗ anh đào", ["#b0653f", "#7e4326"], 35000], ["slate", "Đá phiến", ["#8f9aa6", "#6a7580"], 35000], ["peach", "Gạch hồng", ["#e3b7a0", "#c88f76"], 30000], ["moss", "Rêu xanh", ["#9fb58a", "#728a5e"], 35000], ["onyx", "Đen bóng", ["#3a3a42", "#22222a"], 50000]]],
    iwall: ["Tường trong quán", [["cream", "Kem", ["#f1dfb6"], 0], ["ivory", "Trắng ngà", ["#faf3e0"], 15000], ["aqua", "Xanh nhạt", ["#d8ecee"], 20000], ["rose", "Hồng phấn", ["#f6dcd8"], 20000], ["lemon", "Vàng chanh", ["#f5e6a8"], 15000], ["warm", "Xám ấm", ["#e4dccd"], 15000], ["sage", "Xanh sage", ["#cfe0c8"], 20000], ["terra", "Đất nung", ["#e6b89a"], 20000], ["indigo", "Chàm nhạt", ["#c3cde6"], 25000], ["cinnabar", "Đỏ son nhạt", ["#e9b7a8"], 25000], ["peach", "Đào nhạt", ["#f6d6bf"], 20000], ["lilac", "Tím lilac", ["#e2d6ee"], 25000], ["ocean", "Xanh biển nhạt", ["#cfe3ee"], 25000], ["charcoal", "Xám than", ["#8a8f98"], 30000]]],
    band: ["Ván ốp tường trong quán", [["wood", "Gỗ nâu", ["#7a5233"], 0], ["wine", "Đỏ thẫm", ["#7a1f1a"], 20000], ["ink", "Xanh đen", ["#2f3f52"], 20000], ["pine", "Xanh thông", ["#2f5a46"], 20000]]]
  };
  const rnCost = (k, o) => (o[3] && !((Q().renoOwn || {})[k] || []).includes(o[0]) ? mk(o[3] * (k === "style" ? 12 : 6)) : 0);
  const rnOwn = (k) => (Q().reno || {})[k] || RN[k][1][0][0];
  const rnId = (k) => (G.tryR && G.tryR[k]) || rnOwn(k);
  const RN_IN = ["tbl", "fpat", "wpat", "floor", "iwall", "band"];
  // Dùng thử trước khi mua: chỉ hiện trên cảnh, chưa trừ tiền, rời tab Tu sửa là hủy
  const tryCost = () => { let c = 0; Object.keys(G.tryR || {}).forEach((k) => { const o = RN[k][1].find((x) => x[0] === G.tryR[k]); if (o) c += rnCost(k, o); }); if (G.tryY) c += mk(yardCat(G.tryY.sp)[G.tryY.k][1] * 5); (G.tryD || []).forEach((t) => { c += (t.sp === "in" ? DECOR_IN : D.decor).find((x) => x.id === t.id).cost; }); return c; };
  const tryAny = () => !!(Object.keys(G.tryR || {}).length || G.tryY || (G.tryD || []).length);
  const tryClear = () => { G.tryR = {}; G.tryY = null; G.tryD = []; };
  const rnCol = (k) => (RN[k][1].find((o) => o[0] === rnId(k)) || RN[k][1][0])[2];
  // Cây cối, đồ trang trí mua thêm: vẽ quanh gốc (0,0) là chân đồ vật
  const YD = {
    sakura: ["Cây anh đào", 28000, `<rect x="-3" y="-26" width="6" height="26" fill="#7a5a3a"/><circle cx="0" cy="-40" r="20" fill="#f4b6c8"/><circle cx="-14" cy="-30" r="12" fill="#f8c9d6"/><circle cx="14" cy="-31" r="12" fill="#f8c9d6"/><circle cx="-4" cy="-46" r="9" fill="#fbd9e2"/>`],
    pine: ["Cây tùng", 24000, `<rect x="-3" y="-12" width="6" height="12" fill="#6a4a2a"/><path d="M-20 -10 L0 -36 L20 -10Z" fill="#2f6f4a"/><path d="M-16 -28 L0 -52 L16 -28Z" fill="#3a8058"/><path d="M-11 -44 L0 -66 L11 -44Z" fill="#46946a"/>`],
    willow: ["Cây liễu", 30000, `<rect x="-3" y="-34" width="6" height="34" fill="#6e5236"/><ellipse cx="0" cy="-42" rx="22" ry="12" fill="#7cb85a"/>` + [-18, -12, -6, 0, 6, 12, 18].map((i) => `<path d="M${i} -42 q${i > 0 ? 3 : -3} 14 0 28" stroke="#6aa84a" stroke-width="2.2" fill="none"/>`).join("")],
    maple: ["Cây phong đỏ", 26000, `<rect x="-3" y="-24" width="6" height="24" fill="#6e4a2c"/><circle cx="0" cy="-38" r="19" fill="#c4402a"/><circle cx="-13" cy="-28" r="11" fill="#e07a2a"/><circle cx="13" cy="-29" r="11" fill="#a8321e"/>`],
    bamboo: ["Bụi trúc", 18000, [[-10, 54], [-4, 66], [3, 58], [10, 50]].map(([x, h]) => `<rect x="${x}" y="${-h}" width="3" height="${h}" fill="#7fbf5a" stroke="#5b8a35" stroke-width=".6"/><rect x="${x - .5}" y="${-h * .6}" width="4" height="1.6" fill="#5b8a35"/><ellipse cx="${x + 8}" cy="${-h + 4}" rx="8" ry="2.6" fill="#4f9a45" transform="rotate(-25 ${x + 8} ${-h + 4})"/><ellipse cx="${x - 6}" cy="${-h + 10}" rx="8" ry="2.6" fill="#5fae52" transform="rotate(25 ${x - 6} ${-h + 10})"/>`).join("")],
    bonsai: ["Chậu bonsai", 12000, `<path d="M-14 0 h28 l-4 -10 h-20z" fill="#a8603a"/><rect x="-2" y="-24" width="4" height="14" fill="#6e4a2c"/><circle cx="0" cy="-30" r="12" fill="#4f9a45"/><circle cx="-10" cy="-22" r="8" fill="#5fae52"/><circle cx="10" cy="-22" r="8" fill="#5fae52"/>`],
    stonelamp: ["Đèn đá", 15000, `<rect x="-10" y="-6" width="20" height="6" fill="#aaa497"/><rect x="-4" y="-22" width="8" height="16" fill="#bdb7a8"/><rect x="-12" y="-34" width="24" height="12" fill="#c9c3b3"/><rect x="-6" y="-31" width="12" height="6" fill="#ffd54a"/><path d="M-16 -34 L0 -46 L16 -34Z" fill="#8f897a"/>`],
    pond: ["Ao cá koi", 45000, `<ellipse cx="0" cy="-6" rx="34" ry="12" fill="#9a8a6a"/><ellipse cx="0" cy="-7" rx="30" ry="9" fill="#5fb0d4"/><ellipse cx="-8" cy="-7" rx="6" ry="2.4" fill="#f0861e"/><ellipse cx="10" cy="-5" rx="5" ry="2" fill="#fff"/><circle cx="18" cy="-9" r="4" fill="#4f9a45"/><circle cx="18" cy="-9" r="1.5" fill="#f7a8c0"/>`],
    bench: ["Ghế đá", 10000, `<rect x="-24" y="-18" width="48" height="5" rx="2" fill="#9b6a3d"/><rect x="-24" y="-26" width="48" height="4" rx="2" fill="#9b6a3d"/><rect x="-22" y="-13" width="4" height="13" fill="#6e4a2c"/><rect x="18" y="-13" width="4" height="13" fill="#6e4a2c"/><rect x="-22" y="-26" width="3" height="10" fill="#6e4a2c"/><rect x="19" y="-26" width="3" height="10" fill="#6e4a2c"/>`],
    flowerbed: ["Luống hoa", 14000, `<rect x="-28" y="-10" width="56" height="10" rx="2" fill="#a8603a"/><rect x="-28" y="-12" width="56" height="3" fill="#4f9a45"/>` + [-22, -11, 0, 11, 22].map((x, i) => `<path d="M${x} -10 v-8" stroke="#4f9a45" stroke-width="2"/><circle cx="${x}" cy="-20" r="5" fill="${["#e8607a", "#f2b705", "#fff", "#c07ae0", "#f0861e"][i]}"/>`).join("")],
    fence: ["Hàng rào gỗ", 8000, `<rect x="-30" y="-15" width="60" height="3" fill="#9b6a3d"/><rect x="-30" y="-7" width="60" height="3" fill="#9b6a3d"/>` + [-28, -14, 0, 14, 26].map((x) => `<rect x="${x}" y="-20" width="5" height="20" fill="#b98a52" stroke="#7a5a30" stroke-width=".6"/>`).join("")],
    jar: ["Chum sành", 9000, `<ellipse cx="0" cy="-16" rx="14" ry="16" fill="#9a5a3a"/><rect x="-8" y="-34" width="16" height="6" rx="2" fill="#7a4224"/><path d="M-10 -20 q10 6 20 0" stroke="#e8b83c" stroke-width="2" fill="none"/>`],
    cat: ["Mèo thần tài", 20000, `<ellipse cx="0" cy="-12" rx="11" ry="12" fill="#fff" stroke="#ddd"/><circle cx="0" cy="-28" r="9" fill="#fff" stroke="#ddd"/><path d="M-8 -34 l2 -8 l6 4 l6 -4 l2 8z" fill="#fff" stroke="#ddd"/><circle cx="-3" cy="-28" r="1.2" fill="#222"/><circle cx="3" cy="-28" r="1.2" fill="#222"/><rect x="-6" y="-21" width="12" height="4" fill="#d4a53a"/><rect x="8" y="-30" width="4" height="12" rx="2" fill="#fff" stroke="#ddd"/>`],
    paifang: ["Cổng chào nhỏ", 35000, `<rect x="-26" y="-40" width="5" height="40" fill="#a8322b"/><rect x="21" y="-40" width="5" height="40" fill="#a8322b"/><path d="M-32 -38 L0 -52 L32 -38 L28 -33 H-28Z" fill="#2f6f4a" stroke="#d4a53a"/><rect x="-24" y="-32" width="48" height="8" fill="#7a1f1a"/><text y="-26" font-size="8" font-weight="700" text-anchor="middle" fill="#f4cf6a" style="font-family:var(--hanzi)">福</text>`],
    rock: ["Hòn non bộ", 32000, `<path d="M-26 0 Q-24 -22 -8 -26 Q0 -40 10 -26 Q26 -22 28 0Z" fill="#8f9a96" stroke="#6f7a76"/><circle cx="2" cy="-32" r="6" fill="#4f9a45"/>`],
    lotus: ["Chậu sen", 16000, `<path d="M-18 0 h36 l-4 -14 h-28z" fill="#6a8aa0"/><ellipse cx="0" cy="-14" rx="16" ry="4" fill="#5fb0d4"/><ellipse cx="-6" cy="-17" rx="8" ry="3" fill="#4f9a45"/><path d="M6 -16 q2 -12 0 -22" stroke="#4f9a45" stroke-width="2" fill="none"/><path d="M0 -38 q6 -10 12 0 q-6 6 -12 0z" fill="#f7a8c0"/>`],
    wishtree: ["Cây cầu nguyện", 34000, `<rect x="-4" y="-30" width="8" height="30" fill="#6e4a2c"/><circle cx="0" cy="-48" r="22" fill="#4f9a45"/><circle cx="-14" cy="-36" r="13" fill="#5fae52"/><circle cx="14" cy="-37" r="13" fill="#5fae52"/>` + [-16, -8, 0, 8, 16].map((x, i) => `<path d="M${x} -40 v${12 + (i % 3) * 5}" stroke="#c4301c" stroke-width="2.2"/>`).join("")],
    well: ["Giếng đá", 22000, `<ellipse cx="0" cy="-12" rx="18" ry="7" fill="#aaa497"/><path d="M-18 -12 V0 H18 V-12" fill="#bdb7a8" stroke="#8d8676"/><ellipse cx="0" cy="-12" rx="13" ry="4" fill="#2a4a5a"/><rect x="-18" y="-34" width="3" height="22" fill="#6e4a2c"/><rect x="15" y="-34" width="3" height="22" fill="#6e4a2c"/><path d="M-22 -34 L0 -46 L22 -34Z" fill="#a8322b"/>`],
    incense: ["Đỉnh hương", 26000, `<rect x="-14" y="-4" width="28" height="4" fill="#8a7a3a"/><path d="M-12 -4 Q-16 -22 -8 -24 H8 Q16 -22 12 -4Z" fill="#b8962a" stroke="#7a621a"/><rect x="-16" y="-30" width="4" height="8" fill="#b8962a"/><rect x="12" y="-30" width="4" height="8" fill="#b8962a"/><path d="M-3 -24 v-12 M3 -24 v-14" stroke="#c4301c" stroke-width="1.6"/>`],
    cart: ["Xe hàng gỗ", 24000, `<rect x="-26" y="-22" width="52" height="14" rx="2" fill="#9b6a3d" stroke="#5b3a1e"/><circle cx="-14" cy="-6" r="8" fill="#6e4a2c" stroke="#3a2210" stroke-width="2"/><circle cx="14" cy="-6" r="8" fill="#6e4a2c" stroke="#3a2210" stroke-width="2"/><rect x="-24" y="-34" width="16" height="12" fill="#c4603a"/><rect x="-4" y="-30" width="14" height="8" fill="#e8b83c"/><path d="M26 -16 h14" stroke="#5b3a1e" stroke-width="3"/>`],
    flagpole: ["Cột cờ đỏ", 14000, `<rect x="-1.5" y="-70" width="3" height="70" fill="#6e4a2c"/><path d="M1.5 -68 h28 l-6 8 l6 8 h-28z" fill="#c4301c" stroke="#8f1f12"/><text x="14" y="-58" font-size="9" font-weight="700" text-anchor="middle" fill="#f4cf6a" style="font-family:var(--hanzi)">茶</text>`],
    buddha: ["Tượng Phật nhỏ", 30000, `<rect x="-14" y="-6" width="28" height="6" fill="#aaa497"/><ellipse cx="0" cy="-16" rx="12" ry="10" fill="#c9c3b3" stroke="#8d8676"/><circle cx="0" cy="-32" r="8" fill="#d7d0bf" stroke="#8d8676"/><circle cx="0" cy="-42" r="3" fill="#d7d0bf" stroke="#8d8676"/><path d="M-4 -32 q4 3 8 0" stroke="#8d8676" fill="none"/>`],
    umbrella: ["Dù che nắng", 16000, `<rect x="-1.5" y="-44" width="3" height="44" fill="#6e4a2c"/><path d="M-30 -40 Q0 -64 30 -40Z" fill="#b23a2e"/><path d="M-10 -44 L-14 -41 M0 -50 V-41 M10 -44 L14 -41" stroke="#fff6dc" stroke-width="3"/><rect x="-14" y="-12" width="28" height="4" fill="#9b6a3d"/><rect x="-12" y="-8" width="3" height="8" fill="#6e4a2c"/><rect x="9" y="-8" width="3" height="8" fill="#6e4a2c"/>`]
  };
  const YI = {
    screen: ["Bình phong", 30000, `<rect x="-36" y="-70" width="24" height="70" fill="#f7efd8" stroke="#6e4a2c" stroke-width="3"/><rect x="-12" y="-70" width="24" height="70" fill="#f1e4bf" stroke="#6e4a2c" stroke-width="3"/><rect x="12" y="-70" width="24" height="70" fill="#f7efd8" stroke="#6e4a2c" stroke-width="3"/><path d="M-30 -20 q6 -22 12 -6 M-6 -18 q8 -26 12 -8 M18 -20 q6 -22 12 -6" stroke="#3a4a55" stroke-width="2.4" fill="none"/><circle cx="26" cy="-52" r="4" fill="#c33"/>`],
    fishtank: ["Bể cá", 36000, `<rect x="-28" y="-30" width="56" height="30" rx="3" fill="#bfe3f2" fill-opacity=".7" stroke="#6e4a2c" stroke-width="3"/><rect x="-28" y="-14" width="56" height="14" fill="#5fb0d4" fill-opacity=".6"/><ellipse cx="-8" cy="-12" rx="6" ry="3" fill="#f0861e"/><ellipse cx="10" cy="-8" rx="5" ry="2.4" fill="#f4d03f"/><path d="M-22 0 q2 -12 4 0 M20 0 q2 -10 4 0" stroke="#4f9a45" stroke-width="2" fill="none"/><rect x="-30" y="0" width="60" height="6" fill="#6e4a2c"/>`],
    luckycat: ["Mèo thần tài", 22000, `<rect x="-16" y="-14" width="32" height="14" fill="#9b6a3d" stroke="#5b3a1e"/><g transform="translate(0 -14)">` + `<ellipse cx="0" cy="-12" rx="11" ry="12" fill="#fff" stroke="#ddd"/><circle cx="0" cy="-28" r="9" fill="#fff" stroke="#ddd"/><path d="M-8 -34 l2 -8 l6 4 l6 -4 l2 8z" fill="#fff" stroke="#ddd"/><circle cx="-3" cy="-28" r="1.2" fill="#222"/><circle cx="3" cy="-28" r="1.2" fill="#222"/><rect x="-6" y="-21" width="12" height="4" fill="#d4a53a"/><rect x="8" y="-30" width="4" height="12" rx="2" fill="#fff" stroke="#ddd"/></g>`],
    vase: ["Bình gốm lớn", 18000, `<path d="M-10 0 Q-18 -20 -6 -36 H6 Q18 -20 10 0Z" fill="#3a6fb0"/><path d="M-12 -14 H12" stroke="#fff" stroke-width="2"/><path d="M0 -36 q-8 -16 -16 -22 M0 -36 q4 -18 4 -28 M0 -36 q10 -12 18 -20" stroke="#6e4a2c" stroke-width="2" fill="none"/><g fill="#f7a8c0"><circle cx="-16" cy="-58" r="4"/><circle cx="4" cy="-66" r="4"/><circle cx="18" cy="-58" r="4"/></g>`],
    bonsai: ["Chậu bonsai", 12000, null],
    drum: ["Trống gỗ", 20000, `<ellipse cx="0" cy="-30" rx="18" ry="6" fill="#e8c88a"/><path d="M-18 -30 V-8 Q0 0 18 -8 V-30" fill="#a8322b"/><ellipse cx="0" cy="-8" rx="18" ry="6" fill="#8f2820"/><circle cx="-12" cy="-22" r="2" fill="#d4a53a"/><circle cx="0" cy="-20" r="2" fill="#d4a53a"/><circle cx="12" cy="-22" r="2" fill="#d4a53a"/>`],
    lamp: ["Đèn đứng", 14000, `<rect x="-1.5" y="-62" width="3" height="62" fill="#6e4a2c"/><ellipse cx="0" cy="-70" rx="12" ry="14" fill="#c4301c"/><rect x="-5" y="-84" width="10" height="4" fill="#d4a53a"/><rect x="-9" y="-58" width="18" height="4" fill="#d4a53a"/><ellipse cx="0" cy="-2" rx="10" ry="3" fill="#6e4a2c"/>`],
    bookshelf: ["Kệ sách", 32000, `<rect x="-26" y="-62" width="52" height="62" fill="#9b6a3d" stroke="#5b3a1e" stroke-width="2.5"/>` + [0, 1, 2].map((r) => `<rect x="-23" y="${-58 + r * 19}" width="46" height="16" fill="#f1e4bf"/>` + [-20, -12, -4, 4, 12].map((x, i) => `<rect x="${x}" y="${-56 + r * 19}" width="6" height="13" fill="${["#a8322b", "#2f6f98", "#d4a53a", "#4f9a45", "#7a4a9a"][(i + r) % 5]}"/>`).join("")).join("")],
    teaset: ["Khay trà", 18000, `<rect x="-22" y="-14" width="44" height="14" rx="3" fill="#7a4a2a" stroke="#4a2a1a"/><rect x="-20" y="-22" width="44" height="3" fill="#9b6a3d"/><ellipse cx="-8" cy="-22" rx="7" ry="3" fill="#f2efe6"/><rect x="-14" y="-32" width="12" height="10" rx="3" fill="#f2efe6" stroke="#bbb"/><circle cx="10" cy="-24" r="3.5" fill="#f2efe6" stroke="#bbb"/><circle cx="18" cy="-24" r="3.5" fill="#f2efe6" stroke="#bbb"/>`],
    bigplant: ["Cây lộc vừng", 24000, `<path d="M-16 0 h32 l-4 -20 h-24z" fill="#a8603a"/><rect x="-2" y="-52" width="4" height="34" fill="#6e4a2c"/><ellipse cx="0" cy="-60" rx="22" ry="16" fill="#4f9a45"/><ellipse cx="-14" cy="-46" rx="12" ry="9" fill="#5fae52"/><ellipse cx="14" cy="-46" rx="12" ry="9" fill="#5fae52"/>`],
    clock: ["Đồng hồ quả lắc", 34000, `<rect x="-14" y="-72" width="28" height="72" rx="3" fill="#7a4a2a" stroke="#4a2a1a" stroke-width="2.5"/><circle cx="0" cy="-58" r="9" fill="#fff6dc" stroke="#d4a53a" stroke-width="2"/><path d="M0 -58 V-64 M0 -58 L5 -56" stroke="#222" stroke-width="1.6"/><rect x="-9" y="-44" width="18" height="30" fill="#5b3a1e"/><line x1="0" y1="-44" x2="0" y2="-24" stroke="#d4a53a" stroke-width="1.5"/><circle cx="0" cy="-22" r="4" fill="#d4a53a"/>`],
    horse: ["Tượng ngựa gốm", 38000, `<rect x="-18" y="-6" width="36" height="6" fill="#6e4a2c"/><path d="M-14 -6 V-22 Q-14 -30 -4 -30 H8 L14 -42 L20 -38 L14 -26 V-6 H8 V-18 H-6 V-6Z" fill="#c9a36a" stroke="#8a6a3a"/><circle cx="16" cy="-38" r="1.2" fill="#222"/>`],
    zither: ["Đàn tranh", 28000, `<rect x="-34" y="-14" width="68" height="10" rx="4" fill="#7a4a2a"/><path d="M-30 -11 H30 M-30 -9 H30 M-30 -7 H30" stroke="#e8c88a" stroke-width=".8"/><rect x="-28" y="-4" width="4" height="8" fill="#5b3a1e"/><rect x="24" y="-4" width="4" height="8" fill="#5b3a1e"/>`]
  };
  YI.bonsai[2] = YD.bonsai[2];
  const yardOf = (id) => ((Q().yard || []).find((y) => y.id === id) || null);
  const yardCat = (sp) => (sp === "out" ? YD : YI);
  function yardSvg(sp) {
    return (Q().yard || []).filter((y) => y.sp === sp && yardCat(sp)[y.k]).map((y) => mvw(y.id, `<g transform="translate(${y.bx} ${y.by})">${yardCat(sp)[y.k][2]}</g>`)).join("") + (G.tryY && G.tryY.sp === sp ? `<g transform="translate(${sp === "out" ? 330 : 360} ${sp === "out" ? 205 : 222})" opacity=".9"><ellipse cx="0" cy="2" rx="34" ry="7" fill="none" stroke="#ff8a00" stroke-width="2.5" stroke-dasharray="5 4"/>${yardCat(sp)[G.tryY.k][2]}</g>` : "");
  }
  function yardBuy(sp, k) {
    const cat = yardCat(sp)[k]; if (!cat) return; const q = Q(); q.yard = q.yard || [];
    if (q.yard.length >= 40) { Snd.play("sad"); return; }
    buy(mk(cat[1] * 5), () => { q.yardN = (q.yardN || 0) + 1; const n = q.yardN; q.yard.push({ id: (sp === "out" ? "yd" : "yi") + n, sp, k, bx: sp === "out" ? 80 + (n * 97) % 540 : 60 + (n * 89) % 600, by: sp === "out" ? 180 + (n * 13) % 40 : 218 }); });
  }  function renoTab() {
    const g = gold(), q0 = Q(), py0 = pyOn(), any = tryAny(), tc = tryCost();
    const sw = (on, tr, act, v, art, name, sub, dis) => `<button class="qn-swb ${on ? "on" : ""} ${tr ? "try" : ""}" data-q="${act}" data-v="${v}" ${dis ? "disabled" : ""}>${art}<span>${name}</span><small>${tr ? "Đang thử" : sub}</small></button>`;
    const bar = any ? `<div class="qn-trybar"><div><b>Đang dùng thử trên cảnh</b><small>Chưa trừ tiền. Tổng ${fm(tc)}</small></div><button class="qn-chip on" data-q="trybuy" ${!TEST && tc > g ? "disabled" : ""}>${!TEST && tc > g ? "Chưa đủ tiền" : "Mua " + fm(tc)}</button><button class="qn-chip" data-q="trycancel">Bỏ thử</button></div>` : "";
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Tu sửa và nội thất</h3><p class="qn-note qn-nx">Bấm một kiểu để <b>dùng thử</b> ngay trên cảnh phía trên (chưa tốn tiền), ưng ý thì bấm Mua ở thanh vàng. Rời trang này là hủy thử. Muốn dời đồ nội thất thì dùng nút Sắp xếp.</p>${bar}`
      + `<div class="qn-card"><h4>Tên biển hiệu</h4><div class="qn-rw"><input class="qn-rin qn-sin" maxlength="12" value="${esc(q0.signName || D.sign || "取经小馆")}" placeholder="Tên quán (tối đa 12 ký tự)"><button class="qn-chip on" data-q="signsave">Đổi tên</button></div><small class="qn-rh">Miễn phí, hiện ngay trên biển ngoài trời. Gõ chữ Hán, pinyin hay tiếng Việt đều được.</small></div>` + Object.keys(RN).map((k) => `<div class="qn-card"><h4>${RN[k][0]}</h4><div class="qn-sw">${RN[k][1].map((o) => { const on = rnOwn(k) === o[0], tr = !on && G.tryR && G.tryR[k] === o[0], c = rnCost(k, o); return sw(on, tr, "reno", k + "|" + o[0], k === "style" ? `<svg class="qn-thumb" viewBox="100 0 520 180">${facade(o[0])}</svg>` : k === "sshape" ? `<svg class="qn-thumb sm" viewBox="0 -14 160 70">${signSvg(80, 8, 120, 32, 18, o[0])}</svg>` : `<i style="background:${o[2].length > 1 ? `linear-gradient(180deg,${o[2][0]},${o[2][1]})` : o[2][0]}"></i>`, o[1], on ? "Đang dùng" : c ? fm(c) : (o[3] ? "Đã mua" : "Miễn phí"), false); }).join("")}</div></div>`).join("")
      + `<div class="qn-card"><h4>Trang trí ngoài trời · mỗi món +3% tiền thưởng</h4><div class="qn-sw">${D.decor.map((d) => { const own = q0.decor[d.id], lk = d.lvl > lv(), tr = (G.tryD || []).some((t) => t.id === d.id); return sw(own, tr, "trydecor", "out|" + d.id, `<span class="qn-ico">${itemArt(d.id)}</span>`, esc(d.name), own ? "Đã có" : lk ? "Cấp " + d.lvl : fm(d.cost), own || lk); }).join("")}</div></div>`
      + `<div class="qn-card"><h4>Trang trí trong quán · mỗi món +3% tiền thưởng</h4><div class="qn-sw">${DECOR_IN.map((d) => { const own = q0.decorIn[d.id], lk = d.lvl > lv(), tr = (G.tryD || []).some((t) => t.id === d.id); return sw(own, tr, "trydecor", "in|" + d.id, `<span class="qn-ico">${itemArt(d.id)}</span>`, esc(d.name), own ? "Đã có" : lk ? "Cấp " + d.lvl : fm(d.cost), own || lk); }).join("")}</div></div>`
      + `<div class="qn-card"><h4>Phòng VIP</h4><p class="qn-note qn-nx">Xây phòng, thuê phục vụ riêng và trang trí phòng VIP ở mục riêng.</p><button class="qn-chip on" data-q="go" data-v="vip">Mở Phòng VIP</button></div></div>` + [["out", "Sân vườn và cây cối · +2% thưởng, +0,6 khách mỗi món"], ["in", "Đồ nội thất trong quán · +2% thưởng, +0,6 khách mỗi món"]].map(([sp, ti]) => `<div class="qn-card"><h4>${ti}</h4><div class="qn-sw">${Object.keys(yardCat(sp)).map((k) => { const c = mk(yardCat(sp)[k][1] * 5), tr = G.tryY && G.tryY.sp === sp && G.tryY.k === k; return sw(false, tr, "tryyard", sp + "|" + k, `<svg class="qn-thumb sm" viewBox="-40 -80 80 90">${yardCat(sp)[k][2]}</svg>`, yardCat(sp)[k][0], fm(c), false); }).join("")}</div></div>`).join("");
  }  function buyTab() {
    if (dayObj().ph === "open" && !TEST) return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><p class="qn-note">Đang mở cửa nên không nhập hàng được. Nguyên liệu còn cất trong kho sau thì bạn tự lấy ra (mục Sắp xếp) để nấu tiếp. Hết ngày (sau báo cáo) bạn mới nhập hàng cho ngày mai.</p>`;
    const d = dayObj(), night = d.ph === "night", q = Q();
    if (d.ph === "report") return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><p class="qn-note">Hãy xem báo cáo ngày trước khi nhập hàng.</p>`;
    let h = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Nhập nguyên liệu ${night ? "(cho ngày mai)" : ""}</h3>${wxHint(weatherOf(night ? d.n + 1 : d.n)) ? `<div class="qn-ban ${weatherOf(night ? d.n + 1 : d.n).id}"><b>${night ? "Ngày mai" : "Hôm nay"}: ${weatherOf(night ? d.n + 1 : d.n).name}</b><span>${esc(wxHint(weatherOf(night ? d.n + 1 : d.n)))}</span></div>` : ""}<div class="qn-ban plain"><b>Mua bao nhiêu tùy bạn, không bị giới hạn</b><span>Kệ ${capDry()} chỗ, tủ lạnh ${capCold()} chỗ, tủ gỗ ${cabN()} cái (mỗi tủ 2 loại). Mua nhiều quá chỗ thì phần dư nằm trong kho sau, vào màn Kho để sắp xếp. Nhớ xem hạn dùng của từng loại: bán không hết là hỏng, mất tiền.</span></div><div class="qn-chips2">${D.ingCats.map(([k, t]) => `<button data-q="icat" data-v="${k}" class="${G.icat === k ? "on" : ""}">${t}</button>`).join("")}</div><div class="qn-irs">${ingRows()}</div>`;
    h += `<div class="qn-sumb"><b>Đã nhập hôm nay: ${money(night ? q.pendCost : d.cost)}</b><span>Có ${TEST ? "∞" : fm(gold())} trong két · giá ghi trên từng gói, bấm + để mua, − để hoàn lại</span></div>`;
    h += `<div class="qn-foot"><button class="ghost" data-q="rebuy">Nhập như hôm qua</button><button class="ghost" data-q="go" data-v="stock">Sắp xếp kho</button>${night ? `<button class="main" data-q="go" data-v="hub">Xong</button>` : `<button class="main" data-q="open">Mở cửa ngày ${d.n}</button>`}</div>`;
    return h;
  }
  // Nguyên liệu đang nằm ở đâu: chỉ báo những chỗ phải mở/lấy ra mới dùng được
function locOf(id) { const K = kitchenGeo(); if (K.stored.some((g) => g.id === id)) return "Trong kho"; if (K.cabOf[id] !== undefined) return "Tủ gỗ"; if (K.onFloor.has(id)) return "Dưới sàn"; return ""; }
// Lấy một thứ trong kho ra kệ/tủ lạnh; chỗ đầy thì đẩy thứ ít cần nhất của đơn đang làm vào kho
function pullOut(id) {
  const q = Q(), K = kitchenGeo(), z = COLDING.includes(id), zone = z ? K.cold : K.dry, cap = z ? capCold() : capDry(); q.pl = q.pl || {};
  const need = new Set(); (G.jobs || []).forEach((j) => j.steps.forEach((s) => { if (s.k === "ing") need.add(s.id); }));
  let out = null;
  if (zone.length >= cap) { out = zone.filter((g) => !need.has(g.id)).sort((a, b) => (q.usedY[a.id] || 0) - (q.usedY[b.id] || 0))[0] || null; if (out) q.pl[out.id] = "store"; }
  q.pl[id] = "shelf"; Core.save();
  G.msg = `Đã lấy ${ingOf(id).z} ra${out ? `, cất ${out.z} vào kho` : ""}.`;
}
function hubHtml() {
    const d = dayObj(), w = weatherOf(d.n), nw = weatherOf(d.n + 1), est = guestCount(d.n), prep = d.ph === "prep", night = d.ph === "night", q = Q();
    const last = q.rep[q.rep.length - 1], wage = wagePerDay();
    let h = (q.bkMsg ? `<div class="qn-offl bad"><div><b>Phá sản</b><small>${esc(q.bkMsg)}</small></div><button class="qn-chip on" data-q="bkok">Đã hiểu</button></div>` : "") + (q.offl ? `<div class="qn-offl"><div><b>Quản lý phụ đã giữ quán</b><small>Trong ${q.offl.hrs} giờ bạn vắng mặt, quán thu thêm ${fm(q.offl.gain)}.</small></div><button class="qn-chip on" data-q="offok">Nhận</button></div>` : "") + `<div class="qn-lk"><button class="qn-guide" data-q="mus">Nhạc nền: ${q.mus === 0 ? "tắt" : "bật"}</button><button class="qn-guide" data-q="snd">Âm thanh: ${q.snd === 0 ? "tắt" : "bật"}</button><button class="qn-guide" data-q="go" data-v="guide">Cách chơi từ A đến Z ›</button></div><div class="qn-card qn-set"><div class="qn-rw"><input class="qn-rin qn-nin" maxlength="24" value="${esc(qName())}" placeholder="Tên quán"><button class="qn-chip on" data-q="namesave">Đổi tên quán</button></div><small class="qn-rh">Cấp HSK cho câu hỏi của khách (đổi lại bất cứ lúc nào):</small><div class="qn-fcb">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<button class="qn-chip ${(q.hsk || 0) === n ? "on" : ""}" data-q="hsk" data-v="${n}">${n ? "HSK " + n : "Tự động"}</button>`).join("")}</div></div><div class="qn-tiles">${TILES.map(([v, i, t]) => { if (v === "mvedit") return `<button data-q="mvedit">${ic(i)}<span>${t}</span></button>`; const tl = tileLv(v); if (lv() < tl) return `<button disabled class="qn-tlock" aria-label="${t} mở ở cấp ${tl}">${ic("lock")}<span>${t}</span><em class="qn-bdg">Cấp ${tl}</em></button>`; return `<button data-q="go" data-v="${v}">${ic(i)}<span>${t}</span>${v === "reviews" && unanswered() ? `<em class="qn-bdg">${unanswered()}</em>` : ""}</button>`; }).join("")}</div>`;
    h += incHtml() + shipHtml();
    
    const ev = evOf(d.n), ne = nextEv(d.n);
    if (ev) h += `<div class="qn-ban ev" style="border-color:${ev.col}"><b style="color:${ev.col}">${ev.zh} · ${ev.name}</b><span>${ev.txt}</span></div>`;
    else if (ne && ne.days <= 3) h += `<div class="qn-ban ev soon"><b>Sắp tới: ${ne.e.zh} · ${ne.e.name} (còn ${ne.days} ngày)</b><span>${ne.e.txt} Hãy nhập đủ nguyên liệu trước.</span></div>`;
    h += fcHtml();
    h += `<div class="qn-ban plain"><b>Dự kiến khoảng ${est} khách</b><span>${wage ? `Lương nhân viên mỗi ngày: ${fm(wage)}.` : "Bạn tự làm một mình."}${night ? ` Ngày mai: ${nw.name}.` : ""}</span></div>`;
    if (rating()) h += `<button class="qn-ban plain btn" data-q="go" data-v="reviews"><b>Đánh giá quán: ${rating().toFixed(1)} sao (${q.rev.length} nhận xét)</b><span>${unanswered() ? `Có ${unanswered()} nhận xét chưa trả lời. Bấm để xem và trả lời.` : "Đã trả lời hết nhận xét."}</span></button>`;
    if (last && !night && d.n > 1) h += `<button class="qn-ban plain btn" data-q="viewrep" data-v="${last.n}"><b>Báo cáo ngày ${last.n}: ${last.profit >= 0 ? "lãi" : "lỗ"} ${money(Math.abs(last.profit))}</b><span>Bấm để xem lại.</span></button>`;
    if (d.ph === "report") return h + `<p class="qn-note">Hãy xem báo cáo để sang đêm.</p>`;
    h += `<div class="qn-foot qn-sticky"><button class="ghost" data-q="go" data-v="buy">Nhập nguyên liệu ›</button>${night ? `<button class="main" disabled>Mở cửa lúc ${fmtT(D.nextOpenMin)} (còn ${Math.max(0, Math.ceil((D.nextOpenMin - d.t) / D.minPerSec))} giây)</button>` : `<button class="main" data-q="open">Mở cửa ngày ${d.n}</button>`}</div>`;
    return h;
  }
  function reportHtml(r, today) {
    const w = D.weather.find((x) => x.id === r.w) || D.weather[1], cost = r.cost + r.spoil + r.wage, profit = r.profit, nw = weatherOf(r.n + 1);
    const tot = Math.max(1, r.rev, cost), pc = (x) => Math.round(Math.max(0, x) / tot * 100);
    const be = profit < 0 ? Math.ceil(-profit / Math.max(1, r.rev / Math.max(1, r.served) || 30000)) : 0;
    return `${today && Q().rvSum ? `<div class="qn-ban plain"><b>前台 Lễ tân báo cáo</b><span>${Q().rvSum.map(esc).join("<br>")}</span></div>` : ""}<div class="qn-rep"><div class="qn-rh"><b>Báo cáo ngày ${r.n}</b><span>${w.name}</span></div>
      <div class="qn-r4"><div><small>Thu</small><b class="ok">+${money(r.rev)}</b></div><div><small>Chi</small><b class="bad">−${money(cost)}</b></div><div><small>${profit >= 0 ? "Lãi" : "Lỗ"}</small><b class="${profit >= 0 ? "ok" : "bad"}">${profit >= 0 ? "+" : "−"}${money(Math.abs(profit))}</b></div><div><small>Két</small><b>${money(r.book || 0)}</b></div></div>
      <div class="qn-rb"><i class="a" style="width:${pc(r.cost)}%"></i><i class="b" style="width:${pc(r.spoil)}%"></i><i class="c" style="width:${pc(r.wage)}%"></i><i class="d" style="width:${pc(profit)}%"></i></div>
      <div class="qn-lg"><span><i class="a"></i>Nguyên liệu ${money(r.cost)}</span><span><i class="b"></i>Hao hụt ${money(r.spoil)}</span><span><i class="c"></i>Lương ${money(r.wage)}</span><span><i class="d"></i>Lãi ${money(Math.max(0, profit))}</span></div>
      <div class="qn-r3"><div><small>Phục vụ</small><b>${r.served}</b></div><div><small>Khách bỏ đi</small><b>${r.left}</b></div><div><small>Hết hàng</small><b>${r.nolack}</b></div><div><small>Sao TB</small><b>${r.stars}</b></div></div>
      ${r.fin && (r.fin.roy || r.fin.br || r.fin.intr || r.fin.pay || r.fin.warn) ? `<div class="qn-rtop"><small>Thương hiệu và vay:</small> <span>${r.fin.roy ? `phí nhượng quyền +${fm(r.fin.roy)}` : ""}${r.fin.br ? ` · chi nhánh +${fm(r.fin.br)}` : ""}${r.fin.intr ? ` · lãi ${fm(r.fin.intr)}` : ""}${r.fin.pay ? ` · trả góp ${fm(r.fin.pay)}` : ""} ${esc(r.fin.warn || "")}</span></div>` : ""}
      ${r.online ? `<div class="qn-rtop"><small>Bán online:</small> <span>${r.online.ok}/${r.online.want} đơn giao được${r.online.miss ? `, ${r.online.miss} đơn hủy do hết hàng` : ""}${r.online.ok && r.online.want > r.online.cap ? `, quá tải (tối đa ${r.online.cap} đơn)` : ""} · thu ${money(r.online.rev)}</span></div>` : ""}
      ${r.waste ? `<div class="qn-rtop"><small>Món hỏng đã đổ bỏ:</small> <span><b>${r.waste.n}</b> phần (bạn bấm nhầm ${r.waste.self}, đầu bếp nấu nhầm ${r.waste.chef}) · mất khoảng ${money(r.waste.c)} nguyên liệu${r.waste.l.length ? `: ${r.waste.l.map(esc).join(", ")}` : ""}. Khoản này đã nằm trong chi phí nguyên liệu.</span></div>` : ""}
      ${r.top && r.top.length ? `<div class="qn-rtop"><small>Bán chạy:</small> ${r.top.map(([id, n]) => { const f = food(id); return f ? `<span>${A.foodSvg(f, "sm")}${esc(f.z)} ×${n}</span>` : ""; }).join("")}</div>` : ""}
      ${r.hard && r.hard.length ? `<div class="qn-hard"><small>Từ hay sai hôm nay (đã vào danh sách ôn):</small> ${r.hard.map((z) => `<span>${esc(z)}</span>`).join("")}</div>` : ""}
      ${profit < 0 ? `<div class="qn-warn"><b>Cảnh báo đang lỗ.</b> Chi (${money(cost)}) lớn hơn thu (${money(r.rev)}). Cần phục vụ thêm khoảng ${be} khách nữa mới hòa vốn. Nhập vừa đủ nguyên liệu để đỡ hao hụt.</div>` : `<div class="qn-okb">Quán có lãi. Giữ vững nhé.</div>`}
      <div class="qn-ban ${nw.id}"><b>Ngày mai: ${nw.name}</b><span>${nw.txt}${wxHint(nw) ? " " + esc(wxHint(nw)) : ""}</span></div>
      <div class="qn-foot">${today ? `<button class="main" data-q="night">Xem xong, sang đêm</button>` : `<button class="ghost" data-q="go" data-v="rep">Quay lại sổ</button>`}</div></div>`;
  }
  function repTab() {
    const q = Q(), L = q.rep.slice().reverse();
    if (G.repView && q.rep.some((x) => x.n === G.repView) && G.view === "rep") return `<button class="qn-back" data-q="viewrep" data-v="0">← Sổ báo cáo</button>` + reportHtml(q.rep.find((x) => x.n === G.repView), false);
    const last = q.rep.slice(-14), mx = Math.max(100, ...last.map((x) => Math.abs(x.profit)));
    const chart = last.length ? `<svg viewBox="0 0 ${last.length * 20 + 10} 80" class="qn-chart" role="img" aria-label="Lãi lỗ theo ngày"><line x1="0" y1="40" x2="${last.length * 20 + 10}" y2="40" stroke="var(--line)"/>${last.map((x, i) => { const h = Math.abs(x.profit) / mx * 36; return `<rect x="${i * 20 + 6}" y="${x.profit >= 0 ? 40 - h : 40}" width="12" height="${Math.max(1, h)}" rx="2" fill="${x.profit >= 0 ? "#4a8b66" : "#c4504b"}"/>`; }).join("")}</svg>` : "";
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Sổ báo cáo kinh doanh</h3>${L.length ? `<div class="qn-card">${chart}<small class="qn-note">Lãi (xanh) lỗ (đỏ) ${last.length} ngày gần nhất.</small></div>` + L.map((x) => `<button class="qn-row rl" data-q="viewrep" data-v="${x.n}"><div class="qn-rt"><b>Ngày ${x.n}</b><small>${(D.weather.find((w) => w.id === x.w) || {}).name || ""} · ${x.served} khách</small></div><span class="${x.profit >= 0 ? "qn-own" : "qn-bad"}">${x.profit >= 0 ? "+" : "−"}${money(Math.abs(x.profit))}</span></button>`).join("") : `<p class="qn-empty">Chưa có báo cáo nào. Chơi hết một ngày để có báo cáo đầu tiên.</p>`}`;
  }
  // Đổi nguyên liệu dư lấy loại khác cùng nhóm (mất 20% giá trị), dùng được cả lúc đang bán
const unitVal = (g) => g.cost / Math.max(1, g.pack || 1);
const xchGet = (from, to, n) => Math.floor(n * unitVal(ingOf(from)) * 0.8 / unitVal(ingOf(to)));
function xchDo(from, to, n) {
  const have = stockOf(from); n = Math.min(n, have); G.xmsg = "";
  if (n <= 0) return;
  const got = xchGet(from, to, n);
  if (got <= 0) { G.xmsg = "Số lượng quá ít, đổi không được phần nào."; return; }
  consume(from, n);
  const arr = Q().stock[to] = Q().stock[to] || [], dn = dayObj().n, b = arr.find((x) => x.d === dn);
  if (b) b.n += got; else arr.push({ n: got, d: dn });
  Core.save(); G.xmsg = `Đã đổi ${n} ${ingOf(from).z} lấy ${got} ${ingOf(to).z}.`;
}
function xchUi(i) {
  if (G.xch !== i.id) return `<div class="qn-chips2"><button data-q="xchopen" data-v="${i.id}">Đổi sang loại khác</button></div>${G.xmsg && G.xmsgId === i.id ? `<small class="ok">${G.xmsg}</small>` : ""}`;
  const have = stockOf(i.id), N = G.xchN || 5, n = N === "all" ? have : Math.min(N, have);
  const tos = ownedIngs().filter((g) => g.cat === i.cat && g.id !== i.id);
  return `<div class="qn-xch"><b>Đổi ${n} ${i.z} (${i.v}) lấy:</b><div class="qn-chips2">${[5, 10, "all"].map((x) => `<button data-q="xchn" data-v="${x}" class="${(G.xchN || 5) === x ? "on" : ""}">${x === "all" ? "Tất cả" : x}</button>`).join("")}</div>${tos.length ? `<div class="qn-chips2">${tos.map((g) => `<button data-q="xch" data-v="${i.id}|${g.id}|${n}">${g.z} ${g.v} → ${xchGet(i.id, g.id, n)}</button>`).join("")}</div>` : `<small>Chưa có nguyên liệu nào cùng nhóm để đổi.</small>`}<small>Đổi mất khoảng 20% giá trị. Hàng đổi tính là mới nhập hôm nay.</small><div class="qn-chips2"><button data-q="xchopen" data-v="">Đóng</button></div></div>`;
}
// Hết nguyên liệu cho món khách gọi: phục vụ đi xin khách đổi món, bạn chọn mức đền bù; khách có thể chịu đổi hoặc bỏ về
const NEGOFF = [0, 0.1, 0.2, 0.3];
const dishNames = (o) => o.items.map((it) => `${esc(food(it.id).z)} ×${it.qty}`).join(", ");
const negOdds = (off) => { const c = G.c || {}; return Math.max(0.05, Math.min(0.97, 0.3 + off * 2 + (staffN("phucvu") ? 0.05 : 0) - (c.picky ? 0.2 : 0) - (c.hungry ? 0.1 : 0) + (c.simple ? 0.1 : 0))); };
const negMiss = (o) => { const ms = []; o.items.forEach((it) => (D.rec[it.id] || []).forEach(([g, k]) => { if (g !== "bei" && stockOf(g) < k * it.qty && !ms.includes(g)) ms.push(g); })); return ms.map((g) => ingOf(g).z).join(", "); };
function negPanel() {
  const n = G.neg; if (!n || !G.o) return "";
  const head = `<div class="qn-step"><b>缺货 · Hết nguyên liệu</b></div><p>Khách gọi <b>${dishNames(G.o)}</b> nhưng đã hết ${esc(negMiss(G.o) || "nguyên liệu")}. Món còn đủ hàng để khách đổi: <b>${dishNames(n.alt)}</b>.</p>`;
  if (n.st === "wait") return `<div class="qn-neg">${head}<p>Phục vụ đang đi xin khách đổi món${n.off ? `, kèm giảm ${Math.round(n.off * 100)}%` : ""}…</p><div class="qn-prog"><i style="animation-duration:${n.dur}ms"></i></div><small>Chờ lâu khách có thể bỏ về.</small></div>`;
  return `<div class="qn-neg">${head}<p>Bạn đền bù thế nào khi xin khách đổi món?</p><div class="qn-ao">${NEGOFF.map((o, i) => { const p = negOdds(o); return `<button data-q="negpick" data-v="${i}">${o ? `Giảm ${Math.round(o * 100)}%` : "Không giảm"}<small> · ${p >= 0.75 ? "khách dễ đồng ý" : p >= 0.5 ? "có thể đồng ý" : "khó đồng ý"}</small></button>`; }).join("")}<button class="ghost" data-q="negno">Xin lỗi khách, tiễn ra về</button></div><small>Giảm giá trừ thẳng vào tiền bữa này. Khách chịu đổi cũng có thể chấm điểm thấp hơn.</small></div>`;
}
function negPick(i) {
  const n = G.neg; if (!n || n.st !== "ask" || G.busy || G.stage !== "neg") return;
  n.off = NEGOFF[i] || 0; n.st = "wait"; n.dur = staffN("phucvu") ? 3500 : 6500; const tk = G.c; Snd.play("tick"); renderPlay();
  later(() => { if (G.c !== tk || G.neg !== n || G.stage !== "neg" || G.busy) return; negResolve(); }, n.dur);
}
function negResolve() {
  const n = G.neg, d = dayObj();
  if (Math.random() < negOdds(n.off)) {
    G.o = n.alt; G.disc = n.off; G.negSwap = 1; G.neg = null; G.stage = "order"; G.show = G.o.listen ? 0 : 1; G.tries = 0; G.mood = "normal";
    G.pat = Math.max(G.pat, G.patMax * 0.5); G.msg = `<b class="ok">Khách chịu đổi món${n.off ? `, được giảm ${Math.round(n.off * 100)}%` : ""}.</b>`; Snd.play("ok");
    if (G.o.listen) later(() => Core.speak(G.o.text.z), 400);
    renderPlay(); rescene();
  } else { const old = G.o; G.neg = null; G.stage = "order"; d.nolack++; customerLeaves("Khách không chịu đổi món, bỏ về.", `Họ muốn: ${dishNames(old)}`, 3000); }
}
function negNo() {
  if (!G.neg || G.busy || G.stage !== "neg") return;
  const old = G.o; G.neg = null; G.stage = "order"; dayObj().nolack++; customerLeaves("Bạn xin lỗi vì hết hàng, khách ra về.", `Họ muốn: ${dishNames(old)}`, 2600);
}// Nhóm gập mở cho Kho và Giá bán: bấm tiêu đề để mở hoặc gập, khỏi phải kéo dài trang
const grp = (key, title, cnt, inner) => { const fq = G.fsq || {}, on = !!(G.open || {})[key] || !!((fq.stock || "").trim() || (fq.price || "").trim()); return `<section class="qn-sec qn-gp ${on ? "on" : ""}" data-g="${key}"><button class="qn-sh" data-q="gsec" data-v="${key}" aria-expanded="${on}"><b>${title}</b><span class="qn-cnt">${cnt}</span><i class="qn-chev"></i></button><div class="qn-gb">${inner}</div></section>`; };
// Cất / lấy nguyên liệu và dụng cụ bếp ngay lúc đang bán (chế độ Sắp xếp); đồ nằm trong kho thì không dùng được
const toolStored = (id) => ((Q().pl || {})["t_" + id] === "store");
function kitStoredList() { const q = Q(), pl = q.pl || {}; return { ings: D.ing.filter((g) => pl[g.id] === "store" && stockOf(g.id) > 0), tools: D.tools.filter((t) => q.tools[t.id] && toolStored(t.id)) }; }
function kitStoreBtns(sel) {
  const S = kitStoredList();
  if (/^kj_/.test(sel)) { const id = sel.slice(3); return `<button class="qn-chip" data-q="kstore" data-v="${id}">Cất kho</button>` + S.ings.map((g) => `<button class="qn-chip" data-q="kswap" data-v="${id}|${g.id}">Đổi với ${g.z}</button>`).join(""); }
  if (/^kt_/.test(sel)) { const id = sel.slice(3); return `<button class="qn-chip" data-q="ktstore" data-v="${id}">Cất kho</button>` + S.tools.map((t) => `<button class="qn-chip" data-q="ktswap" data-v="${id}|${t.id}">Đổi với ${t.z}</button>`).join(""); }
  return "";
}
function kitStoredHtml() {
  if (G.space !== "kit") return "";
  const S = kitStoredList(), a = S.ings.map((g) => `<button class="qn-chip" data-q="fetch" data-v="${g.id}">Lấy ra: ${g.z}</button>`).concat(S.tools.map((t) => `<button class="qn-chip" data-q="ktput" data-v="${t.id}">Lấy ra: ${t.z}</button>`));
  return a.length ? `<span class="qn-mvi"><b>Trong kho bếp (chưa dùng được):</b>${a.join("")}</span>` : "";
}
const kitSet = (id, m) => { const q = Q(); q.pl = q.pl || {}; if (m) q.pl[id] = m; else delete q.pl[id]; };// Thanh nút dưới cùng thay thanh menu của web khi đang trong game; bấm nút quay lại ở đầu trang thì thanh menu web hiện lại
function paintDock() {
  const dk = document.querySelector(".qn-dock"); if (!dk) return;
  const bd = G.mode === "day" && unanswered() ? `<em class="qn-bdg2">${unanswered()}</em>` : "";
  dk.innerHTML = [["reviews", "star", "Đánh giá"], ["menu", "book-open", "Giá bán"], ["stock", "backpack", "Kho"], ["staff", "user-round-plus", "Nhân viên"], ["shop", "store", "Nâng cấp"], ["guide", "lightbulb", "Hướng dẫn"]].map(([v, i, t]) => `<button data-q="go" data-v="${v}" class="${G.view === v ? "on" : ""}">${ic(i)}<small>${t}</small>${v === "reviews" ? bd : ""}</button>`).join("") + `<button data-q="mvedit" class="${G.edit ? "on" : ""}">${ic("pencil-line")}<small>Sắp xếp</small></button>`;
}
// Ô tìm nhanh trong Kho và Giá bán: lọc ngay tại chỗ, không vẽ lại trang (khỏi mất con trỏ khi gõ)
const fsBox = (key, ph) => `<div class="qn-msbar"><input class="qn-msi qn-fs" data-fs="${key}" type="search" autocomplete="off" placeholder="${ph}" value="${esc((G.fsq || {})[key] || "")}" aria-label="${ph}"></div>`;
const fsAttr = (key, text) => { const s = nz(((G.fsq || {})[key] || "").trim()); return ` data-s="${esc(nz(text))}"${s && !nz(text).includes(s) ? " hidden" : ""}`; };
function stockTab() {
    const q = Q(), d = dayObj(), rows = D.ing.filter((i) => stockOf(i.id) > 0 || ownedIngs().includes(i));
    const K = kitchenGeo(), pl = q.pl || {}, where = (id) => (pl[id] === "store" ? "kho sau (cất, chưa lấy ra)" : K.onFloor.has(id) ? (COLDING.includes(id) ? "thùng rau dưới sàn" : "bao gạo dưới sàn") : K.cabOf[id] != null ? "tủ gỗ " + (K.cabOf[id] + 1) : COLDING.includes(id) ? "tủ lạnh" : "kệ");
    const bar = `<div class="qn-ban plain"><b>Sắp xếp kho: kệ ${K.dry.length}/${capDry()} · tủ lạnh ${K.cold.length}/${capCold()} · tủ gỗ ${K.cabs.reduce((a, c) => a + c.length, 0)}/${cabN() * 2}</b><span>Chọn nơi để từng nguyên liệu. Để lên kệ hoặc tủ lạnh thì lấy nhanh, cất tủ gỗ thì phải mở tủ mới lấy được. "Cất vào kho" là để hàng chưa cần dùng vào kho sau: không chiếm chỗ trong bếp, muốn nấu thì chuyển lại chỗ khác. Chọn "Tự động" thì quán tự xếp theo mức dùng. Muốn kéo thả vị trí từng món trong bếp như cũ thì bấm nút cây bút (Sắp xếp) ở cảnh.${cabN() ? "" : " Tủ gỗ mở ở cấp 5."}</span></div>${G.plMsg ? `<div class="qn-offl bad"><div><b>Chưa xếp được</b><small>${esc(G.plMsg)}</small></div></div>` : ""}`;
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Kho nguyên liệu</h3>${bar}${fsBox("stock", "Tìm nguyên liệu: tiếng Trung, pinyin hoặc tiếng Việt")}<div data-fl="stock">` + D.ingCats.map(([ck, ct]) => { const rs = rows.filter((i) => i.cat === ck); return rs.length ? grp("st-" + ck, ct, rs.length, rs.map((i) => { const b = (q.stock[i.id] || []).slice().sort((a, c) => a.d - c.d); return `<div class="qn-row"${fsAttr("stock", i.z + " " + i.p + " " + i.v)}><div class="qn-ij">${jar(i)}</div><div class="qn-rt"><b>${i.z} <small>${i.p}</small></b><small>${i.v} · có ${stockOf(i.id)} phần</small><small>${b.length ? b.map((x) => `${x.n} (còn ${Math.max(0, i.shelf - (d.n - x.d))} ngày)`).join(", ").replace(/ \(còn 973 ngày\)|\(còn \d{3} ngày\)/g, "") : "Hết hàng"}</small>${stockOf(i.id) > 0 ? `<small>Đang để ở: <b>${where(i.id)}</b></small><div class="qn-chips2">${[["", "Tự động"], ["shelf", COLDING.includes(i.id) ? "Tủ lạnh/kệ" : "Kệ"], ["cab", "Tủ gỗ"], ["floor", COLDING.includes(i.id) ? "Thùng rau (sàn)" : "Bao gạo (sàn)"], ["store", "Cất vào kho"]].map(([m, t]) => `<button data-q="place" data-v="${i.id}|${m}" class="${(pl[i.id] || "") === m ? "on" : ""}">${t}</button>`).join("")}</div>` : ""}${stockOf(i.id) > 0 ? xchUi(i) : ""}</div></div>`; }).join("")) : ""; }).join("") + `<p class="qn-empty" data-fe="stock" hidden>Không có nguyên liệu nào khớp.</p></div>` || `<p class="qn-empty">Kho trống.</p>`;
  }
  function staffTab() {
    const l = lv(), g = TEST ? 1e9 : gold();
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Nhân viên</h3><p class="qn-note qn-nx">Lúc đầu bạn tự nấu, nhân viên chỉ phụ giúp. Thuê Đầu bếp thì món thường được nấu tự động (khách quý và tiệc lớn vẫn do bạn nấu). Lương trả vào cuối mỗi ngày.</p>${staffN("daubep") ? `<div class="qn-arp"><button class="qn-chip ${Q().selfcook ? "on" : ""}" data-q="selfcook" data-v="1">${Q().selfcook ? "Đang tự nấu (luyện từ)" : "Đầu bếp nấu thay: BẬT"}</button><span>Bấm để đổi giữa nấu tự động và tự nấu.</span></div>` : ""}` + D.staff.map((s) => { const n = staffN(s.id), lock = s.lvl > l, mx = staffMax(s.id), nx = staffNext(s.id, mx); return `<div class="qn-row"><span class="qn-ico qn-pt"><svg viewBox="-20 -90 40 94" aria-hidden="true">${personSvg(STAFF[{ phucvu: "waiter", quanly: "manager", phubep: "helper", daubep: "chef", thungan: "cashier", shipper: "shipper" }[s.id] || "helper"])}</svg></span><div class="qn-rt"><b>${s.name} <small>${s.z} ${s.p}</small></b><small>${s.txt}</small><small>Lương ${fm(s.wage)}/ngày · Đang có ${n}/${mx}${nx ? ` · người tiếp theo mở ở cấp ${nx}` : " · đã mở tối đa"}</small></div>${lock ? `<span class="qn-lock">Cấp ${s.lvl}</span>` : `<div class="qn-two">${n < mx ? `<button data-q="hire" data-v="${s.id}" ${g >= staffFee(s) ? "" : "disabled"}>${ic("coins")} ${fm(staffFee(s))}</button>` : ""}${n ? `<button class="ghost" data-q="fire" data-v="${s.id}">Cho nghỉ</button>` : ""}</div>`}</div>`; }).join("");
  }
  function shopTab() {
    const q = Q(), l = lv(), g = TEST ? 1e9 : gold();
    const row = (art, title, sub, cost, act, v, state, extra) => `<div class="qn-row">${art}<div class="qn-rt"><b>${title}</b><small>${sub}</small></div>${state === "own" ? `<span class="qn-own">Đã có</span>` : state === "lock" ? `<span class="qn-lock">${extra || "Cấp " + v.split("|")[1]}</span>` : `<button data-q="${act}" data-v="${v.split("|")[0]}" ${g >= cost ? "" : "disabled"}>${ic("coins")} ${fm(cost)}</button>`}</div>`;
    const sec = (key, title, rows, canBuy, owned, total) => { const on = !!G.open[key]; return `<section class="qn-sec ${on ? "on" : ""}"><button class="qn-sh" data-q="sec" data-v="${key}" aria-expanded="${on}"><b>${title}</b><span class="qn-cnt">${owned}/${total}</span>${canBuy ? `<em>${canBuy} mua được</em>` : ""}<i class="qn-chev"></i></button>${on ? `<div class="qn-sb">${rows}</div>` : ""}</section>`; };
    let s = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><p class="qn-note qn-nx">Bấm vào từng nhóm để mở. Tiền của quán tách riêng với web.</p><h3>Món mới</h3>`;
    D.cats.forEach(([key, title]) => {
      const fs = D.foods.filter((f) => f.cat === key).sort((a, b) => a.lvl - b.lvl), own = fs.filter((f) => q.foods[f.id]).length;
      const can = fs.filter((f) => !q.foods[f.id] && f.lvl <= l && g >= f.cost && toolOk(f.id)).length;
      s += sec("f-" + key, title, fs.map((f) => { const c = D.cook[f.id], t = c && toolOf(c[0]); const noTool = !toolOk(f.id); return row(A.foodSvg(f, "sm"), `${esc(f.z)} <small>${esc(f.p)}</small>`, `${esc(f.v)} · bán ${fm(f.price)}${t ? ` · cần ${t.z}` : ""}`, f.cost, "buyfood", f.id + "|" + f.lvl, q.foods[f.id] ? "own" : f.lvl > l ? "lock" : noTool ? "lock" : "buy", noTool && f.lvl <= l ? "Thiếu " + t.z : ""); }).join(""), can, own, fs.length);
    });
    s += `<h3>Bếp</h3>`;
    const ts = D.tools.filter((t) => !t.free);
    s += sec("tools", "Dụng cụ bếp", ts.map((t) => row(`<span class="qn-ico">${itemArt(t.id)}</span>`, `${t.z} <small>${t.p}</small>`, t.v, t.cost, "buytool", t.id + "|" + t.lvl, q.tools[t.id] ? "own" : t.lvl > l ? "lock" : "buy")).join(""), ts.filter((t) => !q.tools[t.id] && t.lvl <= l && g >= t.cost).length, ts.filter((t) => q.tools[t.id]).length, ts.length);
    s += `<h3>Quán</h3>`;
    const tb = tables(), ln = lantern();
    let rows = "", can = 0;
    if (tb < 5) { rows += row(`<span class="qn-ico">${itemArt("table")}</span>`, `Bàn thứ ${tb + 1}`, "Thêm 2 bàn trong quán, 1 bàn ngoài sân, thu nhập mỗi khách thêm 8%", D.tableCost[tb], "buytable", "t|" + D.tableLvl[tb], D.tableLvl[tb] > l ? "lock" : "buy"); if (D.tableLvl[tb] <= l && g >= D.tableCost[tb]) can++; }
    { const a = awn(); if (a < 2) { const A2 = AWN[a]; rows += row(`<span class="qn-ico">${itemArt("awning")}</span>`, A2.n, A2.v, A2.cost, "buyawning", "a|" + A2.lvl, A2.lvl > l ? "lock" : "buy"); if (A2.lvl <= l && g >= A2.cost) can++; } }
    if (ln < 3) { rows += row(`<span class="qn-ico">${itemArt("lantern")}</span>`, `Đèn lồng thứ ${ln + 1}`, "Thêm 5% tiền thưởng", D.lanternCost[ln], "buylantern", "l|" + D.lanternLvl[ln], D.lanternLvl[ln] > l ? "lock" : "buy"); if (D.lanternLvl[ln] <= l && g >= D.lanternCost[ln]) can++; }
    s += sec("table", "Bàn ghế và đèn lồng", rows || `<p class="qn-empty">Đã nâng cấp tối đa.</p>`, can, tb + ln - 1, 7);
    return s;
  }
  function menuTab() {
    const q = Q();
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Thực đơn, công thức và giá bán</h3><p class="qn-note qn-nx">Tự nhập giá từng món, đơn vị k = nghìn đồng (nhập 25 là 25.000đ, nhập 12,5 là 12.500đ), không giới hạn. Mỗi món có phân tích mắc hay rẻ và khách phản ứng ra sao. Giá cao thì mỗi khách trả nhiều hơn, nhưng khách đến ít đi và mau hết kiên nhẫn; giá thấp thì ngược lại. Hiện giá trung bình ${Math.round(priceRatio() * 100)}% giá gốc, lượng khách dự kiến ${Math.round(demand() * 100)}%.</p>${fsBox("price", "Tìm món để chỉnh giá: tiếng Trung, pinyin hoặc tiếng Việt")}<div data-fl="price">${D.cats.map(([ck, ct]) => { const fs = D.foods.filter((f) => f.cat === ck); return grp("pr-" + ck, ct, fs.filter((f) => q.foods[f.id]).length + "/" + fs.length, `<div class="qn-dict">${fs.map((f) => q.foods[f.id] ? `<div class="qn-dm"${fsAttr("price", f.z + " " + f.p + " " + f.v)}><button data-q="speak" data-v="${esc(f.z)}">${A.foodSvg(f, "sm")}<div><b>${esc(f.z)}</b><small>${esc(f.p)} · ${esc(f.v)}</small><small class="rc">${(D.rec[f.id] || []).filter((r) => r[0] !== "bei").map((r) => { const g = ingOf(r[0]); return g.z + " " + g.p; }).join(" + ")}</small></div></button><div class="qn-pr"><span>Giá bán</span><input class="qn-pin" type="text" inputmode="decimal" data-pid="${f.id}" value="${(priceOf(f) / 1000).toString().replace(".", ",")}" aria-label="Giá bán (nghìn đồng)"><em>k</em></div>${priceInfo(f)}</div>` : `<div class="lock"${fsAttr("price", "")}>${ic("lock")}<div><b>???</b><small>${f.lvl > lv() ? "Cấp " + f.lvl : "Mở ở mục Nâng cấp"}</small></div></div>`).join("")}</div>`); }).join("")}<p class="qn-empty" data-fe="price" hidden>Không có món nào khớp.</p></div>${menuBoard()}`;
  }
  // Hồ sơ khách quen: tính cách và yêu cầu, tạo từ các thuộc tính của từng khách
  function custInfo(c) {
    const traits = [], asks = [];
    if (c.picky) { traits.push("khó tính, chỉ cho sai một lần"); asks.push("gọi đúng, đủ món, đúng yêu cầu ngay lần đầu"); }
    if (c.hungry) { traits.push("hay đói, nóng ruột"); asks.push("lên món nhanh, dễ bỏ đi nếu phải chờ lâu"); }
    if (c.tip && c.tip > 1) { traits.push("hào phóng"); asks.push(`phục vụ tốt thì boa thêm khoảng ${Math.round((c.tip - 1) * 100)}%`); }
    if (c.veg) { traits.push("ăn thanh đạm"); asks.push("món chay, không thịt"); }
    if (c.simple) { traits.push("dễ tính, chuộng sự giản dị"); asks.push("gọi món đơn giản, ít tùy chỉnh"); }
    if (c.spicy != null) { const sp = Math.round(c.spicy * 100); asks.push(sp >= 50 ? `hay xin thêm cay (${sp}%)` : sp >= 20 ? `thỉnh thoảng xin cay (${sp}%)` : "ít khi ăn cay"); if (sp >= 50) traits.push("thích mạnh mẽ, đậm vị"); }
    const lk = (c.likes || []).map((id) => (D.foods.find((f) => f.id === id) || {}).z).filter(Boolean);
    if (lk.length) asks.push("hay gọi: " + lk.join(", "));
    if (c.chal) asks.push("thử thách: " + CHAL[c.chal]);
    if (!traits.length) traits.push("lịch sự, bình thường");
    return { traits: traits.join("; "), asks: asks.length ? asks.join("; ") : "gọi món theo thực đơn thông thường" };
  }  function levelTab() {
    const l = lv(), q = Q(), nx = l < D.maxLevel ? l + 1 : null, a = need(l), b = nx ? need(nx) : a, xp = Q().xp || 0;
    const un = nx ? unlocksAt(nx) : [];
    const cs = D.custs.map((c) => { const inf = c.lvl <= l ? custInfo(c) : null; return `<div class="qn-cc ${c.lvl <= l ? "" : "off"} ${G.cinfo === c.id ? "sel" : ""}" data-q="cinfo" data-v="${c.id}" ${inf ? `data-tip="${esc(c.name + " " + c.zh + "\nTính cách: " + inf.traits + "\nYêu cầu: " + inf.asks)}"` : `data-tip="${esc("Chưa gặp. Xuất hiện từ cấp " + c.lvl)}"`}>${A.figure(c.id, "normal")}<b>${esc(c.name)}</b><small>${c.lvl <= l ? esc(c.zh) : "Cấp " + c.lvl}</small></div>`; }).join("");
    const sc = D.custs.find((c) => c.id === G.cinfo), sinf = sc && sc.lvl <= l ? custInfo(sc) : null;
    const cpanel = sc ? `<div class="qn-cinfo"><div class="qn-cif">${A.figure(sc.id, "normal")}</div><div><b>${esc(sc.name)} <span>${esc(sc.zh)}</span></b>${sinf ? `<p><b>Tính cách:</b> ${esc(sinf.traits)}.</p><p><b>Yêu cầu:</b> ${esc(sinf.asks)}.</p><p><b>Xuất hiện từ cấp</b> ${sc.lvl}.</p>` : `<p>Chưa gặp. Khách này xuất hiện từ cấp ${sc.lvl}.</p>`}</div></div>` : `<p class="qn-note qn-nx">Rê chuột vào (hoặc bấm vào) từng khách để xem tính cách và yêu cầu của họ.</p>`;
    return `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><div class="qn-card"><h3>Cấp quán ${l}${nx ? ` → ${nx}` : ""}</h3><div class="qn-bar big"><i style="width:${b > a ? Math.round((xp - a) / (b - a) * 100) : 100}%"></i></div><p class="qn-note">XP của quán chỉ tăng khi phục vụ khách và qua ngày (không liên quan XP học của web): hiện có ${xp} XP${nx ? `, cần ${b}` : ""}. Mỗi khách khoảng 6 đến 12 XP, nhiều món, nhiều sao, khách khó tính thì thưởng nhiều hơn.</p></div>
      ${nx ? `<div class="qn-card"><h3>Đạt cấp ${nx} để mở khóa</h3>${un.length ? `<div class="qn-unl">${un.map((u) => `<div class="qn-u">${u.art ? A.foodSvg(u.art, "sm") : u.cust ? `<div class="qn-uf">${A.figure(u.cust, "normal")}</div>` : `<span class="qn-ico">${ic("star")}</span>`}<b>${esc(u.n)}</b><small>${u.t}</small></div>`).join("")}</div>` : `<p class="qn-note">Cấp này chưa có thứ mới trong bản hiện tại.</p>`}</div>` : ""}
      <div class="qn-card"><h3>Khách quen</h3><div class="qn-cs">${cs}</div>${cpanel}</div>
      <div class="qn-card"><h3>Thống kê</h3><p class="qn-note">Đã phục vụ ${q.stats.served} khách · hoàn hảo ${q.stats.perfect} · sai ${q.stats.miss} · tổng sao ${q.stats.stars} · chuỗi tốt nhất ${q.stats.combo} · số ngày ${q.stats.days}<br>Tổng tiền kiếm từ quán: ${fm(q.stats.gold)}</p></div>
      <div class="qn-card"><h3>Chế độ thử</h3><p class="qn-note qn-nx">Chọn một cấp để xem quán ở cấp đó (món, khách, độ khó, trang trí, nhân viên). Ở chế độ này mua đồ miễn phí, nguyên liệu không hao, không cộng tiền hay XP thật, và thoát khỏi quán là tắt. Đồ đã mua trong lúc thử vẫn được giữ.</p><div class="qn-tl">${[1, 2, 3, 5, 8, 10, 15, 20, 30, 35, 50, 75, 100].map((n) => `<button data-q="test" data-v="${n}" class="${TEST === n ? "on" : ""}">${n}</button>`).join("")}<button data-q="test" data-v="0" class="${TEST ? "" : "on"}">Tắt</button></div><div class="qn-tl"><button data-q="reset">Đặt lại tiến trình quán</button></div></div>
      <div class="qn-card"><h3>Sắp có</h3><p class="qn-note qn-nx">Gian ngồi trong (cấp 10), nhà bếp riêng (cấp 15), quản lý phụ giữ quán khi bạn vắng mặt.</p></div>`;
  }
  // ---------- Mạng xã hội và bán online ----------
  const NET_LV = 12, ONL_LV = 15;
  const netQ = () => { const q = Q(); q.net = q.net || { fans: 0, onl: 1, posted: { n: 0, t: [] }, hist: null }; if (q.net.posted.n !== q.day.n) q.net.posted = { n: q.day.n, t: [] }; return q.net; };
  const did = (t) => netQ().posted.t.includes(t);
  const CAPT = [["今天的{z}特别好吃！快来尝尝！", "Jīntiān de {p} tèbié hǎochī! Kuài lái chángchang!", "Hôm nay món {v} đặc biệt ngon! Mau đến thử nào!"], ["新鲜热乎的{z}，等你来吃！", "Xīnxiān rèhū de {p}, děng nǐ lái chī!", "{v} tươi nóng hổi, chờ bạn đến ăn!"], ["{z}是我们的招牌菜，欢迎光临！", "{p} shì wǒmen de zhāopái cài, huānyíng guānglín!", "{v} là món đặc trưng của quán, hoan nghênh quý khách!"]];
  const POSTS = [
    { id: "photo", n: "Đăng ảnh món ăn", lvl: NET_LV, cost: 0, txt: "Miễn phí, mỗi ngày một lần. Chọn lời đăng đúng với món trong ảnh để được nhiều người theo dõi." },
    { id: "ads", n: "Quảng cáo trả phí", lvl: NET_LV, cost: 30000, txt: "Tăng người theo dõi, khách +10% trong 2 ngày tới." },
    { id: "live", n: "Phát trực tiếp nấu ăn", lvl: 25, cost: 0, txt: "Có thể thành hiện tượng (khách +25% trong 3 ngày), nhưng cũng có thể bị giật lag." },
    { id: "kol", n: "Mời người nổi tiếng review", lvl: 35, cost: 150000, txt: "60% được khen (khách +30% trong 3 ngày), 40% bị chê và có đánh giá xấu." }
  ];
  function startCap() {
    const q = Q(), own = D.foods.filter((f) => q.foods[f.id]); if (own.length < 3) { G.netMsg = "Cần ít nhất 3 món trong thực đơn để đăng ảnh."; render(); return; }
    const f = rnd(own), others = own.filter((x) => x.id !== f.id).sort(() => Math.random() - 0.5).slice(0, 2), tp = CAPT.slice().sort(() => Math.random() - 0.5);
    const opts = [f, ...others].map((x, i) => { const c = tp[i % tp.length]; return { z: c[0].replace("{z}", x.z), p: c[1].replace("{p}", x.p), v: c[2].replace("{v}", x.v), ok: x.id === f.id }; }).sort(() => Math.random() - 0.5);
    G.cap = { f, opts }; render();
  }
  function doPost(id) {
    const q = Q(), net = netQ(), P = POSTS.find((x) => x.id === id); if (!P || lv() < P.lvl || did(id)) return;
    if (P.cost && !TEST && gold() < mk(P.cost)) { G.netMsg = "Không đủ tiền."; render(); return; }
    if (id === "photo") { net.posted.t.push(id); startCap(); return; }
    if (P.cost) pay(mk(P.cost)); net.posted.t.push(id); const r = Math.random(); let m;
    if (id === "ads") { const f = 10 + Math.floor(Math.random() * 11); net.fans += f; addFx(2, { m: 1.1, tag: "ads" }); m = `Quảng cáo chạy tốt: +${f} người theo dõi, khách +10% trong 2 ngày.`; }
    else if (id === "live") { if (r < 0.4) { const f = 80 + Math.floor(Math.random() * 40); net.fans += f; addFx(3, { m: 1.25 }); m = `Buổi phát trực tiếp thành hiện tượng! +${f} người theo dõi, khách +25% trong 3 ngày.`; } else if (r < 0.8) { const f = 20 + Math.floor(Math.random() * 20); net.fans += f; m = `Buổi phát trực tiếp khá ổn, +${f} người theo dõi.`; } else { net.fans = Math.max(0, net.fans - 5); m = "Đường truyền giật lag, người xem bỏ đi. -5 người theo dõi."; } }
    else if (id === "kol") { if (r < 0.6) { const f = 60 + Math.floor(Math.random() * 40); net.fans += f; addFx(3, { m: 1.3 }); m = `Người nổi tiếng khen hết lời! +${f} người theo dõi, khách +30% trong 3 ngày.`; } else { addRevs(2, 2, "salty"); addFx(2, { m: 0.9 }); m = "Người nổi tiếng chê món hơi mặn và đăng lên mạng. Có 2 đánh giá xấu, khách -10% trong 2 ngày."; } }
    G.netMsg = m; Core.save(); render();
  }
  function capAnswer(i) {
    const c = G.cap; if (!c) return; const net = netQ(), ok = c.opts[i].ok; G.cap = null;
    if (ok) { const f = 8 + Math.floor(lv() / 5) + Math.floor(Math.random() * 6); net.fans += f; addFx(1, { m: 1.04 }); gainXp(2); Snd.play("ok"); G.netMsg = `Đúng món rồi! Bài đăng được yêu thích: +${f} người theo dõi, khách +4% ngày mai, +2 XP.`; }
    else { net.fans += 2; Snd.play("wrong"); G.netMsg = `Lời đăng nhầm tên món (${c.f.z}). Mọi người khó hiểu, chỉ +2 người theo dõi.`; }
    weak([c.f.z], ok); Core.save(); render();
  }
  function runOnline(d) {
    const q = Q(), net = netQ(); d.online = null; if (lv() < ONL_LV || !net.onl || net.fans < 10) return;
    const w = weatherOf(d.n), ev = evOf(d.n), cap = 10 + 10 * staffN("shipper"), own = D.foods.filter((f) => q.foods[f.id]);
    const want = Math.max(4, Math.round(net.fans / 6 * (["mua", "sam", "bao", "muada", "tuyet", "tuyetlon"].includes(w.id) ? 1.4 : 1) * (ev ? 1.2 : 1))) + Math.floor(Math.random() * 4), n = Math.min(cap, want);
    let ok = 0, miss = 0, rev = 0;
    for (let i = 0; i < n; i++) { const f = rnd(own); if (!f || !canMake(f.id, 1)) { miss++; continue; } (D.rec[f.id] || []).forEach(([ing, k]) => { consume(ing, k); d.used[ing] = (d.used[ing] || 0) + k; }); d.sold[f.id] = (d.sold[f.id] || 0) + 1; rev += Math.round(priceOf(f) * 0.9); ok++; }
    if (rev && !TEST) addG(rev); d.rev += rev; if (!TEST && ok) gainXp(Math.ceil(ok / 3)); net.fans = Math.max(0, net.fans - miss);
    d.online = { want, cap, ok, miss, rev };
  }
  function netDaily(d) { const net = netQ(), r = rating(); if (!net.posted.t.length) net.fans = Math.floor(net.fans * 0.97); if (d.served && r && r >= 4) net.fans += Math.floor(d.served * 0.25); }
  const CRP = [["谢谢支持！", "Cảm ơn bạn đã ủng hộ!"], ["欢迎再来！", "Hoan nghênh bạn quay lại!"], ["我们会继续努力。", "Quán sẽ tiếp tục cố gắng."]];
  const CMT = [["好吃！下次还来。", "hǎochī! xià cì hái lái.", "Ngon! Lần sau lại đến."], ["老板，你们送货真快！", "lǎobǎn, nǐmen sònghuò zhēn kuài!", "Ông chủ, quán giao hàng nhanh thật!"], ["价格合适，我推荐给朋友了。", "jiàgé héshì, wǒ tuījiàn gěi péngyou le.", "Giá hợp lý, tôi đã giới thiệu cho bạn bè."], ["下雨天点外卖最方便了！", "xiàyǔ tiān diǎn wàimài zuì fāngbiàn le!", "Ngày mưa gọi đồ ăn về là tiện nhất!"], ["这家店的招牌菜真不错。", "zhè jiā diàn de zhāopái cài zhēn búcuò.", "Món đặc trưng của quán này thật không tệ."], ["请问明天营业吗？", "qǐngwèn míngtiān yíngyè ma?", "Xin hỏi ngày mai quán có mở không?"]];
  function netTab() {
    const q = Q(), net = netQ(), py = pyOn(), l = lv(); let h = `<button class="qn-back" data-q="go" data-v="hub">← Về quán</button><h3>Mạng xã hội và bán online</h3>`;
    if (l < NET_LV) return h + `<div class="qn-card"><p class="qn-note">${ic("lock")} Mở ở cấp ${NET_LV}. Lúc đó quán có trang riêng để đăng bài, quảng cáo, thu hút khách và sau đó bán đồ ăn online.</p></div>`;
    h += `<div class="qn-fc qn-net"><h4>${esc(qName())} · 关注 ${net.fans} người theo dõi</h4><small>Không đăng bài thì mỗi ngày mất 3% người theo dõi. Quán được đánh giá cao sẽ tự có thêm người theo dõi.</small></div>`;
    if (G.netMsg) h += `<div class="qn-ban plain"><b>Kết quả</b><span>${esc(G.netMsg)}</span></div>`;
    if (G.cap) { const c = G.cap; h += `<div class="qn-ask"><div class="qn-step"><b>Đăng ảnh · chọn lời đăng đúng với món trong ảnh</b></div><div style="display:flex;align-items:center;gap:10px">${A.foodSvg(c.f, "lg")}<b>${esc(c.f.v)}</b></div>${c.opts.map((o, i) => `<button class="qn-capb" data-q="cap" data-v="${i}"><span class="zh">${esc(o.z)}</span>${py ? `<small>${esc(o.p)}</small>` : ""}${G.hint ? `<small>${esc(o.v)}</small>` : ""}</button>`).join("")}<div class="qn-fcb"><button class="qn-chip ${py ? "on" : ""}" data-q="py">Pinyin</button><button class="qn-chip ${G.hint ? "on" : ""}" data-q="hint">Gợi ý nghĩa</button></div></div>`; }
    h += `<h3>Đăng bài, quảng cáo</h3>` + POSTS.map((P) => { const lock = l < P.lvl, done = did(P.id), c = mk(P.cost); return `<div class="qn-row"><div class="qn-rt"><b>${P.n}</b><small>${P.txt}</small></div>${lock ? `<span class="qn-lock">Cấp ${P.lvl}</span>` : done ? `<span class="qn-own">Hôm nay đã đăng</span>` : `<button data-q="post" data-v="${P.id}" ${P.cost && !TEST && gold() < c ? "disabled" : ""}>${P.cost ? `${ic("coins")} ${fm(c)}` : "Đăng"}</button>`}</div>`; }).join("");
    h += `<h3>Bán online</h3>`;
    if (l < ONL_LV) h += `<div class="qn-card"><p class="qn-note">${ic("lock")} Mở ở cấp ${ONL_LV}: nhận đơn qua mạng, cần có người theo dõi và nguyên liệu trong kho. Thuê Shipper để nhận được nhiều đơn hơn.</p></div>`;
    else { const cap = 10 + 10 * staffN("shipper"), last = net.hist; h += `<div class="qn-row"><div class="qn-rt"><b>Nhận đơn online: ${net.onl ? "BẬT" : "TẮT"}</b><small>Mỗi ngày nhận tối đa ${cap} đơn (thuê thêm Shipper để nhận nhiều hơn). Số đơn phụ thuộc người theo dõi; trời mưa, tuyết hoặc ngày lễ thì đơn nhiều hơn. Quán thu 90% giá món, cần đủ nguyên liệu, hết hàng thì đơn bị hủy và mất người theo dõi.${last ? ` Hôm qua: ${last.ok}/${last.want} đơn, thu ${fm(last.rev)}.` : ""}</small></div><button data-q="onl" data-v="1">${net.onl ? "Tắt" : "Bật"}</button></div>`; }
    h += `<h3>Bình luận của người theo dõi</h3><div class="qn-fc">` + [0, 1, 2].map((i) => { const c = CMT[(q.day.n * 3 + i) % CMT.length]; const ck = q.day.n + "-" + i, got = (net.cr || {})[ck]; return `<div class="qn-fr"><b>${esc(c[0])}</b>${py ? `<i>${esc(c[1])}</i>` : ""}${G.hint ? `<em>${esc(c[2])}</em>` : ""}${got ? `<small class="qn-rh">Bạn đã trả lời: ${esc(got)} · +1 người theo dõi</small>` : `<div class="qn-rw"><input class="qn-rin qn-cin" data-ck="${ck}" maxlength="80" placeholder="Trả lời bình luận (tiếng nào cũng được)"><button class="qn-chip on" data-q="cmsend" data-v="${ck}">Gửi</button></div><div class="qn-rp">${CRP.map((x, k) => `<button data-q="cmreply" data-v="${ck}|${k}">${esc(x[0])}<small>${esc(x[1])}</small></button>`).join("")}</div>`}</div>`; }).join("") + `<div class="qn-fcb"><button class="qn-chip ${py ? "on" : ""}" data-q="py">Pinyin</button><button class="qn-chip ${G.hint ? "on" : ""}" data-q="hint">Gợi ý nghĩa</button></div></div>`;
    return h;
  }  function render() {
    if (!host) return;
    { if (G.big === undefined) G.big = window.innerWidth >= 1100 ? 1 : 0; const qe = document.getElementById("qn"); const zb = document.querySelector(".qn-zoom[data-q=big]"); if (zb) zb.innerHTML = G.big ? ZOUT : ZIN; const pb = document.querySelector(".qn-pen"); if (pb) pb.classList.toggle("on", !!G.edit); if (qe) { qe.classList.toggle("qbig", !!G.big); qe.classList.toggle("qhide", !!G.hidep); qe.classList.toggle("qoscene", G.view !== "play" && !G.edit); } }
    if (host._fit) host._fit(); paintDock(); $(".qn-topw").innerHTML = top(); paintPz(); $(".qn-hudw").innerHTML = hud(); $(".qn-tabw").innerHTML = tabsHtml(); rvPaint();
    paintNav(); const cw = $(".qn-custw"); cw.style.display = (G.view === "play" || G.view === "practice") && G.space !== "kit" && G.c ? "" : "none";

    const d = dayObj(), m = $(".qn-main"), v = G.view;
    if (v === "play") { if (d.ph === "report") { m.innerHTML = reportHtml(q2rep(), true); return; } renderPlay(); return; }
    if (v === "practice") { renderPractice(); return; }
    if (d.ph === "report" && v === "hub") { const r = q2rep(); m.innerHTML = r ? reportHtml(r, true) : hubHtml(); return; }
    m.innerHTML = v === "shop" ? shopTab() : v === "menu" ? menuTab() : v === "level" ? levelTab() : v === "rep" ? repTab() : v === "reviews" ? reviewsTab() : v === "guide" ? guideTab() : v === "stock" ? stockTab() : v === "staff" ? staffTab() : v === "net" ? netTab() : v === "buy" ? buyTab() : v === "bank" ? bankTab() : v === "vip" ? vipTab() : v === "reno" ? renoTab() : hubHtml();
  }
  const q2rep = () => Q().rep.find((x) => x.n === dayObj().n);

  // ---------- Thao tác ----------
  function buy(cost, fn) { if (!TEST && !spendG(cost)) return; fn(); Core.save(); render(); rescene(); Snd.play("coin"); }
  const H = {
    go: (v) => { if (!TEST && lv() < tileLv(v)) return; if (v === "vip" && vipN()) { G.space = "vip"; rescene(); } if (v !== "reno") tryClear(); const live = G.mode === "day" && dayObj().ph === "open" && v !== "practice"; G.view = v; if (!live) { G.c = null; G.o = null; } G.paused = 0; G.mode = v === "practice" ? "practice" : "day"; if (v === "practice") practiceNext(); else render(); if (v === "hub" && dayObj().ph === "open") { G.view = "play"; G.mode = "day"; render(); } },
    space: (v) => { G.space = v; if (v === "ctr" && G.stage === "order") G.reg = 1; if (G.tryD && G.tryD.length) { G.tryD = G.tryD.filter((t) => t.sp === v || v === "kit"); } G.sel = null; rescene(); render(); },
    reno: (v) => { const [k, id] = v.split("|"); if (!RN[k]) return; G.tryR = G.tryR || {}; if (rnOwn(k) === id || G.tryR[k] === id) delete G.tryR[k]; else G.tryR[k] = id; G.space = RN_IN.includes(k) ? "in" : "out"; rescene(); render(); },
    trydecor: (v) => { const [sp, id] = v.split("|"); G.tryD = G.tryD || []; const i = G.tryD.findIndex((t) => t.id === id); if (i >= 0) G.tryD.splice(i, 1); else G.tryD.push({ sp, id }); G.space = sp; rescene(); render(); },
    tryyard: (v) => { const [sp, k] = v.split("|"); G.tryY = G.tryY && G.tryY.sp === sp && G.tryY.k === k ? null : { sp, k }; G.space = sp; rescene(); render(); },
    trycancel: () => { tryClear(); rescene(); render(); },
    trybuy: () => {
      const q = Q(), cost = tryCost(); if (!tryAny()) return; const R = G.tryR || {}, Y = G.tryY, Dd = G.tryD || [];
      if (Y && (q.yard || []).length >= 40) { Snd.play("sad"); return; }
      tryClear();
      buy(cost, () => {
        q.reno = Object.assign({}, q.reno, R); q.renoOwn = q.renoOwn || {}; Object.keys(R).forEach((k) => { q.renoOwn[k] = (q.renoOwn[k] || []).concat(R[k]); });
        Dd.forEach((t) => { (t.sp === "in" ? q.decorIn : q.decor)[t.id] = 1; });
        if (Y) { q.yard = q.yard || []; q.yardN = (q.yardN || 0) + 1; const n = q.yardN; q.yard.push({ id: (Y.sp === "out" ? "yd" : "yi") + n, sp: Y.sp, k: Y.k, bx: Y.sp === "out" ? 330 : 360, by: Y.sp === "out" ? 205 : 222 }); }
      });
    },    yardbuy: (v) => { const [sp, k] = v.split("|"); yardBuy(sp, k); },
    mvdel: (v) => { const q = Q(), y = yardOf(v); if (!y) return; q.yard = q.yard.filter((x) => x.id !== v); if (q.mv) delete q.mv[v]; G.sel = null; addG(Math.round(mk(yardCat(y.sp)[y.k][1] * 5) * 0.5)); Core.save(); rescene(); render(); },
    mvall: () => { const m = Q().mv || {}; Object.keys(m).forEach((k) => { if (mvSp(k) === G.space) m[k] = { x: 0, y: 0, s: 0 }; }); Core.save(); rescene(); render(); },
    hidep: () => { G.hidep = G.hidep ? 0 : 1; { const qe = document.getElementById("qn"); if (qe) qe.classList.toggle("qhide", !!G.hidep); qe.classList.toggle("qoscene", G.view !== "play" && !G.edit); } rescene(); const tb = $(".qn-tabw"); if (tb) tb.innerHTML = tabsHtml(); },
    vz: (v) => { G.vz = v || null; rescene(); },
    fctog: () => { G.fcOff = G.fcOff ? 0 : 1; render(); },
    big: () => { G.big = G.big ? 0 : 1; { const qe = document.getElementById("qn"); const zb = document.querySelector(".qn-zoom[data-q=big]"); if (zb) zb.innerHTML = G.big ? ZOUT : ZIN; const pb = document.querySelector(".qn-pen"); if (pb) pb.classList.toggle("on", !!G.edit); if (qe) { qe.classList.toggle("qbig", !!G.big); qe.classList.toggle("qhide", !!G.hidep); qe.classList.toggle("qoscene", G.view !== "play" && !G.edit); } } render(); rescene(); const tb = $(".qn-tabw"); if (tb) tb.innerHTML = tabsHtml(); },
    mvedit: () => { G.edit = G.edit ? 0 : 1; G.sel = null; const s = $(".qn-scenew"); if (s) s.dataset.edit = G.edit ? "1" : ""; rescene(); render(); },
    mvstore: (v) => { mvSet(v, { s: 1 }); Core.save(); rescene(); render(); },
    mvput: (v) => { mvSet(v, { s: 0 }); Core.save(); rescene(); render(); },
    mvreset: (v) => { mvSet(v, { x: 0, y: 0, s: 0 }); Core.save(); rescene(); render(); },
    buydecorin: (v) => { const d = DECOR_IN.find((x) => x.id === v); buy(d.cost, () => { Q().decorIn[d.id] = 1; }); },
    pp: (v) => { const f = food(v), r = priceRange(f); Q().price[v] = Math.min(r[1], priceOf(f) + Math.max(1000, Math.round(f.price * 0.1 / 1000) * 1000)); Core.save(); render(); },
    pm: (v) => { const f = food(v), r = priceRange(f); Q().price[v] = Math.max(r[0], priceOf(f) - Math.max(1000, Math.round(f.price * 0.1 / 1000) * 1000)); Core.save(); render(); },
    mus: () => { const q = Q(); q.mus = q.mus === 0 ? 1 : 0; Core.save(); render(); },
    snd: () => { const q = Q(); q.snd = q.snd === 0 ? 1 : 0; Core.save(); render(); Snd.play("pop"); },
    inc: (v) => resolveInc(+v),
    incok: () => { Q().incRes = null; Core.save(); render(); },
    ask: (v) => askAnswer(+v),
    post: (v) => doPost(v),
    cap: (v) => capAnswer(+v),
    onl: () => { const n = netQ(); n.onl = n.onl ? 0 : 1; Core.save(); render(); },
    cinfo: (v) => { G.cinfo = G.cinfo === v ? "" : v; render(); },
    selfcook: () => { const q = Q(); q.selfcook = q.selfcook ? 0 : 1; Core.save(); render(); },
    arp: () => { const q = Q(); q.arp = q.arp ? 0 : 1; if (q.arp) Q().rev.filter((x) => !x.r).forEach(autoReply); Core.save(); render(); },
    rlg: (v) => { Q().rlg = v; Core.save(); render(); },
    cmreply: (v) => { const [ck, k] = v.split("|"); cmSend(ck, CRP[+k][0]); },
    cmsend: (v) => { const i = host.querySelector(`.qn-cin[data-ck="${v}"]`); if (i) cmSend(v, i.value); },
    assist: () => chefAssist(),
    chat: () => { if (!G.chat || G.chat.res) return; G.chat.open = 1; G.peekD = null; Snd.play("pop"); showPeek(); rescene(); },
    chatskip: () => { if (!G.chat) return; G.chat = null; G.chatNext = Date.now() + 20000; showPeek(); rescene(); },
    chatans: (v) => {
      const c = G.chat; if (!c || c.res) return; const a = c.a, ok = +v === a.ans;
      if (ok) { const g = chatReward(); addG(g); Q().stats.gold += g; gainXp(2); weak([a.w.z], true); Snd.play("coin"); c.res = `<b class="ok">Đúng rồi!</b> +${fm(g)} · ${esc(a.w.z)} · ${esc(a.w.p)} · ${esc(a.w.sv)}`; }
      else { weak([a.w.z], false); noteHard([a.w.z]); Snd.play("wrong"); c.res = `<b class="bad">Chưa đúng.</b> Đáp án: ${esc(a.opts[a.ans])} (${esc(a.w.z)} · ${esc(a.w.p)} · ${esc(a.w.sv)}). Từ này đã vào danh sách ôn tập.`; }
      Core.save(); showPeek(); render(); later(() => { G.chat = null; G.chatNext = Date.now() + 20000 + Math.random() * 20000; showPeek(); rescene(); }, 2800);
    },
    brandup: () => { const q = Q(), t = brandTier(), nx = BRD[t]; if (!nx) return; if (lv() < nx[4] || (nx[5] && (rating() || 0) < nx[5])) { Snd.play("sad"); return; } buy(brdCost(t), () => { q.bt = t + 1; }); },
    frsell: (v) => { const q = Q(), i = +v; q.fr = q.fr || []; if (q.fr.length >= frSlots() || q.fr.some((x) => x.c === i)) return; q.fr.push({ c: i, k: "fr", d: dayObj().n }); addG(frFee(i)); Core.save(); Snd.play("coin"); render(); },
    bropen: (v) => { const q = Q(), i = +v; q.fr = q.fr || []; if (q.fr.length >= frSlots() || q.fr.some((x) => x.c === i)) return; buy(brCost(i), () => { q.fr.push({ c: i, k: "br", d: dayObj().n }); }); },
    frclose: (v) => { const q = Q(); if (!confirm("Đóng cơ sở này? Bạn sẽ không được hoàn lại tiền.")) return; (q.fr || []).splice(+v, 1); Core.save(); render(); },
    loanTake: (v) => { const q = Q(), amt = Math.round(Math.max(0, loanLimit() - (q.loan ? q.loan.p : 0)) * (+v) / 100000) * 1000; if (amt < 1000) return; q.loan = q.loan || { p: 0, miss: 0 }; q.loan.p += amt; addG(amt); Core.save(); Snd.play("coin"); render(); },
    loanPay: (v) => { const q = Q(), L = q.loan; if (!L) return; const amt = Math.min(L.p, gold(), Math.round(L.p * (+v) / 100)); if (amt < 1) return; addG(-amt); L.p -= amt; if (L.p <= 0) q.loan = null; Core.save(); Snd.play("coin"); render(); },
    bankrupt: () => { if (!confirm("Tuyên bố phá sản sẽ XÓA toàn bộ quán, tiền, kho, nhân viên, chi nhánh và nợ để làm lại từ đầu (tiền và XP của web không bị ảnh hưởng). Bạn có chắc không?")) return; bankrupt(false); },
    bkok: () => { Q().bkMsg = null; Core.save(); render(); },
    vipw: (v) => { const q = Q(); if (!(q.vip || []).includes(v)) return; q.vipW = q.vipW || {}; if (q.vipW[v]) { delete q.vipW[v]; Core.save(); render(); rescene(); } else buy(vipWFee(), () => { q.vipW[v] = 1; }); },
    vipdec: (v) => { const [r, k] = v.split("|"), q = Q(), d = VIPD.find((x) => x[0] === k); if (!d || !(q.vip || []).includes(r)) return; q.vipD = q.vipD || {}; const a = q.vipD[r] = q.vipD[r] || []; if (a.includes(k)) return; buy(vipDecCost(d), () => { a.push(k); }); },
    vipbuy: (v) => { const q = Q(), r = VIPR.find((x) => x[0] === v); if (!r || (q.vip || []).includes(v) || lv() < r[5]) return; buy(vipCost(r), () => { q.vip = (q.vip || []).concat(v); G.space = "vip"; }); },
    accept: () => { if (G.busy || G.stage !== "order" || !G.o || G.mode !== "day") return; G.tray = G.o.items.map((i) => JSON.parse(JSON.stringify(i))); serveOrder(); },
    mcat: (v) => { G.mcat = v; G.msearch = ""; const i = $(".qn-msi"); if (i) i.value = ""; menuRepaint(); },
    msclear: () => { G.msearch = ""; const i = $(".qn-msi"); if (i) { i.value = ""; i.focus(); } menuRepaint(); },
    fetch: (v) => { pullOut(v); render(); rescene(); },
    kstore: (v) => { kitSet(v, "store"); G.sel = null; Core.save(); rescene(); render(); },
    kswap: (v) => { const [a, b] = v.split("|"); kitSet(a, "store"); kitSet(b, "shelf"); G.sel = null; Core.save(); rescene(); render(); },
    ktstore: (v) => { kitSet("t_" + v, "store"); G.sel = null; Core.save(); rescene(); render(); },
    ktput: (v) => { kitSet("t_" + v, ""); Core.save(); rescene(); render(); },
    ktswap: (v) => { const [a, b] = v.split("|"); kitSet("t_" + a, "store"); kitSet("t_" + b, ""); G.sel = null; Core.save(); rescene(); render(); },
    gsec: (v) => { G.open = G.open || {}; G.open[v] = !G.open[v]; const s = host.querySelector(`[data-g="${v}"]`); if (s) { s.classList.toggle("on", !!G.open[v]); const b = s.querySelector(".qn-sh"); if (b) b.setAttribute("aria-expanded", !!G.open[v]); } },
    xchopen: (v) => { G.xch = v && G.xch !== v ? v : null; G.xmsg = ""; render(); },
    xchn: (v) => { G.xchN = v === "all" ? "all" : +v; render(); },
    xch: (v) => { const [a, b, n] = v.split("|"); xchDo(a, b, +n); G.xmsgId = a; G.xch = null; render(); },
    negpick: (v) => negPick(+v),
    negno: () => negNo(),
    place: (v) => {
      const [id, m] = v.split("|"), q = Q(); q.pl = q.pl || {}; G.plMsg = "";
      if (m === "cab") { if (!cabN()) G.plMsg = "Chưa có tủ gỗ. Tủ gỗ đầu tiên mở ở cấp 5."; else if (Object.keys(q.pl).filter((k) => q.pl[k] === "cab" && k !== id && stockOf(k) > 0).length >= cabN() * 2) G.plMsg = `Tủ gỗ đã đầy (${cabN()} tủ × 2 chỗ). Chuyển bớt thứ khác ra ngoài rồi xếp lại.`; }
      if (m === "shelf") { const z = COLDING.includes(id), n = Object.keys(q.pl).filter((k) => q.pl[k] === "shelf" && k !== id && stockOf(k) > 0 && COLDING.includes(k) === z).length; if (n >= (z ? capCold() : capDry())) G.plMsg = z ? "Tủ lạnh đã đủ đồ bạn tự xếp." : "Kệ đã đủ đồ bạn tự xếp."; }
      if (m === "floor") { const z = COLDING.includes(id), n = Object.keys(q.pl).filter((k) => q.pl[k] === "floor" && k !== id && stockOf(k) > 0 && COLDING.includes(k) === z).length; if (n >= 2) G.plMsg = z ? "Thùng rau dưới sàn chỉ chứa 2 loại." : "Bao gạo dưới sàn chỉ chứa 2 loại."; }
      if (!G.plMsg) { if (m) q.pl[id] = m; else delete q.pl[id]; Core.save(); }
      render();
    },
    flopen: (v) => { if (G.edit) return; G.flOpen = G.flOpen === v ? null : v; if (G.flOpen) { G.cabOpen = null; G.vopen = 0; } rescene(); },
    mpg: (v) => { G.mpg = (G.mpg || 0) + (+v || 1); rescene(); },
    cabopen: (v) => { if (G.edit) return; G.flOpen = null; G.cabOpen = G.cabOpen === +v ? null : +v; if (G.cabOpen != null) G.vopen = 0; rescene(); },
    vopen: () => { if (G.edit) return; G.vopen = G.vopen ? 0 : 1; rescene(); },
    trash: () => { if (G.busy) return; trashDish(); },
    selfcancel: () => { G.spoil = null; if (G.stage !== "cook" || G.cookBusy || G.busy || !chefAutoOk()) return; G.selfOne = 0; G.jobs = []; G.ji = 0; G.cookMiss = 0; G.msg = ""; chefStart(); },
    jobsel: (v) => { if (G.stage !== "cook" || G.cookBusy || !G.jobs) return; const j = G.jobs[+v]; if (!j || jobDone(j)) return; G.ji = +v; renderPlay(); rescene(); },
    selfdo: () => selfStart(-1),
    opentk: () => { if (G.stage !== "tkt" || !G.c || !G.o) return; startCook(); },
    pack: () => doPack(),
    appback: () => { const b = document.querySelector("header.bar .bbtn"); if (b) b.click(); },
    regopen: () => { G.reg = 1; render(); },
    regclose: () => { G.reg = 0; render(); rescene(); },
    msgx: () => { G.msg = ""; rescene(); },
    vimode: () => { Q().vimode = !Q().vimode; Core.save(); render(); rescene(); },
    navl: () => H.space("ctr"),
    navr: () => H.space("kit"),
    selfpick: (v) => selfStart(+v),    peek: (v) => { const p = v === "cur" ? (G.c && G.o ? { c: G.c, o: G.o, cur: 1 } : null) : (G.pk && G.pk[+v] ? { c: G.pk[+v].c, o: G.pk[+v].o, i: +v } : null); if (!p) return; G.peekD = p; Snd.play("pop"); showPeek(); },
    peekx: () => { G.peekD = null; showPeek(); },
    tut: (v) => { tutInit(); if (typeof Guide !== "undefined") Guide.choose(v); },
    rv: (v) => { const q = Q(); if (v === "auto") { q.rvAuto = q.rvAuto ? 0 : 1; Core.save(); G.rvNote = q.rvAuto ? "Lễ tân sẽ tự nhận đặt bàn VIP giúp bạn." : "Đã tắt tự nhận, đặt bàn VIP do bạn quyết định."; later(() => { G.rvNote = ""; rvPaint(); }, 5000); Snd.play("pop"); rvPaint(); rescene(); return; } if (v === "ok" && q.call) { q.resv = Object.assign(q.call, { st: "set" }); q.call = null; G.rvOpen = 0; Core.save(); Snd.play("ok"); } else if (v === "no") { q.call = null; G.rvOpen = 0; Core.save(); } else G.rvOpen = G.rvOpen ? 0 : 1; rvPaint(); rescene(); if (G.view === "hub") render(); },
    namesave: () => { const i = host.querySelector(".qn-nin"), v = i ? i.value.trim().slice(0, 24) : ""; if (!v) return; Q().name = v; Core.save(); Snd.play("coin"); render(); },
    hsk: (v) => { Q().hsk = +v || 0; Core.save(); Snd.play("pop"); render(); },
    signsave: () => { const i = host.querySelector(".qn-sin"); const v = i ? i.value.trim().slice(0, 12) : ""; if (v.length < 1) return; Q().signName = v; Core.save(); G.space = "out"; rescene(); render(); Snd.play("coin"); },
    offok: () => { Q().offl = null; Core.save(); render(); },
    rstar: (v) => { G.rstar = +v || 0; render(); },
    rsend: (v) => { const i = host.querySelector(`.qn-rin[data-rid="${v}"]`); if (i) sendReply(v, i.value); },
    reply: (v) => { const [id, k] = v.split("|"); replyTo(id, k); },
    sec: (v) => { G.open[v] = !G.open[v]; render(); },
    icat: (v) => { G.icat = v; render(); },
    "ing+": (v) => { if (buyPack(v)) { Core.save(); } render(); },
    "ing-": (v) => { refundPack(v); Core.save(); render(); },
    ingset: (v) => { const [id, val] = String(v).split("|"), i = ingOf(id); if (!i) return; const d = dayObj(), src = d.ph === "night" ? Q().pendBought : d.bought, bt = src[id] || 0; let tg = Math.max(0, Math.floor(Number(val)) || 0); if (tg > bt) { let n = tg - bt; if (!TEST) n = Math.min(n, Math.floor(gold() * i.pack / i.cost)); if (n > 0) buyPack(id, n); } else if (tg < bt) refundPack(id, bt - tg); Core.save(); render(); },
    rebuy: () => { const q = Q(); Object.entries(q.lastBuy).forEach(([id, n]) => { const i = ingOf(id); if (!i) return; if (n > 0) buyPack(id, n); }); Core.save(); render(); },
    open: openShop,
    night: toNight,
    skip: () => nextDay(),
    pause: () => { G.paused = G.paused ? 0 : 1; render(); },
    mail: () => showMail(1), mailx: () => showMail(0), mailkeep: () => {},
    ff: () => { const d = dayObj(); if (d.sched && d.si < d.sched.length) d.t = Math.max(d.t, d.sched[d.si]); render(); },
    closeearly: () => { const d = dayObj(); d.t = Math.max(d.t, D.closeMin); d.si = (d.sched || []).length; if (!G.c) closeDay(); },
    viewrep: (v) => { G.repView = +v; G.view = "rep"; render(); },
    test: (v) => { TEST = +v; if (G.c && !G.busy) G.tray = []; render(); rescene(); },
    reset: () => { if (!confirm("Xóa toàn bộ tiến trình quán (ngày, món, đồ, kho, báo cáo)? Tiền và XP của web không bị ảnh hưởng.")) return; TEST = 0; Core.S.quan = null; Core.save(); G.view = "hub"; G.c = null; render(); rescene(); },
    say: () => Core.speak(G.o.text.z),
    fh: () => { G.fh = !G.fh; render(); },
    py: () => { Q().py = !pyOn(); Core.save(); render(); },
    reveal: () => { G.show = 1; render(); },
    hint: () => { G.hint = 1; render(); },
    add: (v) => { if (G.busy || G.stage !== "order") return; const t = G.tray.find((x) => x.id === v); if (t) t.qty = Math.min(5, t.qty + 1); else G.tray.push({ id: v, qty: 1, mods: {} }); if (G.mood === "angry") G.mood = G.c.hungry ? "hungry" : "normal"; render(); },
    qp: (v) => { const t = G.tray[+v]; if (t) t.qty = Math.min(5, t.qty + 1); render(); },
    qm: (v) => { const t = G.tray[+v]; if (t) t.qty = Math.max(1, t.qty - 1); render(); },
    rm: (v) => { G.tray.splice(+v, 1); render(); },
    clear: () => { G.tray = []; render(); },
    mod: (v) => { const [i, g, k] = v.split("|"), t = G.tray[+i]; if (t) { t.mods = t.mods || {}; if (!k || t.mods[g] === k) delete t.mods[g]; else t.mods[g] = k; } render(); },
    serve: serveOrder,
    speak: (v) => Core.speak(v),
    buyfood: (v) => { const f = food(v); if (!toolOk(f.id)) return; buy(f.cost, () => { Q().foods[f.id] = 1; }); },
    buytool: (v) => { const t = toolOf(v); buy(t.cost, () => { Q().tools[t.id] = 1; }); },
    buytable: () => buy(D.tableCost[tables()], () => { Q().up.table = tables() + 1; }),
    buyawning: () => buy(AWN[awn()].cost, () => { Q().up.awn = awn() + 1; }),
    buylantern: () => buy(D.lanternCost[lantern()], () => { Q().up.lantern = lantern() + 1; }),
    buydecor: (v) => { const d = D.decor.find((x) => x.id === v); buy(d.cost, () => { Q().decor[d.id] = 1; }); },
    hire: (v) => { const s = D.staff.find((x) => x.id === v); if (staffN(v) >= staffMax(v)) return; buy(staffFee(s), () => { Q().staff[v] = staffN(v) + 1; }); },
    fire: (v) => { Q().staff[v] = Math.max(0, staffN(v) - 1); Core.save(); render(); }
  };

  function open() {
    { const q0 = Q(), away = q0.seen ? Date.now() - q0.seen : 0; if (staffN("quanly") > 0 && away > 600000 && q0.avgRev > 0) { const hrs = Math.min(12, away / 3600000), gain = Math.round(q0.avgRev * 0.06 * hrs); if (gain > 0) { addG(gain); q0.stats.gold += gain; q0.offl = { gain, hrs: Math.round(hrs * 10) / 10 }; } } q0.seen = Date.now(); Core.save(); }
    AppHook.show([[D.name]], `<div class="qn" id="qn"><div class="qn-topw"></div><div class="qn-hudw"></div><div class="qn-tabw"></div><div class="qn-scenew"><div class="qn-scr"><div class="qn-scin"><div></div><div class="qn-custw"><div class="qn-cust"></div></div><div class="qn-front"></div><div class="qn-rvw"></div><div class="qn-rcw"></div></div></div><div class="qn-tp" style="display:none"></div><button class="qn-pz" data-q="pause" aria-label="Tạm dừng" title="Tạm dừng" style="display:none"></button><button class="qn-zoom" data-q="big" title="Phóng to / thu nhỏ cảnh" aria-label="Phóng to / thu nhỏ cảnh"></button><button class="qn-bk" data-q="appback" aria-label="Quay lại">←</button><button class="qn-nav l" data-q="navl" aria-label="Sang Quầy" style="display:none"></button><button class="qn-nav r" data-q="navr" aria-label="Sang Nhà bếp" style="display:none"></button></div><div class="qn-main"></div><div class="qn-peekw"></div></div>`);
    host = document.getElementById("qn"); document.body.classList.add("qn-full"); { document.querySelectorAll(".qn-dock").forEach((x) => x.remove()); const dk = document.createElement("div"); dk.className = "qn-dock"; document.body.appendChild(dk); dk.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (!b || !H[b.dataset.q]) return; Snd.play("tick"); H[b.dataset.q](b.dataset.v); }); } timers.forEach(clearTimeout); timers = []; TEST = 0;
    clearInterval(iv); lastTs = performance.now(); Mus.start();
    const fit = () => { if (!host) return; const bar = document.querySelector(".bar"); host.style.setProperty("--qn-bt", (bar ? Math.round(bar.getBoundingClientRect().height) - 1 : 60) + "px"); host.style.marginLeft = "0"; const r = host.getBoundingClientRect(); host.style.width = document.documentElement.clientWidth + "px"; host.style.marginLeft = -r.left + "px"; };
    fit(); window.addEventListener("resize", fit); window.addEventListener("resize", () => { if (host && G.view === "play") { try { rescene(); render(); } catch (e) {} } }); host._fit = fit;
    iv = setInterval(() => { if (host) { tick(performance.now()); Q().seen = Date.now(); } }, 250);
    document.getElementById("app")._cleanup = () => { document.body.classList.remove("qn-full", "qn-fsc"); document.querySelectorAll(".qn-dock").forEach((x) => x.remove()); timers.forEach(clearTimeout); timers = []; clearInterval(iv); Mus.stop(); if (host && host._fit) window.removeEventListener("resize", host._fit); host = null; try { Core.save(); } catch (e) {} };
    // kéo thả đồ ngoài sân và trong quán khi bật chế độ sắp xếp
    let drag = null;
    host.addEventListener("pointerdown", (e) => {
      if (!G.edit) return; const g = e.target.closest && e.target.closest("[data-mv]"); if (!g) return;
      const svg = g.ownerSVGElement, id = g.dataset.mv, m = mvOf(id), ctm = svg.getScreenCTM(); if (!ctm) return;
      let bb; try { bb = g.getBBox(); } catch (er) { bb = { x: 0, y: 0, width: 0, height: 0 }; }
      G.dragging = 1; drag = { id, k: 1 / ctm.a, sx: e.clientX, sy: e.clientY, x0: m.x, y0: m.y, lx: -bb.x, hx: 720 - bb.x - bb.width, ly: -40 - bb.y, hy: 290 - bb.y - bb.height }; e.preventDefault();
      G.sel = id; $(".qn-tabw").innerHTML = tabsHtml(); host.querySelectorAll("[data-mv]").forEach((n) => { if (n.dataset.mv === id) n.setAttribute("data-sel", "1"); else n.removeAttribute("data-sel"); });
      try { svg.setPointerCapture(e.pointerId); } catch (er) {}
    });
    host.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const x = Math.max(drag.lx, Math.min(drag.hx, drag.x0 + (e.clientX - drag.sx) * drag.k)), y = Math.max(drag.ly, Math.min(drag.hy, drag.y0 + (e.clientY - drag.sy) * drag.k));
      drag.x = x; drag.y = y; const g = host.querySelector(`[data-mv="${drag.id}"]`); if (g) g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    });
    const endDrag = () => { if (!drag) return; G.dragging = 0; if (drag.x != null) { mvSet(drag.id, { x: Math.round(drag.x), y: Math.round(drag.y) }); Core.save(); } drag = null; };
    host.addEventListener("pointerup", endDrag); host.addEventListener("pointercancel", endDrag);
    host.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList && e.target.classList.contains("qn-rin")) { if (e.target.classList.contains("qn-sin")) { e.preventDefault(); H.signsave(); return; } if (e.target.dataset.ck) { e.preventDefault(); cmSend(e.target.dataset.ck, e.target.value); return; } e.preventDefault(); sendReply(e.target.dataset.rid, e.target.value); } });
    host.addEventListener("change", (e) => {
      { const q = e.target.closest && e.target.closest(".qn-qin"); if (q) { H.ingset(q.dataset.ing + "|" + q.value); return; } }
      const i = e.target.closest && e.target.closest(".qn-pin"); if (!i) return;
      const v = parseFloat(String(i.value).replace(",", ".")), f = food(i.dataset.pid); if (!f) return;
      if (isFinite(v) && v > 0) Q().price[f.id] = Math.min(1e9, Math.max(500, Math.round(v * 1000)));
      Core.save(); render();
    });
    host.addEventListener("input", (e) => { const fs = e.target.closest && e.target.closest(".qn-fs"); if (fs) { const k = fs.dataset.fs, s = nz(fs.value.trim()); G.fsq = G.fsq || {}; G.fsq[k] = fs.value; let n = 0; host.querySelectorAll(`[data-fl="${k}"] [data-s]`).forEach((r) => { const hid = !!s && !r.dataset.s.includes(s); r.hidden = hid; if (!hid) n++; }); host.querySelectorAll(`[data-fl="${k}"] .qn-gp`).forEach((g) => { const any = !!g.querySelector("[data-s]:not([hidden])"); g.hidden = !!s && !any; g.classList.toggle("on", s ? any : !!(G.open || {})[g.dataset.g]); }); const em = host.querySelector(`[data-fe="${k}"]`); if (em) em.hidden = !s || n > 0; return; } const i = e.target.closest && e.target.closest(".qn-msi"); if (!i) return; G.msearch = i.value; menuRepaint(); });
    host.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (!b || b.disabled) return; if (b.dataset.q !== "cook") Snd.play("tick"); const k = b.dataset.q; if (k === "cook") { e.stopPropagation(); cookTap(b.dataset.k, b.dataset.v); return; } if (!H[k]) return; e.stopPropagation(); H[k](b.dataset.v); });
    const d = dayObj();
    G.view = d.ph === "open" ? "play" : "hub"; G.mode = "day"; G.combo = 0; G.busy = 0; G.c = null; G.o = null; G.paused = d.ph === "open" ? 1 : 0;
    G.space = "out"; rescene(); render();
  }
  // ---------- Xem quán của người khác (chỉ xem), và chủ ứng dụng chỉnh cấp / vàng ----------
  const SNAP_KEYS = ["foods", "up", "decor", "decorIn", "tools", "staff", "vip", "vipW", "vipD", "yard", "reno", "renoOwn", "signName", "name", "mv", "price"];
  function snapshot() {
    const q = Q(), o = { v: 1, name: qName(), lv: lv(), gold: Math.round(q.gold), xp: q.xp || 0, day: (q.day && q.day.n) || 1, served: q.stats.served, stars: q.stats.stars };
    SNAP_KEYS.forEach((k) => { if (q[k] != null) o[k] = JSON.parse(JSON.stringify(q[k])); });
    return o;
  }
  function adminSet(l, g) {
    const q = Q();
    if (l != null && isFinite(l)) q.xp = need(Math.max(1, Math.min(D.maxLevel, Math.round(l))));
    if (g != null && isFinite(g)) q.gold = Math.max(0, Math.round(g));
    Core.save();
  }
  const adminApply = (rows) => { (rows || []).forEach((r) => adminSet(r.lv, r.gold)); };
  function visit(snap, nick) {
    if (!snap || typeof snap !== "object" || !D) return;
    const realQ = Core.S.quan, realSave = Core.save, g0 = Object.assign({}, G), sc = {}; let rooms = [];
    try {
      Core.S.quan = JSON.parse(JSON.stringify(snap)); Core.save = () => {};
      Object.assign(G, { c: null, o: null, arr: 0, arrLeg: 0, pay: 0, payPlan: null, carry: 0, kitW: 0, sv: 0, vleg: 0, stage: "order", edit: 0, vz: null, pk: [], leaveT: 0, lateT: 0, plate: 0, chefT0: 0, chefEnd: 0, tkPick: 0, cookBusy: 0, chat: null, tray: [], jobs: [], busy: 0, mode: "day", wt: 0, chefX: null });
      const q = Q(); q.day.ph = "day"; q.day.t = 780; rooms = (q.vip || []).slice();
      const mk = (id, fn, sp, vz) => { try { G.space = sp; G.vz = vz || null; sc[id] = fn(); } catch (e) { sc[id] = ""; } };
      mk("ctr", counterSvg, "ctr"); mk("kit", kitchenSvg, "kit");
      rooms.forEach((id) => mk("v_" + id, vipSvg, "vip", id));
    } finally {
      Core.S.quan = realQ; Core.save = realSave;
      Object.keys(G).forEach((k) => { if (!(k in g0)) delete G[k]; }); Object.assign(G, g0);
    }
    const tabs = [["ctr", "Quầy"], ["kit", "Nhà bếp"]].concat(rooms.map((id) => ["v_" + id, (VIPR.find((x) => x[0] === id) || [0, id])[1]]));
    const ns = Object.values(snap.staff || {}).reduce((s, v) => s + (+v || 0), 0), nm = snap.name || "Thủ Kinh Tiểu Quán";
    const el = document.createElement("div"); el.className = "qv"; el.setAttribute("role", "dialog");
    const show = (id) => { el.querySelector(".qv-sc").innerHTML = sc[id] || `<p class="qv-no">Không vẽ được khu này.</p>`; el.querySelectorAll(".qv-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.t === id)); };
    el.innerHTML = `<div class="qv-box"><div class="qv-h"><div><b>${esc(nm)}</b><small>Quán của ${esc(nick || "người chơi")} · chỉ xem</small></div><button type="button" class="qv-x" aria-label="Đóng">✕</button></div>
      <div class="qv-info"><span>Cấp <b>${+snap.lv || 1}</b></span><span>Vàng <b>${esc(fm(snap.gold || 0))}</b></span><span>Ngày <b>${+snap.day || 1}</b></span><span>Khách đã phục vụ <b>${+snap.served || 0}</b></span><span>Bàn <b>${(snap.up && snap.up.table) || 0}</b></span><span>Phòng VIP <b>${rooms.length}</b></span><span>Nhân viên <b>${ns}</b></span></div>
      <div class="qv-tabs">${tabs.map(([id, t]) => `<button type="button" data-t="${id}">${esc(t)}</button>`).join("")}</div><div class="qv-sc"></div></div>`;
    const close = () => { el.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest(".qv-x")) return close(); const b = e.target.closest("[data-t]"); if (b) show(b.dataset.t); });
    document.addEventListener("keydown", onKey); document.body.appendChild(el); show("ctr");
  }
  function card() {
    const l = lv(), q = Q();
    return `<button class="opt-card quan" data-act="quan"><i class="wm">${ic("store")}</i><b>${esc(qName())}</b><span>Quản lý quán ăn, học gọi món và nấu ăn</span><small>Cấp ${l} · Ngày ${q.day.n} · ${q.stats.served} khách đã phục vụ</small></button>`;
  }
  function register() { if (window.AppHook) AppHook.actions.quan = open; }
  return { open, card, merge, register, snapshot, visit, adminSet, adminApply, level: lv, _g: G, _bg: { canBg: () => canBg(), start: () => bgStart(), tick: (dt) => bgTick(dt) }, _jar: jar, _inc: INC, _ask: makeAsk, _startAsk: startAsk };
})();
window.Quan = Quan;
