// Kiểu hiển thị các mục trong trang Unit (bán trong cửa hàng). Mỗi kiểu là một hình SVG treo, dùng chung màu theo loại bài (--lc, --ld).
const UnitStyles = (() => {
  const HK = '<rect x="34" y="0" width="12" height="7" rx="3" class="hk"/>';
  const TS = '<path class="ts" d="M40 107V114M34 107V113M46 107V113" fill="none"/>';
  const glow = (i, cy = 57, rx = 30, ry = 40) => `<defs><radialGradient id="lg${i}" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0"/></radialGradient></defs>`;
  const gl = (i, cy = 57, rx = 30, ry = 40) => `<ellipse class="gl" cx="40" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#lg${i})"/>`;
  const LIST = [
    ["den", "Đèn lồng", "Đèn lồng đỏ treo xà gỗ, có sẵn.", 0],
    ["hulo", "Hồ lô", "Hồ lô thần, thắt eo buộc dải vàng.", 150],
    ["dao", "Đào tiên", "Quả đào chín có lá xanh, mỗi mục là một trái đào.", 150],
    ["sen", "Đài sen", "Đèn hoa sen nhiều cánh nở trên mặt nước.", 180],
    ["chuong", "Chuông đồng", "Chuông chùa đồng treo, có quả lắc nhỏ.", 180],
    ["may", "Mây lành", "Đám mây tường vân bồng bềnh.", 200],
    ["ngoc", "Ngọc bội", "Miếng ngọc tròn có vòng khắc, dải tua rua.", 220],
    ["quat", "Quạt ba tiêu", "Quạt lá chuối của Thiết Phiến Công Chúa.", 250],
    ["lenh", "Lệnh bài", "Tấm lệnh bài cổ hình chữ nhật cắt góc, khắc vân.", 250],
  ];
  const BODY = {
    den: (i) => `${glow(i)}<rect x="22" y="6" width="36" height="9" rx="3" class="cp"/><path class="bd" d="M22 15 Q-2 58 22 99 H58 Q82 58 58 15Z"/>${gl(i)}<path class="rb" d="M30 16 Q12 58 30 98 M40 15 V99 M50 16 Q68 58 50 98" fill="none"/><rect x="22" y="98" width="36" height="9" rx="3" class="cp"/>`,
    hulo: (i) => `${glow(i)}<path class="bd" d="M40 14C31 14 28 22 31 29C33 34 33 38 28 42C16 51 14 70 24 84C31 96 49 96 56 84C66 70 64 51 52 42C47 38 47 34 49 29C52 22 49 14 40 14Z"/>${gl(i, 66, 28, 32)}<path class="rb" d="M33 22C36 30 36 38 32 44M47 22C44 30 44 38 48 44" fill="none"/><rect x="29" y="38" width="22" height="6" rx="3" class="cp"/><path d="M40 14V8" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="97" r="4" class="cp"/>`,
    dao: (i) => `${glow(i)}<path class="bd" d="M40 20C20 14 6 32 10 56C14 82 30 98 40 98C50 98 66 82 70 56C74 32 60 14 40 20Z"/>${gl(i, 58, 28, 34)}<path class="rb" d="M40 20C33 46 33 74 40 98" fill="none"/><path d="M40 20C41 9 55 3 65 8C61 19 50 23 40 20Z" fill="#4faa62" stroke="#1f6a3a" stroke-width="1.6"/><path d="M42 16C50 12 56 11 60 11" stroke="#1f6a3a" stroke-width="1.2" fill="none"/><path d="M40 20V13" stroke="#6a4a10" stroke-width="3" stroke-linecap="round"/>`,
    sen: (i) => `${glow(i)}<path class="bd" d="M40 38C20 34 6 52 10 76C22 86 34 84 40 99Z" opacity=".85"/><path class="bd" d="M40 38C60 34 74 52 70 76C58 86 46 84 40 99Z" opacity=".85"/><path class="bd" d="M40 14C27 28 21 50 25 72C29 88 35 99 40 99C45 99 51 88 55 72C59 50 53 28 40 14Z"/>${gl(i, 56, 20, 38)}<path class="rb" d="M40 15V98M31 30C27 52 31 80 40 98M49 30C53 52 49 80 40 98" fill="none"/><circle cx="40" cy="101" r="4" class="cp"/>`,
    chuong: (i) => `${glow(i)}<circle cx="40" cy="12" r="6" fill="none" stroke="#6a4a10" stroke-width="3"/><path class="bd" d="M40 16C26 16 20 30 20 50C20 68 14 76 9 88H71C66 76 60 68 60 50C60 30 54 16 40 16Z"/>${gl(i, 58, 24, 32)}<path class="rb" d="M30 24C26 44 28 70 22 86M50 24C54 44 52 70 58 86" fill="none"/><rect x="14" y="40" width="52" height="6" rx="3" class="cp"/><rect x="8" y="86" width="64" height="8" rx="4" class="cp"/><circle cx="40" cy="101" r="6" class="cp"/>`,
    may: (i) => `${glow(i)}<path class="bd" d="M22 84C8 84 4 66 16 60C12 44 28 34 38 44C44 30 66 32 66 50C78 50 80 74 66 82C64 88 58 90 54 88C50 92 44 92 40 88C36 92 28 90 22 84Z"/>${gl(i, 62, 32, 28)}<path class="rb" d="M20 70C28 66 32 72 28 76M44 54C50 50 56 54 54 60M50 76C58 72 64 76 60 82" fill="none"/><path d="M30 92C32 98 30 102 34 106M52 92C54 98 52 102 56 106" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>`,
    ngoc: (i) => `${glow(i)}<path d="M40 7V19" stroke="#6a4a10" stroke-width="2.4"/><circle cx="40" cy="62" r="40" fill="url(#lg${i})" class="gl"/><circle class="bd" cx="40" cy="62" r="33"/><circle class="rb" cx="40" cy="62" r="25" fill="none" style="opacity:.7"/><circle class="rb" cx="40" cy="62" r="29" fill="none" stroke-dasharray="2 4" style="opacity:.6"/><rect x="33" y="19" width="14" height="8" rx="4" class="cp"/>`,
    quat: (i) => `${glow(i)}<path class="bd" d="M40 98C14 82 4 52 12 30C22 16 58 16 68 30C76 52 66 82 40 98Z"/>${gl(i, 56, 28, 36)}<path class="rb" d="M40 98L40 17M40 98L21 20M40 98L59 20M40 98L11 36M40 98L69 36" fill="none"/><path d="M40 98V108" stroke="#6a4a10" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="108" r="4" fill="#e8365d"/>`,
    lenh: (i) => `${glow(i)}<circle cx="40" cy="11" r="4" fill="none" stroke="#6a4a10" stroke-width="2.4"/><path class="bd" d="M24 16H56L66 26V88L56 98H24L14 88V26Z"/>${gl(i, 57, 26, 38)}<path class="rb" d="M24 22H56M24 92H56M20 30V84M60 30V84" fill="none"/><path d="M40 98V108" stroke="#c9962b" stroke-width="3"/><circle cx="40" cy="108" r="3.5" fill="#e8365d"/>`,
  };
  const svg = (id, i = 0) => `<svg viewBox="0 0 80 114" class="lsvg us-${BODY[id] ? id : "den"}" aria-hidden="true">${BODY[id] ? (id === "den" ? HK : "") : HK}${(BODY[id] || BODY.den)(i)}${id === "den" || !BODY[id] ? TS : ""}</svg>`;
  const known = (id) => !!BODY[id];
  return { LIST, svg, known, BODY };
})();