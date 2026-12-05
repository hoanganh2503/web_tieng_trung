// Đồ mới (phần 2): ký hiệu đánh giá, kiểu trang Unit, bộ yêu quái, búa đập yêu quái. Tải sau ratestyles.js và unitstyles.js, trước app.js.
(function () {
  // ---------- Ký hiệu đánh giá: mỗi kiểu vẽ 2 trạng thái (on = đạt có màu, off = viền mờ) trên lưới 24x24 ----------
  if (typeof RateStyles !== "undefined" && RateStyles.S) {
    const P = (on, d, fill, stroke, sw = 1.3) => `<path d="${d}" fill="${on ? fill : "none"}" stroke="${on ? stroke : "currentColor"}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${on ? "" : 'opacity=".55"'}/>`;
    const L = (on, d, color, sw = 1.4) => `<path d="${d}" fill="none" stroke="${on ? color : "currentColor"}" stroke-width="${sw}" stroke-linecap="round" ${on ? "" : 'opacity=".5"'}/>`;
    const add = (id, name, desc, price, f) => { RateStyles.S[id] = [f, "0 0 24 24"]; RateStyles.LIST.push([id, name, desc, price]); };
    add("sao-vang", "Sao vàng", "Ngôi sao năm cánh vàng kinh điển.", 100, (on) => P(on, "M12 2.5 14.9 8.7 21.6 9.5 16.7 14.1 18 20.7 12 17.4 6 20.7 7.3 14.1 2.4 9.5 9.1 8.7Z", "#ffd23f", "#b8860b") + (on ? '<path d="M9 9.6 12 5" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>' : ""));
    add("tim", "Trái tim", "Trái tim đỏ thắm cho mỗi bài làm tốt.", 120, (on) => P(on, "M12 21C4 15 2.5 10 5 6.5 7.2 3.5 10.8 4.2 12 7c1.2-2.8 4.8-3.5 7-.5 2.5 3.5 1 8.5-7 14.500z", "#ff5a7a", "#a8203c") + (on ? '<path d="M7 8.500q1-1.500 2.500-1" stroke="#fff" stroke-width="1.300" stroke-linecap="round" fill="none" opacity=".7"/>' : ""));
    add("trang", "Trăng khuyết", "Vầng trăng khuyết vàng nhạt.", 130, (on) => P(on, "M17 3.5A9 9 0 1 0 20.5 16 7.500 7.500 0 0 1 17 3.500z", "#ffe27a", "#b8860b") + (on ? '<circle cx="9" cy="10" r="1.200" fill="#e8c860"/><circle cx="12" cy="15.500" r="1.600" fill="#e8c860"/>' : ""));
    add("la-phong", "Lá phong", "Chiếc lá phong đỏ cam của mùa thu.", 140, (on) => P(on, "M12 2.500 14 8 19 7 16.500 11.500 21 13.500 15 14.500 16 19.500 12 17 8 19.500 9 14.500 3 13.500 7.500 11.500 5 7 10 8Z", "#e8452c", "#8a2010") + L(on, "M12 17v4.500", "#8a2010", 1.600));
    add("tuyet", "Bông tuyết", "Bông tuyết sáu cánh xanh băng.", 150, (on) => [0, 60, 120].map((a) => L(on, "M12 3v18M9.500 5 12 7.500 14.500 5M9.500 19 12 16.500 14.500 19", "#4a9ad8", 1.400).replace("<path", `<path transform="rotate(${a} 12 12)"`)).join("") + (on ? '<circle cx="12" cy="12" r="1.800" fill="#bfe4ff" stroke="#4a9ad8" stroke-width="1"/>' : ""));
    add("cup", "Cúp vàng", "Chiếc cúp vàng dành cho người chiến thắng.", 200, (on) => P(on, "M7 3h10v5a5 5 0 0 1-10 0z", "#ffd23f", "#a87a00") + L(on, "M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3M12 13v4M8.500 21h7M9.500 17h5", "#a87a00", 1.500));
    add("vuong-mien", "Vương miện", "Vương miện vàng ba mũi nạm ngọc.", 220, (on) => P(on, "M3 18 2 7 8 12 12 4 16 12 22 7 21 18z", "#ffd23f", "#a87a00") + (on ? '<circle cx="12" cy="13" r="1.600" fill="#e8304a"/><circle cx="7" cy="14.500" r="1.100" fill="#3fa8e0"/><circle cx="17" cy="14.500" r="1.100" fill="#3fa8e0"/>' : "") + L(on, "M3.500 21h17", "#a87a00", 1.600));
    add("kim-cuong", "Kim cương", "Viên kim cương xanh cắt giác lấp lánh.", 260, (on) => P(on, "M12 21 2.500 9 6.500 3.500H17.500L21.500 9z", "#8fe8ff", "#2aa6c8") + L(on, "M2.500 9h19M12 21 8 9 10 3.500M12 21 16 9 14 3.500", "#2aa6c8", 1.100));
  }
  // ---------- Kiểu trang Unit: hình SVG treo trên lưới 80x114, dùng chung các lớp màu bd, rb, cp, gl của UnitStyles ----------
  if (typeof UnitStyles !== "undefined" && UnitStyles.BODY) {
    const B = UnitStyles.BODY, glowDef = (i) => `<defs><radialGradient id="lg${i}" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>`;
    const gl = (i, cy, rx, ry) => `<ellipse class="gl" cx="40" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#lg${i})"/>`;
    const star = (cx, cy, R, r) => { let d = ""; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r : R; d += (k ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); } return d + "Z"; };
    const reg = (id, name, desc, price, f) => { B[id] = f; UnitStyles.LIST.push([id, name, desc, price]); };
    reg("sao", "Ngôi sao", "Ngôi sao năm cánh treo lơ lửng.", 160, (i) => `${glowDef(i)}<path d="M40 8V18" stroke="#6a4a10" stroke-width="3" stroke-linecap="round" fill="none"/><path class="bd" d="${star(40, 62, 42, 18)}"/>${gl(i, 62, 24, 26)}<path class="rb" d="M40 62V26M40 62 70 52M40 62 62 92M40 62 18 92M40 62 10 52" fill="none"/><circle cx="40" cy="62" r="5" class="cp"/>`);
    reg("tim", "Trái tim", "Trái tim đèn lồng ấm áp.", 170, (i) => `${glowDef(i)}<path d="M40 8V22" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M40 102C6 76 4 42 22 30 32 23 40 30 40 38 40 30 48 23 58 30 76 42 74 76 40 102Z"/>${gl(i, 60, 28, 30)}<path class="rb" d="M40 40V100M26 36C20 56 28 82 40 100M54 36C60 56 52 82 40 100" fill="none"/><circle cx="40" cy="106" r="4" class="cp"/>`);
    reg("ca", "Cá chép", "Cá chép may mắn treo ngược, vây đuôi xòe.", 190, (i) => `${glowDef(i)}<path d="M40 6V16" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M40 16C62 32 66 58 54 78 50 86 46 92 40 98 34 92 30 86 26 78 14 58 18 32 40 16Z"/>${gl(i, 58, 22, 34)}<path class="rb" d="M40 24V92M30 34C26 52 30 70 36 84M50 34C54 52 50 70 44 84" fill="none"/><circle cx="32" cy="32" r="3" fill="#fff"/><circle cx="32" cy="32" r="1.400" fill="#222"/><path class="cp" d="M40 96 24 112 40 106 56 112Z"/>`);
    reg("trang", "Trăng khuyết", "Vầng trăng khuyết treo cao.", 180, (i) => `${glowDef(i)}<path d="M40 4V14" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M56 16A40 40 0 1 0 56 108A30 30 0 1 1 56 16Z"/>${gl(i, 62, 22, 40)}<path class="rb" d="M52 24C34 36 30 76 52 100" fill="none"/><circle cx="36" cy="46" r="3" class="cp"/><circle cx="32" cy="70" r="4" class="cp"/>`);
    reg("la-phong", "Lá phong", "Chiếc lá phong thu đỏ rực.", 160, (i) => `${glowDef(i)}<path d="M40 4V14" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M40 12 48 30 66 26 58 44 74 52 56 60 60 84 44 74 40 100 36 74 20 84 24 60 6 52 22 44 14 26 32 30Z"/>${gl(i, 56, 28, 36)}<path class="rb" d="M40 30V98M40 60 20 44M40 60 60 44M40 74 26 84M40 74 54 84" fill="none"/>`);
    reg("kim-cuong", "Kim cương", "Viên kim cương cắt giác lấp lánh.", 240, (i) => `${glowDef(i)}<path d="M40 4V18" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><path class="bd" d="M40 106 6 52 22 22H58L74 52Z"/>${gl(i, 56, 30, 30)}<path class="rb" d="M6 52H74M40 106 26 52 32 22M40 106 54 52 48 22M22 22 26 52M58 22 54 52" fill="none"/>`);
    reg("bong-bay", "Bóng bay", "Quả bóng bay buộc dây, nhẹ tênh.", 140, (i) => `${glowDef(i)}<path class="bd" d="M40 8C64 8 76 28 72 48 68 66 52 76 44 78L47 86H33L36 78C28 76 12 66 8 48 4 28 16 8 40 8Z"/>${gl(i, 44, 28, 32)}<path class="rb" d="M22 20C14 30 14 46 22 58" fill="none"/><path d="M40 86C34 94 46 100 40 108" stroke="#6a4a10" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  }
  // ---------- Bộ yêu quái (4 màu cho 4 yêu quái) và búa (màu đầu, dải, cán) ----------
  if (typeof Art !== "undefined" && Art.COL) Object.assign(Art.COL, {
    rung: ["#3f9a4a", "#6ab84a", "#2a7a5a", "#a8b83a"],
    bien: ["#2a8fb0", "#3fc3cf", "#5a7fc0", "#16607a"],
    "sa-mac": ["#d89a3a", "#e8683a", "#b8742a", "#a8501a"],
    "keo-ngot": ["#ff7fb0", "#7fd0ff", "#b58cf0", "#ffd84d"],
    "kim-loai": ["#8a93a6", "#5a6a82", "#a8b0c0", "#6a7488"],
    "ma-quai": ["#7a3fd0", "#2a1f48", "#b070ff", "#3a2a6a"],
    "hong-dao": ["#ff8aa8", "#e8607a", "#ffb3c8", "#c8406a"],
  });
  if (window.HAM_SKIN) Object.assign(window.HAM_SKIN, {
    sakura: { head: "#ff9ab8", band: "#c8406a", handle: "#9a6a35" },
    bac: { head: "#d6dce8", band: "#6a7488", handle: "#6a7488" },
    "lam-ngoc": { head: "#3a7ad8", band: "#1d3f8a", handle: "#5a3a1a" },
    "tim-huyen": { head: "#9b5de5", band: "#4a2a8a", handle: "#3a2a5a" },
    "den-vang": { head: "#2a2a34", band: "#f2c230", handle: "#8a5a00" },
    "cam-bap": { head: "#ff9a2a", band: "#2a7a3a", handle: "#2a7a3a" },
    "rong-xanh": { head: "#2fa58b", band: "#f2c230", handle: "#17594a" },
  });
  (window.SHOPX_LISTS = window.SHOPX_LISTS || []).push((mkSet) => [
    ...mkSet("game", "Bộ yêu quái (Đập, Đấu, Đua Mây, Boss, Vượt ải)", "monsters", [
      ["rung", "Yêu quái rừng xanh", "Đội quân yêu quái xanh lá từ rừng sâu.", 200],
      ["bien", "Yêu quái biển", "Đội quân yêu quái xanh lam từ Long Cung.", 200],
      ["sa-mac", "Yêu quái sa mạc", "Đội quân yêu quái vàng cam từ Núi lửa.", 220],
      ["keo-ngot", "Yêu quái kẹo ngọt", "Đội quân yêu quái nhiều màu như kẹo.", 220],
      ["kim-loai", "Yêu quái kim loại", "Đội quân yêu quái xám thép.", 240],
      ["ma-quai", "Yêu quái ma quái", "Đội quân yêu quái tím đen huyền bí.", 260],
      ["hong-dao", "Yêu quái hồng đào", "Đội quân yêu quái hồng đáng yêu.", 220],
    ]),
    ...mkSet("game", "Búa Đập Yêu Quái", "hammer", [
      ["sakura", "Búa Sakura", "Đầu búa hồng phấn anh đào.", 220],
      ["bac", "Búa Bạc", "Đầu búa bạc sáng bóng.", 240],
      ["lam-ngoc", "Búa Lam Ngọc", "Đầu búa xanh ngọc lam.", 280],
      ["tim-huyen", "Búa Tím Huyền", "Đầu búa tím huyền bí.", 280],
      ["den-vang", "Búa Đen Vàng", "Đầu búa đen viền vàng sang trọng.", 320],
      ["cam-bap", "Búa Bí Ngô", "Đầu búa cam như quả bí ngô.", 260],
      ["rong-xanh", "Búa Rồng Xanh", "Đầu búa xanh ngọc có dải vàng như rồng.", 400],
    ]),
  ]);
})();
