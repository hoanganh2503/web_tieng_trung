// Đồ mới cho cửa hàng thời trang: mũ, kính, cánh, thú cưng, vật cầm tay, bóng bay, hào quang, đạo cụ nền, cờ, nền ảnh, khung và nhóm đồ VIP.
// Tất cả vẽ bằng SVG phẳng (không ảnh ngoài), thêm vào Avatar.ITEMS trước khi cửa hàng được dựng. Mỗi mục: [id, tên, mô tả, giá, hình].
(function () {
  if (typeof Avatar === "undefined" || !Avatar.ITEMS) return;
  const I = Avatar.ITEMS;
  const S = (f, s, w) => `fill="${f}" stroke="${s}" stroke-width="${w || 2}" stroke-linejoin="round"`;
  const add = (kind, arr) => { const have = new Set(I[kind].map((x) => x[0])); arr.forEach((x) => { if (!have.has(x[0])) I[kind].push(x); }); };
  const heart = (cx, cy, k, f, s) => `<path transform="translate(${cx} ${cy}) scale(${k})" d="M0 8 C-14 -4 -9 -14 0 -7 C9 -14 14 -4 0 8Z" ${S(f, s, 1.4 / k)}/>`;
  const star = (cx, cy, r, f, s) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" ${S(f, s, 1.4)}/>`; };
  const flower = (cx, cy, r, petal, mid) => { let g = ""; for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5; g += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${(r * 0.8).toFixed(1)}" fill="${petal}"/>`; } return g + `<circle cx="${cx}" cy="${cy}" r="${(r * 0.6).toFixed(1)}" fill="${mid}"/>`; };
  // chùm lông / cánh hoa tỏa ra từ điểm bám của cánh (42,100) ở lưới 120x170
  const fan = (angles, rx, ry, f, s, op) => `<g transform="translate(42 100)" opacity="${op || 1}">${angles.map((a, i) => `<ellipse cx="${-rx}" cy="0" rx="${rx}" ry="${ry}" transform="rotate(${a})" fill="${Array.isArray(f) ? f[i % f.length] : f}" stroke="${s}" stroke-width="1.6"/>`).join("")}</g>`;
  const rise = (inner, dur, delay, dy) => `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 ${dy || -34}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/>${inner}</g>`;
  const fall = (inner, dur, delay) => rise(inner, dur, delay, 46);
  const spin = (inner, cx, cy, dur) => `<g>${inner}<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="${dur}s" repeatCount="indefinite"/></g>`;

  // ---------- Mũ (lưới 80x80) ----------
  add("hat", [
    ["no-sakura", "Cài hoa anh đào", "Dải băng hồng điểm ba đóa anh đào đung đưa.", 110, `<path d="M10 28 Q40 14 70 28" fill="none" stroke="#e86a92" stroke-width="5" stroke-linecap="round"/><g class="fbsway">${flower(56, 18, 5, "#ffc2d6", "#ffd84d")}${flower(66, 24, 4, "#ffb3c8", "#ffd84d")}${flower(47, 16, 4, "#ffd6e2", "#ffd84d")}</g>`],
    ["tai-meo", "Bờm tai mèo", "Bờm đen có đôi tai mèo, trong tai màu hồng.", 120, `<path d="M10 30 Q40 16 70 30" fill="none" stroke="#3a3a46" stroke-width="5" stroke-linecap="round"/><path d="M12 24 L16 -2 L32 16Z" ${S("#3a3a46", "#16161e")}/><path d="M68 24 L64 -2 L48 16Z" ${S("#3a3a46", "#16161e")}/><path d="M17 18 L19 6 L26 14Z M63 18 L61 6 L54 14Z" fill="#ff9ab8"/>`],
    ["phu-thuy", "Mũ phù thủy", "Chiếc mũ nhọn màu tím điểm ngôi sao nhấp nháy.", 190, `<ellipse cx="40" cy="28" rx="35" ry="7" ${S("#3a2a66", "#1c1238")}/><path d="M22 28 Q30 10 42 -16 Q50 8 58 28Z" ${S("#4b3a8c", "#1c1238")}/><rect x="23" y="20" width="35" height="6" fill="#f2c230"/><g class="fxtw">${star(42, 2, 6, "#ffe27a", "#8a5a00")}</g>`],
    ["dau-bep", "Mũ đầu bếp", "Chiếc mũ trắng phồng của đầu bếp giỏi.", 100, `<rect x="22" y="18" width="36" height="14" rx="3" ${S("#fff", "#b0b8c8")}/><circle cx="26" cy="12" r="9" ${S("#fff", "#b0b8c8")}/><circle cx="40" cy="7" r="10" ${S("#fff", "#b0b8c8")}/><circle cx="54" cy="12" r="9" ${S("#fff", "#b0b8c8")}/><rect x="22" y="26" width="36" height="4" fill="#dfe6f2"/>`],
    ["thuy-thu", "Mũ thủy thủ", "Mũ trắng dải xanh navy và chiếc neo nhỏ.", 130, `<path d="M12 28 Q14 4 40 4 Q66 4 68 28Z" ${S("#fff", "#9aa6bc")}/><rect x="12" y="22" width="56" height="8" rx="3" ${S("#24406e", "#10203c")}/><path d="M40 23 V30 M36 26 H44 M36 29 Q40 33 44 29" stroke="#fff" stroke-width="1.4" fill="none"/>`],
    ["tai-tho", "Tai thỏ dài", "Đôi tai thỏ trắng lắc lư theo nhịp.", 140, `<g class="fbsway"><ellipse cx="26" cy="-6" rx="7" ry="20" transform="rotate(-10 26 -6)" ${S("#fff", "#9aa6bc")}/><ellipse cx="54" cy="-6" rx="7" ry="20" transform="rotate(10 54 -6)" ${S("#fff", "#9aa6bc")}/><ellipse cx="26" cy="-4" rx="3" ry="13" transform="rotate(-10 26 -4)" fill="#ffb3c8"/><ellipse cx="54" cy="-4" rx="3" ry="13" transform="rotate(10 54 -4)" fill="#ffb3c8"/></g>`],
    ["cao-boi", "Nón cao bồi", "Nón rộng vành màu nâu, dải da quanh chóp.", 160, `<ellipse cx="40" cy="28" rx="39" ry="8" ${S("#9a6a3a", "#4a2c12")}/><path d="M22 28 Q20 6 30 8 Q40 12 50 8 Q60 6 58 28Z" ${S("#b07a3c", "#4a2c12")}/><rect x="22" y="21" width="36" height="5" fill="#4a2c12"/><circle cx="40" cy="23.5" r="2.4" fill="#f2c230"/>`],
    ["beanie-tuyet", "Mũ len tuyết", "Mũ len xanh có cục bông trắng và bông tuyết rơi.", 120, `<path d="M10 30 Q12 4 40 4 Q68 4 70 30Z" ${S("#5aa0d8", "#2a5a8c")}/><rect x="8" y="26" width="64" height="9" rx="4" ${S("#3f86c0", "#2a5a8c")}/><path d="M20 8 L26 28 M34 5 L38 26 M48 5 L50 26 M60 8 L58 28" stroke="#8cc4ee" stroke-width="2"/><circle cx="40" cy="2" r="6" fill="#fff" stroke="#9aa6bc" stroke-width="1.4"/><g class="fxtw" fill="#fff"><circle cx="14" cy="10" r="1.6"/><circle cx="68" cy="14" r="1.4"/></g>`],
  ]);
  // ---------- Kính (lưới 80x80, mắt ở (28,43) và (52,43)) ----------
  const lens2 = (shape) => shape(28) + shape(52);
  add("glass", [
    ["tim", "Kính trái tim", "Gọng hình trái tim màu hồng dễ thương.", 110, lens2((x) => `<path d="M${x} 53 C${x - 15} 44 ${x - 11} 33 ${x} 40 C${x + 11} 33 ${x + 15} 44 ${x} 53Z" fill="rgba(255,182,206,.45)" stroke="#d6407a" stroke-width="2.4" stroke-linejoin="round"/>`) + '<path d="M40 41 Q40 38 40 41" stroke="#d6407a" stroke-width="2.4"/>'],
    ["vuong", "Kính vuông thư sinh", "Gọng vuông đen của người ham đọc sách.", 90, `<rect x="16" y="34" width="22" height="18" rx="3" fill="rgba(255,255,255,.25)" stroke="#16161e" stroke-width="2.6"/><rect x="42" y="34" width="22" height="18" rx="3" fill="rgba(255,255,255,.25)" stroke="#16161e" stroke-width="2.6"/><path d="M38 41 H42" stroke="#16161e" stroke-width="2.6"/>`],
    ["kinh-3d", "Kính 3D", "Một tròng đỏ, một tròng xanh như xem phim 3D.", 120, `<rect x="14" y="35" width="24" height="16" rx="3" fill="rgba(235,48,48,.6)" stroke="#fff" stroke-width="2.4"/><rect x="42" y="35" width="24" height="16" rx="3" fill="rgba(40,200,240,.6)" stroke="#fff" stroke-width="2.4"/><path d="M38 41 H42" stroke="#fff" stroke-width="2.4"/>`],
    ["phi-cong", "Kính phi công", "Kính giọt nước gọng vàng, tròng ngả khói.", 170, lens2((x) => `<path d="M${x - 12} 35 H${x + 12} Q${x + 12} 54 ${x} 54 Q${x - 12} 54 ${x - 12} 35Z" fill="rgba(40,40,52,.6)" stroke="#d9a800" stroke-width="2.2" stroke-linejoin="round"/>`) + '<path d="M38 38 H42" stroke="#d9a800" stroke-width="2.2"/>'],
    ["mat-meo", "Kính mắt mèo", "Gọng vểnh đuôi màu tím sành điệu.", 150, `<path d="M12 36 Q14 33 28 37 Q42 39 40 47 Q30 56 14 48Z" fill="rgba(190,150,255,.35)" stroke="#6a3ab0" stroke-width="2.4" stroke-linejoin="round"/><path d="M68 36 Q66 33 52 37 Q38 39 40 47 Q50 56 66 48Z" fill="rgba(190,150,255,.35)" stroke="#6a3ab0" stroke-width="2.4" stroke-linejoin="round"/>`],
    ["visor", "Kính robot", "Dải kính phát sáng xanh như người máy.", 200, `<rect x="8" y="34" width="64" height="16" rx="8" fill="#0e2a3a" stroke="#2ad4ff" stroke-width="2.2"/><rect class="fxpulse" x="14" y="40" width="52" height="4" rx="2" fill="#2ad4ff"/>`],
    ["hoa-kinh", "Kính hoa cúc", "Hai đóa hoa cúc thay cho tròng kính.", 130, flower(28, 43, 7, "#fff", "#ffd84d") + flower(52, 43, 7, "#fff", "#ffd84d") + '<path d="M36 43 H44" stroke="#4a9a3a" stroke-width="2.4"/>'],
  ]);
  // ---------- Cánh (lưới 120x170, cánh trái bám ở (42,100)) ----------
  add("wing", [
    ["pha-le", "Cánh pha lê", "Cánh trong suốt xanh băng, lấp lánh như thủy tinh.", 280, fan([-75, -50, -25, 0, 25], 38, 9, "#a8f0ff", "#2aa6c8", 0.72) + '<g class="fxtw" fill="#fff"><circle cx="14" cy="66" r="2"/><circle cx="8" cy="96" r="1.6"/><circle cx="18" cy="124" r="1.8"/></g>'],
    ["ngon-lua", "Cánh ngọn lửa", "Đôi cánh lửa cam đỏ bập bùng.", 300, `<path d="M42 102 Q4 80 6 36 Q22 60 26 72 Q20 40 34 16 Q38 60 46 90Z" ${S("#ff8a2a", "#a83a00")}/><path d="M42 104 Q16 88 16 58 Q28 76 32 84 Q30 62 38 46 Q40 80 46 96Z" fill="#ffd24a"/>`],
    ["may-trang", "Cánh mây", "Đôi cánh bồng bềnh những cụm mây trắng.", 220, `<g fill="#fff" stroke="#9fb8d8" stroke-width="1.6"><circle cx="28" cy="96" r="14"/><circle cx="14" cy="104" r="11"/><circle cx="30" cy="116" r="11"/><circle cx="12" cy="88" r="9"/><circle cx="20" cy="74" r="8"/></g>`],
    ["la-cay", "Cánh lá xanh", "Cánh làm từ lá cây tươi mát, gân lá rõ nét.", 200, `<path d="M42 100 Q6 94 4 56 Q40 62 42 100Z" ${S("#5ac26a", "#2a7a3a")}/><path d="M42 106 Q12 112 8 134 Q38 132 42 108Z" ${S("#7ad47a", "#2a7a3a")}/><path d="M42 100 L12 66 M42 106 L16 126" stroke="#2a7a3a" stroke-width="1.4" fill="none"/>`],
    ["bang-tuyet", "Cánh tuyết", "Cánh trắng xanh như bông tuyết khổng lồ.", 260, fan([-80, -55, -30, -5, 20, 45], 36, 7, ["#fff", "#d6efff"], "#7ab0d8") + '<g class="fxtw" fill="#fff"><circle cx="10" cy="80" r="2"/><circle cx="22" cy="130" r="1.6"/></g>'],
    ["canh-dao", "Cánh cánh hoa đào", "Cánh làm từ những cánh hoa đào hồng phơn phớt.", 240, fan([-70, -45, -20, 5, 30, 55], 34, 10, ["#ffc2d6", "#ffb3c8"], "#d6607f", 0.95)],
    ["kim-tuyen", "Cánh kim tuyến", "Cánh vàng nhũ lấp lánh ánh kim.", 340, fan([-72, -48, -24, 0, 24], 38, 8, ["#ffe27a", "#f2c230"], "#8a5a00") + '<g class="fxtw" fill="#fff"><circle cx="12" cy="70" r="2.2"/><circle cx="6" cy="98" r="1.6"/><circle cx="16" cy="122" r="2"/><circle cx="26" cy="60" r="1.6"/></g>'],
  ]);
  // ---------- Thú cưng (đặt tại (2,126), thân ở khoảng 16,26) ----------
  add("pet", [
    ["cho", "Chó Shiba", "Chú chó vàng tai cụp, đuôi vẫy vẫy.", 160, `<ellipse cx="16" cy="26" rx="12" ry="8" ${S("#e8b66a", "#4a2c12", 1.6)}/><circle cx="16" cy="13" r="9.5" ${S("#e8b66a", "#4a2c12", 1.6)}/><ellipse cx="7" cy="11" rx="3.4" ry="7" transform="rotate(14 7 11)" fill="#a8742e" stroke="#4a2c12" stroke-width="1.4"/><ellipse cx="25" cy="11" rx="3.4" ry="7" transform="rotate(-14 25 11)" fill="#a8742e" stroke="#4a2c12" stroke-width="1.4"/><ellipse cx="16" cy="16.5" rx="5.5" ry="4" fill="#fff"/><circle cx="16" cy="15" r="1.5" fill="#222"/><circle cx="12" cy="11" r="1.1" fill="#222"/><circle cx="20" cy="11" r="1.1" fill="#222"/><path class="fbsway" d="M27 24 Q36 16 32 8" fill="none" stroke="#a8742e" stroke-width="3" stroke-linecap="round"/>`],
    ["tho", "Thỏ trắng", "Chú thỏ trắng tai dài mắt tròn.", 150, `<ellipse cx="16" cy="26" rx="11" ry="8" ${S("#fff", "#8a93a6", 1.6)}/><circle cx="16" cy="14" r="9" ${S("#fff", "#8a93a6", 1.6)}/><ellipse cx="11" cy="0" rx="3.2" ry="9" transform="rotate(-8 11 0)" ${S("#fff", "#8a93a6", 1.4)}/><ellipse cx="21" cy="0" rx="3.2" ry="9" transform="rotate(8 21 0)" ${S("#fff", "#8a93a6", 1.4)}/><ellipse cx="11" cy="1" rx="1.4" ry="6" fill="#ffb3c8"/><ellipse cx="21" cy="1" rx="1.4" ry="6" fill="#ffb3c8"/><circle cx="12" cy="13" r="1.3" fill="#222"/><circle cx="20" cy="13" r="1.3" fill="#222"/><path d="M14.5 17 L16 18.4 L17.5 17Z" fill="#ff8aa8"/>`],
    ["ga-con", "Gà con", "Chú gà con vàng tròn xoe, mỏ cam xinh xắn.", 110, `<circle cx="16" cy="20" r="12" ${S("#ffe27a", "#a8801a", 1.6)}/><path d="M12 25 L20 25" stroke="#ffd24a" stroke-width="0"/><path d="M14 17 L18 17 L16 20.5Z" fill="#ff9a2a"/><circle cx="11.5" cy="15" r="1.4" fill="#222"/><circle cx="20.5" cy="15" r="1.4" fill="#222"/><path d="M12 32 L10 36 M20 32 L22 36" stroke="#ff9a2a" stroke-width="2" stroke-linecap="round"/><path d="M16 8 Q14 4 17 5" stroke="#a8801a" stroke-width="1.6" fill="none"/>`],
    ["gau-truc", "Gấu trúc", "Gấu trúc mắt thâm ôm cây tre nhỏ.", 230, `<ellipse cx="16" cy="28" rx="11" ry="8" ${S("#fff", "#222", 1.6)}/><circle cx="16" cy="14" r="10" ${S("#fff", "#222", 1.6)}/><circle cx="7" cy="6" r="3.6" fill="#222"/><circle cx="25" cy="6" r="3.6" fill="#222"/><ellipse cx="11.5" cy="14" rx="3" ry="3.8" transform="rotate(20 11.5 14)" fill="#222"/><ellipse cx="20.5" cy="14" rx="3" ry="3.8" transform="rotate(-20 20.5 14)" fill="#222"/><circle cx="11.5" cy="14" r="1" fill="#fff"/><circle cx="20.5" cy="14" r="1" fill="#fff"/><ellipse cx="16" cy="19" rx="2" ry="1.4" fill="#222"/><path d="M30 34 V16" stroke="#5ac26a" stroke-width="3" stroke-linecap="round"/><path d="M30 24 q6-2 7-6 M30 20 q-6-2 -7-6" stroke="#2a7a3a" stroke-width="1.6" fill="none"/>`],
    ["ca-vang", "Cá vàng trong bình", "Chú cá vàng bơi lội trong bình thủy tinh.", 180, `<circle cx="16" cy="22" r="15" fill="rgba(170,225,255,.35)" stroke="#6aa8d0" stroke-width="2"/><g><ellipse cx="14" cy="22" rx="7" ry="4.6" fill="#ff8a2a" stroke="#a83a00" stroke-width="1.2"/><path d="M20 22 L27 17 L27 27Z" fill="#ff8a2a" stroke="#a83a00" stroke-width="1.2"/><circle cx="10.5" cy="21" r="1.1" fill="#222"/><animateTransform attributeName="transform" type="translate" values="-3 0;3 -2;-3 0" dur="3s" repeatCount="indefinite"/></g><g class="fxtw" fill="#fff"><circle cx="22" cy="14" r="1.6"/><circle cx="9" cy="30" r="1.2"/></g><path d="M7 8 H25" stroke="#6aa8d0" stroke-width="2"/>`],
    ["rua", "Rùa con", "Chú rùa xanh chậm rãi mang mai tròn.", 140, `<ellipse cx="16" cy="26" rx="14" ry="9" ${S("#5ac26a", "#2a7a3a", 1.8)}/><path d="M8 24 H24 M16 17 V35 M10 20 L22 32 M22 20 L10 32" stroke="#2a7a3a" stroke-width="1" fill="none"/><circle cx="31" cy="24" r="5" ${S("#a8d878", "#2a7a3a", 1.4)}/><circle cx="32.5" cy="23" r="1" fill="#222"/><ellipse cx="8" cy="35" rx="3.4" ry="2.4" fill="#a8d878" stroke="#2a7a3a" stroke-width="1.2"/><ellipse cx="24" cy="35" rx="3.4" ry="2.4" fill="#a8d878" stroke="#2a7a3a" stroke-width="1.2"/>`],
    ["ech", "Ếch xanh", "Chú ếch xanh mắt thò lò ngồi chờ nhảy.", 130, `<ellipse cx="16" cy="26" rx="12" ry="9" ${S("#6ad060", "#2a7a3a", 1.8)}/><circle cx="9" cy="14" r="5.4" ${S("#fff", "#2a7a3a", 1.4)}/><circle cx="23" cy="14" r="5.4" ${S("#fff", "#2a7a3a", 1.4)}/><circle cx="9.5" cy="14.5" r="2.2" fill="#222"/><circle cx="22.5" cy="14.5" r="2.2" fill="#222"/><path d="M8 26 Q16 32 24 26" fill="none" stroke="#2a7a3a" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="5" cy="35" rx="5" ry="2.4" fill="#6ad060" stroke="#2a7a3a" stroke-width="1.2"/><ellipse cx="27" cy="35" rx="5" ry="2.4" fill="#6ad060" stroke="#2a7a3a" stroke-width="1.2"/>`],
  ]);
  // ---------- Vật cầm tay (điểm cầm ở gốc tọa độ, vẽ hướng lên trên) ----------
  add("hand", [
    ["gay-sakura", "Gậy Sakura", "Gậy phép màu hồng với ngôi sao và đôi cánh trắng trong vòng vàng.", 260, `<path d="M0 0 L0 -26" stroke="#f6b6d0" stroke-width="3.6" stroke-linecap="round"/><path d="M-3 -12 H3 M-3 -17 H3" stroke="#e8b020" stroke-width="1.6"/><path d="M-9 -38 Q-26 -54 -23 -33 Q-17 -39 -9 -33Z" ${S("#fff", "#e8b020", 1.4)}/><path d="M9 -38 Q26 -54 23 -33 Q17 -39 9 -33Z" ${S("#fff", "#e8b020", 1.4)}/><circle class="fxpulse" cx="0" cy="-37" r="10" fill="#ff7fb0" stroke="#e8b020" stroke-width="2.6"/>${star(0, -37, 6, "#fff", "#ffc2d6")}`],
    ["gay-mat-trang", "Gậy Mặt Trăng", "Gậy thần kỳ có trăng khuyết vàng ôm trái tim hồng.", 280, `<path d="M0 0 L0 -26" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M0 -4 L0 -22" stroke="#ff8ab0" stroke-width="1.6"/><path d="M-12 -46 A14 14 0 0 0 12 -46 A10 10 0 0 1 -12 -46Z" ${S("#ffd84d", "#a8801a", 1.4)}/><g class="fxpulse"><path d="M0 -29 C-10 -38 -7 -48 0 -43 C7 -48 10 -38 0 -29Z" ${S("#ff7fb0", "#d6407a", 1.4)}/></g><g class="fxtw" fill="#fff"><circle cx="-14" cy="-36" r="1.6"/><circle cx="14" cy="-30" r="1.4"/></g>`],
    ["kem", "Kem ốc quế", "Hai viên kem hồng và trắng trên chiếc ốc quế giòn.", 90, `<path d="M-7 -18 L7 -18 L0 4Z" ${S("#e8b66a", "#8a5a1a", 1.6)}/><path d="M-4 -16 L2 0 M2 -16 L-2 -2" stroke="#b8803a" stroke-width="1"/><circle cx="0" cy="-24" r="9" ${S("#ffb3c8", "#d6607f", 1.6)}/><circle cx="0" cy="-33" r="7" ${S("#fff", "#b0b8c8", 1.6)}/><circle cx="0" cy="-40" r="2.6" fill="#e03030"/>`],
    ["tra-sua", "Ly trà sữa", "Ly trà sữa trân châu có ống hút.", 100, `<path d="M-8 -28 L8 -28 L6 0 L-6 0Z" ${S("#f5e6c8", "#8a6a3a", 1.6)}/><rect x="-9" y="-31" width="18" height="4" rx="2" ${S("#fff", "#8a6a3a", 1.4)}/><path d="M3 -31 L8 -44" stroke="#e86a92" stroke-width="2.6" stroke-linecap="round"/><g fill="#3a2a22"><circle cx="-3" cy="-3" r="1.8"/><circle cx="1" cy="-4" r="1.8"/><circle cx="4" cy="-2.6" r="1.8"/><circle cx="-1" cy="-7" r="1.8"/></g>`],
    ["huong-duong", "Hoa hướng dương", "Bông hướng dương vàng rực đung đưa.", 110, `<path d="M0 0 L0 -26" stroke="#4a9a3a" stroke-width="3" stroke-linecap="round"/><path d="M0 -10 q8-2 9-8 q-8 0 -9 8" fill="#5ac26a"/><g class="fbsway"><g>${[0, 45, 90, 135].map((a) => `<ellipse cx="0" cy="-35" rx="3.4" ry="9" transform="rotate(${a} 0 -35)" fill="#ffd84d" stroke="#d6a000" stroke-width="1"/>`).join("")}</g><circle cx="0" cy="-35" r="5.4" fill="#6a4a22"/></g>`],
    ["chong-chong", "Chong chóng", "Chong chóng nhiều màu quay tít khi có gió.", 120, `<path d="M0 0 L0 -26" stroke="#c9a86a" stroke-width="2.4" stroke-linecap="round"/>${spin('<path d="M0 -32 L-12 -40 L-3 -32Z" fill="#e8452c"/><path d="M0 -32 L8 -44 L0 -35Z" fill="#ffd84d"/><path d="M0 -32 L12 -24 L3 -32Z" fill="#3fa8e0"/><path d="M0 -32 L-8 -20 L0 -29Z" fill="#5ac26a"/>', 0, -32, 2.4)}<circle cx="0" cy="-32" r="2" fill="#fff" stroke="#555" stroke-width="1"/>`],
    ["gay-ngoi-sao", "Gậy ngôi sao", "Que phép đầu ngôi sao vàng tỏa sáng.", 150, `<path d="M0 0 L0 -26" stroke="#b07a3c" stroke-width="3" stroke-linecap="round"/><g class="fxpulse">${star(0, -36, 12, "#ffd84d", "#a8801a")}</g><g class="fxtw" fill="#fff"><circle cx="-14" cy="-44" r="1.6"/><circle cx="14" cy="-40" r="1.4"/></g>`],
    ["den-pin", "Que phát sáng", "Que cổ vũ phát sáng xanh như ở buổi hòa nhạc.", 130, `<rect x="-3.6" y="-34" width="7.2" height="34" rx="3.6" ${S("#2a3a58", "#10203c", 1.4)}/><rect class="fxpulse" x="-2.2" y="-32" width="4.4" height="26" rx="2.2" fill="#2ad4ff"/><circle class="fxpulse" cx="0" cy="-37" r="5" fill="#9ff0ff" opacity=".85"/>`],
  ]);
  // ---------- Bóng bay: [màu nền, màu viền, kiểu: ell | heart | star] ----------
  add("balloon", [
    ["vang", "Bóng vàng", "Quả bóng vàng chanh.", 60, ["#ffd84d", "#a8801a", "ell"]],
    ["xanh-la", "Bóng xanh lá", "Quả bóng xanh lá mát mắt.", 60, ["#5ac26a", "#2a7a3a", "ell"]],
    ["cam", "Bóng cam", "Quả bóng cam tươi.", 60, ["#ff9a2a", "#a85a00", "ell"]],
    ["hong", "Bóng hồng", "Quả bóng hồng kẹo ngọt.", 70, ["#ff9ab8", "#d6407a", "ell"]],
    ["tim-do", "Bóng trái tim đỏ", "Quả bóng hình trái tim đỏ thắm.", 110, ["#e8304a", "#7a1020", "heart"]],
    ["tim-hong", "Bóng trái tim hồng", "Quả bóng hình trái tim hồng phấn.", 110, ["#ffb3c8", "#d6607f", "heart"]],
    ["sao-vang", "Bóng ngôi sao vàng", "Quả bóng hình ngôi sao vàng.", 120, ["#ffd84d", "#a8801a", "star"]],
    ["sao-bac", "Bóng ngôi sao bạc", "Quả bóng hình ngôi sao ánh bạc.", 120, ["#d6dce8", "#6a7488", "star"]],
  ]);
  // ---------- Hào quang quanh người (lưới 120x170, tâm khoảng (60,100)) ----------
  add("aura", [
    ["nhip-tim", "Trái tim bay", "Những trái tim hồng nhỏ bay lên quanh bạn.", 200, rise(heart(26, 120, 0.9, "#ff7fb0", "#d6407a"), 3.2, 0) + rise(heart(94, 110, 0.7, "#ff9ab8", "#d6407a"), 3.6, 0.8) + rise(heart(40, 90, 0.6, "#ffb3c8", "#d6407a"), 3, 1.6) + rise(heart(84, 130, 0.8, "#ff7fb0", "#d6407a"), 3.4, 2.2)],
    ["cau-vong-qs", "Vòng cầu vồng", "Ba vòng sáng bảy sắc nhịp nhàng quanh người.", 260, ['#e8304a', '#ffd84d', '#4ad06a', '#3fa8e0', '#9b5de5'].map((c, i) => `<circle class="fxpulse" cx="60" cy="100" r="${62 - i * 5}" fill="none" stroke="${c}" stroke-width="2.2" opacity=".75"/>`).join("")],
    ["sam-set", "Tia sét", "Những tia sét vàng chớp quanh người.", 280, [[18, 70], [96, 80], [30, 120]].map(([x, y], i) => `<path transform="translate(${x} ${y})" d="M6 0 L-4 14 L2 14 L-2 28 L10 10 L4 10Z" fill="#ffe24a" stroke="#a87a00" stroke-width="1.4" stroke-linejoin="round"><animate attributeName="opacity" values="0;1;0;0;1;0" dur="${2 + i * 0.5}s" repeatCount="indefinite"/></path>`).join("")],
    ["la-roi", "Lá rơi", "Những chiếc lá xanh vàng nhẹ nhàng rơi quanh người.", 180, [[20, 10, "#5ac26a"], [58, 0, "#ffb347"], [96, 14, "#ffd84d"], [78, 30, "#5ac26a"], [38, 24, "#ff8a2a"]].map(([x, y, c], i) => fall(`<path transform="translate(${x} ${y})" d="M0 0 Q9 2 8 12 Q-1 12 0 0Z" fill="${c}" stroke="#2a5a2a" stroke-width="1"/>`, 3.6 + i * 0.3, i * 0.7)).join("")],
    ["nguyet-quang", "Ánh trăng", "Vầng trăng khuyết sáng dịu và những vì sao.", 240, `<circle cx="22" cy="30" r="22" fill="#fff6c8" opacity=".25"/><path d="M26 10 A20 20 0 1 0 26 50 A15 15 0 1 1 26 10Z" ${S("#fff2a8", "#a8801a", 1.6)}/><g class="fxtw" fill="#fff"><circle cx="86" cy="22" r="2"/><circle cx="104" cy="52" r="1.6"/><circle cx="12" cy="86" r="1.8"/><circle cx="100" cy="120" r="1.6"/></g>`],
    ["phao-hoa", "Pháo hoa", "Những chùm pháo hoa nổ tung quanh bạn.", 320, [[24, 40, "#ff6a8a"], [96, 56, "#ffd84d"], [60, 14, "#6ad0ff"]].map(([x, y, c], i) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="2.2" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M0 -5 L0 -${12 + (a % 90 ? 2 : 5)}" transform="rotate(${a})"/>`).join("")}<animateTransform attributeName="transform" type="scale" additive="sum" values="0.2;1.1;0.2" dur="${2.2 + i * 0.4}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="${2.2 + i * 0.4}s" repeatCount="indefinite"/></g>`).join("")],
    ["con-bao", "Vòng xoáy", "Vòng hạt sáng xoay tròn quanh người.", 300, spin(`<circle cx="60" cy="100" r="56" fill="none" stroke="#7ad0ff" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/><circle cx="60" cy="100" r="46" fill="none" stroke="#c8a0ff" stroke-width="2.4" stroke-dasharray="2 10" stroke-linecap="round"/>`, 60, 100, 9)],
  ]);
  // ---------- Đạo cụ trang trí nền (lưới 120x170) ----------
  add("prop", [
    ["cay-truc", "Bụi trúc", "Ba thân trúc xanh có lá đung đưa.", 120, `<g stroke="#2a7a3a" stroke-width="1.4" fill="#7ad47a"><rect x="6" y="40" width="7" height="130" rx="3"/><rect x="18" y="62" width="7" height="108" rx="3"/><rect x="30" y="50" width="6" height="120" rx="3"/></g><g stroke="#2a7a3a" stroke-width="1.2" fill="#2a7a3a"><path d="M6 74 H13 M6 104 H13 M6 134 H13 M18 90 H25 M18 120 H25 M30 78 H36 M30 108 H36"/></g><g class="fbsway" fill="#4aaa4a" stroke="#2a7a3a" stroke-width="1"><path d="M13 44 q18-4 24 6 q-16 4 -24 -6Z"/><path d="M25 66 q16-8 26 -2 q-14 8 -26 2Z"/></g>`],
    ["den-treo", "Đèn lồng treo", "Hai chiếc đèn lồng đỏ treo lắc lư trên cao.", 150, `<g><animateTransform attributeName="transform" type="rotate" values="-4 24 0;4 24 0;-4 24 0" dur="3s" repeatCount="indefinite"/><path d="M24 0 V14" stroke="#7a5a1a" stroke-width="1.6"/><ellipse cx="24" cy="30" rx="13" ry="16" ${S("#e8304a", "#7a1020", 1.8)}/><path d="M24 14 V46 M14 20 Q24 30 14 40 M34 20 Q24 30 34 40" stroke="#ffd84d" stroke-width="1" fill="none"/><path d="M24 46 V58" stroke="#ffd84d" stroke-width="2"/></g><g><animateTransform attributeName="transform" type="rotate" values="4 92 0;-4 92 0;4 92 0" dur="3.4s" repeatCount="indefinite"/><path d="M92 0 V10" stroke="#7a5a1a" stroke-width="1.6"/><ellipse cx="92" cy="24" rx="11" ry="14" ${S("#ff8a2a", "#a83a00", 1.8)}/><path d="M92 10 V38" stroke="#ffd84d" stroke-width="1" fill="none"/><path d="M92 38 V48" stroke="#ffd84d" stroke-width="2"/></g>`],
    ["nui-xa", "Dãy núi xa", "Dãy núi xanh phủ tuyết ở chân trời.", 140, `<path d="M0 170 L0 126 L26 86 L44 112 L66 70 L92 112 L110 94 L120 108 L120 170Z" fill="#8fb0d8" stroke="#5a7aa8" stroke-width="1.6" stroke-linejoin="round"/><path d="M26 86 L18 98 L26 94 L32 100Z M66 70 L56 86 L66 80 L74 88Z" fill="#fff"/>`],
    ["thap-co", "Tháp cổ", "Ngôi tháp nhiều tầng mái cong đứng bên góc.", 200, `<g stroke="#5a1a14" stroke-width="1.6" stroke-linejoin="round"><rect x="82" y="60" width="22" height="108" fill="#c0392b"/><path d="M74 62 Q93 48 112 62Z" fill="#8a2a22"/><path d="M76 92 Q93 80 110 92Z" fill="#8a2a22"/><path d="M76 122 Q93 110 110 122Z" fill="#8a2a22"/><path d="M93 40 V60" stroke="#ffd84d"/></g><rect x="88" y="100" width="10" height="14" fill="#ffd84d"/>`],
    ["trang-lon", "Trăng tròn", "Vầng trăng tròn lớn với những miệng hố.", 160, `<circle cx="86" cy="36" r="30" fill="#fff6d0" opacity=".9"/><circle cx="76" cy="30" r="5" fill="#f0e0a0"/><circle cx="96" cy="46" r="4" fill="#f0e0a0"/><circle cx="90" cy="26" r="2.6" fill="#f0e0a0"/>`],
    ["cau-vong-nen", "Cầu vồng", "Chiếc cầu vồng bảy sắc sau lưng.", 180, ['#e8304a', '#ff9a2a', '#ffd84d', '#4ad06a', '#3fa8e0', '#6a5de5'].map((c, i) => `<path d="M${4 + i * 5} 150 A${56 - i * 5} ${56 - i * 5} 0 0 1 ${116 - i * 5} 150" fill="none" stroke="${c}" stroke-width="5" opacity=".85"/>`).join("")],
    ["hoa-nen", "Luống hoa", "Những đóa hoa nhiều màu mọc dưới chân.", 130, `<g stroke="#2a7a3a" stroke-width="2"><path d="M12 170 V146 M32 170 V150 M92 170 V148 M108 170 V152"/></g>${flower(12, 142, 6, "#ff9ab8", "#ffd84d")}${flower(32, 146, 5, "#fff", "#ffb347")}${flower(92, 144, 6, "#ffd84d", "#e8452c")}${flower(108, 148, 5, "#c8a0ff", "#ffd84d")}`],
  ]);
  // ---------- Cờ hiệu: [màu nền, màu chữ/viền, chữ] ----------
  add("flag", [
    ["an", "Cờ chữ An", "Cờ xanh lá chữ 安 bình an.", 80, ["#2f9a5a", "#fff3b0", "安"]],
    ["kim", "Cờ chữ Kim", "Cờ đen chữ 金 vàng óng.", 100, ["#1c1c24", "#ffd84d", "金"]],
    ["lac", "Cờ chữ Lạc", "Cờ hồng chữ 乐 vui vẻ.", 80, ["#ff7fb0", "#fff", "乐"]],
    ["han", "Cờ chữ Hán", "Cờ xanh dương chữ 汉 của người học tiếng Hán.", 90, ["#2f6fb5", "#fff", "汉"]],
    ["dao", "Cờ chữ Đào", "Cờ hồng nhạt chữ 桃 đào tiên.", 90, ["#ffb3c8", "#a8204a", "桃"]],
    ["mong", "Cờ chữ Mộng", "Cờ tím chữ 梦 ước mơ.", 100, ["#6a4ab0", "#ffe27a", "梦"]],
    ["tam", "Cờ chữ Tâm", "Cờ đỏ chữ 心 chân thành.", 90, ["#c0392b", "#ffe27a", "心"]],
  ]);
  // ---------- Nền ảnh đại diện: [màu trên, màu dưới, "stars" nếu có sao] ----------
  add("pbg", [
    ["bien", "Nền biển", "Xanh biển sáng dần xuống bờ cát.", 70, ["#3aa6d8", "#d8f2fc"]],
    ["oai-huong", "Nền oải hương", "Tím oải hương nhẹ nhàng.", 70, ["#b58cf0", "#f0e4ff"]],
    ["xuan", "Nền mùa xuân", "Xanh non tươi mát.", 70, ["#7fd18a", "#f0ffe0"]],
    ["dao-hong", "Nền hồng đào", "Hồng đào ngọt ngào.", 70, ["#ff9ab8", "#fff0f5"]],
    ["dem-tim", "Nền đêm tím", "Bầu trời tím thẫm đầy sao.", 120, ["#2b2158", "#6b4fb8", "stars"]],
    ["nang-vang", "Nền nắng vàng", "Vàng cam ấm áp như nắng sớm.", 70, ["#ffb347", "#fff3c8"]],
    ["tuyet-nen", "Nền tuyết", "Xanh băng trắng tinh khôi.", 80, ["#a6c8ff", "#ffffff"]],
    ["tre-xanh", "Nền rừng trúc", "Rừng trúc xanh có lá rơi nhẹ.", 110, ["#3f8f5a", "#d9f2d0"]],
    ["sa-mac", "Nền sa mạc hoàng hôn", "Mặt trời lớn trên đồi cát cam.", 110, ["#e8873a", "#fbe3a8"]],
    ["ho-sen", "Nền hồ sen", "Hoa sen hồng nở trên mặt hồ.", 120, ["#6cc7c0", "#e8fff6"]],
    ["nui-tuyet", "Nền núi tuyết", "Núi phủ tuyết, bông tuyết rơi.", 130, ["#9fc4ee", "#f4f9ff"]],
    ["cau-vong", "Nền cầu vồng", "Cầu vồng bảy sắc sau cơn mưa.", 140, ["#8fd0ff", "#fff1f8"]],
    ["bien-dem", "Nền biển đêm trăng", "Trăng lên trên mặt biển lấp lánh sao.", 150, ["#0d2a52", "#3b6ea8", "stars"]],
    ["cung-dinh", "Nền cung đỏ", "Mái cung điện đỏ treo đèn lồng.", 160, ["#8e1b1b", "#f2c230"]],
    ["pho-dem", "Nền phố đêm", "Dãy nhà sáng đèn dưới trời sao.", 170, ["#151a3a", "#4a3f8f", "stars"]],
    ["phuong-hoang", "Nền lửa phượng", "Tia sáng lửa đỏ cam rực rỡ.", 180, ["#7a1010", "#ff8a2a"]],
    ["ngan-gia", "Nền ngân hà vàng", "Hành tinh có vành đai giữa dải ngân hà tím hồng.", 220, ["#2a1450", "#c0508a", "stars"]],
  ]);
  // ---------- Khung ảnh đại diện: hình vẽ bằng CSS (.fr-<id> trong style.css) ----------
  add("frame", [
    ["sakura", "Khung anh đào", "Viền hồng nhẹ như cánh hoa anh đào.", 130],
    ["bac", "Khung bạc", "Viền bạc sáng bóng.", 110],
    ["bien", "Khung biển xanh", "Viền xanh biển ánh sóng.", 140],
    ["tim", "Khung tím huyền bí", "Viền tím phát sáng huyền bí.", 160],
    ["lua", "Khung lửa", "Viền lửa cam bập bùng.", 220],
    ["tuyet", "Khung tuyết", "Viền trắng xanh lấp lánh sương giá.", 180],
    ["den", "Khung đen vàng", "Viền đen lịch lãm điểm vàng.", 200],
  ]);

  // ---------- Nhóm đồ đặc biệt chỉ dành cho VIP (khóa theo gói) ----------
  const T1 = 1, T2 = 2, vip = (kind, id, tier) => { if (Avatar.VIP_ONLY) Avatar.VIP_ONLY.add(kind + ":" + id); if (Avatar.VIP_TIER) Avatar.VIP_TIER[kind + ":" + id] = tier; };
  add("hat", [["vip-bach-ngoc", "Mão Bạch Ngọc", "Mão ngọc trắng nạm hồng ngọc.", 0, `<path d="M12 30 L16 8 L28 20 L40 2 L52 20 L64 8 L68 30Z" ${S("#f4fbff", "#7a96b0")}/><circle class="fxpulse" cx="40" cy="16" r="4" fill="#e8304a"/><circle cx="22" cy="22" r="2.4" fill="#3fa8e0"/><circle cx="58" cy="22" r="2.4" fill="#3fa8e0"/>`]]); vip("hat", "vip-bach-ngoc", T1);
  add("glass", [["vip-kim-cuong", "Kính kim cương", "Gọng kim cương lấp lánh.", 0, lens2((x) => `<path d="M${x - 11} 40 L${x - 6} 34 H${x + 6} L${x + 11} 40 L${x} 54Z" fill="rgba(180,240,255,.5)" stroke="#2aa6c8" stroke-width="2.2" stroke-linejoin="round"/>`) + '<path d="M39 40 H41" stroke="#2aa6c8" stroke-width="2.2"/><g class="fxtw" fill="#fff"><circle cx="20" cy="36" r="1.8"/><circle cx="60" cy="37" r="1.6"/></g>']]); vip("glass", "vip-kim-cuong", T1);
  add("wing", [["vip-hoang-kim", "Cánh hoàng kim", "Cánh vàng rực ba tầng lông.", 0, fan([-80, -60, -40, -20, 0, 20], 42, 8, ["#ffe27a", "#ffcf4a", "#f2b01a"], "#8a5a00") + '<g class="fxtw" fill="#fff"><circle cx="8" cy="64" r="2.4"/><circle cx="4" cy="100" r="1.8"/><circle cx="14" cy="130" r="2.2"/></g>']]); vip("wing", "vip-hoang-kim", T2);
  add("pet", [["vip-rong-vang", "Rồng vàng nhỏ", "Chú rồng vàng uốn lượn bay theo bạn.", 0, `<path class="fbsway" d="M2 30 Q10 8 18 22 Q26 36 34 14" fill="none" stroke="#f2b01a" stroke-width="7" stroke-linecap="round"/><path d="M2 30 Q10 8 18 22 Q26 36 34 14" fill="none" stroke="#ffe27a" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="13" r="7" ${S("#ffd84d", "#8a5a00", 1.6)}/><path d="M30 8 L28 1 M38 8 L40 1" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/><circle cx="36" cy="12" r="1.4" fill="#222"/><path d="M38 17 q3 1 4 4" stroke="#8a5a00" stroke-width="1.4" fill="none"/>`]]); vip("pet", "vip-rong-vang", T2);
  add("hand", [["vip-truong-ngoc", "Trượng ngọc thần", "Trượng ngọc xanh với viên ngọc phát sáng.", 0, `<path d="M0 0 L0 -30" stroke="#3fbf9a" stroke-width="4" stroke-linecap="round"/><path d="M-4 -18 H4 M-4 -24 H4" stroke="#ffd84d" stroke-width="1.8"/><circle class="fxpulse" cx="0" cy="-38" r="8" fill="#9ff7de" stroke="#17594a" stroke-width="2.2"/><g class="fxtw" fill="#fff"><circle cx="-12" cy="-44" r="1.6"/><circle cx="12" cy="-34" r="1.4"/></g>`]]); vip("hand", "vip-truong-ngoc", T1);
  add("aura", [["vip-ngan-ha", "Hào quang ngân hà", "Dải ngân hà xoay quanh người.", 0, spin(`<circle cx="60" cy="100" r="58" fill="none" stroke="#9b5de5" stroke-width="3" stroke-dasharray="4 10" stroke-linecap="round"/><circle cx="60" cy="100" r="48" fill="none" stroke="#6ad0ff" stroke-width="2.6" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="60" cy="100" r="38" fill="none" stroke="#ffd84d" stroke-width="2" stroke-dasharray="1 8" stroke-linecap="round"/>`, 60, 100, 12) + '<g class="fxtw" fill="#fff"><circle cx="14" cy="60" r="2"/><circle cx="108" cy="90" r="1.8"/><circle cx="20" cy="140" r="1.6"/></g>']]); vip("aura", "vip-ngan-ha", T2);
  add("prop", [["vip-lau-son", "Lầu son", "Lầu son mái ngói vàng bên góc nền.", 0, `<g stroke="#5a1a14" stroke-width="1.6" stroke-linejoin="round"><rect x="68" y="92" width="44" height="78" fill="#c0392b"/><path d="M60 94 Q90 72 120 94Z" fill="#f2b01a"/><rect x="74" y="116" width="32" height="54" fill="#8a2a22"/><path d="M64 118 Q90 100 116 118Z" fill="#f2b01a"/><path d="M90 66 V82" stroke="#ffd84d"/></g><g class="fxtw" fill="#ffe27a"><circle cx="82" cy="140" r="2.6"/><circle cx="98" cy="140" r="2.6"/></g>`]]); vip("prop", "vip-lau-son", T1);
  add("pbg", [["vip-ngan-ha", "Nền ngân hà", "Bầu trời ngân hà tím xanh đầy sao.", 0, ["#1a1148", "#5a3fb8", "stars"]]]); vip("pbg", "vip-ngan-ha", T2);
  add("frame", [["vip-bao-thach", "Khung bảo thạch", "Khung nhiều màu đá quý chuyển sắc.", 0]]); vip("frame", "vip-bao-thach", T1);
})();

// ===== Đồ mới ngoài thời trang: nút bấm, khung câu hỏi, kiểu mưa, mặt lưng bài (vẽ bằng CSS trong style.css) =====
window.SHOPX_BACK = { tre: "竹", nguyet: "月", kim: "金", ngoc: "玉", xuan: "春", thu: "秋", dong: "冬" };
window.SHOPX_LISTS = [];   // các bộ khác (âm thanh, hiệu ứng, vết chém, …) đăng ký thêm ở cuối tệp này
window.SHOPX = function (mkSet) {
  const out = [];
  out.push(...mkSet("game", "Kiểu nút bấm (các trò trắc nghiệm)", "btn", [
    ["sakura-b", "Anh đào", "Nút hồng phấn viền hoa, mềm mại.", 140],
    ["trang-nguyet", "Trăng sáng", "Nút vàng kem như vầng trăng, bóng nhẹ.", 150],
    ["bien-sau", "Biển sâu", "Nút xanh lam đậm với sóng nước phản chiếu.", 160],
    ["pixel", "Điểm ảnh", "Nút vuông vức kiểu trò chơi 8-bit.", 160],
    ["kim-loai", "Kim loại", "Nút bạc xước ánh kim, nổi khối.", 170],
    ["cau-vong-b", "Cầu vồng", "Viền bảy sắc chuyển động quanh nút.", 220],
    ["mat-ong", "Mật ong", "Nút hổ phách bóng loáng như giọt mật.", 150],
    ["toi-do", "Bóng đêm", "Nút tím đen, viền tím sáng huyền bí.", 180],
  ]));
  out.push(...mkSet("game", "Khung câu hỏi", "card", [
    ["sakura-c", "Hoa anh đào", "Khung hồng phấn viền cánh hoa.", 150],
    ["bien-c", "Sóng biển", "Khung xanh biển viền bọt sóng.", 150],
    ["phong-c", "Lá phong", "Khung cam đất viền lá thu.", 160],
    ["kim-c", "Khung vàng", "Khung đen viền vàng sang trọng.", 220],
    ["tre-c", "Khung tre", "Khung xanh lá viền đôi như thân tre.", 150],
    ["vo-c", "Trang vở", "Trang vở kẻ dòng với lề đỏ.", 120],
    ["pixel-c", "Điểm ảnh", "Khung vuông viền răng cưa kiểu cổ điển.", 160],
    ["ngan-ha-c", "Ngân hà", "Khung tím xanh đầy sao.", 240],
  ]));
  out.push(...mkSet("game", "Kiểu mưa (Mưa Chữ)", "rain", [
    ["cuc", "Hoa cúc", "Chữ rơi trên đóa cúc vàng.", 140],
    ["ngoc", "Thẻ ngọc", "Chữ rơi trên tấm ngọc xanh.", 160],
    ["kim-cuong", "Kim cương", "Chữ rơi trong viên kim cương lấp lánh.", 200],
    ["may", "Đám mây", "Chữ rơi trong cụm mây trắng mềm.", 130],
    ["sam", "Tia sét", "Chữ rơi trong ô tím viền sét vàng.", 180],
    ["keo", "Viên kẹo", "Chữ rơi trên viên kẹo hồng ngọt ngào.", 130],
    ["go-r", "Thẻ gỗ", "Chữ rơi trên thẻ gỗ có vân.", 120],
  ]));
  out.push(...mkSet("game", "Mặt lưng quân bài (Lật Bài)", "back", [
    ["tre", "Rừng trúc", "Chữ 竹 trên nền xanh trúc.", 150],
    ["nguyet", "Trăng rằm", "Chữ 月 trên nền vàng nhạt.", 150],
    ["kim", "Kim bài", "Chữ 金 trên nền vàng đồng.", 200],
    ["ngoc", "Ngọc bích", "Chữ 玉 trên nền xanh ngọc.", 180],
    ["xuan", "Mùa xuân", "Chữ 春 trên nền hồng xanh non.", 150],
    ["thu", "Mùa thu", "Chữ 秋 trên nền cam lá.", 150],
    ["dong", "Mùa đông", "Chữ 冬 trên nền xanh băng.", 150],
  ]));
  (window.SHOPX_LISTS || []).forEach((f) => { try { out.push(...f(mkSet)); } catch (e) { console.warn("SHOPX", e); } });
  return out;
};

// ===== Gói âm thanh mới (WebAudio, không dùng tệp): mỗi gói có tiếng đúng, sai, thắng và chạm =====
// Hàm nhận T = tone(kiểu, tần số đầu, tần số cuối, độ dài, âm lượng, trễ), N = noise(độ dài, âm lượng, trễ, bộ lọc), st(tần số, bán cung)
(function () {
  if (typeof Fx === "undefined" || !Fx.addPack) return;
  const run = (arr, f) => arr.forEach(f);
  Fx.addPack("nhac-cu", {
    ok: (c, T, N, st, r0) => run([0, 2, 4, 7, 9].slice(0, 3 + Math.min(2, c >> 1)), (s, i) => { T("triangle", st(r0, s), st(r0, s) * 0.99, 0.35, 0.12, i * 0.07); T("sine", st(r0, s) * 2, st(r0, s) * 2, 0.2, 0.04, i * 0.07); }),
    bad: (T) => { T("triangle", 330, 320, 0.3, 0.1); T("triangle", 262, 255, 0.4, 0.09, 0.1); },
    win: (T, N, st) => run([0, 2, 4, 7, 9, 12], (s, i) => T("triangle", st(523.25, s), st(523.25, s), 0.4, 0.1, i * 0.08)),
    tick: (T) => T("triangle", 1100, 1000, 0.08, 0.08),
  });
  Fx.addPack("marimba", {
    ok: (c, T, N, st, r0) => run([0, 4, 7], (s, i) => { T("sine", st(r0, s), st(r0, s), 0.22, 0.16, i * 0.08); T("sine", st(r0, s) * 4, st(r0, s) * 4, 0.05, 0.05, i * 0.08); }),
    bad: (T) => { T("sine", 294, 280, 0.22, 0.12); T("sine", 233, 220, 0.3, 0.12, 0.11); },
    win: (T, N, st) => run([0, 4, 7, 12, 16], (s, i) => T("sine", st(523.25, s), st(523.25, s), 0.22, 0.14, i * 0.07)),
    tick: (T) => T("sine", 800, 780, 0.06, 0.15),
  });
  Fx.addPack("bong-bong", {
    ok: (c, T, N) => { T("sine", 420 + c * 30, 1300, 0.12, 0.18); N(0.03, 0.1, 0.1, ["highpass", 4000, 9000]); },
    bad: (T) => T("sine", 520, 260, 0.25, 0.12),
    win: (T) => run([0, 0.1, 0.2], (t) => T("sine", 500 + t * 2000, 1500 + t * 2000, 0.1, 0.16, t)),
    tick: (T) => T("sine", 700, 1100, 0.04, 0.1),
  });
  Fx.addPack("robot", {
    ok: (c, T) => { T("square", 880, 880, 0.07, 0.07); T("square", 1320, 1320, 0.09, 0.07, 0.08); },
    bad: (T) => { T("square", 330, 330, 0.09, 0.07); T("square", 247, 247, 0.16, 0.07, 0.11); },
    win: (T, N, st) => { run([0, 4, 7, 12], (s, i) => T("square", st(440, s), st(440, s), 0.09, 0.07, i * 0.07)); N(0.08, 0.1, 0.3, ["bandpass", 2000, 800]); },
    tick: (T) => T("square", 2000, 2000, 0.02, 0.04),
  });
  Fx.addPack("huyen-ao", {
    ok: (c, T, N, st, r0) => run([0, 4, 7, 12, 16], (s, i) => T("sine", st(r0 * 2, s), st(r0 * 2, s), 0.6, 0.06, i * 0.05)),
    bad: (T) => { T("sine", 392, 370, 0.6, 0.08); T("sine", 311, 294, 0.7, 0.07, 0.12); },
    win: (T, N, st) => run([0, 4, 7, 11, 14, 19], (s, i) => T("sine", st(1046.5, s), st(1046.5, s), 0.9, 0.06, i * 0.09)),
    tick: (T) => T("sine", 1760, 1760, 0.1, 0.05),
  });
  Fx.addPack("ech-xanh", {
    ok: (c, T) => { T("sine", 280, 520, 0.09, 0.2); T("sine", 320, 600, 0.09, 0.2, 0.11); },
    bad: (T) => { T("sine", 300, 180, 0.16, 0.14); T("sine", 260, 150, 0.2, 0.12, 0.14); },
    win: (T) => run([0, 0.15, 0.3], (t, i) => T("sine", 260 + i * 40, 560 + i * 40, 0.1, 0.2, t)),
    tick: (T) => T("sine", 350, 420, 0.03, 0.12),
  });
  Fx.addPack("chuong-gio", {
    ok: (c, T) => run([0, 2, 4, 7, 9].sort(() => Math.random() - 0.5).slice(0, 3), (s, i) => T("sine", 1568 * Math.pow(2, s / 12), 1568 * Math.pow(2, s / 12), 0.7, 0.05, i * 0.06)),
    bad: (T) => { T("sine", 330, 300, 0.9, 0.1); T("sine", 392, 360, 0.9, 0.08, 0.12); },
    win: (T) => run([0, 2, 4, 7, 9, 12, 14, 16], (s, i) => T("sine", 1318 * Math.pow(2, s / 12), 1318 * Math.pow(2, s / 12), 0.8, 0.05, i * 0.07)),
    tick: (T) => T("sine", 2093, 2093, 0.12, 0.04),
  });
  // Hiệu ứng khi trả lời đúng: loại hạt mới (CSS .fxp.<loại> trong style.css)
  Object.assign(Fx.FXK, { tim: "heart", sao: "star", la: "leaf", tuyet: "snow", lua: "ember", bong: "bubble", den: "lantern" });
  // Vết chém mới (dữ liệu màu, độ dày, tia lửa); chỉ cần thêm vào Fx.BLADES
  Object.assign(Fx.BLADES, {
    "hoa-dao": { c: ["rgba(255,150,190,0)", "#ff9ab8", "#ffe0ec"], glow: "#ff7fb0", w: 11, spark: "#ffc2d6" },
    "ngan-ha": { c: ["rgba(150,100,255,0)", "#9b7aff", "#e8e0ff"], glow: "#7a5aff", w: 10, spark: "#ffffff", jitter: 2 },
    "la-xanh": { c: ["rgba(80,200,100,0)", "#5ac26a", "#e8ffe0"], glow: "#3fbf6a", w: 11, spark: "#a8f0a0" },
    "mat-troi": { c: ["rgba(255,170,0,0)", "#ffb300", "#fff6c0"], glow: "#ff9a00", w: 14, spark: "#ffe27a" },
    "tuyet-b": { c: ["rgba(200,230,255,0)", "#d6efff", "#ffffff"], glow: "#bfe4ff", w: 9, spark: "#ffffff" },
    "bong-ma": { c: ["rgba(90,40,160,0)", "#7a3fd0", "#d8b8ff"], glow: "#b070ff", w: 10, jitter: 5, spark: "#e0c8ff" },
    "ngoc-b": { c: ["rgba(40,200,150,0)", "#2fd0a0", "#d8fff0"], glow: "#18b088", w: 10, spark: "#aaffe0" },
    "do-ruc": { c: ["rgba(230,40,60,0)", "#e8304a", "#ffd0d8"], glow: "#ff2a4a", w: 13, spark: "#ff9aa8" },
  });
  (window.SHOPX_LISTS = window.SHOPX_LISTS || []).push((mkSet) => [
    ...mkSet("char", "Gói âm thanh", "sound", [
      ["nhac-cu", "Đàn tranh", "Tiếng đàn dây gảy nhẹ, trong trẻo.", 200],
      ["marimba", "Mộc cầm", "Tiếng gỗ ấm áp như đàn marimba.", 200],
      ["bong-bong", "Bong bóng", "Tiếng bóng nổ chút chít vui tai.", 160],
      ["robot", "Người máy", "Tiếng bíp bíp của rô-bốt.", 220],
      ["huyen-ao", "Huyền ảo", "Tiếng chuông thủy tinh vang xa như trong mơ.", 260],
      ["ech-xanh", "Ếch kêu", "Tiếng ộp oạp hài hước của chú ếch.", 180],
      ["chuong-gio", "Chuông gió", "Tiếng chuông gió leng keng nhẹ nhàng.", 220],
    ]),
    ...mkSet("char", "Gói hiệu ứng khi trả lời đúng", "fx", [
      ["tim", "Trái tim", "Trái tim hồng bay lên khi trả lời đúng.", 220],
      ["sao", "Sao vàng", "Những ngôi sao vàng nhỏ bắn tung.", 220],
      ["la", "Lá xanh", "Lá xanh bay lượn quanh đáp án.", 200],
      ["tuyet", "Bông tuyết", "Tuyết trắng rơi lấp lánh.", 220],
      ["lua", "Tàn lửa", "Những đốm lửa cam tung bay.", 240],
      ["bong", "Bong bóng", "Bong bóng xà phòng bay lên.", 200],
      ["den", "Đèn lồng nhỏ", "Những chiếc đèn lồng đỏ bay lên.", 260],
    ]),
    ...mkSet("game", "Vết chém (Chém Hoa Quả)", "blade", [
      ["hoa-dao", "Cánh đào", "Vệt hồng như cánh hoa đào, kèm tia hồng.", 200],
      ["ngan-ha", "Ngân hà", "Vệt tím xanh lấp lánh như dải ngân hà.", 260],
      ["la-xanh", "Lá xanh", "Vệt xanh lá tươi, rải tia xanh non.", 200],
      ["mat-troi", "Mặt trời", "Vệt cam vàng to bản rực rỡ.", 240],
      ["tuyet-b", "Tuyết trắng", "Vệt trắng xanh nhẹ, rơi tia tuyết.", 200],
      ["bong-ma", "Bóng ma", "Vệt tím run rẩy huyền bí.", 260],
      ["ngoc-b", "Ngọc lục", "Vệt xanh ngọc bóng loáng.", 220],
      ["do-ruc", "Đỏ rực", "Vệt đỏ thẫm mạnh mẽ.", 220],
    ]),
  ]);
})();
