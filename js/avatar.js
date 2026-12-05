// Ảnh đại diện có thời trang: linh vật + mũ + kính + áo + nền + khung. Dùng ở trang cá nhân, sảnh chờ, cửa hàng.
// Các món vẽ trên lưới 80x80 của khuôn mặt linh vật (Fx.face), áo vẽ trên lưới 100x100.
const Avatar = (() => {
  const P = (d, f, s, w) => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w || 2}" stroke-linejoin="round"` : ""}/>`;
  // [id, tên, mô tả, giá, hình]
  // Phần ngực của vest/sơ mi (lưới 100) và phần thân chibi (lưới 120)
  const SUIT_B = (tie) => `<path d="M38 72 L50 94 L62 72Z" fill="#fff"/><path d="M46 74 L54 74 L53 96 L50 100 L47 96Z" fill="${tie}"/><path d="M38 72 L50 96 M62 72 L50 96" stroke="rgba(0,0,0,.35)" stroke-width="2"/>`;
  const SUIT_F = (tie) => `<path d="M50 86 L60 110 L70 86Z" fill="#fff"/><path d="M57 90 L63 90 L62 112 L60 116 L58 112Z" fill="${tie}"/><path d="M50 86 L60 112 M70 86 L60 112" stroke="rgba(0,0,0,.35)" stroke-width="2"/><circle cx="60" cy="121" r="1.6" fill="rgba(0,0,0,.4)"/>`;
  const BOW_B = '<path d="M38 72 L50 94 L62 72Z" fill="#fff"/><path d="M42 76 L50 80 L42 84Z M58 76 L50 80 L58 84Z" fill="#111"/><circle cx="50" cy="80" r="2.4" fill="#111"/>';
  const BOW_F = '<path d="M50 86 L60 108 L70 86Z" fill="#fff"/><path d="M50 86 L60 110 M70 86 L60 110" stroke="#555" stroke-width="3"/><path d="M53 90 L60 94 L53 98Z M67 90 L60 94 L67 98Z" fill="#111"/><circle cx="60" cy="94" r="2" fill="#111"/>';  const ITEMS = {
    hat: [
      ["khong", "Không đội mũ", "Để đầu trần.", 0, ""],
      ["vip", "Mão vàng nạm ngọc", "Vương miện vàng nạm ngọc lấp lánh.", 0, '<path d="M10 30 L16 4 L28 18 L40 0 L52 18 L64 4 L70 30Z" fill="#ffd84d" stroke="#7a5a00" stroke-width="2" stroke-linejoin="round"/><circle class="fxpulse" cx="40" cy="12" r="4" fill="#e8365d"/><circle cx="22" cy="22" r="3" fill="#3b82d6"/><circle cx="58" cy="22" r="3" fill="#3fbf9a"/><path class="fxtw" d="M70 6 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z" fill="#fff"/><path class="fxtw" d="M6 12 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2-3 -3-1.2 3-1.2z" fill="#fff"/>'],
      ["len", "Mũ len đỏ", "Mũ len ấm áp có nhúm bông trắng.", 80, P("M10 30 Q12 2 40 2 Q68 2 70 30Z", "#c0392b", "#7a1f16") + '<rect x="8" y="26" width="64" height="9" rx="4" fill="#8f2a20" stroke="#7a1f16" stroke-width="2"/><circle cx="40" cy="2" r="5.5" fill="#fff" stroke="#bbb"/>'],
      ["non", "Nón lá", "Nón lá miền quê nhẹ nhàng.", 100, P("M4 32 L40 0 L76 32 Q40 24 4 32Z", "#e8c77a", "#7a5a1a") + '<path d="M18 27 Q40 20 62 27 M28 16 Q40 12 52 16" fill="none" stroke="#b8923e" stroke-width="1.5"/>'],
      ["hoa", "Hoa đào cài tóc", "Một cành hoa đào hồng bên tai.", 120, '<g class="fbsway" fill="#ffb3c8" stroke="#d6607f" stroke-width="1.4"><circle cx="60" cy="14" r="6"/><circle cx="67" cy="20" r="6"/><circle cx="58" cy="23" r="6"/><circle cx="52" cy="16" r="6"/></g><circle cx="59" cy="18" r="3.2" fill="#ffd84d"/>'],
      ["quan", "Mũ quan", "Mũ cánh chuồn của quan triều đình.", 180, '<rect x="21" y="2" width="38" height="24" rx="5" fill="#2a2a3a" stroke="#0e0e16" stroke-width="2"/><rect x="0" y="12" width="24" height="6" rx="3" fill="#2a2a3a" stroke="#0e0e16" stroke-width="1.6"/><rect x="56" y="12" width="24" height="6" rx="3" fill="#2a2a3a" stroke="#0e0e16" stroke-width="1.6"/><circle cx="40" cy="14" r="4" fill="#f2c230"/>'],
      ["rong", "Mũ rồng", "Chiếc mũ xanh ngọc có hai sừng rồng.", 220, P("M12 30 Q14 8 40 8 Q66 8 68 30Z", "#2fa58b", "#17594a") + '<path d="M22 14 Q14 2 10 -2 M58 14 Q66 2 70 -2" fill="none" stroke="#f2c230" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="16" r="4" fill="#ffd84d" stroke="#7a5a00"/>'],
      ["vuong", "Vương miện", "Vương miện vàng của bậc đế vương.", 320, P("M14 30 L18 4 L29 17 L40 0 L51 17 L62 4 L66 30Z", "#f2c230", "#7a5a00") + '<circle cx="40" cy="14" r="3.4" fill="#c0392b"/><path class="fxtw" d="M64 8 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z" fill="#fff"/><circle cx="24" cy="22" r="2.4" fill="#3b82d6"/><circle cx="56" cy="22" r="2.4" fill="#3b82d6"/>'],
    ],
    glass: [
      ["khong", "Không đeo kính", "Để mặt mộc.", 0, ""],
      ["tron", "Kính tròn", "Gọng tròn của thư sinh.", 60, '<circle cx="28" cy="43" r="9.5" fill="rgba(255,255,255,.22)" stroke="#5a3a22" stroke-width="2.4"/><circle cx="52" cy="43" r="9.5" fill="rgba(255,255,255,.22)" stroke="#5a3a22" stroke-width="2.4"/><path d="M37.5 43h5" stroke="#5a3a22" stroke-width="2.4"/>'],
      ["ram", "Kính râm", "Cặp kính đen ngầu.", 100, '<rect x="16" y="35" width="21" height="14" rx="6" fill="#16161e" stroke="#000" stroke-width="1.5"/><rect x="43" y="35" width="21" height="14" rx="6" fill="#16161e" stroke="#000" stroke-width="1.5"/><path d="M37 41h6" stroke="#000" stroke-width="2.4"/><path class="glint" d="M20 38l6 0" stroke="#fff" opacity=".5" stroke-width="2.4"/>'],
      ["sao", "Kính ngôi sao", "Gọng ngôi sao vàng lấp lánh.", 140, '<path d="M28 33 l2.6 6 6.4.5 -4.9 4.2 1.6 6.3 -5.7-3.5 -5.7 3.5 1.6-6.3 -4.9-4.2 6.4-.5z" fill="#ffd84d" stroke="#7a5a00" stroke-width="1.6"/><path d="M52 33 l2.6 6 6.4.5 -4.9 4.2 1.6 6.3 -5.7-3.5 -5.7 3.5 1.6-6.3 -4.9-4.2 6.4-.5z" fill="#ffd84d" stroke="#7a5a00" stroke-width="1.6"/>'],
      ["mat-na", "Mặt nạ tuồng", "Họa tiết đỏ trắng của mặt nạ tuồng.", 200, '<path d="M14 38 Q40 28 66 38 L62 50 Q40 44 18 50Z" fill="#c0392b" stroke="#7a1f16" stroke-width="2"/><path d="M22 41 Q28 37 34 42 M46 42 Q52 37 58 41" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'],
    ],
    robe: [
      ["thuong", "Áo thường", "Áo vải xanh xám giản dị.", 0, ["#7d93ab", "#4a5d73", ""], "Thường ngày"],
      ["thun-trang", "Áo thun trắng", "Áo thun trắng quần tối màu gọn gàng.", 60, ["#f4f4f6", "#4a4f5c", ""], "Thường ngày"],
      ["hoodie", "Áo hoodie", "Áo nỉ có mũ và túi trước.", 100, ["#5a6578", "#2a3140", '<path d="M40 88 Q50 98 60 88" fill="none" stroke="#2a3140" stroke-width="2.4"/>', "tunic", '<path d="M48 88 Q60 100 72 88" fill="none" stroke="#2a3140" stroke-width="3"/><path d="M48 112 H72 L70 124 H50Z" fill="rgba(0,0,0,.15)" stroke="#2a3140" stroke-width="1.4"/>'], "Thường ngày"],
      ["khoac-da", "Áo khoác da", "Áo da đen có khóa kéo.", 200, ["#2a2a32", "#0e0e14", '<path d="M50 74 V100" stroke="#c9c9d6" stroke-width="2"/>', "tunic", '<path d="M60 88 V126" stroke="#c9c9d6" stroke-width="2.4"/><path d="M46 90 L60 104 L74 90" fill="none" stroke="#4a4a56" stroke-width="3"/>'], "Thường ngày"],
      ["the-thao", "Đồ thể thao", "Áo đỏ có sọc trắng bên hông.", 120, ["#e8452c", "#7a1f16", "", "tunic", '<path d="M40 94 V124 M80 94 V124" stroke="#fff" stroke-width="3"/>'], "Thường ngày"],
      ["vo-phuc", "Võ phục trắng", "Võ phục trắng đai đen.", 140, ["#f4f4f6", "#4a4f5c", '<path d="M36 90 H64" stroke="#16161e" stroke-width="5"/>', "tunic", '<path d="M44 86 L60 110 L76 86" fill="none" stroke="#c9c9d6" stroke-width="2"/><path d="M40 112 H80" stroke="#16161e" stroke-width="6"/>'], "Thường ngày"],
      ["vest-den", "Vest đen", "Bộ vest đen lịch lãm, cà vạt đỏ.", 250, ["#2a2a36", "#101018", SUIT_B("#c0392b"), "suit", SUIT_F("#c0392b")], "Vest và lịch sự"],
      ["vest-xam", "Vest xám", "Bộ vest xám thanh lịch, cà vạt xanh.", 220, ["#6a7080", "#3a3f4c", SUIT_B("#2f6fb5"), "suit", SUIT_F("#2f6fb5")], "Vest và lịch sự"],
      ["vest-xanh", "Vest xanh navy", "Vest xanh đậm, cà vạt vàng.", 240, ["#24406e", "#10203c", SUIT_B("#f2c230"), "suit", SUIT_F("#f2c230")], "Vest và lịch sự"],
      ["vest-trang", "Vest trắng", "Vest trắng sang trọng, cà vạt đen.", 300, ["#f0f0f4", "#9aa0b2", SUIT_B("#1c1c24"), "suit", SUIT_F("#1c1c24")], "Vest và lịch sự"],
      ["tuxedo", "Tuxedo nơ", "Tuxedo đen cổ áo bóng, thắt nơ.", 350, ["#17171f", "#050509", BOW_B, "suit", BOW_F], "Vest và lịch sự"],
      ["so-mi", "Sơ mi cà vạt", "Sơ mi trắng thắt cà vạt, quần tây.", 120, ["#f4f4f6", "#2a2f3c", SUIT_B("#c0392b"), "tunic", '<path d="M50 86 L60 96 L70 86Z" fill="#fff" stroke="#c9d6e6" stroke-width="1.2"/><path d="M57 90 L63 90 L62 112 L60 116 L58 112Z" fill="#c0392b"/>'], "Vest và lịch sự"],
      ["gile", "Áo gile", "Gile xám ngoài sơ mi trắng.", 200, ["#f4f4f6", "#2a2f3c", '<path d="M40 74 L50 96 L60 74 L60 100 L40 100Z" fill="#4a5060"/>', "tunic", '<path d="M44 86 L60 112 L76 86 L76 126 H44Z" fill="#4a5060" stroke="#2a2f3c" stroke-width="1.4"/><path d="M52 86 L60 96 L68 86Z" fill="#fff"/><circle cx="60" cy="108" r="1.6" fill="#c9c9d6"/><circle cx="60" cy="117" r="1.6" fill="#c9c9d6"/>'], "Vest và lịch sự"],
      ["nam-sinh", "Đồng phục nam sinh", "Sơ mi trắng, cà vạt xanh đậm.", 130, ["#f4f4f6", "#24406e", SUIT_B("#24406e"), "tunic", '<path d="M50 86 L60 96 L70 86Z" fill="#fff" stroke="#c9d6e6" stroke-width="1.2"/><path d="M57 90 L63 90 L62 112 L60 116 L58 112Z" fill="#24406e"/>'], "Vest và lịch sự"],
      ["cong-so", "Đồ công sở nữ", "Áo vest nhỏ kèm chân váy bút chì.", 260, ["#3a4a66", "#222c44", SUIT_B("#fff"), "skirt", '<path d="M50 86 L60 106 L70 86Z" fill="#fff"/><path d="M50 86 L60 108 M70 86 L60 108" stroke="rgba(0,0,0,.35)" stroke-width="2"/>'], "Vest và lịch sự"],
      ["nu-sinh", "Đồng phục nữ sinh", "Áo trắng, nơ đỏ, chân váy xanh.", 150, ["#f4f4f6", "#24406e", '<path d="M44 80 L50 86 L56 80 L50 78Z M44 80 L38 84 L44 88Z M56 80 L62 84 L56 88Z" fill="#c0392b"/>', "skirt", '<path d="M52 88 L60 94 L68 88 L60 86Z" fill="#c0392b"/><path d="M52 88 L46 92 L52 96Z M68 88 L74 92 L68 96Z" fill="#c0392b"/>'], "Vest và lịch sự"],
      ["vay-dao", "Váy hoa đào", "Váy hồng thêu hoa đào.", 150, ["#f79ab6", "#b24a6a", '<circle cx="40" cy="86" r="3" fill="#fff"/><circle cx="60" cy="92" r="3" fill="#fff"/><circle cx="52" cy="98" r="2.4" fill="#fff"/>', "dress", '<circle cx="48" cy="100" r="2.6" fill="#fff"/><circle cx="68" cy="112" r="2.6" fill="#fff"/><circle cx="58" cy="124" r="2.4" fill="#fff"/><circle cx="42" cy="128" r="2.2" fill="#fff"/><circle cx="78" cy="126" r="2.2" fill="#fff"/>'], "Váy và đầm"],
      ["vay-xoe", "Váy xòe hồng", "Váy xòe hồng, thắt nơ ở eo.", 180, ["#ff9fc0", "#b24a6a", '<path d="M36 90 H64" stroke="#fff" stroke-width="4"/>', "dress", '<path d="M42 104 H78" stroke="#fff" stroke-width="4"/><path d="M60 104 l-7 -5 0 10z M60 104 l7 -5 0 10z" fill="#fff"/>'], "Váy và đầm"],
      ["vay-bien", "Váy xanh biển", "Váy xanh biển viền trắng.", 160, ["#4dabf7", "#1f5fa0", '<path d="M34 94 Q50 104 66 94" fill="none" stroke="#fff" stroke-width="2.4"/>', "dress", '<path d="M46 90 Q60 102 74 90" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M34 134 Q60 142 86 134" fill="none" stroke="#fff" stroke-width="2.4"/>'], "Váy và đầm"],
      ["vay-cuc", "Váy hoa cúc", "Váy vàng chấm hoa cúc trắng.", 160, ["#ffd84d", "#b8860b", '<circle cx="40" cy="86" r="3" fill="#fff"/><circle cx="60" cy="94" r="3" fill="#fff"/>', "dress", '<circle cx="50" cy="102" r="3" fill="#fff"/><circle cx="70" cy="110" r="3" fill="#fff"/><circle cx="56" cy="124" r="3" fill="#fff"/><circle cx="76" cy="130" r="2.6" fill="#fff"/><circle cx="42" cy="130" r="2.6" fill="#fff"/>'], "Váy và đầm"],
      ["dam-tim", "Đầm tím lụa", "Đầm lụa tím dịu dàng.", 220, ["#9b6bdc", "#5a3a9a", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#e8dcff" stroke-width="2.6"/>', "dress", '<path d="M44 90 Q60 104 76 90" fill="none" stroke="#e8dcff" stroke-width="2.6"/><path d="M40 104 H80" stroke="#e8dcff" stroke-width="2"/>'], "Váy và đầm"],
      ["dam-do", "Đầm dạ hội đỏ", "Đầm đỏ rực lấp lánh dự tiệc.", 320, ["#c0182c", "#6a0c18", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#ffd84d" stroke-width="2.6"/>', "dress", '<path d="M44 90 Q60 104 76 90" fill="none" stroke="#ffd84d" stroke-width="2.6"/><g fill="#ffd84d"><circle cx="50" cy="112" r="1.6"/><circle cx="70" cy="120" r="1.6"/><circle cx="58" cy="130" r="1.6"/><circle cx="44" cy="126" r="1.4"/><circle cx="78" cy="132" r="1.4"/></g>'], "Váy và đầm"],
      ["dam-cuoi", "Váy cưới trắng", "Váy cưới trắng tinh khôi.", 350, ["#fbfbff", "#aab0c4", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#c9d0e6" stroke-width="2.6"/>', "dress", '<path d="M44 90 Q60 104 76 90" fill="none" stroke="#c9d0e6" stroke-width="2.6"/><path d="M40 108 Q60 114 80 108" fill="none" stroke="#c9d0e6" stroke-width="2"/><path d="M34 134 Q60 142 86 134" fill="none" stroke="#c9d0e6" stroke-width="2"/>'], "Váy và đầm"],
      ["duong-phuc", "Đường phục đỏ", "Áo đỏ, nút thắt kiểu Đường.", 120, ["#c0392b", "#7a1f16", '<path d="M50 72 V100" stroke="#f2c230" stroke-width="2.4"/><circle cx="50" cy="80" r="2.6" fill="#f2c230"/><circle cx="50" cy="90" r="2.6" fill="#f2c230"/>'], "Cổ trang và truyền thống"],
      ["thu-sinh", "Áo thư sinh", "Áo xanh lam cổ trắng của người đèn sách.", 100, ["#3b82d6", "#1f4f8c", '<path d="M36 72 L50 90 L64 72Z" fill="#fff" stroke="#c9d6e6" stroke-width="1.4"/>'], "Cổ trang và truyền thống"],
      ["hanfu-xanh", "Hán phục xanh", "Áo choàng xanh cổ chéo, viền trắng.", 220, ["#3a8fd6", "#1f5a9a", '<path d="M34 72 L56 100" stroke="#fff" stroke-width="4"/>', "tunic", '<path d="M44 86 L72 124" stroke="#fff" stroke-width="5"/><path d="M40 118 H80" stroke="#f2c230" stroke-width="4"/>'], "Cổ trang và truyền thống"],
      ["hanfu-do", "Hán phục đỏ nữ", "Váy hán phục đỏ thêu vàng.", 260, ["#d4401f", "#8a2410", '<path d="M32 92 Q50 106 68 92" fill="none" stroke="#f2c230" stroke-width="3"/>', "dress", '<path d="M44 90 Q60 106 76 90" fill="none" stroke="#f2c230" stroke-width="3"/><path d="M40 104 H80" stroke="#f2c230" stroke-width="3"/><path d="M36 134 Q60 142 84 134" fill="none" stroke="#f2c230" stroke-width="2.4"/>'], "Cổ trang và truyền thống"],
      ["aodai-do", "Áo dài đỏ", "Áo dài đỏ thêu vàng.", 300, ["#c0392b", "#7a1f16", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#f2c230" stroke-width="2.6"/>', "dress", '<path d="M60 86 V140" stroke="#f2c230" stroke-width="2"/><path d="M46 90 Q60 100 74 90" fill="none" stroke="#f2c230" stroke-width="2.6"/>'], "Cổ trang và truyền thống"],
      ["aodai-trang", "Áo dài trắng", "Áo dài trắng nữ sinh.", 200, ["#fbfbff", "#aab0c4", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#c9d0e6" stroke-width="2.6"/>', "dress", '<path d="M60 86 V140" stroke="#c9d0e6" stroke-width="2"/>'], "Cổ trang và truyền thống"],
      ["aodai-xanh", "Áo dài xanh ngọc", "Áo dài xanh ngọc nhẹ nhàng.", 280, ["#2fa58b", "#17594a", '<path d="M32 92 Q50 104 68 92" fill="none" stroke="#bff0d8" stroke-width="2.6"/>', "dress", '<path d="M60 86 V140" stroke="#bff0d8" stroke-width="2"/>'], "Cổ trang và truyền thống"],
      ["lua-tim", "Áo lụa tím", "Lụa tím viền bạc.", 180, ["#8b5cf6", "#4c2b9e", '<path d="M32 72 Q50 94 68 72" fill="none" stroke="#e0d4ff" stroke-width="2.6"/>'], "Cổ trang và truyền thống"],
      ["ca-sa", "Cà sa", "Áo cà sa cam vàng của nhà sư.", 150, ["#e0802a", "#8f4a10", '<path d="M26 74 L74 100" stroke="#f2c230" stroke-width="5"/><circle cx="62" cy="92" r="3" fill="#c0392b"/>'], "Cổ trang và truyền thống"],
      ["giap-vang", "Giáp vàng", "Bộ giáp vàng rực.", 320, ["#f2c230", "#8a6410", '<path d="M30 74 Q50 86 70 74 M24 88 Q50 100 76 88" fill="none" stroke="#fff3a0" stroke-width="2.4"/><circle cx="26" cy="78" r="5" fill="#c0392b" stroke="#7a1f16"/><circle cx="74" cy="78" r="5" fill="#c0392b" stroke="#7a1f16"/>'], "Cổ trang và truyền thống"],
      ["long-bao", "Long bào", "Áo long bào vàng thêu rồng của hoàng đế.", 400, ["#f2c230", "#a02a10", '<path d="M30 80 Q50 92 70 80" fill="none" stroke="#c0392b" stroke-width="3"/>', "tunic", '<path d="M44 90 Q60 104 76 90" fill="none" stroke="#c0392b" stroke-width="3"/><path d="M42 112 Q52 104 60 112 Q68 104 78 112" fill="none" stroke="#c0392b" stroke-width="2.4"/><circle cx="60" cy="98" r="4" fill="#c0392b"/>'], "Cổ trang và truyền thống"],
      ["vip", "Long bào vàng", "Áo long bào vàng thêu rồng.", 0, ["#f2c230", "#8a5a00", '<path d="M44 96 Q60 108 76 96" fill="none" stroke="#c0182c" stroke-width="3"/>', "tunic", '<path d="M60 88 V124" stroke="#c0182c" stroke-width="3"/><circle cx="60" cy="104" r="5" fill="#c0182c" stroke="#8a5a00" stroke-width="1.5"/><path d="M48 118 H72" stroke="#c0182c" stroke-width="2.4"/><path d="M46 92 l6 4 M74 92 l-6 4" stroke="#fff3a0" stroke-width="1.6"/>'], "Đại Thánh"],
    ],
    pbg: [
      ["auto", "Màu theo tên", "Màu nền tự chọn theo biệt danh.", 0, null],
      ["vip", "Nền cung vàng", "Nền vàng kim có tia sáng xoay.", 0, ["#8a5a00", "#ffd84d"]],
      ["may", "Mây xanh", "Trời xanh mây trắng.", 60, ["#8ec5f0", "#e8f4ff"]],
      ["hoang-hon", "Hoàng hôn", "Trời chiều cam hồng.", 100, ["#ff9a5a", "#ffd9a8"]],
      ["dao", "Vườn đào", "Hồng đào dịu mắt.", 100, ["#ff9fb8", "#ffe3ec"]],
      ["rung", "Rừng xanh", "Xanh lá mát mắt.", 100, ["#5fb86a", "#d8f2d0"]],
      ["dem-sao", "Đêm sao", "Trời đêm tím thẫm có sao.", 150, ["#1c2352", "#6a5fd0", "stars"]],
      ["thien-cung", "Thiên cung", "Vàng kim và mây trời.", 200, ["#f2c230", "#fff3c0"]],
    ],
    wing: [
      ["khong", "Không cánh", "Không đeo cánh.", 0, ""],
      ["vip", "Cánh phượng vàng", "Đôi cánh vàng rực lửa.", 0, '<path d="M42 98 Q0 40 6 100 L16 90 L10 112 L24 104 L20 124 L42 114Z" fill="#ffcf4a" stroke="#a86a00" stroke-width="2" stroke-linejoin="round"/><path d="M14 86 L36 104 M12 104 L36 108" stroke="#fff3a0" stroke-width="2"/>'],
      ["thien-than", "Cánh thiên thần", "Đôi cánh trắng nhẹ như mây.", 200, '<path d="M42 98 Q4 56 6 112 Q22 102 42 118Z" fill="#fff" stroke="#bcd0e6" stroke-width="2"/><path d="M30 92 Q14 84 12 100" fill="none" stroke="#bcd0e6" stroke-width="1.5"/>'],
      ["buom", "Cánh bướm", "Cánh bướm tím có đốm sáng.", 220, '<path d="M42 98 Q0 50 8 96 Q12 112 42 108Z M42 108 Q12 112 14 132 Q30 134 42 116Z" fill="#c9a0f0" stroke="#7a3fb8" stroke-width="2"/><circle cx="16" cy="88" r="4" fill="#fff" opacity=".7"/>'],
      ["doi", "Cánh dơi", "Cánh tím đen bí ẩn.", 220, '<path d="M42 98 Q-2 70 4 118 Q14 104 22 118 Q30 106 42 116Z" fill="#3a2f55" stroke="#1c1630" stroke-width="2"/>'],
      ["rong", "Cánh rồng", "Cánh đỏ có gai của rồng lửa.", 300, '<path d="M42 98 L2 66 L10 90 L2 104 L16 108 L10 126 L42 114Z" fill="#c0392b" stroke="#7a1f16" stroke-width="2" stroke-linejoin="round"/><path d="M12 92 L36 106" stroke="#7a1f16" stroke-width="1.5"/>'],
    ],
    pet: [
      ["khong", "Không thú cưng", "Đi một mình.", 0, ""],
      ["meo", "Mèo con", "Chú mèo cam đi theo bạn.", 150, '<ellipse cx="16" cy="26" rx="11" ry="8" fill="#e8a84a" stroke="#5a3a22" stroke-width="1.6"/><circle cx="16" cy="13" r="9" fill="#e8a84a" stroke="#5a3a22" stroke-width="1.6"/><path d="M8 9 L9 0 L15 5Z M24 9 L23 0 L17 5Z" fill="#e8a84a" stroke="#5a3a22" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13" cy="13" r="1.3" fill="#2a1810"/><circle cx="19" cy="13" r="1.3" fill="#2a1810"/><path d="M27 28 Q36 22 32 14" fill="none" stroke="#e8a84a" stroke-width="3" stroke-linecap="round"/>'],
      ["chim", "Chim sẻ vàng", "Chú chim tròn vàng óng.", 120, '<ellipse cx="16" cy="22" rx="11" ry="10" fill="#ffd84d" stroke="#7a5a00" stroke-width="1.6"/><path d="M26 20 l7 2 -7 3z" fill="#f08a1c"/><circle cx="20" cy="18" r="1.6" fill="#2a1810"/><path d="M6 24 Q10 31 17 27" fill="none" stroke="#c99a1a" stroke-width="1.6"/>'],
      ["heo", "Heo con", "Chú heo hồng ham ăn.", 150, '<ellipse cx="16" cy="24" rx="13" ry="10" fill="#f7b3bf" stroke="#7a3a44" stroke-width="1.6"/><ellipse cx="26" cy="25" rx="5" ry="4" fill="#f08a9a" stroke="#7a3a44" stroke-width="1.2"/><path d="M8 16 L10 8 L16 14Z" fill="#f08a9a" stroke="#7a3a44" stroke-width="1.2"/><circle cx="19" cy="20" r="1.5" fill="#2a1810"/>'],
      ["rong-nho", "Rồng nhỏ", "Rồng con xanh ngọc biết bay.", 250, '<ellipse cx="16" cy="24" rx="11" ry="9" fill="#3fa98a" stroke="#17594a" stroke-width="1.6"/><circle cx="20" cy="12" r="8" fill="#3fa98a" stroke="#17594a" stroke-width="1.6"/><path d="M16 6 L14 0 L20 4Z M24 6 L26 0 L22 4Z" fill="#f2c230" stroke="#7a5a00" stroke-width="1.2"/><path d="M4 22 Q-4 14 2 8 Q6 16 10 20Z" fill="#2c8a70" stroke="#17594a" stroke-width="1.2"/><circle cx="23" cy="12" r="1.5" fill="#2a1810"/>'],
    ],
    hand: [
      ["khong", "Tay không", "Không cầm gì.", 0, ""],
      ["quat", "Quạt giấy", "Quạt giấy của thư sinh.", 100, '<path d="M0 0 L-16 -26 Q0 -34 16 -26Z" fill="#f4ead0" stroke="#7a5a1a" stroke-width="1.6"/><path d="M0 0 L-8 -29 M0 0 L8 -29" stroke="#c0392b" stroke-width="1.2"/>'],
      ["kiem-go", "Kiếm gỗ", "Thanh kiếm gỗ luyện võ.", 120, '<rect x="-2" y="-36" width="4" height="32" rx="1.5" fill="#d9b27a" stroke="#7a5a1a" stroke-width="1.2"/><rect x="-7" y="-5" width="14" height="4" rx="1" fill="#7a5a1a"/>'],
      ["sen", "Hoa sen", "Đóa sen hồng thanh khiết.", 150, '<path d="M0 0 V-14" stroke="#3b8f5a" stroke-width="3"/><g fill="#ffb3c8" stroke="#d6607f" stroke-width="1.4"><path d="M0 -14 Q-10 -20 -6 -30 Q0 -24 0 -14Z"/><path d="M0 -14 Q10 -20 6 -30 Q0 -24 0 -14Z"/><path d="M0 -14 Q-4 -28 0 -34 Q4 -28 0 -14Z"/></g>'],
      ["den-long", "Đèn lồng", "Chiếc đèn lồng đỏ may mắn.", 100, '<path d="M0 0 V-8" stroke="#7a5a1a" stroke-width="1.6"/><ellipse cx="0" cy="-20" rx="10" ry="12" fill="#e8452c" stroke="#7a1f16" stroke-width="1.6"/><path d="M-6 -30 H6 M-6 -10 H6" stroke="#f2c230" stroke-width="2"/>'],
      ["nhu-y", "Gậy như ý", "Gậy đỏ đầu vàng.", 250, '<rect x="-2" y="-46" width="4" height="96" rx="2" fill="#c0392b" stroke="#7a1f16" stroke-width="1.2"/><rect x="-3.5" y="-46" width="7" height="9" rx="2" fill="#f2c230" stroke="#7a5a00"/><rect x="-3.5" y="41" width="7" height="9" rx="2" fill="#f2c230" stroke="#7a5a00"/>'],
      ["quyen-truong", "Quyền trượng", "Quyền trượng vàng nạm ngọc đỏ của bậc đế vương.", 300, '<rect x="-2" y="-52" width="4" height="100" rx="2" fill="#f2c230" stroke="#7a5a00" stroke-width="1.2"/><path d="M-9 -52 L-6 -64 L0 -55 L6 -64 L9 -52Z" fill="#f2c230" stroke="#7a5a00" stroke-width="1.4" stroke-linejoin="round"/><circle cx="0" cy="-60" r="6" fill="#c0182c" stroke="#7a5a00" stroke-width="1.6"/><circle cx="-2" cy="-62" r="1.8" fill="#fff" opacity=".8"/><rect x="-4" y="-20" width="8" height="5" rx="2" fill="#c0182c" stroke="#7a5a00"/>'],
      ["truong-phap", "Gậy phép pháp sư", "Cây gậy gỗ gắn tinh thể xanh phát sáng.", 280, '<rect x="-2" y="-44" width="4" height="92" rx="2" fill="#7a4a2a" stroke="#3a1e0c" stroke-width="1.2"/><g class="fxpulse"><path d="M0 -66 L8 -54 L0 -42 L-8 -54Z" fill="#7fd1ff" stroke="#1f5fa0" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 -62 L3 -54 L0 -48" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/></g><path d="M-6 -44 Q0 -40 6 -44" fill="none" stroke="#3a1e0c" stroke-width="2"/>'],
      ["truong-rong", "Trượng đầu rồng", "Trượng xanh ngọc, đầu rồng ngậm ngọc trai.", 350, '<rect x="-2" y="-44" width="4" height="92" rx="2" fill="#2fa58b" stroke="#17594a" stroke-width="1.2"/><path d="M-9 -46 Q-6 -62 8 -58 Q12 -52 6 -48 Q0 -46 -2 -42Z" fill="#3fa98a" stroke="#17594a" stroke-width="1.6" stroke-linejoin="round"/><path d="M-4 -58 L-7 -66 M2 -60 L1 -68" stroke="#f2c230" stroke-width="2.2" stroke-linecap="round"/><circle cx="8" cy="-52" r="3.4" fill="#fff3a0" stroke="#d9a21b"/><circle cx="-1" cy="-55" r="1.4" fill="#2a1810"/>'],
      ["bao-kiem", "Bảo kiếm", "Thanh kiếm sắc nạm vàng.", 260, '<rect x="-2.5" y="-50" width="5" height="42" fill="#dfe6ee" stroke="#7a8296" stroke-width="1.2"/><path d="M-2.5 -50 L0 -58 L2.5 -50Z" fill="#dfe6ee" stroke="#7a8296" stroke-width="1.2"/><rect x="-10" y="-8" width="20" height="4.5" rx="2" fill="#f2c230" stroke="#7a5a00"/><rect x="-2" y="-4" width="4" height="12" fill="#7a1f16"/><circle cx="0" cy="10" r="2.6" fill="#f2c230"/>'],
    ],
    balloon: [
      ["khong", "Không bóng bay", "Tay không có gì.", 0, null],
      ["do", "Bóng đỏ", "Quả bóng đỏ tươi.", 60, ["#e8452c", "#7a1f16", "ell"]],
      ["xanh", "Bóng xanh", "Quả bóng xanh trời.", 60, ["#4dabf7", "#1f5fa0", "ell"]],
      ["tim", "Bóng trái tim", "Bóng hình trái tim hồng.", 100, ["#ff6b9a", "#a02a58", "heart"]],
      ["sao", "Bóng ngôi sao", "Bóng ngôi sao vàng.", 100, ["#ffd84d", "#9a6a00", "star"]],
    ],
    aura: [
      ["khong", "Không hiệu ứng", "Không có hiệu ứng.", 0, ""],
      ["vip", "Hào quang vàng", "Vầng sáng vàng và sao lấp lánh.", 0, '<circle class="fxpulse" cx="60" cy="100" r="62" fill="none" stroke="#ffd84d" stroke-width="2" opacity=".6"/><circle class="fxpulse" cx="60" cy="100" r="50" fill="#ffe27a" opacity=".22"/><g class="fxtw" fill="#fff3a0" stroke="#d9a21b" stroke-width="1"><path d="M10 44 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z"/><path d="M104 64 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z"/><path d="M96 18 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z"/><path d="M12 124 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z"/></g>'],
      ["lap-lanh", "Lấp lánh", "Những vì sao nhỏ nhấp nháy quanh người.", 150, '<g class="fxtw" fill="#fff3a0" stroke="#d9a21b" stroke-width="1"><path d="M10 40 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z"/><path d="M104 60 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z"/><path d="M96 20 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z"/><path d="M8 120 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5-4 -4-1.5 4-1.5z"/></g>'],
      ["vang", "Hào quang vàng", "Quầng sáng vàng bao quanh.", 250, '<g class="fxpulse"><circle cx="60" cy="100" r="60" fill="#ffe27a" opacity=".28"/><circle cx="60" cy="100" r="46" fill="#ffe27a" opacity=".32"/></g>'],
      ["canh-hoa", "Cánh hoa bay", "Cánh hoa đào rơi quanh bạn.", 200, '<g class="fxfall" fill="#ffb3c8" stroke="#d6607f" stroke-width="1"><path d="M14 30 q6-4 8 2 q-6 4 -8 -2z"/><path d="M98 44 q6-4 8 2 q-6 4 -8 -2z"/><path d="M104 104 q6-4 8 2 q-6 4 -8 -2z"/><path d="M8 84 q6-4 8 2 q-6 4 -8 -2z"/><path d="M90 12 q6-4 8 2 q-6 4 -8 -2z"/></g>'],
      ["tuyet", "Tuyết rơi", "Hạt tuyết trắng rơi nhẹ nhàng.", 220, '<g fill="#fff" opacity=".95">' + [0,1,2,3,4,5,6,7,8].map((i) => `<circle class="fxf" cx="${8 + i * 13}" cy="-6" r="${1.6 + (i % 3) * .7}" style="animation-delay:${(i * 0.55).toFixed(2)}s;animation-duration:${3.4 + (i % 4) * .6}s"/>`).join("") + '</g>'],
      ["bong-bong", "Bong bóng", "Bong bóng xà phòng bay lên.", 200, '<g fill="rgba(255,255,255,.35)" stroke="#7fc8f0" stroke-width="1.2">' + [0,1,2,3,4,5,6].map((i) => `<circle class="fxr" cx="${12 + i * 16}" cy="172" r="${3 + (i % 3) * 1.6}" style="animation-delay:${(i * 0.7).toFixed(2)}s;animation-duration:${4 + (i % 3)}s"/>`).join("") + '</g>'],
      ["sao-bang", "Sao băng", "Những vệt sao băng vụt qua.", 260, '<g stroke="#fff3a0" stroke-width="2.4" stroke-linecap="round">' + [0,1,2].map((i) => `<path class="fxs" d="M${70 + i * 18} ${4 + i * 22} l-16 10" style="animation-delay:${(i * 1.1).toFixed(2)}s"/>`).join("") + '</g>'],
      ["lua", "Lửa bốc", "Ngọn lửa cam bập bùng dưới chân.", 300, '<g class="fxfire"><path d="M30 156 Q26 134 36 120 Q36 138 44 142 Q42 126 52 114 Q54 134 60 142 Q64 126 72 118 Q74 136 80 140 Q88 134 86 156Z" fill="#ff8a1c" opacity=".85"/><path d="M44 156 Q42 140 50 132 Q52 144 58 148 Q62 138 70 134 Q72 146 76 156Z" fill="#ffd84d" opacity=".9"/></g>'],
      ["hoa-sen", "Sen nở", "Những cánh sen hồng nở quanh chân.", 240, '<g class="fxpulse" fill="#ffb3c8" stroke="#d6607f" stroke-width="1.2"><path d="M20 156 Q14 144 22 134 Q28 146 30 156Z"/><path d="M100 156 Q106 144 98 134 Q92 146 90 156Z"/><path d="M34 158 Q30 146 38 138 Q44 148 44 158Z"/><path d="M86 158 Q90 146 82 138 Q76 148 76 158Z"/></g>'],
    ],
    prop: [
      ["khong", "Không đạo cụ", "Nền trống.", 0, ""],
      ["cay-dao", "Cây đào", "Cành đào nở hoa bên góc.", 100, '<path d="M14 170 Q18 130 12 98" stroke="#7a4a2a" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#ffb3c8" stroke="#d6607f" stroke-width="1.2"><circle cx="10" cy="90" r="9"/><circle cx="24" cy="98" r="8"/><circle cx="3" cy="102" r="7"/><circle cx="19" cy="82" r="7"/></g><g class="fxfall" fill="#ffb3c8" stroke="#d6607f" stroke-width=".8"><path d="M18 100 q4-3 6 1 q-4 3 -6 -1z"/><path d="M6 108 q4-3 6 1 q-4 3 -6 -1z"/><path d="M26 94 q4-3 6 1 q-4 3 -6 -1z"/></g>'],
      ["da", "Núi đá", "Tảng đá xám bên chân.", 80, '<path d="M2 160 Q6 138 24 142 Q36 148 40 160Z" fill="#9aa0a8" stroke="#555" stroke-width="2"/><path d="M12 148 Q20 144 26 150" fill="none" stroke="#c9ced6" stroke-width="2"/>'],
      ["chua", "Chùa nhỏ", "Ngôi chùa mái đỏ phía sau.", 160, '<rect x="84" y="132" width="30" height="26" fill="#f1dfae" stroke="#5a3a22" stroke-width="2"/><path d="M80 132 L99 114 L118 132Z" fill="#c0392b" stroke="#5a3a22" stroke-width="2" stroke-linejoin="round"/><rect x="95" y="142" width="8" height="16" fill="#7a3a1a"/><circle class="fxpulse" cx="88" cy="150" r="3" fill="#ff9a3c"/><circle class="fxpulse" cx="110" cy="150" r="3" fill="#ff9a3c"/>'],
      ["trong", "Trống hội", "Chiếc trống đỏ ngày lễ.", 140, '<g class="fbbeat"><ellipse cx="100" cy="148" rx="13" ry="14" fill="#c0392b" stroke="#7a1f16" stroke-width="2"/><ellipse cx="100" cy="136" rx="13" ry="4.5" fill="#f2c230" stroke="#7a5a00"/></g><path d="M90 140 V156 M110 140 V156" stroke="#f2c230" stroke-width="1.5"/>'],
      ["ruong", "Rương báu", "Chiếc rương gỗ thắt vàng.", 180, '<circle class="fxpulse" cx="99" cy="140" r="16" fill="#ffd84d" opacity=".35"/><rect x="84" y="138" width="30" height="20" rx="3" fill="#a8641a" stroke="#4a2c0a" stroke-width="2"/><path d="M84 146 H114" stroke="#f2c230" stroke-width="3"/><rect x="96" y="143" width="6" height="7" rx="1" fill="#f2c230" stroke="#7a5a00"/>'],
    ],
    intro: [
      ["khong", "Không lời chào", "Không hiện lời chào.", 0, ""],
      ["chao", "Xin chào", "Lời chào thân thiện.", 60, "Xin chào các bạn!"],
      ["cham", "Chăm chỉ", "Lời hẹn học mỗi ngày.", 80, "Hôm nay mình học tiếp nhé!"],
      ["thach", "Thách đấu", "Lời thách đấu vui vẻ.", 100, "Ai dám thách đấu với mình?"],
      ["jiayou", "Cố lên", "Cổ vũ bằng tiếng Trung.", 80, "加油！Cùng cố gắng nào!"],
      ["choi", "Chơi cùng", "Rủ bạn vào phòng chơi.", 60, "Vào phòng chơi cùng mình đi!"],
    ],
    badge: [
      ["khong", "Không huy hiệu", "Không gắn huy hiệu.", 0, null],
      ["vip", "Huy hiệu vàng đỏ", "Huy chương vàng đỏ độc quyền.", 0, ["#ffd84d", "#c0182c"]],
      ["dong", "Huy hiệu đồng", "Huy chương đồng.", 60, ["#c8833a", "#7a4a1a"]],
      ["bac", "Huy hiệu bạc", "Huy chương bạc.", 100, ["#c9ced8", "#6a7080"]],
      ["vang", "Huy hiệu vàng", "Huy chương vàng.", 160, ["#f2c230", "#7a5a00"]],
      ["ngoc", "Huy hiệu ngọc", "Huy chương ngọc bích.", 220, ["#3fbf9a", "#17594a"]],
      ["rong", "Huy hiệu rồng", "Huy chương đỏ vàng của cao thủ.", 300, ["#c0392b", "#f2c230"]],
    ],
    plate: [
      ["khong", "Bảng tên mặc định", "Chữ thường, không nền.", 0, ["transparent", "inherit", "transparent"]],
      ["vip", "Bảng vàng kim", "Vàng kim ánh sáng lướt, viền đôi.", 0, ["#f2c230", "#4a1f00", "#7a5a00", "pl-vip"]],
      ["go", "Bảng gỗ", "Tấm bảng gỗ nâu.", 80, ["#d9b27a", "#4a2c12", "#7a5a1a"]],
      ["ngoc", "Bảng ngọc", "Ngọc bích xanh dịu.", 120, ["#bff0d8", "#17594a", "#3fa98a"]],
      ["lua-do", "Bảng lụa đỏ", "Lụa đỏ viền vàng.", 150, ["#c0392b", "#fff3a0", "#f2c230"]],
      ["vang", "Bảng vàng ròng", "Vàng ánh kim, chữ nâu đậm.", 250, ["#f2c230", "#4a2c12", "#7a5a00"]],
      ["dem", "Bảng đêm sao", "Nền tím thẫm, chữ sáng.", 200, ["#2a2358", "#ffe9a8", "#8b5cf6"]],
      ["neon", "Bảng neon", "Chữ neon xanh nhấp nháy.", 220, ["#0a0a1a", "#5ff3ff", "#5ff3ff", "pl-neon"]],
      ["lua", "Bảng lửa", "Nền lửa bập bùng.", 260, ["#c0392b", "#fff3a0", "#f2c230", "pl-fire"]],
      ["bang", "Bảng băng", "Nền băng lấp lánh.", 240, ["#bfe9ff", "#1f5fa0", "#7fc8f0", "pl-ice"]],
      ["cau-vong", "Bảng cầu vồng", "Chữ đổi bảy sắc.", 280, ["#ffffff", "#c0392b", "#d8d8e0", "pl-rainbow"]],
      ["hoang-gia", "Bảng hoàng gia", "Vàng ánh kim, ánh sáng lướt qua.", 350, ["#f2c230", "#4a2c12", "#7a5a00", "pl-royal"]],
      ["ruy-bang", "Bảng ruy băng", "Dải lụa đỏ hai đầu nhọn.", 180, ["#d4401f", "#ffffff", "#8a2410", "pl-ribbon"]],
      ["thuy-mac", "Bảng thủy mặc", "Giấy xưa, chữ nét bút mực.", 160, ["#f4ecd8", "#222222", "#222222", "pl-ink"]],
      ["sakura", "Bảng hoa anh đào", "Nền hồng, cánh hoa bay ngang.", 220, ["#ffc2d6", "#7a1f4a", "#ff8fb0", "pl-sakura"]],
      ["dai-duong", "Bảng đại dương", "Sóng xanh dập dờn.", 240, ["#2f8fd8", "#ffffff", "#9fe0ff", "pl-ocean"]],
      ["dem-sao-dong", "Bảng đêm sao lấp lánh", "Trời đêm, sao nhấp nháy.", 260, ["#1f2760", "#fff3b0", "#8b7cf0", "pl-night"]],
      ["truc", "Bảng rừng trúc", "Sọc trúc xanh mát.", 200, ["#3f9a52", "#ffffff", "#bfeacb", "pl-bamboo"]],
      ["nui-lua", "Bảng núi lửa", "Đỏ rực, hơi nóng bốc lên.", 280, ["#7a1410", "#ffe9a8", "#ff8a1c", "pl-volcano"]],
      ["thien-cung", "Bảng thiên cung", "Mây vàng trôi trên nền sáng.", 300, ["#ffe9a0", "#7a4a00", "#f2c230", "pl-cloud"]],
      ["vay-rong", "Bảng vảy rồng", "Vảy rồng ngọc, viền vàng.", 320, ["#1f8a74", "#fff3a0", "#f2c230", "pl-scale"]],
      ["set", "Bảng sấm sét", "Chớp trắng lóe lên.", 300, ["#1a2548", "#fff7a8", "#6aa0ff", "pl-bolt"]],
      ["cau-vong-nen", "Bảng cầu vồng nền", "Nền bảy sắc chạy mãi.", 340, ["#ff6b8a", "#ffffff", "#ffffff", "pl-rbbg"]],
      ["kim-cuong", "Bảng kim cương", "Xanh bạc, tia sáng lóe.", 380, ["#9fd8f5", "#0e2a4a", "#e8f8ff", "pl-diamond"]],
      ["sen-hong", "Bảng sen hồng", "Gợn nước và sen hồng.", 220, ["#ffd6e6", "#8a2a5a", "#7fcf9a", "pl-lotus"]],
      ["vien-rong", "Bảng viền rồng", "Lụa đỏ, viền vàng hai lớp.", 400, ["#b01a1a", "#ffe9a0", "#f2c230", "pl-ornate"]],
    ],
    flag: [
      ["khong", "Không treo cờ", "Không có cờ hiệu.", 0, null],
      ["phuc", "Cờ chữ Phúc", "Cờ đỏ chữ 福 may mắn.", 80, ["#c0392b", "#f2c230", "福"]],
      ["hoc", "Cờ chữ Học", "Cờ xanh chữ 学 chăm chỉ.", 80, ["#2f6fb5", "#fff", "学"]],
      ["rong", "Cờ rồng", "Cờ xanh ngọc chữ 龙.", 150, ["#2fa58b", "#fff3a0", "龙"]],
      ["tinh", "Cờ ngôi sao", "Cờ tím có sao vàng.", 150, ["#6b4bc8", "#ffd84d", "★"]],
      ["vuong", "Cờ vương giả", "Cờ vàng chữ 王.", 250, ["#f2c230", "#7a1f16", "王"]],
    ],
    frame: [      ["khong", "Không viền", "Ảnh không có viền.", 0],
      ["vip", "Khung vàng kim", "Khung vàng nhấp nháy ánh kim.", 0],
      ["vang", "Viền vàng", "Vòng vàng ánh kim.", 120],
      ["do", "Viền lụa đỏ", "Vòng đỏ viền vàng may mắn.", 150],
      ["ngoc", "Viền ngọc bích", "Vòng ngọc xanh bóng.", 180],
      ["cau", "Viền cầu vồng", "Bảy sắc đổi màu.", 250],
      ["rong", "Viền rồng", "Viền vàng đỏ hai lớp của bậc cao thủ.", 320],
    ],
  };
  // Đồ độc quyền VIP: chỉ tài khoản có quyền mới dùng được; người khác chỉ xem thử
  const VIP_ONLY = new Set(["hat:vip", "wing:vip", "aura:vip", "pbg:vip", "frame:vip", "plate:vip", "badge:vip", "robe:vip"]);
  const isVipItem = (kind, id) => VIP_ONLY.has(kind + ":" + id);
  // Bậc gói cần có: 1 = Hành Giả (mão, khung, bảng tên, huy hiệu), 2 = Đại Thánh (long bào, cánh, hào quang, nền Thiên Cung)
  const VIP_TIER = { "hat:vip": 1, "frame:vip": 1, "plate:vip": 1, "badge:vip": 1, "robe:vip": 2, "wing:vip": 2, "aura:vip": 2, "pbg:vip": 2 };
  const vipTier = (kind, id) => VIP_TIER[kind + ":" + id] || 0;
  const hasPerk = () => typeof Cloud !== "undefined" && (Cloud.tier || 0) > 0;
  const myTier = () => (typeof Cloud !== "undefined" && Cloud.tier) || 0;
  const vipMark = (t) => { return ""; const g = t >= 2; return `<svg class="vipmark" viewBox="0 0 24 24" aria-label="${g ? "Đại Thánh" : "Hành Giả"}"><path d="M3 18 L1.5 7 L7.5 12 L12 4 L16.5 12 L22.5 7 L21 18Z" fill="${g ? "#ffd84d" : "#d9e0ea"}" stroke="${g ? "#8a5a00" : "#566273"}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="9" r="1.4" fill="${g ? "#e8365d" : "#3f74c8"}"/></svg>`; };  const DEF = { emo: "ok", act: "dung", hat: "khong", glass: "khong", robe: "thuong", pbg: "auto", frame: "khong", wing: "khong", pet: "khong", hand: "khong", balloon: "khong", aura: "khong", plate: "khong", flag: "khong", prop: "khong", intro: "khong", badge: "khong" };
  const KEYS = ["hat", "glass", "robe", "pbg", "frame", "wing", "pet", "hand", "balloon", "aura", "plate", "flag", "prop", "intro", "badge"];
  const find = (kind, id) => ITEMS[kind].find((x) => x[0] === id) || ITEMS[kind][0];
  const items = (kind, sec) => ITEMS[kind].filter((x) => !sec || x[5] === sec).map((x) => [x[0], x[1], x[2], x[3]]);
  const secs = (kind) => [...new Set(ITEMS[kind].map((x) => x[5]).filter(Boolean))];
  let uid = 0;
  // Món đã đổi sắc màu (bảng màu trong Kho đồ): bọc lại bằng bộ lọc xoay sắc
  const tintW = (l, kind, svg) => (window.Tint && Tint.wrapHue && svg ? Tint.wrapHue(svg, Tint.hueOf(l.tint, kind, l[kind])) : svg || "");
  const hw = (l, kind) => tintW(l, kind, find(kind, l[kind])[4]);
  const hue = (s) => { let h = 0; for (const ch of String(s || "?")) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };

  // Món đang mặc của chính mình (lấy từ trạng thái cửa hàng)
  const mine = () => { const s = (Core.S.ui && Core.S.ui.shop) || {}; const o = { mascot: s.mascot || "gautruc" }; KEYS.forEach((k) => { o[k] = s[k] || DEF[k]; }); o.emo = s.emo || "ok"; o.act = s.act || "dung"; o.pcover = s.pcover || "auto"; o.vip = myTier(); KEYS.forEach((k) => { const t = vipTier(k, o[k]); if (t && t > o.vip) o[k] = DEF[k]; }); const tn = window.Tint && Tint.forLook ? Tint.forLook(o) : null; if (tn) o.tint = tn; return o; };
  const pack = (l) => JSON.stringify([l.mascot, ...KEYS.map((k) => l[k] || DEF[k]), l.emo || "ok", l.act || "dung", +l.vip || 0, l.pcover || "auto", ...(l.tint ? [l.tint] : [])]);
  const unpack = (t) => { try { const a = JSON.parse(t), o = { mascot: a[0] }; KEYS.forEach((k, i) => { o[k] = a[i + 1] || DEF[k]; }); o.emo = a[KEYS.length + 1] || "ok"; o.act = a[KEYS.length + 2] || "dung"; o.vip = +a[KEYS.length + 3] || 0; o.pcover = a[KEYS.length + 4] || "auto"; const tn = a[KEYS.length + 5]; if (tn && typeof tn === "object") o.tint = tn; return o; } catch (e) { return null; } };

  function svg(look, nick) {
    const l = { ...DEF, mascot: "gautruc", ...(look || {}) }, id = "av" + ++uid;
    const bg = find("pbg", l.pbg)[4] || [`hsl(${hue(nick)} 62% 66%)`, `hsl(${(hue(nick) + 40) % 360} 70% 86%)`];
    const rb = (window.Tint ? Tint.robe(l.robe, find("robe", l.robe)[4], l.tint) : find("robe", l.robe)[4]);
    let face = "";
    try { face = Fx.faceEmo(l.mascot, l.emo || "ok").replace("<svg ", '<svg x="12" y="6" width="76" height="76" '); } catch (e) {}
    const stars = bg[2] === "stars" ? '<g fill="#fff"><circle cx="16" cy="20" r="1.4"/><circle cx="82" cy="14" r="1.6"/><circle cx="90" cy="46" r="1.2"/><circle cx="8" cy="52" r="1.2"/><circle cx="74" cy="30" r="1"/></g>' : "";
    return `<svg viewBox="0 0 100 100" class="avsvg" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#${id})"/>${stars}
      <path d="M6 100 Q8 74 34 72 L66 72 Q92 74 94 100Z" fill="${rb[0]}" stroke="${rb[1]}" stroke-width="2"/>${rb[2]}
      ${face}<g transform="translate(12 6) scale(.95)">${hw(l, "glass")}${hw(l, "hat")}</g></svg>`;
  }
  const SKIN = { wukong: "#b98049", bajie: "#f4b3bd", shatang: "#8fb0cc", honghai: "#ffd9b8", tangseng: "#ffe0c2", meo: "#e8a84a", gautruc: "#fafafa", tho: "#fdfdfd", rong: "#3fa98a", cao: "#e8743a", ngua: "#f4f4f4", vosi: "#f6d3a8", hiepkhach: "#e8c08a", bacdau: "#f6d3a8", hoangtu: "#fbdcc0", congchua: "#fbdcc0", nuhiep: "#f6d3a8", bobnau: "#fbdcc0", tocxanh: "#f6d3a8", thusinh: "#f6d3a8", tieuthu: "#f6d3a8", hoathuong: "#f6d3a8", tienu: "#fbdcc0" };
  const BODY_DECOR = {
    "thu-sinh": '<path d="M52 86 L60 100 L68 86Z" fill="#fff" stroke="#c9d6e6" stroke-width="1.4"/>',
    "duong-phuc": '<path d="M60 88 V126" stroke="#f2c230" stroke-width="2"/><circle cx="60" cy="98" r="2.2" fill="#f2c230"/><circle cx="60" cy="110" r="2.2" fill="#f2c230"/>',
    "lua-tim": '<path d="M46 88 Q60 104 74 88" fill="none" stroke="#e0d4ff" stroke-width="2.4"/>',
    "vay-dao": '<circle cx="48" cy="100" r="2.6" fill="#fff"/><circle cx="68" cy="108" r="2.6" fill="#fff"/><circle cx="58" cy="118" r="2.2" fill="#fff"/>',
    "ca-sa": '<path d="M42 90 L78 124" stroke="#f2c230" stroke-width="5"/><circle cx="70" cy="116" r="3" fill="#c0392b"/>',
    "giap-vang": '<path d="M46 98 Q60 110 74 98" fill="none" stroke="#fff3a0" stroke-width="2.2"/><circle cx="40" cy="94" r="5" fill="#c0392b" stroke="#7a1f16"/><circle cx="80" cy="94" r="5" fill="#c0392b" stroke="#7a1f16"/>',
  };
  const balloonSvg = (b) => {
    if (!b) return "";
    const shape = b[2] === "heart" ? `<path d="M14 46 C-6 30 0 12 14 20 C28 12 34 30 14 46Z" fill="${b[0]}" stroke="${b[1]}" stroke-width="2"/>` : b[2] === "star" ? `<path d="M14 8 l5 11 12 1.5 -9 8 3 12 -11-6 -11 6 3-12 -9-8 12-1.5z" fill="${b[0]}" stroke="${b[1]}" stroke-width="2" stroke-linejoin="round"/>` : `<ellipse cx="14" cy="26" rx="12" ry="16" fill="${b[0]}" stroke="${b[1]}" stroke-width="2"/><path d="M8 18 Q9 12 14 11" stroke="#fff" opacity=".7" fill="none" stroke-width="2" stroke-linecap="round"/>`;
    return `<g class="fbbal"><path d="M16 48 Q22 90 26 122" fill="none" stroke="#8a8a96" stroke-width="1.4"/><g transform="translate(2 8)">${shape}</g></g>`;
  };
  // Toàn thân chibi: đầu to linh vật + thân nhỏ, mặc áo, đeo cánh, cầm đồ, dắt thú cưng, bóng bay, hào quang
  // Nền động cho từng kiểu nền ảnh đại diện (toàn thân)
  const BG_FX = {
    may: '<g class="bgcloud"><ellipse cx="30" cy="30" rx="16" ry="6" fill="#fff" opacity=".8"/><ellipse cx="40" cy="26" rx="10" ry="6" fill="#fff" opacity=".8"/></g><g class="bgcloud b2"><ellipse cx="90" cy="52" rx="14" ry="5" fill="#fff" opacity=".7"/><ellipse cx="98" cy="48" rx="8" ry="5" fill="#fff" opacity=".7"/></g>',
    vip: '<g class="bgray"><path d="M60 100 L20 0 L40 0Z M60 100 L70 0 L90 0Z M60 100 L100 0 L120 0Z" fill="#fff3a0" opacity=".3"/></g><g class="fxtw" fill="#fff"><circle cx="20" cy="30" r="1.6"/><circle cx="100" cy="50" r="1.6"/><circle cx="90" cy="14" r="1.2"/></g>',
    "hoang-hon": '<circle class="bgsun" cx="60" cy="118" r="26" fill="#fff3a0" opacity=".85"/>',
    dao: '<g class="fxfall" fill="#fff" opacity=".9"><path d="M20 10 q5-3 7 2 q-5 3 -7 -2z"/><path d="M60 4 q5-3 7 2 q-5 3 -7 -2z"/><path d="M96 14 q5-3 7 2 q-5 3 -7 -2z"/><path d="M40 20 q5-3 7 2 q-5 3 -7 -2z"/><path d="M80 24 q5-3 7 2 q-5 3 -7 -2z"/></g>',
    rung: '<g class="fxfall" fill="#2f8a3a" opacity=".6"><path d="M20 10 q6-4 8 3 q-6 4 -8 -3z"/><path d="M62 4 q6-4 8 3 q-6 4 -8 -3z"/><path d="M98 14 q6-4 8 3 q-6 4 -8 -3z"/><path d="M42 20 q6-4 8 3 q-6 4 -8 -3z"/><path d="M82 24 q6-4 8 3 q-6 4 -8 -3z"/></g>',
    "thien-cung": '<g class="bgray"><path d="M60 100 L20 0 L40 0Z M60 100 L70 0 L90 0Z M60 100 L100 0 L120 0Z" fill="#fff" opacity=".28"/></g>',
    "bien-dem": '<circle cx="92" cy="26" r="11" fill="#fff6c8" opacity=".95"/><circle cx="96" cy="23" r="9" fill="#0d2a52" opacity=".55"/><g class="bgcloud"><path d="M0 128 q10-6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#bfe0ff" stroke-width="1.6" opacity=".6"/></g><path d="M0 142 q10-6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#bfe0ff" stroke-width="1.6" opacity=".45"/>',
    "nui-tuyet": '<path d="M-6 118 L30 56 L52 92 L70 66 L100 112 L126 90 V170 H-6Z" fill="#dce9fa" opacity=".9"/><path d="M30 56 L22 72 L30 68 L38 74Z M70 66 L63 80 L70 76 L78 82Z" fill="#fff"/><g class="fxfall" fill="#fff" opacity=".95"><circle cx="16" cy="8" r="1.8"/><circle cx="48" cy="2" r="1.5"/><circle cx="84" cy="10" r="1.8"/><circle cx="104" cy="4" r="1.4"/><circle cx="66" cy="20" r="1.6"/></g>',
    "phuong-hoang": '<g class="bgray"><path d="M60 140 L10 0 L34 0Z M60 140 L66 0 L92 0Z M60 140 L116 0 L140 0Z" fill="#ffd27a" opacity=".3"/></g><g class="fxtw" fill="#ffe9a8"><path d="M16 40 l1 3 3 1 -3 1 -1 3 -1-3 -3-1 3-1z"/><path d="M100 30 l1 3 3 1 -3 1 -1 3 -1-3 -3-1 3-1z"/><path d="M92 90 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1z"/></g>',
    "cung-dinh": '<path d="M0 30 Q30 8 60 22 Q90 8 120 30 L120 38 H0Z" fill="#6e1010" stroke="#f2c230" stroke-width="2"/><g class="fxtw"><circle cx="20" cy="52" r="7" fill="#e8381a" stroke="#f2c230" stroke-width="1.6"/><circle cx="100" cy="52" r="7" fill="#e8381a" stroke="#f2c230" stroke-width="1.6"/></g><path d="M20 38 V45 M100 38 V45" stroke="#f2c230" stroke-width="1.4"/>',
    "tre-xanh": '<g fill="#2d7a48" opacity=".75"><rect x="6" y="0" width="7" height="170" rx="2"/><rect x="104" y="0" width="7" height="170" rx="2"/><rect x="22" y="0" width="5" height="170" rx="2" opacity=".6"/></g><g stroke="#1f5a34" stroke-width="1.4" opacity=".7"><path d="M6 40 H13 M6 90 H13 M104 56 H111 M104 112 H111 M22 70 H27"/></g><g class="fxfall" fill="#3f9f58" opacity=".8"><path d="M44 8 q6-4 8 3 q-6 4 -8 -3z"/><path d="M84 2 q6-4 8 3 q-6 4 -8 -3z"/><path d="M64 22 q6-4 8 3 q-6 4 -8 -3z"/></g>',
    "cau-vong": '<g fill="none" stroke-width="4" opacity=".75"><path d="M-6 120 Q60 -20 126 120" stroke="#ff6b6b"/><path d="M2 120 Q60 -8 118 120" stroke="#ffb347"/><path d="M10 120 Q60 4 110 120" stroke="#ffe066"/><path d="M18 120 Q60 16 102 120" stroke="#6bd48a"/><path d="M26 120 Q60 28 94 120" stroke="#5aa9f0"/></g><g class="bgcloud"><ellipse cx="22" cy="130" rx="16" ry="6" fill="#fff"/><ellipse cx="100" cy="132" rx="16" ry="6" fill="#fff"/></g>',
    "sa-mac": '<circle class="bgsun" cx="86" cy="52" r="18" fill="#fff3a0" opacity=".9"/><path d="M-6 126 Q30 108 60 124 T126 118 V170 H-6Z" fill="#d9822b" opacity=".75"/><path d="M-6 146 Q34 130 70 144 T126 140 V170 H-6Z" fill="#b8631d" opacity=".7"/>',
    "ho-sen": '<g class="fxtw"><ellipse cx="22" cy="140" rx="12" ry="5" fill="#ffb8d0" stroke="#e0709c" stroke-width="1.4"/><ellipse cx="98" cy="144" rx="14" ry="5" fill="#ffd0e0" stroke="#e0709c" stroke-width="1.4"/><ellipse cx="60" cy="150" rx="9" ry="3.5" fill="#fff" stroke="#e0709c" stroke-width="1.2"/></g><g fill="#3fa070" opacity=".7"><ellipse cx="40" cy="156" rx="16" ry="4"/><ellipse cx="86" cy="158" rx="14" ry="3.6"/></g>',
    "pho-dem": '<g fill="#0a0d26" opacity=".9"><rect x="0" y="96" width="22" height="74"/><rect x="26" y="78" width="26" height="92"/><rect x="56" y="104" width="20" height="66"/><rect x="80" y="70" width="24" height="100"/><rect x="104" y="92" width="16" height="78"/></g><g class="fxtw" fill="#ffe27a"><rect x="30" y="86" width="4" height="5"/><rect x="40" y="98" width="4" height="5"/><rect x="86" y="80" width="4" height="5"/><rect x="94" y="96" width="4" height="5"/><rect x="6" y="108" width="4" height="5"/><rect x="62" y="116" width="4" height="5"/></g>',
    "ngan-gia": '<circle class="bgsun" cx="26" cy="40" r="14" fill="#ffd0a8" opacity=".9"/><ellipse cx="26" cy="40" rx="24" ry="5" fill="none" stroke="#ffd0a8" stroke-width="1.6" opacity=".7" transform="rotate(-20 26 40)"/><path d="M10 150 Q60 100 112 30" fill="none" stroke="#ffe9ff" stroke-width="14" opacity=".12" stroke-linecap="round"/><g class="fxtw" fill="#fff"><path d="M92 20 l1 3 3 1 -3 1 -1 3 -1-3 -3-1 3-1z"/><path d="M70 60 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1z"/><path d="M104 96 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1z"/></g>',
  };
  const ACTS = ["dung", "chao", "gat", "cui", "vo-tay", "mung", "lac", "nhay", "xoay", "mua"];
  // Toàn thân chibi: đầu to linh vật + thân nhỏ. Mỗi bộ phận (đầu, hai tay) là một nhóm riêng để làm động tác chào, gật đầu, cúi, vỗ tay...
  function full(look, nick) {
    const l = { ...DEF, mascot: "gautruc", ...(look || {}) }, id = "fb" + ++uid, act = ACTS.includes(l.act) ? l.act : "dung";
    const bg = find("pbg", l.pbg)[4] || [`hsl(${hue(nick)} 62% 66%)`, `hsl(${(hue(nick) + 40) % 360} 70% 86%)`];
    const rb = (window.Tint ? Tint.robe(l.robe, find("robe", l.robe)[4], l.tint) : find("robe", l.robe)[4]), skin = SKIN[l.mascot] || "#f6d3a8", dec = rb[4] !== undefined ? rb[4] : BODY_DECOR[l.robe] || "", st = rb[3] || "tunic", legCol = st === "dress" || st === "skirt" ? skin : rb[1];
    const P = `fill="${rb[0]}" stroke="#5a3a22" stroke-width="2.4" stroke-linejoin="round"`;
    const bodyShape = (st === "dress" ? `<path d="M40 92 Q42 84 60 84 Q78 84 80 92 Q84 104 90 136 Q60 150 30 136 Q36 104 40 92Z" ${P}/>` : st === "skirt" ? `<path d="M38 94 Q40 84 60 84 Q80 84 82 94 L80 114 L40 114Z" ${P}/><path d="M39 112 L81 112 Q88 126 88 136 Q60 146 32 136 Q32 126 39 112Z" fill="${rb[1]}" stroke="#5a3a22" stroke-width="2.2" stroke-linejoin="round"/>` : `<path d="M37 96 Q38 84 60 84 Q82 84 83 96 Q86 116 80 128 Q60 136 40 128 Q34 116 37 96Z" ${P}/>`) + '<path d="M43 96 Q42 110 45 122" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".28"/>';
    let face = "";
    try { face = Fx.faceEmo(l.mascot, l.emo || "ok").replace("<svg ", '<svg x="18" y="10" width="84" height="84" '); } catch (e) {}
    const stars = bg[2] === "stars" ? '<g class="fxtw" fill="#fff"><path d="M14 22 l1 3 3 1 -3 1 -1 3 -1-3 -3-1 3-1z"/><path d="M104 16 l1.2 3 3 1 -3 1 -1.2 3 -1.2-3 -3-1 3-1z"/><path d="M110 70 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1z"/><path d="M8 64 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1-2.4 -2.4-1 2.4-1z"/></g>' : "";
    const W = find("wing", l.wing)[4], wings = W ? tintW(l, "wing", `<g class="wg">${W}</g><g transform="translate(120 0) scale(-1 1)"><g class="wg">${W}</g></g>`) : "";
    const hand = hw(l, "hand"), pet = hw(l, "pet");
    const armP = (d, o) => `<path d="${d}" stroke="#5a3a22" stroke-width="12.5" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${rb[0]}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    const tail = (!l.mascot || l.mascot === "wukong") ? '<path d="M78 134 Q106 140 104 112 Q102 98 92 102" fill="none" stroke="#5a3a22" stroke-width="8" stroke-linecap="round"/><path d="M78 134 Q106 140 104 112 Q102 98 92 102" fill="none" stroke="#b98049" stroke-width="4.6" stroke-linecap="round"/>' : "";
    return `<svg viewBox="0 0 120 170" class="fbsvg" data-act="${act}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>
      <rect width="120" height="170" fill="url(#${id})"/>${stars}${BG_FX[l.pbg] || ""}<ellipse class="fbshadow" cx="60" cy="156" rx="34" ry="5" fill="#000" opacity=".12"/>
      ${find("prop", l.prop)[4]}<g class="fbaura">${find("aura", l.aura)[4]}</g>${wings}<g class="fbfig">
      ${tail}<rect x="45" y="122" width="12" height="22" rx="6" fill="${legCol}" stroke="#5a3a22" stroke-width="2.2"/><rect x="63" y="122" width="12" height="22" rx="6" fill="${legCol}" stroke="#5a3a22" stroke-width="2.2"/>
      <ellipse cx="50" cy="147" rx="11" ry="6.5" fill="${skin}" stroke="#5a3a22" stroke-width="2.2"/><ellipse cx="70" cy="147" rx="11" ry="6.5" fill="${skin}" stroke="#5a3a22" stroke-width="2.2"/>
      ${bodyShape}${dec}
      <g class="fbarmL">${armP("M38 96 Q22 108 27 124")}<ellipse cx="27" cy="126" rx="7.5" ry="7" fill="${skin}" stroke="#5a3a22" stroke-width="2.2"/></g>
      ${pet ? `<g transform="translate(2 126)"><g class="fbpet">${pet}</g></g>` : ""}
      <g class="fbarmR">${armP("M82 96 Q98 108 93 124")}<ellipse cx="93" cy="126" rx="7.5" ry="7" fill="${skin}" stroke="#5a3a22" stroke-width="2.2"/>${hand ? `<g transform="translate(93 124)"><g class="fbhand">${hand}</g></g>` : ""}</g>
      <g class="fbhead">${face}<g transform="translate(18 10) scale(1.05)">${hw(l, "glass")}${hw(l, "hat")}</g></g>
      ${tintW(l, "balloon", balloonSvg(find("balloon", l.balloon)[4]))}</g></svg>`;
  }  const fullHtml = (look, nick, cls) => `<span class="pffull ${cls || ""} fr-${(look && look.frame) || "khong"}">${full(look, nick)}</span>`;  const esc2 = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const plateStyle = (look) => { const p = find("plate", (look && look.plate) || "khong")[4]; return { cls: p[3] || "", style: `background:${p[0]};color:${p[1]};border-color:${p[2]}` }; };
  const plateHtml = (look, nick, cls) => { const p = find("plate", (look && look.plate) || "khong")[4]; return `<span class="pfplate ${p[3] || ""} ${cls || ""}" style="background:${p[0]};color:${p[1]};border-color:${p[2]}">${esc2(nick || "Bạn")}</span>`; };
  const flagSvg = (look) => { const f = find("flag", (look && look.flag) || "khong")[4]; if (!f) return ""; return `<svg viewBox="0 0 40 60" class="pfflag" aria-hidden="true"><path d="M5 2 V58" stroke="#7a5a1a" stroke-width="2.4" stroke-linecap="round"/><path class="fw" d="M6 5 H36 V42 L21 34 L6 42Z" fill="${f[0]}" stroke="${f[1]}" stroke-width="1.6" stroke-linejoin="round"/><text x="21" y="28" text-anchor="middle" font-size="18" font-weight="700" fill="${f[1]}" font-family="serif">${f[2]}</text></svg>`; };  const introHtml = (look) => { const t = find("intro", (look && look.intro) || "khong")[4]; return t ? `<div class="pfintro">${esc2(t)}</div>` : ""; };
  const badgeSvg = (look) => { const b = find("badge", (look && look.badge) || "khong")[4]; if (!b) return ""; return `<svg viewBox="0 0 24 28" class="pfbadge" aria-hidden="true"><path d="M6 0 L12 11 L18 0Z" fill="${b[1]}"/><circle cx="12" cy="18" r="9" fill="${b[0]}" stroke="${b[1]}" stroke-width="2"/><path d="M12 12.5 l1.7 3.5 3.8.5 -2.8 2.6 .7 3.8 -3.4-1.9 -3.4 1.9 .7-3.8 -2.8-2.6 3.8-.5z" fill="#fff" opacity=".85"/></svg>`; };  const levelOf = (xp) => 1 + Math.floor(Math.sqrt(Math.max(0, xp || 0) / 25));
  const xpAt = (lv) => 25 * (lv - 1) * (lv - 1);
  const levelFlag = (lv) => { const c = lv < 5 ? ["#c8833a", "#7a4a1a"] : lv < 10 ? ["#aab0c0", "#5a6070"] : lv < 20 ? ["#f2c230", "#7a5a00"] : lv < 35 ? ["#3fbf9a", "#17594a"] : ["#c0392b", "#f2c230"]; return `<svg viewBox="0 0 44 30" class="pflv" aria-label="Cấp ${lv}"><path d="M3 2 V29" stroke="#7a5a1a" stroke-width="2.4" stroke-linecap="round"/><path class="fw" d="M4 3 H40 L34 10 L40 17 H4Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.6" stroke-linejoin="round"/><text x="21" y="14" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" stroke="${c[1]}" stroke-width=".6" font-family="sans-serif">${lv}</text></svg>`; };  // Ảnh đại diện hoàn chỉnh (kèm khung). cls: big, sm...
  const html = (look, nick, cls) => `<span class="pfav ${cls || ""} fr-${(look && look.frame) || "khong"}">${svg(look, nick)}</span>`;
  return { SKIN, VIP_ONLY, VIP_TIER, isVipItem, vipTier, hasPerk, myTier, vipMark, ACTS, ITEMS, DEF, KEYS, secs, items, find, mine, pack, unpack, svg, html, full, fullHtml, plateHtml, plateStyle, flagSvg, introHtml, badgeSvg, levelOf, xpAt, levelFlag };
})();
