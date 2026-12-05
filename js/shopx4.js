// Đồ mới (phần 4): chia đều 5 bậc độ hiếm cho từng loại đồ và thêm đồ VIP cho các loại còn thiếu. Tải sau shopx3.js, trước app.js.
// ---------- Chia lại giá theo bậc độ hiếm (Thường <120, Ít gặp 120-199, Hiếm 200-299, Cực hiếm 300-449, Huyền thoại >=450) ----------
window.SHOPX_PRICE = function (SHOP) {
  const RANGE = [[60, 110], [120, 190], [200, 290], [300, 440], [450, 800]], CUT = [0.15, 0.35, 0.58, 0.78];
  const groups = {};
  SHOP.forEach((it) => { if (!it.kind || it.vip || !(it.price > 0)) return; (groups[it.kind === "mascot" ? it.sec : it.kind] = groups[it.kind === "mascot" ? it.sec : it.kind] || []).push(it); });
  Object.values(groups).forEach((list) => {
    const sorted = list.map((it, i) => [it, i]).sort((a, b) => a[0].price - b[0].price || a[1] - b[1]).map((x) => x[0]), n = sorted.length, tiers = [[], [], [], [], []];
    sorted.forEach((it, j) => { const q = (j + 0.5) / n; tiers[CUT.filter((c) => q >= c).length].push(it); });
    tiers.forEach((arr, t) => arr.forEach((it, i) => { const [lo, hi] = RANGE[t]; it.price = Math.round((lo + ((hi - lo) * (i + 1)) / (arr.length + 1)) / 10) * 10; }));
  });
};

// ---------- Đồ VIP mới: mỗi loại có ít nhất một món độc quyền (gói Hành Giả = bậc 1, Đại Thánh = bậc 2) ----------
(function () {
  const T1 = 1, T2 = 2;
  const vip = (kind, id, tier) => { if (typeof Avatar === "undefined") return; if (Avatar.VIP_ONLY) Avatar.VIP_ONLY.add(kind + ":" + id); if (Avatar.VIP_TIER) Avatar.VIP_TIER[kind + ":" + id] = tier; };
  const G1 = "", G2 = "";
  const tag = (t) => (t === T2 ? G2 : G1);
  const L = []; // [kind, tab, section, id, name, desc, tier]
  const V = window.SHOPX_VIPS = []; // danh sách đồ VIP để trang "Quyền lợi các gói" liệt kê: [loại, tên, bậc]
  const KIND_VN = { fruit: "Quả", blade: "Vết chém", scene: "Khung cảnh", back: "Mặt lưng bài", rain: "Kiểu mưa", btn: "Nút bấm", card: "Khung câu hỏi", gbg: "Hình nền", monsters: "Yêu quái", hammer: "Búa", rate: "Ký hiệu đánh giá", hscene: "Cảnh nền trang đầu", unit: "Kiểu Unit", skin: "Giao diện", mascot: "Linh vật", sound: "Âm thanh", fx: "Hiệu ứng", balloon: "Bóng bay", flag: "Cờ", intro: "Lời chào", hat: "Mũ", glass: "Kính", wing: "Cánh", pet: "Thú cưng", hand: "Vật cầm tay", prop: "Đạo cụ", frame: "Khung ảnh", aura: "Hào quang", pbg: "Nền ảnh", robe: "Trang phục", plate: "Bảng tên", badge: "Huy hiệu" };
  const reg = (kind, tab, sec, id, name, desc, tier) => { vip(kind, id, tier); V.push([KIND_VN[kind] || kind, name, tier]); L.push([kind, tab, sec, id, "" + name, desc + tag(tier), tier]); };

  // Ký hiệu đánh giá
  if (typeof RateStyles !== "undefined" && RateStyles.S) {
    const P = (on, d, fill, stroke, sw = 1.3) => `<path d="${d}" fill="${on ? fill : "none"}" stroke="${on ? stroke : "currentColor"}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${on ? "" : 'opacity=".55"'}/>`;
    const addR = (id, f) => { RateStyles.S[id] = [f, "0 0 24 24"]; };
    addR("vip-bao-ngoc", (on) => P(on, "M12 2 21 7v10l-9 5-9-5V7z", "#c58bff", "#5a2a9a") + (on ? '<path d="M12 2v20M3 7l18 10M21 7 3 17" stroke="#fff" stroke-width=".8" opacity=".6" fill="none"/>' : ""));
    addR("vip-kim-thien", (on) => P(on, "M12 1.5 14.2 7.3 20.4 5.6 17.5 11 22.5 14.5 16.5 15.5 15.8 21.8 12 17.5 8.2 21.8 7.5 15.5 1.5 14.5 6.5 11 3.6 5.6 9.8 7.3Z", "#ffd23f", "#a87a00") + (on ? '<circle cx="12" cy="12" r="3" fill="#fff6c0" stroke="#a87a00" stroke-width="1"/>' : ""));
    RateStyles.LIST.push(["vip-bao-ngoc", "Bảo ngọc", "Viên ngọc tím cắt giác." + G1, 0], ["vip-kim-thien", "Kim thiên", "Mặt trời vàng nhiều tia." + G2, 0]);
    vip("rate", "vip-bao-ngoc", T1); vip("rate", "vip-kim-thien", T2);
  }
  // Kiểu trang Unit
  if (typeof UnitStyles !== "undefined" && UnitStyles.BODY) {
    const gd = (i) => `<defs><radialGradient id="lg${i}" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>`;
    UnitStyles.BODY["vip-ngoc-bich"] = (i) => `${gd(i)}<path d="M40 4V14" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M26 16H54L72 38V80L54 104H26L8 80V38Z"/><ellipse class="gl" cx="40" cy="60" rx="26" ry="34" fill="url(#lg${i})"/><path class="rb" d="M26 16 40 38 54 16M8 38H72M8 80H72M40 38V104" fill="none"/><circle cx="40" cy="60" r="8" class="cp"/>`;
    UnitStyles.BODY["vip-bao-thap"] = (i) => `${gd(i)}<path d="M40 2V12" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M40 12 58 30H22ZM18 34H62L70 54H10ZM12 58H68L76 82H4ZM8 86H72V104H8Z"/><ellipse class="gl" cx="40" cy="58" rx="28" ry="38" fill="url(#lg${i})"/><path class="rb" d="M22 30H58M10 54H70M4 82H76" fill="none"/><circle cx="40" cy="95" r="4" class="cp"/>`;
    UnitStyles.LIST.push(["vip-ngoc-bich", "Ngọc bích", "Đèn ngọc tám cạnh phát sáng." + G1, 0], ["vip-bao-thap", "Bảo tháp", "Bảo tháp nhiều tầng treo cao." + G2, 0]);
    vip("unit", "vip-ngoc-bich", T1); vip("unit", "vip-bao-thap", T2);
  }
  // Bộ yêu quái, búa
  if (typeof Art !== "undefined" && Art.COL) Object.assign(Art.COL, { "vip-hoang-kim": ["#ffd84d", "#f2b01a", "#fff3a0", "#c8861a"], "vip-ngan-ha": ["#9b5de5", "#3fa8e0", "#e8e0ff", "#5a2a9a"] });
  if (window.HAM_SKIN) Object.assign(window.HAM_SKIN, { "vip-hoang-long": { head: "#ffd84d", band: "#c0392b", handle: "#5a1a14" }, "vip-ngan-ha": { head: "#7a5aff", band: "#6ad0ff", handle: "#2a1f48" } });
  reg("monsters", "game", "Bộ yêu quái (Đập, Đấu, Đua Mây, Boss, Vượt ải)", "vip-hoang-kim", "Yêu quái hoàng kim", "Đội quân yêu quái vàng óng lấp lánh.", T1);
  reg("monsters", "game", "Bộ yêu quái (Đập, Đấu, Đua Mây, Boss, Vượt ải)", "vip-ngan-ha", "Yêu quái ngân hà", "Đội quân yêu quái tím xanh như dải ngân hà.", T2);
  reg("hammer", "game", "Búa Đập Yêu Quái", "vip-hoang-long", "Búa Hoàng Long", "Đầu búa vàng, dải đỏ như rồng vàng.", T1);
  reg("hammer", "game", "Búa Đập Yêu Quái", "vip-ngan-ha", "Búa Ngân Hà", "Đầu búa tím lam phát sáng.", T2);
  // Vết chém, âm thanh, hiệu ứng
  if (typeof Fx !== "undefined") {
    if (Fx.BLADES) Object.assign(Fx.BLADES, {
      "vip-hoang-long": { c: ["rgba(255,190,40,0)", "#ffb81f", "#fff3b0"], glow: "#ff8a00", w: 15, spark: "#ffe27a", jitter: 2 },
      "vip-cau-vong": { c: ["rgba(255,80,140,0)", "#ff5a9a", "#c8f0ff"], glow: "#9b7aff", w: 13, spark: "#ffffff", jitter: 3 },
    });
    if (Fx.addPack) {
      const run = (arr, f) => arr.forEach(f);
      Fx.addPack("vip-chuong-vang", {
        ok: (c, T, N, st, r0) => run([0, 4, 7, 12], (s, i) => { T("sine", st(r0 * 2, s), st(r0 * 2, s), 0.5, 0.1, i * 0.06); T("triangle", st(r0 * 4, s), st(r0 * 4, s), 0.2, 0.03, i * 0.06); }),
        bad: (T) => { T("sine", 220, 196, 0.6, 0.14); T("triangle", 233, 208, 0.6, 0.1, 0.08); },
        win: (T, N, st) => run([0, 4, 7, 12, 16, 19, 24], (s, i) => { T("sine", st(659.25, s), st(659.25, s), 0.7, 0.08, i * 0.08); T("triangle", st(1318.5, s), st(1318.5, s), 0.3, 0.03, i * 0.08); }),
        tick: (T) => T("sine", 1568, 1568, 0.1, 0.06),
      });
      Fx.addPack("vip-dan-huyen", {
        ok: (c, T, N, st, r0) => run([0, 3, 7, 10], (s, i) => T("sawtooth", st(r0, s), st(r0, s) * 0.995, 0.3, 0.05, i * 0.05)),
        bad: (T) => { T("sawtooth", 147, 131, 0.5, 0.1); T("sine", 73, 65, 0.5, 0.14); },
        win: (T, N, st) => run([0, 4, 7, 11, 14, 19], (s, i) => { T("sawtooth", st(392, s), st(392, s), 0.5, 0.05, i * 0.09); T("sine", st(784, s), st(784, s), 0.5, 0.06, i * 0.09); }),
        tick: (T) => T("triangle", 1319, 1250, 0.09, 0.07),
      });
    }
    if (Fx.FXK) Object.assign(Fx.FXK, { "vip-vuong-mien": "crown", "vip-kim-cuong": "gem" });
  }
  reg("blade", "game", "Vết chém (Chém Hoa Quả)", "vip-hoang-long", "Hoàng long", "Vệt vàng rực rỡ to bản, tia vàng tung tóe.", T1);
  reg("blade", "game", "Vết chém (Chém Hoa Quả)", "vip-cau-vong", "Cầu vồng thần", "Vệt hồng tím lung linh, tia sáng trắng.", T2);
  reg("sound", "char", "Gói âm thanh", "vip-chuong-vang", "Chuông vàng", "Tiếng chuông vàng ngân vang quý phái.", T1);
  reg("sound", "char", "Gói âm thanh", "vip-dan-huyen", "Đàn huyền", "Tiếng đàn dây trầm ấm đầy huyền bí.", T2);
  reg("fx", "char", "Gói hiệu ứng khi trả lời đúng", "vip-vuong-mien", "Mưa vương miện", "Những chiếc vương miện vàng nhỏ bay lên.", T1);
  reg("fx", "char", "Gói hiệu ứng khi trả lời đúng", "vip-kim-cuong", "Mưa kim cương", "Kim cương xanh lấp lánh bắn tung.", T2);
  // Nút bấm, khung câu hỏi, kiểu mưa, mặt lưng quân bài (CSS trong style.css)
  reg("btn", "game", "Kiểu nút bấm (các trò trắc nghiệm)", "vip-hoang-gia", "Hoàng gia", "Nút tím đậm viền vàng, ánh kim.", T1);
  reg("btn", "game", "Kiểu nút bấm (các trò trắc nghiệm)", "vip-ngan-ha-b", "Ngân hà", "Nút xanh đêm đầy sao, viền cầu vồng.", T2);
  reg("card", "game", "Khung câu hỏi", "vip-hoang-gia-c", "Hoàng gia", "Khung tím đậm viền vàng kép.", T1);
  reg("card", "game", "Khung câu hỏi", "vip-bao-thach-c", "Bảo thạch", "Khung đá quý đổi màu chuyển động.", T2);
  reg("rain", "game", "Kiểu mưa (Mưa Chữ)", "vip-vang-r", "Thỏi vàng", "Chữ rơi trên thỏi vàng sáng bóng.", T1);
  reg("rain", "game", "Kiểu mưa (Mưa Chữ)", "vip-ngoc-r", "Bảo ngọc", "Chữ rơi trong viên ngọc tím phát sáng.", T2);
  reg("back", "game", "Mặt lưng quân bài (Lật Bài)", "vip-phung", "Phượng hoàng", "Chữ 凤 trên nền đỏ vàng quý phái.", T1);
  reg("back", "game", "Mặt lưng quân bài (Lật Bài)", "vip-de", "Đế vương", "Chữ 帝 trên nền tím vàng uy nghiêm.", T2);
  Object.assign(window.SHOPX_BACK = window.SHOPX_BACK || {}, { "vip-phung": "凤", "vip-de": "帝" });

  // Bóng bay, cờ hiệu, lời chào (đồ thời trang)
  if (typeof Avatar !== "undefined" && Avatar.ITEMS) {
    const I = Avatar.ITEMS, push = (kind, arr) => { if (I[kind]) arr.forEach((x) => { if (!I[kind].some((y) => y[0] === x[0])) I[kind].push(x); }); };
    push("balloon", [["vip-sao-vang", "Bóng sao hoàng kim", "Ngôi sao vàng óng ánh." + G1, 0, ["#ffe27a", "#c8861a", "star"]], ["vip-tim-ngoc", "Bóng tim bảo ngọc", "Trái tim tím lấp lánh." + G2, 0, ["#c58bff", "#5a2a9a", "heart"]]]);
    push("flag", [["vip-de", "Cờ chữ Đế", "Cờ tím chữ 帝 vàng óng." + G1, 0, ["#3a1f66", "#ffd84d", "帝"]], ["vip-long", "Cờ chữ Long", "Cờ đỏ chữ 龙 uy lực." + G2, 0, ["#a8201a", "#ffe27a", "龙"]]]);
    push("intro", [["vip-dai-thanh", "Đại Thánh giáng lâm", "Câu chào hào khí." + G1, 0, "Tề Thiên Đại Thánh đã đến! Ai dám thách đấu?"], ["vip-hoang-de", "Hoàng đế", "Câu chào uy nghiêm." + G2, 0, "Trẫm đã học xong bài hôm nay!"]]);
    [["balloon", "vip-sao-vang"], ["balloon", "vip-tim-ngoc"], ["flag", "vip-de"], ["flag", "vip-long"], ["intro", "vip-dai-thanh"], ["intro", "vip-hoang-de"]].forEach(([k, id], i) => { const it = I[k].find((y) => y[0] === id); if (it) V.push([KIND_VN[k], it[1].replace(/^/, ""), i % 2 ? T2 : T1]); });
    vip("balloon", "vip-sao-vang", T1); vip("balloon", "vip-tim-ngoc", T2); vip("flag", "vip-de", T1); vip("flag", "vip-long", T2); vip("intro", "vip-dai-thanh", T1); vip("intro", "vip-hoang-de", T2);
  }

  [["Mũ", "Mão Bạch Ngọc", T1], ["Kính", "Kính kim cương", T1], ["Cánh", "Cánh hoàng kim", T2], ["Thú cưng", "Rồng vàng nhỏ", T2], ["Vật cầm tay", "Trượng ngọc thần", T1], ["Hào quang", "Hào quang ngân hà", T2], ["Đạo cụ", "Lầu son", T1], ["Nền ảnh", "Nền ngân hà", T2], ["Khung ảnh", "Khung bảo thạch", T1],
    ["Linh vật", "Rồng đội vương miện", T1], ["Linh vật", "Hổ vương", T2], ["Linh vật", "Chú tiểu hào quang", T1], ["Linh vật", "Cậu bé lửa vương", T2], ["Linh vật", "Hoàng đế", T1], ["Linh vật", "Thần tiên", T2], ["Linh vật", "Hoàng hậu", T1], ["Linh vật", "Tiên nữ", T2]].forEach((x) => V.push(x));
  // Linh vật VIP: bản vương miện của vài nhân vật có sẵn
  const prevMascot = window.SHOPX_MASCOT;
  window.SHOPX_MASCOT = function (mkSet) {
    const out = typeof prevMascot === "function" ? prevMascot(mkSet) : [];
    if (typeof Fx === "undefined" || !Fx.CHARS) return out;
    const C = Fx.CHARS, SK = (typeof Avatar !== "undefined" && Avatar.SKIN) || {};
    const crown = '<path d="M22 14 24 2 32 9 40 0 48 9 56 2 58 14Z" fill="#ffd84d" stroke="#8a5a00" stroke-width="2" stroke-linejoin="round"/><circle cx="40" cy="8" r="2.4" fill="#e8304a"/>';
    const halo = '<ellipse cx="40" cy="6" rx="22" ry="5" fill="none" stroke="#ffd84d" stroke-width="3.5"/>';
    const mk = (id, base, deco) => { if (!C[base]) return false; C[id] = Object.assign({}, C[base], { front: (C[base].front || "") + deco }); SK[id] = SK[base] || C[base].fur; return true; };
    const add = (sec, id, base, deco, name, desc, tier) => { if (!mk(id, base, deco)) return; vip("mascot", id, tier); out.push(...mkSet("char", sec, "mascot", [[id, "" + name, desc + tag(tier), 0]])); };
    add("Mười hai con giáp", "vip-rong-vuong", "rong", crown, "Rồng đội vương miện", "Rồng đội vương miện vàng.", T1);
    add("Mười hai con giáp", "vip-ho-vuong", "ho", crown, "Hổ vương", "Hổ đội vương miện vàng.", T2);
    add("Linh vật nhân vật", "vip-tangseng-phat", "tangseng", halo, "Chú tiểu hào quang", "Chú tiểu có vầng hào quang vàng.", T1);
    add("Linh vật nhân vật", "vip-honghai-vuong", "honghai", crown, "Cậu bé lửa vương", "Cậu bé lửa đội vương miện.", T2);
    add("Nhân vật nam", "vip-nam-hoang-de", "tocvang-nam", crown, "Hoàng đế", "Chàng trai tóc vàng đội vương miện.", T1);
    add("Nhân vật nam", "vip-nam-than-tien", "tocbac-nam" in C ? "tocbac-nam" : "toctim-nam", halo, "Thần tiên", "Chàng trai có vầng hào quang.", T2);
    add("Nhân vật nữ", "vip-nu-hoang-hau", "tocvang-nu", crown, "Hoàng hậu", "Cô gái tóc vàng đội vương miện.", T1);
    add("Nhân vật nữ", "vip-nu-than-tien", "tocbac-nu", halo, "Tiên nữ", "Cô gái tóc bạc có vầng hào quang.", T2);
    return out;
  };

  // Quả VIP (chém hoa quả): FRUITS có thuộc tính vip = bậc gói tối thiểu
  if (typeof FRUITS !== "undefined" && typeof _fr === "function" && typeof _st !== "undefined") {
    FRUITS["vip-dao-vang"] = { name: "Đào vàng", juice: "#ffd84d", price: 0, vip: T1, svg: _fr(`<path d="M32 12c-14 0-22 12-20 24 2 12 12 18 20 18s18-6 20-18c2-12-6-24-20-24z" fill="#ffd84d" ${_st}/><path d="M32 12c-4 8-4 24 0 42" fill="none" stroke="#c8861a" stroke-width="2"/><path d="M32 12c2-6 8-9 14-8-1 6-6 10-14 8z" fill="#58b368" ${_st}/><circle cx="22" cy="28" r="2" fill="#fff"/><circle cx="44" cy="40" r="1.6" fill="#fff"/>`) };
    FRUITS["vip-bao-ngoc"] = { name: "Quả bảo ngọc", juice: "#c58bff", price: 0, vip: T2, svg: _fr(`<path d="M32 8 52 22v22L32 58 12 44V22z" fill="#c58bff" ${_st}/><path d="M32 8v50M12 22l40 22M52 22 12 44" stroke="#fff" stroke-width="1.4" opacity=".6" fill="none"/><path d="M32 8c2-4 7-6 12-5-1 5-6 8-12 5z" fill="#58b368" ${_st}/>`) };
    reg("fruit", "game", "Quả cho Chém Hoa Quả (đào, cam, táo, chuối có sẵn)", "vip-dao-vang", "Đào vàng", "Đào tiên vàng óng ánh.", T1);
    reg("fruit", "game", "Quả cho Chém Hoa Quả (đào, cam, táo, chuối có sẵn)", "vip-bao-ngoc", "Quả bảo ngọc", "Quả ngọc tím cắt giác.", T2);
  }
  // Khung cảnh sau trò chơi (nền CSS .sc-<id>), cảnh nền động trang đầu (palette CSS trong hero.css), hình nền và giao diện mới
  window.SHOPX_SCENE_BG = { "vip-hoang-kim": "linear-gradient(#3a1f66, #ffd166)", "vip-ngoc-bich": "linear-gradient(#bff7de, #17a58a)" };
  reg("scene", "game", "Khung cảnh sau trò chơi", "vip-hoang-kim", "Hoàng kim", "Nền tím vàng lấp lánh như cung điện.", T1);
  reg("scene", "game", "Khung cảnh sau trò chơi", "vip-ngoc-bich", "Ngọc bích", "Nền xanh ngọc mát mắt, ánh sáng nhẹ.", T2);
  reg("hscene", "look", "Cảnh nền động ở trang đầu (tab Học)", "hoangcung", "Hoàng cung", "Đêm hoàng cung tím vàng, đèn trời và pháo hoa.", T1);
  reg("hscene", "look", "Cảnh nền động ở trang đầu (tab Học)", "ngocthach", "Ngọc thạch", "Núi xanh ngọc, cánh hoa lấp lánh bay.", T2);
  if (typeof Skins !== "undefined" && Skins.ARTS && Skins.SKINS) {
    const svgW = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
    const stars = (n, seed) => { let s = "", r = seed; for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; const x = (r % 800), y = ((r >> 3) % 420), z = 0.8 + (r % 17) / 10; s += `<circle cx="${x}" cy="${y}" r="${z.toFixed(1)}" fill="#fff" opacity="${(0.4 + (r % 60) / 100).toFixed(2)}"/>`; } return s; };
    Skins.ARTS["vip-hoang-cung"] = { name: "Hoàng cung", svg: () => svgW(`<defs><linearGradient id="vh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0f3a"/><stop offset="1" stop-color="#6a3a88"/></linearGradient></defs><rect width="800" height="600" fill="url(#vh)"/>${stars(60, 5)}<circle cx="400" cy="200" r="90" fill="#ffd166" opacity=".25"/><path d="M300 440h200v-90l-100-70-100 70zM330 440v-60h140v60z" fill="#f2b01a" stroke="#8a5a00" stroke-width="3"/><path d="M0 600V470l140-40 120 30 140-50 140 50 120-30 140 40v130z" fill="#2a1a4a"/>`) };
    Skins.ARTS["vip-ngoc-ha"] = { name: "Dải ngọc", svg: () => svgW(`<defs><linearGradient id="vn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e1c3a"/><stop offset=".5" stop-color="#3a1a78"/><stop offset="1" stop-color="#0c4a5a"/></linearGradient></defs><rect width="800" height="600" fill="url(#vn)"/>${stars(90, 9)}<ellipse cx="400" cy="300" rx="560" ry="70" fill="#9bd8ff" opacity=".12" transform="rotate(-24 400 300)"/><ellipse cx="400" cy="300" rx="480" ry="34" fill="#ff9ad8" opacity=".12" transform="rotate(-24 400 320)"/>`) };
    Skins.ARTS["vip-ho-ngoc"] = { name: "Hồ ngọc", svg: () => svgW(`<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff8ee"/><stop offset="1" stop-color="#8fe0c4"/></linearGradient></defs><rect width="800" height="600" fill="url(#vg)"/><circle cx="620" cy="120" r="52" fill="#fffbe0" opacity=".9"/><path d="M0 600V380l120-90 100 60 140-120 120 100 100-60 220 110v200z" fill="#4fbf9c" opacity=".7"/><path d="M0 600V470l160-70 130 60 150-90 140 70 220-50v210z" fill="#1d9a7a" opacity=".8"/><path d="M0 520q100-30 200 0t200 0 200 0 200 0v80H0z" fill="#bff7de" opacity=".7"/>`) };
    if (Skins.FX && Skins.FX["thien-cung"]) { Skins.FX["vip-hoang-cung"] = Skins.FX["thien-cung"]; Skins.FX["vip-ngoc-ha"] = Skins.FX["dem-sao"] || Skins.FX["thien-cung"]; Skins.FX["vip-ho-ngoc"] = Skins.FX["rung"] || Skins.FX["thien-cung"]; }
    const base = Skins.SKINS["cuc-quang"] && Skins.SKINS["cuc-quang"].vars;
    if (base && base.l) {
      const over = (o) => ({ l: Object.assign({}, base.l, o), d: Object.assign({}, base.d, o) });
      Skins.SKINS["vip-hoang-kim"] = { name: "Hoàng Kim", seal: "皇", sub: "皇宫", art: "vip-hoang-cung", hero: "hoangcung", dots: ["#ffd166", "#6a3a88", "#1c0f3a"], vars: over({ "--bg": "#1c1033", "--card": "#2a1a4a", "--fg": "#fff3d0", "--muted": "#c8b0e8", "--line": "#4a3270", "--red": "#ffd166", "--gold": "#ffd166", "--sky": "#2f2058", "--mint": "#27414a", "--lav": "#3a2a62", "--peach": "#4a3340", "--lemon": "#4a4430", "--field1": "#2f2058", "--field2": "#3f2c72", "--review-bg": "#3a2a62", "--review-fg": "#ffe9a8", "--on-red": "#2a1a00" }) };
      Skins.SKINS["vip-ngoc-bich"] = { name: "Ngọc Bích", seal: "玉", sub: "翡翠", art: "vip-ho-ngoc", hero: "ngocthach", dots: ["#17a58a", "#e8b04a", "#dff8ee"], vars: { l: Object.assign({}, base.l, { "--bg": "#f0fbf6", "--card": "#ffffff", "--fg": "#16403a", "--muted": "#6a9a92", "--line": "#cfe9e3", "--red": "#17a58a", "--gold": "#e8b04a", "--sky": "#dcf3ee", "--mint": "#d9f2ea", "--lav": "#e5eefb", "--peach": "#fdebd7", "--lemon": "#fff3cf", "--field1": "#cdeee4", "--field2": "#f0fbf7", "--review-bg": "#d7f3ea", "--review-fg": "#0f6a58", "--on-red": "#ffffff", "color-scheme": "light" }), d: Object.assign({}, base.d, { "--red": "#5fe0c0", "--gold": "#e8b04a" }) } };
      reg("skin", "look", "Giao diện mới", "vip-hoang-kim", "Hoàng Kim", "Giao diện tím đêm điểm vàng, nền hoàng cung.", T1);
      reg("skin", "look", "Giao diện mới", "vip-ngoc-bich", "Ngọc Bích", "Giao diện xanh ngọc sáng, nền hồ ngọc.", T2);
    }
    reg("gbg", "game", "Hình nền trò chơi", "vip-hoang-cung", "Hoàng cung", "Cung điện vàng dưới trời sao tím.", T1);
    reg("gbg", "game", "Hình nền trò chơi", "vip-ngoc-ha", "Dải ngọc", "Ngân hà tím xanh lấp lánh.", T2);
  }

  (window.SHOPX_LISTS = window.SHOPX_LISTS || []).push((mkSet) => {
    const by = {};
    L.forEach(([kind, tab, sec, id, name, desc]) => { const k = tab + "|" + sec + "|" + kind; (by[k] = by[k] || []).push([id, name, desc, 0]); });
    return Object.entries(by).flatMap(([k, arr]) => { const [tab, sec, kind] = k.split("|"); return mkSet(tab, sec, kind, arr); });
  });
})();
