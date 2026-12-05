// Bộ hình vẽ dùng chung cho các trò chơi (thay cho emoji): yêu quái Tây Du Ký, mây, chùa, nồi, và nhân vật.
// Yêu quái có sẵn các nét mặt: .hurt (mắt X, sao xoay quanh đầu), .laugh (cười toe), mặc định là giận dữ.
const Art = (() => {
  const S1 = 'stroke="#3a2412" stroke-width="2"';
  const NAMES = ["Yêu lửa", "Yêu bò", "Yêu trắng", "Yêu vàng"];
  const COL = {
    tay: ["#c8553d", "#3f8f7b", "#7a5aa6", "#b58a2a"],
    bang: ["#6aa9d8", "#7fcfd8", "#5a7fc0", "#9db8e8"],
    hoa: ["#e8602c", "#c8381a", "#f08a1c", "#a8240e"],
    dem: ["#5a4a7a", "#334466", "#6a3a6a", "#4a4a62"],
  };
  const ACC = [
    '<path d="M42 24 Q50 4 58 24Z" fill="#2a1410" stroke="#3a2412" stroke-width="1.5"/><circle cx="50" cy="7" r="5.5" fill="#c0392b" stroke="#3a2412" stroke-width="1.5"/>',
    '<path d="M24 32 Q0 34 4 6 Q12 22 32 26Z M76 32 Q100 34 96 6 Q88 22 68 26Z" fill="#f4ead0" stroke="#3a2412" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="60" r="5.5" fill="none" stroke="#e0b93a" stroke-width="3"/>',
    '<path d="M36 22 L64 22" stroke="#f4ead0" stroke-width="5" stroke-linecap="round"/><circle cx="34" cy="22" r="4" fill="#f4ead0" stroke="#3a2412"/><circle cx="66" cy="22" r="4" fill="#f4ead0" stroke="#3a2412"/><path d="M26 56 l-7 6 M74 56 l7 6 M28 64 l-7 2 M72 64 l7 2" stroke="#f4ead0" stroke-width="2.5" stroke-linecap="round"/>',
    '<path d="M10 40 Q50 26 90 40 L90 47 Q50 33 10 47Z" fill="#c0392b" stroke="#3a2412" stroke-width="2"/><path d="M14 22 q-12-6-5-16 M86 22 q12-6 5-16" fill="none" stroke="#dff0ff" stroke-width="3.5" stroke-linecap="round"/>',
  ];
  const BASE = (k) => `<svg viewBox="0 0 100 100" class="msvg" aria-hidden="true">
    <g class="stars"><path d="M30 8 l2 5 5 .5 -4 3 1.5 5 -4.5-3 -4.5 3 1.5-5 -4-3 5-.5z" fill="#ffd84d"/><path d="M62 4 l2 5 5 .5 -4 3 1.5 5 -4.5-3 -4.5 3 1.5-5 -4-3 5-.5z" fill="#ffd84d"/><path d="M86 14 l1.5 4 4 .4 -3 2.4 1 4 -3.5-2.4 -3.5 2.4 1-4 -3-2.4 4-.4z" fill="#ffd84d"/></g>
    <path d="M24 30 L15 4 L41 22Z" fill="#f1dfae" ${S1} stroke-linejoin="round"/><path d="M76 30 L85 4 L59 22Z" fill="#f1dfae" ${S1} stroke-linejoin="round"/>
    <path d="M10 72 C10 36 28 22 50 22 C72 22 90 36 90 72 Q90 94 50 94 Q10 94 10 72Z" fill="currentColor" stroke="#3a2412" stroke-width="2.5"/>${ACC[k % 4]}
    <g class="ey"><ellipse cx="35" cy="45" rx="10" ry="11" fill="#fff" ${S1}/><ellipse cx="65" cy="45" rx="10" ry="11" fill="#fff" ${S1}/><circle cx="37" cy="47" r="4.5" fill="#2a1410"/><circle cx="63" cy="47" r="4.5" fill="#2a1410"/><path d="M24 33 L44 40 M76 33 L56 40" stroke="#3a2412" stroke-width="4" stroke-linecap="round"/></g>
    <g class="xe"><path d="M28 38 L42 52 M42 38 L28 52 M58 38 L72 52 M72 38 L58 52" stroke="#2a1410" stroke-width="5" stroke-linecap="round"/></g>
    <g class="te"><path d="M27 48 Q35 38 43 48 M57 48 Q65 38 73 48" fill="none" stroke="#2a1410" stroke-width="4.5" stroke-linecap="round"/></g>
    <g class="mo"><path d="M32 62 Q50 74 68 62" fill="#3a1010" stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"/><path d="M39 64 L43 71 L47 66Z M61 64 L57 71 L53 66Z" fill="#fff"/></g>
    <g class="mh"><path d="M32 70 q4.5-8 9 0 t9 0 t9 0" fill="none" stroke="#2a1410" stroke-width="4" stroke-linecap="round"/><path d="M80 52 q3 7 0 10 q-3-3 0-10z" fill="#7fd1ff"/></g>
    <g class="mt"><path d="M30 60 Q50 84 70 60Z" fill="#3a1010" stroke="#3a2412" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 61 L42 68 L46 62Z M62 61 L58 68 L54 62Z" fill="#fff"/></g></svg>`;
  const col = (k) => (COL[(Core.S.ui.shop || {}).monsters] || COL.tay)[k % 4];
  // Yêu quái số k (0-3) theo bộ yêu quái đang dùng; cls thêm kích thước (sm, big...)
  const monster = (k, cls = "") => `<span class="amon ${cls}" style="color:${col(k)}" data-k="${k % 4}">${BASE(k)}</span>`;
  const cloud = () => '<svg viewBox="0 0 80 36" class="acloud" aria-hidden="true"><path d="M14 30a10 10 0 0 1 2-19 14 14 0 0 1 26-3 12 12 0 0 1 20 8 9 9 0 0 1 2 14z" fill="#fff" stroke="#bcd3e6" stroke-width="2" opacity=".95"/></svg>';
  const nimbus = () => '<svg viewBox="0 0 80 36" class="anim" aria-hidden="true"><path d="M12 30a10 10 0 0 1 2-19 14 14 0 0 1 26-3 12 12 0 0 1 20 8 9 9 0 0 1 4 14z" fill="#ffe9a8" stroke="#d9a21b" stroke-width="2.5"/><path d="M20 24q10 4 20 0M44 22q8 4 16 0" stroke="#d9a21b" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
  const temple = () => '<svg viewBox="0 0 70 70" class="atemple" aria-hidden="true"><rect x="12" y="52" width="46" height="10" fill="#b9a07a" stroke="#4a2c12" stroke-width="2"/><rect x="18" y="38" width="34" height="14" fill="#f1dfae" stroke="#4a2c12" stroke-width="2"/><path d="M8 38l27-14 27 14z" fill="#c0392b" stroke="#4a2c12" stroke-width="2" stroke-linejoin="round"/><rect x="22" y="26" width="26" height="10" fill="#f1dfae" stroke="#4a2c12" stroke-width="2"/><path d="M14 26l21-14 21 14z" fill="#c0392b" stroke="#4a2c12" stroke-width="2" stroke-linejoin="round"/><path d="M35 12V3" stroke="#4a2c12" stroke-width="2"/><path d="M35 3l10 3-10 3z" fill="#f2c230" stroke="#4a2c12" stroke-width="1.5"/><rect x="31" y="42" width="8" height="10" fill="#7a3a1a"/></svg>';
  const pot = () => '<svg viewBox="0 0 120 90" class="apot" aria-hidden="true"><path d="M30 80q-6 8 4 8M90 80q6 8-4 8" stroke="#2a2f3d" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M14 30h92v18q0 30-46 30t-46-30z" fill="#3a3f50" stroke="#1d2130" stroke-width="3"/><ellipse cx="60" cy="30" rx="46" ry="11" fill="#6ee7c7" stroke="#1d2130" stroke-width="3"/><path d="M6 30q-4 12 8 14M114 30q4 12-8 14" fill="none" stroke="#1d2130" stroke-width="4" stroke-linecap="round"/><path d="M50 84q-8-10 0-20 2 8 10 8 0-10 6-14 6 14 0 26z" fill="#ff9f43" stroke="#c0541a" stroke-width="2" class="flame"/></svg>';
  // Nhân vật cưỡi mây: mặt linh vật đang dùng đặt trên thân áo đỏ
  const hero = () => `<svg viewBox="0 0 90 100" class="ahero" aria-hidden="true"><path d="M70 36 L84 92" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/><path d="M68 30 l6 10M66 40l14-4" stroke="#f2c230" stroke-width="5" stroke-linecap="round"/><path d="M28 54 h34 l6 22 h-46z" fill="#d4401f" stroke="#3a2412" stroke-width="2"/><path d="M30 76 h30 l4 6 h-38z" fill="#f2c230" stroke="#3a2412" stroke-width="2"/>${typeof Fx !== "undefined" ? Fx.face((Core.S.ui.shop || {}).mascot).replace("<svg ", '<svg x="15" y="0" width="60" height="60" ') : ""}</svg>`;
  return { COL, monster, monSvg: BASE, col, NAMES, cloud, nimbus, temple, pot, hero };
})();
