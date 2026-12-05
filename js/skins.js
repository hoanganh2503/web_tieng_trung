// Chủ đề giao diện (màu, nút, bo góc) và hình nền (có sẵn hoặc ảnh của người dùng). Lưu trên máy từng người.
const Skins = (() => {
  const U = () => Core.S.ui;
  const CUSTOM_KEY = "tdgame.bg";
  const mk = (l, d, extra = {}) => ({ l: { ...extra, ...l }, d: { ...extra, ...d } });
  // l = bản sáng, d = bản tối. Chỉ cần ghi các biến khác bản gốc.
  // ---- Phối màu tự chọn: từ vài màu gốc, tự tính các màu còn lại ----
  const hex2 = (h) => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const toHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = (h) => { const [r, g, b] = hex2(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const PRESETS = [
    { n: "Đỏ son", accent: "#b3302a", bg: "#faf7f0", gold: "#c8962e" }, { n: "Hồng đào", accent: "#e0607e", bg: "#fff4f6", gold: "#f2b134" },
    { n: "Xanh biển", accent: "#1d7fae", bg: "#eef7fb", gold: "#f2b134" }, { n: "Xanh lá", accent: "#3c7f4f", bg: "#f2f7ee", gold: "#d6a62a" },
    { n: "Tím lavender", accent: "#7a5fc0", bg: "#f6f2fc", gold: "#e0a83a" }, { n: "Cam nắng", accent: "#e07a2c", bg: "#fff6ec", gold: "#f2b134" },
    { n: "Ngọc lam", accent: "#14917e", bg: "#eefaf7", gold: "#e8b04a" }, { n: "Than xám", accent: "#4a5568", bg: "#f3f4f6", gold: "#d69e2e" },
  ];
  const DEF_CUSTOM = { accent: "#e0607e", bg: "#fff4f6", gold: "#f2b134", round: 1 };
  const getCustomCfg = () => Object.assign({}, DEF_CUSTOM, U().custom || {});
  function varsFor(c, dark) {
    const bg = dark ? mix(c.accent, "#000000", 0.86) : c.bg, isDark = lum(bg) < 0.4;
    const fg = isDark ? "#f3f1f5" : mix("#1d1a1a", c.accent, 0.18);
    const R = [["4px", "4px"], ["12px", "10px"], ["20px", "999px"]][c.round] || ["12px", "10px"];
    return {
      "--bg": bg, "--card": isDark ? mix(bg, "#ffffff", 0.08) : mix(bg, "#ffffff", 0.72), "--fg": fg, "--muted": mix(fg, bg, 0.45), "--line": mix(bg, fg, isDark ? 0.2 : 0.14),
      "--red": isDark ? mix(c.accent, "#ffffff", 0.35) : c.accent, "--on-red": lum(isDark ? mix(c.accent, "#ffffff", 0.35) : c.accent) > 0.45 ? "#1b1210" : "#ffffff",
      "--gold": c.gold, "--ok": isDark ? "#7fd1a0" : "#3f9d6e", "--bad": isDark ? "#ff8a85" : "#d9534f",
      "--sky": mix(bg, c.accent, isDark ? 0.25 : 0.12), "--mint": mix(bg, "#4caf82", isDark ? 0.28 : 0.2), "--lav": mix(bg, "#8b7bd8", isDark ? 0.28 : 0.18), "--peach": mix(bg, c.gold, isDark ? 0.28 : 0.22), "--lemon": mix(bg, "#f4d35e", isDark ? 0.25 : 0.25),
      "--field1": mix(bg, c.accent, isDark ? 0.3 : 0.18), "--field2": mix(bg, isDark ? "#ffffff" : "#ffffff", isDark ? 0.12 : 0.45),
      "--review-bg": mix(bg, c.accent, isDark ? 0.3 : 0.15), "--review-fg": isDark ? mix(c.accent, "#ffffff", 0.6) : mix(c.accent, fg, 0.45),
      "--r-card": R[0], "--r-btn": R[1], "color-scheme": isDark ? "dark" : "light",
    };
  }
  const customVars = (dark) => varsFor(getCustomCfg(), dark);
  const gen = (c) => (dark) => varsFor({ round: 1, ...c }, dark);
  const SKINS = {
    "tay-du": { name: "Pastel", seal: "汉", sub: "", art: "none", hero: "auto", dots: ["#b3302a", "#c8962e", "#4a8b66"], vars: null },
    sakura: {
      name: "Sakura", seal: "桜", sub: "樱花", art: "sakura", hero: "anhdao", dots: ["#d9486e", "#f2b134", "#f3e6f8"],
      vars: mk(
        { "--bg": "#fff4f6", "--card": "#ffffff", "--fg": "#4a2b38", "--muted": "#9b7a88", "--line": "#f2d7df", "--red": "#d9486e", "--gold": "#f2b134", "--ok": "#4f9d76", "--bad": "#e0586a", "--sky": "#e8f1fb", "--mint": "#e2f4ea", "--lav": "#f3e6f8", "--peach": "#ffe4ea", "--lemon": "#fff1d9", "--field1": "#fde7ee", "--field2": "#fff6f8", "--review-bg": "#ffe0e8", "--review-fg": "#a3254b" },
        { "--bg": "#2a1c24", "--card": "#382630", "--fg": "#fbe9ef", "--muted": "#c9a6b4", "--line": "#58384a", "--red": "#ff8fab", "--gold": "#f5c26b", "--ok": "#7fd1a0", "--bad": "#ff8a95", "--sky": "#3a3550", "--mint": "#2f4a3e", "--lav": "#47334f", "--peach": "#523441", "--lemon": "#52432f", "--field1": "#4a3040", "--field2": "#5a3a4c", "--review-bg": "#523040", "--review-fg": "#ffc4d4", "--on-red": "#3a1022" },
        { "--r-card": "20px", "--r-btn": "999px" }),
    },
    bien: {
      name: "Biển xanh", seal: "海", sub: "大海", art: "bien", hero: "auto", dots: ["#1d7fae", "#f2b134", "#2a9d75"],
      vars: mk(
        { "--bg": "#eef7fb", "--card": "#ffffff", "--fg": "#14384a", "--muted": "#6a8a99", "--line": "#d3e6ef", "--red": "#1d7fae", "--gold": "#f2b134", "--ok": "#2a9d75", "--bad": "#d9534f", "--sky": "#dcf0fa", "--mint": "#d9f2ea", "--lav": "#e5e9fb", "--peach": "#fdebd7", "--lemon": "#fff3cf", "--field1": "#cfeaf9", "--field2": "#f0f9ff", "--review-bg": "#dcf0fa", "--review-fg": "#0f5a7c" },
        { "--bg": "#0f2230", "--card": "#183347", "--fg": "#e4f3fa", "--muted": "#9bbccb", "--line": "#2c4e63", "--red": "#59b8e6", "--gold": "#f5c26b", "--ok": "#6fd3a5", "--bad": "#ff8a85", "--sky": "#1f4660", "--mint": "#1f4a45", "--lav": "#2c3a66", "--peach": "#4a3b32", "--lemon": "#4a4430", "--field1": "#1f4660", "--field2": "#285a78", "--review-bg": "#1f4660", "--review-fg": "#a9e0f7", "--on-red": "#06202e" },
        { "--r-card": "16px", "--r-btn": "14px" }),
    },
    rung: {
      name: "Rừng xanh", seal: "林", sub: "森林", art: "rung", hero: "hoaqua", dots: ["#3c7f4f", "#d6a62a", "#c2554a"],
      vars: mk(
        { "--bg": "#f2f7ee", "--card": "#ffffff", "--fg": "#223829", "--muted": "#6f8a74", "--line": "#d7e6cf", "--red": "#3c7f4f", "--gold": "#d6a62a", "--ok": "#3c7f4f", "--bad": "#c2554a", "--sky": "#e1efe0", "--mint": "#dcefd8", "--lav": "#e9eedb", "--peach": "#f4e8d3", "--lemon": "#f6f0c8", "--field1": "#d8ecd2", "--field2": "#f1f8ee", "--review-bg": "#e2f0dc", "--review-fg": "#27583a" },
        { "--bg": "#13201a", "--card": "#1e3027", "--fg": "#e8f3ea", "--muted": "#a4bfa9", "--line": "#33503f", "--red": "#7cc891", "--gold": "#e3bd55", "--ok": "#8fd6a1", "--bad": "#ee8a80", "--sky": "#24402f", "--mint": "#27483a", "--lav": "#2f3f2a", "--peach": "#473c2b", "--lemon": "#484628", "--field1": "#24402f", "--field2": "#2e5240", "--review-bg": "#27483a", "--review-fg": "#b8e8c6", "--on-red": "#0c2216" },
        { "--r-card": "14px", "--r-btn": "12px" }),
    },
    "hoang-hon": {
      name: "Hoàng hôn", seal: "夕", sub: "夕阳", art: "hoang-hon", hero: "auto", dots: ["#df6b2c", "#f2b134", "#7a5fb0"],
      vars: mk(
        { "--bg": "#fff3e8", "--card": "#fffdfa", "--fg": "#4c2b1c", "--muted": "#9b7a66", "--line": "#f0d9c5", "--red": "#df6b2c", "--gold": "#f2b134", "--ok": "#4e9a62", "--bad": "#d9534f", "--sky": "#f6e8dc", "--mint": "#e3f0dc", "--lav": "#eee4f4", "--peach": "#ffe3cc", "--lemon": "#fff1c9", "--field1": "#ffe3cc", "--field2": "#fff6ee", "--review-bg": "#ffe1cf", "--review-fg": "#9a3f10" },
        { "--bg": "#2a1a14", "--card": "#3a261d", "--fg": "#ffeede", "--muted": "#cfa98f", "--line": "#5c3d2d", "--red": "#ff9a5c", "--gold": "#f5c26b", "--ok": "#86d49a", "--bad": "#ff8a80", "--sky": "#4a3a3a", "--mint": "#34493a", "--lav": "#443350", "--peach": "#553a2b", "--lemon": "#544428", "--field1": "#553a2b", "--field2": "#684834", "--review-bg": "#553a2b", "--review-fg": "#ffc8a3", "--on-red": "#3a1a08" },
        { "--r-card": "18px", "--r-btn": "14px" }),
    },
    "thuy-mac": { name: "Thủy mặc", seal: "墨", sub: "水墨", art: "thuy-mac", hero: "auto", dots: ["#2f3a40", "#b08d57", "#d8d2c4"], vars: gen({ accent: "#2f3a40", bg: "#f4f2ee", gold: "#b08d57" }) },
    "tra-xanh": { name: "Trà xanh", seal: "茶", sub: "抹茶", art: "rung", hero: "hoaqua", dots: ["#5b8a4a", "#c9a43a", "#e6efd2"], vars: gen({ accent: "#5b8a4a", bg: "#f3f6ea", gold: "#c9a43a" }) },
    "hoa-diem": { name: "Hỏa Diệm Sơn", seal: "火", sub: "火焰山", art: "hoa-diem", hero: "hoadiem", dots: ["#d4401f", "#f0a020", "#ffe6d6"], vars: gen({ accent: "#d4401f", bg: "#fff1ea", gold: "#f0a020", round: 2 }) },
    "thien-cung": { name: "Thiên Cung", seal: "天", sub: "天宫", art: "thien-cung", hero: "thiencung", dots: ["#3b5fc0", "#e8b93a", "#eaf1ff"], vars: gen({ accent: "#3b5fc0", bg: "#f3f6ff", gold: "#e8b93a" }) },
    "tuyet-son": { name: "Núi Tuyết", seal: "雪", sub: "雪山", art: "tuyet-son", hero: "tuyetson", dots: ["#3f7fa3", "#9fb8c8", "#eaf4fa"], vars: gen({ accent: "#3f7fa3", bg: "#f1f7fa", gold: "#b3c8d6" }) },
    "tuy-chinh": { name: "Tự chọn màu", seal: "彩", sub: "配色", art: "none", dots: null, vars: customVars },
    "dem-sao": {
      name: "Đêm sao", seal: "星", sub: "星空", art: "dem-sao", hero: "dem", dots: ["#8ea2ff", "#ffd166", "#6fd3a5"],
      vars: mk(
        { "--bg": "#121936", "--card": "#1c2547", "--fg": "#e8ecff", "--muted": "#a3acd6", "--line": "#313c6e", "--red": "#8ea2ff", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#26315f", "--mint": "#23433f", "--lav": "#2e2d5c", "--peach": "#3b2f4d", "--lemon": "#40392d", "--field1": "#26315f", "--field2": "#32407a", "--review-bg": "#2e2d5c", "--review-fg": "#c9d2ff", "--on-red": "#0d1230" },
        { "--bg": "#0d1226", "--card": "#171f3f", "--fg": "#e8ecff", "--muted": "#a3acd6", "--line": "#2a3463", "--red": "#8ea2ff", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#22295a", "--mint": "#1f3d3a", "--lav": "#292860", "--peach": "#35294a", "--lemon": "#3a3329", "--field1": "#22295a", "--field2": "#2c3770", "--review-bg": "#292860", "--review-fg": "#c9d2ff", "--on-red": "#0d1230" },
        { "--r-card": "16px", "--r-btn": "12px", "color-scheme": "dark" }),
    },
    "tuyet-roi": { name: "Tuyết rơi", seal: "雪", sub: "落雪", art: "tuyet-roi", hero: "tuyetson", dots: ["#4a7fa8", "#b9cde0", "#f4f9fd"], vars: gen({ accent: "#4a7fa8", bg: "#eef5fb", gold: "#b9cde0" }) },
    "sao-bang": {
      name: "Mưa sao băng", seal: "流", sub: "流星雨", art: "sao-bang", hero: "saobang", dots: ["#9fb4ff", "#ffe08a", "#6fd3a5"],
      vars: mk(
        { "--bg": "#0e1430", "--card": "#19214a", "--fg": "#eef1ff", "--muted": "#aab3dc", "--line": "#2f3a70", "--red": "#9fb4ff", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#243062", "--mint": "#22423f", "--lav": "#2d2c5e", "--peach": "#3a2f4e", "--lemon": "#3f392e", "--field1": "#243062", "--field2": "#30407c", "--review-bg": "#2d2c5e", "--review-fg": "#cfd8ff", "--on-red": "#0b1030" },
        { "--bg": "#090d22", "--card": "#131a3b", "--fg": "#eef1ff", "--muted": "#aab3dc", "--line": "#262f5e", "--red": "#9fb4ff", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#1e2858", "--mint": "#1d3a38", "--lav": "#272660", "--peach": "#33284a", "--lemon": "#383228", "--field1": "#1e2858", "--field2": "#293672", "--review-bg": "#272660", "--review-fg": "#cfd8ff", "--on-red": "#0b1030" },
        { "--r-card": "16px", "--r-btn": "12px", "color-scheme": "dark" }),
    },
    "mua-thu": { name: "Mùa thu", seal: "秋", sub: "秋叶", art: "mua-thu", hero: "muathu", dots: ["#c4601f", "#d9a21f", "#fff0d6"], vars: gen({ accent: "#c4601f", bg: "#fff3e2", gold: "#d9a21f" }) },
    "sa-mac": { name: "Lưu Sa Hà", seal: "沙", sub: "流沙河", art: "sa-mac", hero: "samac", dots: ["#b87a2c", "#e0b04a", "#fbf0d8"], vars: gen({ accent: "#b87a2c", bg: "#fcf2de", gold: "#d9a21f" }) },
    "mua-dem": { name: "Đêm mưa", seal: "雨", sub: "夜雨", art: "mua-dem", hero: "muadem", dots: ["#7aa0d8", "#9fb4d3", "#2a364d"], vars: gen({ accent: "#7aa0d8", bg: "#141b2a", gold: "#e3bd55" }) },
    "da-hoi": { name: "Đêm hội đèn lồng", seal: "灯", sub: "灯会", art: "da-hoi", hero: "dahoi", dots: ["#e8452c", "#ffc94a", "#5a2a55"], vars: gen({ accent: "#e8452c", bg: "#1a0f2e", gold: "#ffc94a" }) },    "cuc-quang": {
      name: "Cực quang", seal: "光", sub: "极光", art: "cuc-quang", hero: "cucquang", dots: ["#5fe0b0", "#7aa8ff", "#c79bff"],
      vars: mk(
        { "--bg": "#0b1c26", "--card": "#12303b", "--fg": "#e6fff5", "--muted": "#9cc7b8", "--line": "#1f4a52", "--red": "#5fe0b0", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#17404a", "--mint": "#1b4a44", "--lav": "#2a3a5c", "--peach": "#3a3a4d", "--lemon": "#394233", "--field1": "#17404a", "--field2": "#1f5560", "--review-bg": "#1b4a44", "--review-fg": "#bfffe6", "--on-red": "#05241a" },
        { "--bg": "#07141c", "--card": "#0f2630", "--fg": "#e6fff5", "--muted": "#9cc7b8", "--line": "#1a3f47", "--red": "#5fe0b0", "--gold": "#ffd166", "--ok": "#6fd3a5", "--bad": "#ff8a9a", "--sky": "#133640", "--mint": "#173f3a", "--lav": "#25345a", "--peach": "#34344a", "--lemon": "#343c30", "--field1": "#133640", "--field2": "#1a4a54", "--review-bg": "#173f3a", "--review-fg": "#bfffe6", "--on-red": "#05241a" },
        { "--r-card": "16px", "--r-btn": "12px", "color-scheme": "dark" }),
    },
  };

  // ---- Hình nền vẽ bằng SVG (nhẹ, không cần tải ảnh) ----
  const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
  const ARTS = {
    "thuy-mac": { name: "Thủy mặc", svg: () => svg(`<rect width="800" height="600" fill="#f3f0e8"/><circle cx="600" cy="150" r="60" fill="#c9c4b8" opacity=".6"/><path d="M0 600V360l140-90 100 70 140-120 120 100 100-60 200 110v230z" fill="#6c7378" opacity=".55"/><path d="M0 600V460l160-80 130 60 150-90 140 80 220-60v230z" fill="#3e4549" opacity=".6"/><path d="M0 330q200-30 400 0t400 0" stroke="#fff" stroke-width="26" opacity=".5" fill="none"/>`) },
    "hoa-diem": { name: "Hỏa Diệm Sơn", svg: () => svg(`<rect width="800" height="600" fill="#ffe6d6"/><circle cx="640" cy="130" r="70" fill="#ff8a3d" opacity=".75"/><path d="M0 600V330l120 80 100-120 120 110 120-150 120 130 110-90 110 100v310z" fill="#c9552e" opacity=".75"/><path d="M0 600V470l140-70 130 60 150-90 140 70 240-50v210z" fill="#8f2f1a" opacity=".75"/><path d="M80 470q10-50 30-60-5 30 20 50-10 30-50 10zM380 440q12-60 36-70-6 34 24 60-12 34-60 10zM640 460q10-50 30-58-4 28 20 46-10 28-50 12z" fill="#ffb347" opacity=".85"/>`) },
    "thien-cung": { name: "Thiên Cung", svg: () => svg(`<rect width="800" height="600" fill="#eaf1ff"/><circle cx="400" cy="140" r="90" fill="#ffe9a8" opacity=".7"/><path d="M0 420q100-60 200-10t200-10 200 10 200-20v210H0z" fill="#fff" opacity=".9"/><path d="M0 500q120-50 240-5t240-5 320 0v110H0z" fill="#ffe7b0" opacity=".85"/><path d="M300 340h200v-60l-100-50-100 50zM330 340v70h140v-70z" fill="#f2c85a" opacity=".85"/><path d="M90 120q0-24 30-24 14-24 44-10 32-4 36 24 24 0 24 20H70q0-8 20-10z" fill="#fff" opacity=".95"/>`) },
    "tuyet-son": { name: "Núi Tuyết", svg: () => svg(`<rect width="800" height="600" fill="#eaf4fa"/><path d="M0 600V380l130-190 100 120 120-200 140 220 100-90 210 140v200z" fill="#c4dbe8" opacity=".9"/><path d="M130 190l-40 70 40-20 30 30zM350 110l-50 90 50-30 40 40zM600 300l-35 60 35-20 30 25z" fill="#fff"/><path d="M0 600V470l160-60 140 60 180-80 140 60 180-40v190z" fill="#9fc3d8" opacity=".85"/>`) },
    "tay-du": { name: "Núi mây", svg: () => svg(`<rect width="800" height="600" fill="#f7efe0"/><circle cx="620" cy="140" r="64" fill="#d8573f" opacity=".85"/><path d="M0 600V380l110-110 90 70 120-140 110 120 90-70 120 100 160-90v420z" fill="#d9b9a0" opacity=".7"/><path d="M0 600V450l140-80 110 80 130-100 140 100 120-60 160 80v130z" fill="#a9c2a0" opacity=".75"/><path d="M120 120q0-26 32-26 14-26 48-12 34-4 38 26 26 0 26 22H96q0-8 24-10z" fill="#fff" opacity=".9"/>`) },
    sakura: { name: "Hoa anh đào", svg: () => { const r = rnd(7); let p = ""; for (let i = 0; i < 26; i++) { const x = r() * 800, y = r() * 600, s = 6 + r() * 8, a = r() * 360; p += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${s}" ry="${(s * 0.55).toFixed(1)}" fill="#f7a9bd" opacity="${(0.35 + r() * 0.4).toFixed(2)}" transform="rotate(${a.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; } let b = ""; [[640, 60], [700, 110], [590, 120], [740, 40], [560, 70], [680, 170], [620, 190]].forEach(([x, y]) => { b += `<g fill="#f29bb4"><circle cx="${x}" cy="${y}" r="14"/><circle cx="${x + 12}" cy="${y - 6}" r="12"/><circle cx="${x - 10}" cy="${y - 8}" r="11"/></g><circle cx="${x}" cy="${y - 2}" r="4" fill="#fff4d9"/>`; }); return svg(`<rect width="800" height="600" fill="#ffeef2"/><path d="M800 0v40q-120 40-200 120-60 60-120 80" stroke="#8b5e4a" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M700 80q-60 20-110 60M740 30q-60 10-100 70" stroke="#8b5e4a" stroke-width="6" fill="none" stroke-linecap="round"/>${b}${p}`); } },
    bien: { name: "Biển xanh", svg: () => svg(`<rect width="800" height="600" fill="#dff3ff"/><circle cx="170" cy="130" r="54" fill="#ffe08a" opacity=".9"/><path d="M0 380q100-40 200 0t200 0 200 0 200 0v220H0z" fill="#9fd5ee" opacity=".8"/><path d="M0 440q100-40 200 0t200 0 200 0 200 0v160H0z" fill="#6fbbe0" opacity=".85"/><path d="M0 510q100-36 200 0t200 0 200 0 200 0v90H0z" fill="#3d9bcc" opacity=".9"/>`) },
    rung: { name: "Rừng xanh", svg: () => { let t = ""; [60, 150, 260, 380, 470, 590, 700].forEach((x, i) => { const h = 90 + (i % 3) * 30; t += `<path d="M${x} 560l-26 0 26-${h} 26 ${h}z" fill="#3f7d52" opacity=".8"/><path d="M${x} 560l-20 0 20-${h * 0.7} 20 ${h * 0.7}z" fill="#2f6a44" opacity=".85"/>`; }); return svg(`<rect width="800" height="600" fill="#eaf5e1"/><circle cx="640" cy="120" r="46" fill="#fff3b0" opacity=".85"/><path d="M0 600V400q140-90 280-10t260-20 260 20v210z" fill="#b9dcb0" opacity=".85"/><path d="M0 600V470q160-70 300 0t500-20v150z" fill="#8cc59a" opacity=".9"/>${t}<rect y="555" width="800" height="45" fill="#2f6a44" opacity=".9"/>`); } },
    "hoang-hon": { name: "Hoàng hôn", svg: () => svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd7b0"/><stop offset="1" stop-color="#ff9f7a"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="400" cy="330" r="110" fill="#fff0c2" opacity=".95"/><path d="M0 600V420l120-60 100 50 140-90 120 80 120-70 200 90v180z" fill="#c27a8e" opacity=".75"/><path d="M0 600V490l160-50 150 40 140-60 160 50 190-30v160z" fill="#7a5a8e" opacity=".85"/>`) },
    "tuyet-roi": { name: "Tuyết rơi", svg: () => { const r = rnd(23); let pn = ""; for (let i = 0; i < 16; i++) { const x = 20 + i * 52 + r() * 20, h = 70 + r() * 70; pn += `<path d="M${x.toFixed(0)} 470l-22 0 22-${h.toFixed(0)} 22 ${h.toFixed(0)}z" fill="#8fb0c8" opacity=".55"/><path d="M${x.toFixed(0)} 470l-16 0 16-${(h * 0.7).toFixed(0)} 16 ${(h * 0.7).toFixed(0)}z" fill="#6f95b2" opacity=".6"/>`; } return svg(`<defs><linearGradient id="tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ddf0"/><stop offset="1" stop-color="#f4f9fd"/></linearGradient></defs><rect width="800" height="600" fill="url(#tr)"/><circle cx="640" cy="110" r="46" fill="#fffbe8" opacity=".8"/>${pn}<path d="M0 600V490q120-50 240-15t260-10 300-20v155z" fill="#ffffff" opacity=".95"/><path d="M0 600V540q160-40 320-10t480-20v90z" fill="#e6f1fa"/>`); } },
    "sao-bang": { name: "Mưa sao băng", svg: () => { const r = rnd(31); let s = ""; for (let i = 0; i < 120; i++) { const x = r() * 800, y = r() * 440, z = 0.7 + r() * 1.7; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${z.toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`; } return svg(`<defs><linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b22"/><stop offset="1" stop-color="#243070"/></linearGradient></defs><rect width="800" height="600" fill="url(#sb)"/><ellipse cx="400" cy="200" rx="520" ry="46" fill="#cfd8ff" opacity=".08" transform="rotate(-24 400 200)"/>${s}<path d="M0 600V490l90-50 80 40 110-70 100 60 110-50 120 60 190-60v280z" fill="#060a1c" opacity=".95"/>`); } },
    "mua-thu": { name: "Mùa thu", seal: "秋", sub: "秋叶", art: "mua-thu", hero: "muathu", dots: ["#c4601f", "#d9a21f", "#fff0d6"], vars: gen({ accent: "#c4601f", bg: "#fff3e2", gold: "#d9a21f" }) },
    "sa-mac": { name: "Lưu Sa Hà", seal: "沙", sub: "流沙河", art: "sa-mac", hero: "samac", dots: ["#b87a2c", "#e0b04a", "#fbf0d8"], vars: gen({ accent: "#b87a2c", bg: "#fcf2de", gold: "#d9a21f" }) },
    "mua-dem": { name: "Đêm mưa", seal: "雨", sub: "夜雨", art: "mua-dem", hero: "muadem", dots: ["#7aa0d8", "#9fb4d3", "#2a364d"], vars: gen({ accent: "#7aa0d8", bg: "#141b2a", gold: "#e3bd55" }) },
    "da-hoi": { name: "Đêm hội đèn lồng", seal: "灯", sub: "灯会", art: "da-hoi", hero: "dahoi", dots: ["#e8452c", "#ffc94a", "#5a2a55"], vars: gen({ accent: "#e8452c", bg: "#1a0f2e", gold: "#ffc94a" }) },    "cuc-quang": { name: "Cực quang", svg: () => { const r = rnd(41); let s = ""; for (let i = 0; i < 90; i++) { const x = r() * 800, y = r() * 380, z = 0.6 + r() * 1.5; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${z.toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`; } return svg(`<defs><linearGradient id="cq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040e18"/><stop offset="1" stop-color="#0d3a40"/></linearGradient><linearGradient id="ca" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5fe0b0" stop-opacity=".55"/><stop offset="1" stop-color="#7aa8ff" stop-opacity="0"/></linearGradient></defs><rect width="800" height="600" fill="url(#cq)"/>${s}<path d="M-20 330q120-150 260-60t260-40 300-110v260H-20z" fill="url(#ca)"/><path d="M-20 400q160-120 300-30t280-30 260-80v230H-20z" fill="url(#ca)" opacity=".7"/><path d="M0 600V500l110-60 100 40 120-70 110 60 130-40 110 50 120-30v250z" fill="#030a12" opacity=".96"/>`); } },    "mua-thu": { name: "Mùa thu", svg: () => { const r = rnd(53); let l = ""; for (let i = 0; i < 30; i++) { const x = r() * 800, y = r() * 520, s = 5 + r() * 6, c = ["#e0832e", "#d6a21f", "#a8461f"][i % 3]; l += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${s.toFixed(1)}" ry="${(s * 0.55).toFixed(1)}" fill="${c}" opacity=".7" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; } let t = ""; [[110, 420], [260, 450], [560, 430], [700, 455]].forEach(([x, y], i) => { t += `<rect x="${x - 6}" y="${y}" width="12" height="90" fill="#6a4026"/><circle cx="${x}" cy="${y - 10}" r="${52 + (i % 2) * 10}" fill="${["#d9701f", "#c4461f", "#e0a52a", "#bd5a1e"][i]}" opacity=".92"/>`; }); return svg(`<defs><linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c68c"/><stop offset="1" stop-color="#fff0d2"/></linearGradient></defs><rect width="800" height="600" fill="url(#mt)"/><circle cx="620" cy="130" r="48" fill="#ffe3a8" opacity=".9"/><path d="M0 600V420l140-70 120 50 150-80 130 70 120-50 140 60v200z" fill="#d6a57a" opacity=".8"/><path d="M0 600V500q200-50 400-10t400-20v130z" fill="#a8742f" opacity=".9"/>${t}${l}`); } },
    "sa-mac": { name: "Lưu Sa Hà", svg: () => svg(`<defs><linearGradient id="sm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4b868"/><stop offset="1" stop-color="#fbe7bd"/></linearGradient></defs><rect width="800" height="600" fill="url(#sm)"/><circle cx="600" cy="150" r="62" fill="#fff3c8" opacity=".95"/><path d="M0 600V400q140-70 300-10t240-20 260 30v200z" fill="#d9a15c" opacity=".9"/><path d="M0 600V470q180-70 380-20t420-30v180z" fill="#c58a45"/><path d="M0 600V540q200-40 400-10t400-20v90z" fill="#a8733a"/>`) },
    "mua-dem": { name: "Đêm mưa", svg: () => { const r = rnd(67); let s = ""; for (let i = 0; i < 70; i++) { const x = r() * 800, y = r() * 560; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-6 22" stroke="#cfe0ff" stroke-width="1.2" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`; } return svg(`<defs><linearGradient id="md" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#161e2e"/><stop offset="1" stop-color="#3a4968"/></linearGradient></defs><rect width="800" height="600" fill="url(#md)"/><ellipse cx="200" cy="110" rx="150" ry="40" fill="#56668a" opacity=".6"/><ellipse cx="560" cy="80" rx="190" ry="44" fill="#56668a" opacity=".55"/><path d="M0 600V420l120-80 110 60 130-110 130 90 120-70 120 80 70-30v240z" fill="#202a3d" opacity=".95"/><path d="M0 600V500l140-50 150 40 130-60 160 50 220-30v150z" fill="#141b29"/>${s}`); } },
    "da-hoi": { name: "Đêm hội đèn lồng", svg: () => { let l = ""; [[90, 120, 26], [200, 200, 20], [320, 110, 30], [470, 190, 22], [590, 100, 28], [700, 180, 24], [140, 300, 18], [640, 300, 20]].forEach(([x, y, r]) => { l += `<line x1="${x}" y1="0" x2="${x}" y2="${y - r}" stroke="#ffc94a" stroke-width="1.5" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 1.2).toFixed(0)}" fill="#e8452c"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 1.2).toFixed(0)}" fill="none" stroke="#ffc94a" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="${r * 2}" ry="${r * 2}" fill="#ff9a3c" opacity=".12"/>`; }); return svg(`<defs><linearGradient id="dh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150a28"/><stop offset="1" stop-color="#5a2a55"/></linearGradient></defs><rect width="800" height="600" fill="url(#dh)"/><path d="M0 600V460l110-70 100 60 130-100 120 90 130-70 110 70 100-40v200z" fill="#2c1f4a" opacity=".95"/><path d="M0 600V520l150-50 130 40 150-60 160 50 210-30v130z" fill="#150c26"/>${l}`); } },    "dem-sao": { name: "Đêm sao", svg: () => { const r = rnd(11); let s = ""; for (let i = 0; i < 90; i++) { const x = r() * 800, y = r() * 420, z = 0.8 + r() * 1.8; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${z.toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; } return svg(`<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1230"/><stop offset="1" stop-color="#2a3470"/></linearGradient></defs><rect width="800" height="600" fill="url(#n)"/>${s}<circle cx="620" cy="120" r="40" fill="#fff5cf"/><circle cx="636" cy="108" r="36" fill="#141c45"/><path d="M0 600V470l100-60 90 50 120-90 110 80 120-60 130 70 130-50v190z" fill="#0b1030" opacity=".92"/>`); } },
  };
  const artUrl = (id) => `url("data:image/svg+xml;utf8,${encodeURIComponent(ARTS[id].svg())}")`;
  const getCustom = () => { try { return localStorage.getItem(CUSTOM_KEY) || ""; } catch (e) { return ""; } };

  // ---- Nền chuyển động: hạt rơi, sao băng, cực quang... đặt trên hình nền, dưới nội dung ----
  const FXI = (n, cls, f) => Array.from({ length: n }, (_, i) => `<i class="${cls}" style="${f(i)}"></i>`).join("");
  const FX = {
    sakura: () => FXI(26, "fx-p petal", (i) => `--x:${(i * 41 + 7) % 100}%;--s:${10 + (i % 4) * 3}px;--d:${9 + (i % 5) * 2.2}s;--dl:${-((i * 1.3) % 12)}s;--w:${(i % 2 ? 1 : -1) * (30 + (i % 3) * 26)}px`),
    "tuyet-son": () => FXI(40, "fx-p snow", (i) => `--x:${(i * 37 + 11) % 100}%;--s:${3 + (i % 4) * 1.6}px;--d:${7 + (i % 6) * 1.8}s;--dl:${-((i * 1.1) % 10)}s;--w:${(i % 2 ? 1 : -1) * (14 + (i % 3) * 12)}px`),
    "tuyet-roi": () => FXI(60, "fx-p snow", (i) => `--x:${(i * 29 + 5) % 100}%;--s:${3 + (i % 5) * 1.5}px;--d:${6 + (i % 7) * 1.6}s;--dl:${-((i * 0.9) % 10)}s;--w:${(i % 2 ? 1 : -1) * (16 + (i % 4) * 12)}px`),
    "dem-sao": () => FXI(30, "fx-s", (i) => `--x:${(i * 53 + 9) % 100}%;--y:${(i * 31 + 4) % 62}%;--d:${2 + (i % 5)}s;--dl:${-(i % 4)}s`) + FXI(2, "fx-m", (i) => `--x:${20 + i * 40}%;--y:${6 + i * 10}%;--d:${11 + i * 5}s;--dl:${-i * 4}s`),
    "sao-bang": () => FXI(34, "fx-s", (i) => `--x:${(i * 47 + 3) % 100}%;--y:${(i * 29 + 6) % 66}%;--d:${2 + (i % 5)}s;--dl:${-(i % 4)}s`) + FXI(9, "fx-m", (i) => `--x:${(i * 23 + 4) % 72}%;--y:${(i * 17 + 2) % 40}%;--d:${5 + (i % 5) * 2.3}s;--dl:${-(i * 1.7)}s`),
    "cuc-quang": () => FXI(26, "fx-s", (i) => `--x:${(i * 43 + 8) % 100}%;--y:${(i * 33 + 3) % 58}%;--d:${2 + (i % 5)}s;--dl:${-(i % 4)}s`) + FXI(4, "fx-au", (i) => `--t:${4 + i * 9}%;--d:${9 + i * 3}s;--dl:${-i * 2.5}s;--c:${["95,224,176", "122,168,255", "199,155,255", "95,224,176"][i]}`) + FXI(1, "fx-m", () => `--x:30%;--y:6%;--d:17s;--dl:-3s`),
    "thuy-mac": () => FXI(5, "fx-c ink", (i) => `--y:${6 + i * 13}%;--d:${90 + i * 28}s;--dl:${-i * 24}s;--s:${170 + i * 55}px`) + FXI(12, "fx-p leaf ink", (i) => `--x:${(i * 41 + 9) % 100}%;--s:${5 + (i % 3) * 2}px;--d:${12 + (i % 5) * 2.4}s;--dl:${-((i * 1.9) % 14)}s;--w:${(i % 2 ? 1 : -1) * (24 + (i % 3) * 16)}px`),
    bien: () => FXI(20, "fx-p bubble", (i) => `--x:${(i * 37 + 8) % 100}%;--s:${5 + (i % 4) * 3}px;--d:${7 + (i % 5) * 1.8}s;--dl:${-((i * 1.4) % 9)}s;--w:${(i % 2 ? 1 : -1) * (10 + (i % 3) * 8)}px`) + FXI(3, "fx-c", (i) => `--y:${6 + i * 12}%;--d:${75 + i * 25}s;--dl:${-i * 20}s;--s:${150 + i * 50}px`),
    rung: () => FXI(22, "fx-p glow firefly", (i) => `--x:${(i * 43 + 6) % 100}%;--s:${4 + (i % 3) * 2}px;--d:${9 + (i % 5) * 2}s;--dl:${-((i * 1.7) % 12)}s;--w:${(i % 2 ? 1 : -1) * (16 + (i % 3) * 14)}px`) + FXI(14, "fx-p leaf g", (i) => `--x:${(i * 29 + 13) % 100}%;--s:${8 + (i % 4) * 2.5}px;--d:${9 + (i % 6) * 1.8}s;--dl:${-((i * 1.3) % 11)}s;--w:${(i % 2 ? 1 : -1) * (30 + (i % 3) * 24)}px`),
    "hoang-hon": () => FXI(3, "fx-c warm", (i) => `--y:${10 + i * 16}%;--d:${70 + i * 26}s;--dl:${-i * 22}s;--s:${180 + i * 60}px`) + FXI(18, "fx-p glow dust", (i) => `--x:${(i * 47 + 5) % 100}%;--s:${3 + (i % 3) * 1.6}px;--d:${10 + (i % 5) * 2.4}s;--dl:${-((i * 1.9) % 13)}s;--w:${(i % 2 ? 1 : -1) * (14 + (i % 3) * 10)}px`),    "mua-thu": () => FXI(30, "fx-p leaf", (i) => `--x:${(i * 37 + 5) % 100}%;--s:${9 + (i % 4) * 3}px;--d:${8 + (i % 6) * 1.8}s;--dl:${-((i * 1.3) % 11)}s;--w:${(i % 2 ? 1 : -1) * (40 + (i % 3) * 30)}px`),
    "mua-dem": () => FXI(70, "fx-r", (i) => `--x:${(i * 31 + 3) % 100}%;--s:${14 + (i % 4) * 6}px;--d:${.7 + (i % 5) * .18}s;--dl:${-((i * .37) % 2)}s`),
    "sa-mac": () => FXI(26, "fx-sd", (i) => `--y:${(i * 23 + 8) % 92}%;--s:${26 + (i % 4) * 16}px;--d:${3 + (i % 5) * 1.1}s;--dl:${-((i * .9) % 6)}s`),
    "da-hoi": () => FXI(20, "fx-p lantern", (i) => `--x:${(i * 41 + 7) % 100}%;--s:${10 + (i % 4) * 4}px;--d:${12 + (i % 5) * 3}s;--dl:${-((i * 2.3) % 15)}s;--w:${(i % 2 ? 1 : -1) * (14 + (i % 3) * 10)}px`),    "hoa-diem": () => FXI(30, "fx-p ember", (i) => `--x:${(i * 37 + 13) % 100}%;--s:${3 + (i % 3) * 1.4}px;--d:${5 + (i % 5) * 1.5}s;--dl:${-((i * 1.2) % 9)}s;--w:${(i % 2 ? 1 : -1) * (20 + (i % 3) * 14)}px`),
    "thien-cung": () => FXI(16, "fx-p glow", (i) => `--x:${(i * 43 + 9) % 100}%;--s:${5 + (i % 4) * 2}px;--d:${12 + (i % 5) * 3}s;--dl:${-((i * 2.1) % 14)}s;--w:${(i % 2 ? 1 : -1) * (18 + (i % 3) * 10)}px`) + FXI(3, "fx-c", (i) => `--y:${10 + i * 14}%;--d:${70 + i * 30}s;--dl:${-i * 25}s;--s:${160 + i * 60}px`),
    "tay-du": () => FXI(4, "fx-c", (i) => `--y:${8 + i * 12}%;--d:${80 + i * 25}s;--dl:${-i * 22}s;--s:${150 + i * 50}px`),
  };
  const FX_NAMES = { sakura: "Hoa anh đào rơi", "tuyet-roi": "Tuyết rơi", "tuyet-son": "Tuyết nhẹ", "dem-sao": "Sao nhấp nháy", "sao-bang": "Sao băng", "cuc-quang": "Cực quang", "hoa-diem": "Tàn lửa", "thien-cung": "Đèn trời", "tay-du": "Mây trôi", "mua-thu": "Lá thu rơi", "mua-dem": "Mưa", "sa-mac": "Cát bay", "da-hoi": "Đèn lồng bay" };
  // Hoạt họa thêm cho từng hình nền: sóng, thuyền, chim, quầng sáng, chớp, pháo hoa...
  const halo = (x, y, s, c, d = 6) => `<i class="fx-halo" style="--x:${x}%;--y:${y}%;--s:${s}px;--c:${c};--d:${d}s"></i>`;
  const birds = (n, cls, y0, spread, d0) => FXI(n, "fx-bd " + cls, (i) => `--y:${y0 + (i * 7) % spread}%;--d:${d0 + (i % 4) * 5}s;--dl:${-(i * 9.5)}s`);
  const FXMORE = {
    bien: () => `<i class="fx-wave w2" style="--b:0%;--d:14s;--o:.7"></i><i class="fx-wave w1" style="--b:6%;--d:9s;--o:.75"></i><i class="fx-wave w2" style="--b:12%;--d:18s;--o:.5"></i>` + halo(21, 22, 170, "255,226,130", 5) + birds(3, "lt", 12, 20, 24) + FXI(14, "fx-s glint", (i) => `--x:${(i * 41 + 7) % 100}%;--y:${52 + (i * 13) % 40}%;--d:${1.4 + (i % 4) * .6}s;--dl:${-(i % 5)}s`) + `<i class="fx-boat" style="--b:34%;--d:70s"></i>`,
    "dem-sao": () => halo(77, 20, 150, "255,244,200", 7) + FXI(5, "fx-m", (i) => `--x:${(i * 19 + 6) % 70}%;--y:${(i * 11 + 2) % 36}%;--d:${5 + (i % 4) * 1.7}s;--dl:${-(i * 1.4)}s`),
    "thuy-mac": () => halo(75, 25, 150, "210,205,190", 8) + birds(4, "ink", 10, 25, 30),
    "hoang-hon": () => halo(50, 55, 280, "255,226,160", 6) + birds(4, "dk", 14, 30, 26),
    rung: () => halo(80, 20, 170, "255,246,176", 7) + birds(3, "dk", 20, 20, 32) + `<i class="fx-ray" style="--x:30%"></i><i class="fx-ray" style="--x:58%;--dl:-4s"></i>`,
    sakura: () => halo(22, 18, 190, "255,214,228", 8) + birds(2, "pk", 16, 15, 38),
    "hoa-diem": () => halo(80, 22, 190, "255,150,60", 5) + `<i class="fx-lavaglow"></i>`,
    "thien-cung": () => halo(50, 23, 240, "255,232,170", 7) + birds(4, "lt", 12, 30, 28),
    "tay-du": () => halo(77, 23, 170, "255,170,140", 7) + birds(3, "dk", 12, 22, 30),
    "tuyet-son": () => halo(78, 17, 140, "255,255,235", 8) + birds(2, "dk", 18, 15, 34),
    "tuyet-roi": () => halo(80, 18, 140, "255,255,235", 8),
    "mua-thu": () => halo(77, 22, 180, "255,222,150", 7) + birds(3, "dk", 12, 25, 28),
    "sa-mac": () => halo(75, 25, 220, "255,236,160", 5) + FXI(3, "fx-heat", (i) => `--y:${58 + i * 9}%;--d:${5 + i}s;--dl:${-i * 1.7}s`),
    "mua-dem": () => `<i class="fx-flash" style="--d:9s;--dl:-2s"></i><i class="fx-flash soft" style="--d:13s;--dl:-8s"></i>`,
    "da-hoi": () => FXI(7, "fx-fw", (i) => `--x:${14 + (i * 31) % 72}%;--y:${14 + (i * 17) % 34}%;--s:${90 + (i % 3) * 40}px;--c:${["#ffd24a", "#ff7aa8", "#7ad7ff"][i % 3]};--d:${5.5 + (i % 3)}s;--dl:${-(i * 1.3)}s`),
    "cuc-quang": () => FXI(8, "fx-cur", (i) => `--x:${i * 13 - 6}%;--w:${90 + (i % 3) * 45}px;--d:${5 + (i % 4) * 1.7}s;--dl:${-i * 1.3}s;--c1:${["95,224,176", "122,168,255", "199,155,255"][i % 3]};--h:${52 + (i % 4) * 9}%`) + FXI(26, "fx-s big", (i) => `--x:${(i * 37 + 5) % 100}%;--y:${(i * 23 + 4) % 70}%;--d:${1.2 + (i % 5) * .5}s;--dl:${-(i % 4)}s`) + FXI(3, "fx-m", (i) => `--x:${20 + i * 25}%;--y:${6 + i * 6}%;--d:${7 + i * 2.5}s;--dl:${-i * 2.4}s`) + FXI(3, "fx-shim", (i) => `--x:${20 + i * 30}%;--d:${6 + i * 2}s;--dl:${-i * 2.2}s`),
    "sao-bang": () => halo(18, 16, 120, "200,214,255", 9),
  };  let ani = null;  let setKeys = [], layer = null, dim = null;
  const skinId = () => (SKINS[U().skin] ? U().skin : "tay-du");
  const bgPref = () => Object.assign({ art: "auto", fx: "auto", dim: 0.45 }, U().bg || {});
  function apply() {
    const root = document.documentElement, id = skinId(), sk = SKINS[id], dark = root.dataset.theme === "dark";
    setKeys.forEach((k) => root.style.removeProperty(k)); setKeys = [];
    if (sk.vars) { const v = typeof sk.vars === "function" ? sk.vars(dark) : sk.vars[dark ? "d" : "l"]; for (const k in v) { root.style.setProperty(k, v[k]); setKeys.push(k); } }
    root.dataset.skin = id;
    if (!layer) {
      layer = document.createElement("div"); layer.id = "bgfx"; layer.setAttribute("aria-hidden", "true");
      dim = document.createElement("div"); dim.id = "bgdim"; layer.appendChild(dim);
      ani = document.createElement("div"); ani.id = "bgani"; layer.appendChild(ani);
      document.body.prepend(layer);
    }
    const p = bgPref(), art = p.art === "auto" ? sk.art : p.art;
    if (p.glass != null) { root.style.setProperty("--glass", String(p.glass)); root.dataset.glass = "1"; } else { root.style.removeProperty("--glass"); delete root.dataset.glass; }
    let image = "none";
    if (art === "custom") { const c = getCustom(); if (c) image = `url("${c}")`; }
    else if (art !== "none" && ARTS[art]) image = artUrl(art);
    layer.style.backgroundImage = image;
    const fxKey = p.fx === "none" ? "" : p.fx !== "auto" && FX[p.fx] ? p.fx : (image === "none" || art === "custom" ? "" : art); if (ani && ani.dataset.art !== fxKey) { ani.dataset.art = fxKey; ani.innerHTML = FX[fxKey] ? FX[fxKey]() + (FXMORE[fxKey] ? FXMORE[fxKey]() : "") : ""; }
    root.dataset.bgimg = image === "none" ? "0" : "1";
    dim.style.opacity = String(Math.max(0.1, Math.min(0.95, p.dim)));
  }
  const save = () => Core.save();
  // Xem thử một giao diện chưa mua: áp tạm rồi trả lại (không lưu lựa chọn)
  let prevState = null;
  function preview(id, hero, art) {
    if (id && !SKINS[id]) return;
    if (!prevState) prevState = { skin: U().skin, bg: U().bg ? { ...U().bg } : undefined, hs: (U().shop || {}).hscene };
    if (hero && U().shop) U().shop.hscene = hero;
    if (id) { const p = bgPref(), own = SKINS[id].art; U().skin = id; U().bg = { ...p, art: own && own !== "none" ? "auto" : p.art, fx: "auto", dim: own && ART_DIM[own] != null ? ART_DIM[own] : p.dim }; }
    if (art) { const p = bgPref(); U().bg = { ...p, art, fx: "auto", dim: ART_DIM[art] != null ? ART_DIM[art] : p.dim }; }
    apply();
  }  function endPreview() { if (!prevState) return; U().skin = prevState.skin; U().bg = prevState.bg; if (U().shop && prevState.hs) U().shop.hscene = prevState.hs; prevState = null; save(); apply(); }
  function setSkin(id, hero) { U().skin = id; if (hero && U().shop) U().shop.hscene = hero; const p = bgPref(), own = SKINS[id].art; U().bg = { ...p, art: own && own !== "none" ? "auto" : p.art, fx: "auto", dim: own && ART_DIM[own] != null ? ART_DIM[own] : p.dim }; save(); apply(); }   // đổi giao diện thì dùng luôn nền riêng của giao diện đó
  const ART_DIM = { "mua-thu": 0.5, "sa-mac": 0.5, "mua-dem": 0.4, "da-hoi": 0.4, "thuy-mac": 0.5, "hoa-diem": 0.5, "thien-cung": 0.5, "tuyet-son": 0.5, "tay-du": 0.55, sakura: 0.5, bien: 0.5, rung: 0.5, "hoang-hon": 0.5, "dem-sao": 0.55, "tuyet-roi": 0.45, "sao-bang": 0.45, "cuc-quang": 0.4 };
  function setFx(v) { const p = bgPref(); U().bg = { ...p, fx: v }; save(); apply(); }
  const TD = mk(
    { "--bg": "#faf7f0", "--card": "#ffffff", "--fg": "#3a2a1d", "--muted": "#8b7560", "--line": "#e7dfcf", "--red": "#b3302a", "--gold": "#c8962e", "--ok": "#4a8b66", "--bad": "#c4504b", "--sky": "#e4ecdd", "--mint": "#dcebd8", "--lav": "#f0e3cd", "--peach": "#f7e2c4", "--lemon": "#f8edc2", "--field1": "#dfe9d6", "--field2": "#f4f0de", "--review-bg": "#f5dcd3", "--review-fg": "#8c2822", "color-scheme": "light" },
    { "--bg": "#1b1511", "--card": "#271f19", "--fg": "#f1e7d2", "--muted": "#b9a98f", "--line": "#4b3b2c", "--red": "#e0584d", "--gold": "#e3b653", "--ok": "#7bb892", "--bad": "#e0716c", "--sky": "#2d3832", "--mint": "#2c3c32", "--lav": "#3a2f25", "--peach": "#433429", "--lemon": "#463d27", "--field1": "#2d3a33", "--field2": "#384940", "--review-bg": "#4a2b27", "--review-fg": "#f2b9af", "color-scheme": "dark" },
    { "--r-card": "12px", "--r-btn": "10px", "--on-red": "#fff" });
  // Bảng màu của một giao diện bất kỳ (dùng để dựng bản xem trước, không đổi giao diện đang dùng)
  function varsOf(id) { const sk = SKINS[id] || SKINS["tay-du"], dark = document.documentElement.dataset.theme === "dark"; if (id === "tay-du" || !sk.vars) return TD[dark ? "d" : "l"]; return typeof sk.vars === "function" ? sk.vars(dark) : sk.vars[dark ? "d" : "l"]; }
  const artOf = (skinId, artPref) => (artPref === "auto" ? (SKINS[skinId] || SKINS["tay-du"]).art : artPref);
  const fxHtml = (key) => (FX[key] ? FX[key]() + (FXMORE[key] ? FXMORE[key]() : "") : "");
  function setGlass(v) { const p = bgPref(); U().bg = { ...p, glass: v }; saveSoon(); apply(); }
  function setArt(art) { const p = bgPref(); U().bg = { ...p, art, fx: "auto", dim: ART_DIM[art] != null ? ART_DIM[art] : p.dim }; save(); apply(); }
  function setDim(v) { const p = bgPref(); U().bg = { ...p, dim: v }; save(); apply(); }
  // Thu nhỏ ảnh người dùng chọn (tối đa 1400px) rồi lưu trên máy.
  function setCustom(file) {
    return new Promise((ok, no) => {
      if (!file || !/^image\//.test(file.type)) return no(new Error("Hãy chọn một file ảnh."));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const max = 1400, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        let data = c.toDataURL("image/jpeg", 0.8);
        try { localStorage.setItem(CUSTOM_KEY, data); } catch (e) { return no(new Error("Ảnh quá lớn để lưu trên máy này. Hãy chọn ảnh nhỏ hơn.")); }
        const p = bgPref(); U().bg = { ...p, art: "custom", dim: Math.max(p.dim, 0.35) }; save(); apply(); ok();
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Không đọc được ảnh này.")); };
      img.src = url;
    });
  }
  let saveT = null;
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(save, 300); };
  function setColor(key, val) { U().custom = { ...getCustomCfg(), [key]: val }; if (skinId() !== "tuy-chinh") U().skin = "tuy-chinh"; apply(); saveSoon(); }
  function setRound(n) { U().custom = { ...getCustomCfg(), round: n }; U().skin = "tuy-chinh"; save(); apply(); }
  function setPreset(i) { const p = PRESETS[i]; U().custom = { ...getCustomCfg(), accent: p.accent, bg: p.bg, gold: p.gold }; U().skin = "tuy-chinh"; save(); apply(); }
  function resetCustom() { U().custom = { ...DEF_CUSTOM }; save(); apply(); }
  function init() { if (U().bg && U().bg.fx && U().bg.fx !== "auto" && !U().fxv2) { U().bg.fx = "auto"; save(); } U().fxv2 = 1; apply(); new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); }
  return { SKINS, ARTS, PRESETS, getCustomCfg, setColor, setRound, setPreset, resetCustom, artUrl, init, apply, setSkin, preview, endPreview, setArt, setFx, FX_NAMES, FX, fxHtml, varsOf, artOf, setGlass, setDim, setCustom, id: skinId, pref: bgPref, hasCustom: () => !!getCustom(), seal: () => SKINS[skinId()].seal, sub: () => SKINS[skinId()].sub };
})();
