// Thẻ đầu trang Học: lời chào, hành trình thỉnh kinh và một cảnh động vẽ bằng SVG + CSS (không dùng ảnh ngoài).
// Cảnh có núi nhiều lớp trôi chậm theo kiểu thị sai, sương, mây, chim, chùa trên đỉnh núi và thầy trò Đường Tăng đang đi.
// Màu trời và núi đổi theo giờ trên máy: bình minh, ban ngày, hoàng hôn, ban đêm.
const Hero = (() => {
  const tod = () => { const h = new Date().getHours(); return h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 15 ? "day" : h >= 15 && h < 17 ? "golden" : h >= 17 && h < 19 ? "dusk" : "night"; };
  // Vị trí mặt trời (ban ngày) hoặc trăng (ban đêm) theo giờ thật: mọc bên trái, lên cao giữa trưa, lặn bên phải
  const sunPos = () => {
    const d = new Date(), hr = d.getHours() + d.getMinutes() / 60, day = hr >= 5.5 && hr < 18.5;
    const t = day ? (hr - 5.5) / 13 : ((hr + 24 - 18.5) % 24) / 11, x = 60 + t * 480, y = 112 - (day ? 80 : 70) * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    return { x: Math.round(x), y: Math.round(y) };
  };
  const sunStyle = () => { const s = sunPos(); return `--sx:${s.x}px;--sy:${s.y}px`; };
  // Cập nhật cảnh đang hiện theo giờ hiện tại (không vẽ lại cả trang)
  const refresh = () => document.querySelectorAll(".hero3").forEach((h) => {
    if (!NIGHT.includes(h.dataset.hs)) h.dataset.tod = tod();
    const s = sunPos(); h.style.setProperty("--sx", s.x + "px"); h.style.setProperty("--sy", s.y + "px");
  });
  setInterval(refresh, 120000);
  // Mỗi lớp được vẽ hai lần cạnh nhau (rộng 600) rồi trượt sang trái 600 để lặp vô tận, nên hình hai đầu phải khớp nhau
  const tile = (cls, body) => `<g class="ly ${cls}"><g>${body}</g><g transform="translate(600 0)">${body}</g></g>`;
  const pine = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -17 L-4.5 -10 H-2.4 L-6.5 -4 H-3.4 L-8.5 2 H8.5 L3.4 -4 H6.5 L2.4 -10 H4.5Z"/><rect x="-1.1" y="2" width="2.2" height="4"/></g>`;
  const pagoda = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-.8" y="-20" width="1.6" height="7"/><path d="M-6 -12 L0 -16.5 L6 -12Z"/><rect x="-3.6" y="-12" width="7.2" height="5"/><path d="M-9 -7 L0 -11.5 L9 -7Z"/><rect x="-5" y="-7" width="10" height="5"/><path d="M-12 -2 L0 -6.5 L12 -2Z"/><rect x="-6.5" y="-2" width="13" height="8"/></g>`;
  const bird = (cls, y, d) => `<g class="bd ${cls}" style="--y:${y}px;animation-delay:${d}s"><path class="wg" d="M0 0 q4 -4.5 8 0 q4 -4.5 8 0" fill="none" stroke-width="1.3" stroke-linecap="round"/></g>`;
  const leg = (x, y, h, c, d) => `<g class="lgw" style="animation-delay:${d}s"><rect class="lg" x="${x}" y="${y}" width="2.6" height="${h}" rx="1.3" fill="${c}"/></g>`;

  // Mặt trước: thầy trò đi từ trái sang phải. Sa Tăng gánh hành lý, Bát Giới vác bồ cào, Đường Tăng cưỡi bạch long mã, Ngộ Không dẫn đường.
  const party = () => `<g class="party" transform="translate(112 141) scale(1.42) translate(0 -141)">
    <g class="fg f1"><ellipse class="shd" cx="6" cy="141.6" rx="9" ry="2"/>
      ${leg(2, 132, 9.5, "#2f4f5a", -0.2)}${leg(7, 132, 9.5, "#2f4f5a", -0.55)}
      <g class="bob" style="animation-delay:-.1s"><path d="M-2 120 h16 l1.5 14 h-19z" fill="#3e6571"/><path d="M0 120 h12 l-1 12 h-10z" fill="#4c7b88" opacity=".6"/>
        <circle cx="6" cy="114" r="5" fill="#6f8f8b"/><path d="M1.2 112.4 q4.8 -4.6 9.6 0" fill="none" stroke="#2a2f33" stroke-width="2"/><circle cx="7.6" cy="115" r=".7" fill="#1b1b1b"/><path d="M2.8 122.5 q3.2 4.5 6.4 0" fill="none" stroke="#d8c58b" stroke-width="1.2" stroke-dasharray="1.3 1"/>
        <g class="pole"><rect x="-9" y="113.4" width="30" height="1.8" rx=".9" fill="#7a5632" transform="rotate(-14 6 118)"/><g transform="rotate(-14 6 118)"><rect x="-13" y="114" width="8" height="7" rx="2" fill="#a77a43"/><rect x="18" y="113" width="8" height="7" rx="2" fill="#b4894e"/></g></g></g></g>
    <g class="fg f2" transform="translate(30 0)"><ellipse class="shd" cx="7" cy="141.6" rx="10" ry="2.1"/>
      ${leg(2.2, 133, 8.5, "#a9677c", -0.45)}${leg(8.2, 133, 8.5, "#a9677c", -0.1)}
      <g class="bob" style="animation-delay:-.3s"><ellipse cx="7.5" cy="127" rx="9" ry="9.5" fill="#c58a9b"/><ellipse cx="9" cy="129" rx="5.5" ry="6" fill="#e0b2bd" opacity=".75"/>
        <ellipse cx="9.4" cy="115.4" rx="5.6" ry="5.2" fill="#c58a9b"/><ellipse cx="4.6" cy="114.6" rx="2.2" ry="4.2" fill="#a9677c" transform="rotate(18 4.6 114.6)"/><ellipse cx="13.4" cy="118.4" rx="3.6" ry="2.6" fill="#e5b3bf"/><circle cx="12.4" cy="118" r=".5" fill="#6b3a49"/><circle cx="14.6" cy="118.2" r=".5" fill="#6b3a49"/><circle cx="10.6" cy="114.2" r=".8" fill="#1b1b1b"/>
        <g transform="rotate(-30 8 120)"><rect x="-4" y="119" width="30" height="1.8" rx=".9" fill="#7b5a3a"/><path d="M24 114.5 v10 M24 119.5 h3.6 M24 115 h3 M24 124 h3" stroke="#aab0b5" stroke-width="1.3" stroke-linecap="round" fill="none"/></g></g></g>
    <g class="fg f3" transform="translate(70 0)"><ellipse class="shd" cx="14" cy="141.7" rx="19" ry="2.6"/>
      ${leg(3, 130, 11.5, "#e6e0d2", -0.45)}${leg(8, 130, 11.5, "#f2eee4", -0.1)}${leg(21, 130, 11.5, "#f2eee4", -0.55)}${leg(26, 130, 11.5, "#e6e0d2", -0.2)}
      <g class="bob" style="animation-delay:-.05s"><path class="tl" d="M0 124 q-8 1 -9 11 q4 -5.5 9.4 -7z" fill="#fbf9f3" stroke="#dcd5c4" stroke-width=".6"/>
        <ellipse cx="15" cy="125" rx="15" ry="7.6" fill="#fbf9f3" stroke="#dcd5c4" stroke-width=".8"/><ellipse cx="17" cy="127.6" rx="10" ry="3.6" fill="#ece7da" opacity=".7"/>
        <path d="M26 121 q3.6 -9 8 -11.5 l4.2 2.6 q1.6 3 -1 4.6 q-3.4 1 -4.2 5.2 q-3 2.6 -6.6 -.4z" fill="#fbf9f3" stroke="#dcd5c4" stroke-width=".8"/><path d="M27 118 q-1 -6 5 -9.5 q-2.4 5 -2.6 9z" fill="#e7e1d2"/><circle cx="35.2" cy="113.4" r=".7" fill="#262626"/>
        <path d="M10 122 q0 -10 5.6 -11.5 q5.6 1.5 5.6 11.5z" fill="#c0392b"/><path d="M12.4 112.6 q3.2 5 7.6 4.6" fill="none" stroke="#e9b83d" stroke-width="1.6"/><path d="M11 120 h9" stroke="#e9b83d" stroke-width="1"/>
        <circle cx="16" cy="106.6" r="3.5" fill="#f0cfa6"/><path d="M12.4 105.4 q3.6 -5.4 7.2 0z" fill="#e5a928"/><circle cx="16" cy="102.6" r="1" fill="#e5a928"/><circle cx="17.2" cy="107" r=".5" fill="#4a3320"/></g></g>
    <g class="fg f4" transform="translate(118 0)"><ellipse class="shd" cx="6" cy="141.6" rx="8" ry="1.9"/>
      ${leg(1.6, 134, 7.8, "#b57a22", -0.15)}${leg(6.4, 134, 7.8, "#b57a22", -0.5)}
      <g class="bob" style="animation-delay:-.2s"><path class="wt" d="M-1 129 q-9 -1 -9 -11 q3.6 6.2 8.6 6.4z" fill="#b57a22"/>
        <path d="M-.6 127 h13 l1.4 7.4 h-15.6z" fill="#ea8c22"/><path d="M2 128 l-.6 4 M6 128 v4.4 M10 128 l.6 4" stroke="#6b3f12" stroke-width=".9"/>
        <rect x=".2" y="117.4" width="11" height="11" rx="4" fill="#c98a2b"/><ellipse cx="6.8" cy="124" rx="3.8" ry="4.4" fill="#e4b46a" opacity=".85"/>
        <circle cx="6" cy="112" r="5.2" fill="#c98a2b"/><ellipse cx="7.4" cy="113" rx="3.5" ry="3.1" fill="#f3cfa3"/><circle cx="8.6" cy="112.4" r=".6" fill="#1b1b1b"/><circle cx="6.4" cy="112.4" r=".6" fill="#1b1b1b"/><path d="M6.4 114.6 q1.4 .8 2.6 0" fill="none" stroke="#a5462f" stroke-width=".6"/><circle cx="2.4" cy="110" r="1.6" fill="#c98a2b"/>
        <path d="M.8 108.6 q5.4 -3.6 10.6 0" fill="none" stroke="#f2c230" stroke-width="1.8"/><path d="M9.6 105.6 q2.6 -5 5.4 -6.2" fill="none" stroke="#e8c14a" stroke-width=".9"/>
        <g transform="rotate(-26 4 122)"><rect x="-8" y="113.4" width="40" height="2.4" rx="1.2" fill="#c0392b"/><rect x="-8" y="113.4" width="4.4" height="2.4" rx="1.2" fill="#f2c230"/><rect x="27.6" y="113.4" width="4.4" height="2.4" rx="1.2" fill="#f2c230"/></g></g></g>
  </g>`;

  const scene = () => `<svg class="hs" viewBox="0 0 600 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="hsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sk1)"/><stop offset=".78" style="stop-color:var(--sk2)"/></linearGradient>
      <radialGradient id="hsGlow"><stop offset="0" style="stop-color:var(--sun);stop-opacity:.85"/><stop offset="1" style="stop-color:var(--sun);stop-opacity:0"/></radialGradient>
      <linearGradient id="hsMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--mist);stop-opacity:0"/><stop offset=".55" style="stop-color:var(--mist);stop-opacity:.55"/><stop offset="1" style="stop-color:var(--mist);stop-opacity:0"/></linearGradient>
      <linearGradient id="hsLava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1a" stop-opacity="0"/><stop offset="1" stop-color="#ff5a00" stop-opacity=".55"/></linearGradient>
      <linearGradient id="hsFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    </defs>
    <rect class="hs-skyrect" width="600" height="150" fill="url(#hsSky)"/>
    <g class="hs-stars"><circle cx="40" cy="20" r="1"/><circle cx="96" cy="46" r=".8"/><circle cx="168" cy="14" r="1.1"/><circle cx="236" cy="38" r=".8"/><circle cx="300" cy="18" r="1"/><circle cx="352" cy="52" r=".7"/><circle cx="470" cy="16" r="1"/><circle cx="530" cy="40" r=".9"/><circle cx="574" cy="14" r=".8"/><circle cx="420" cy="30" r=".7"/></g>
    <g class="hs-sun"><circle class="gl" r="52" fill="url(#hsGlow)"/><g class="rays"><path d="M0 0 L-22 120 L-6 120Z"/><path d="M0 0 L-2 130 L14 130Z"/><path d="M0 0 L26 124 L40 120Z"/></g><circle class="disc" r="15"/><path class="crescent" d="M3 -16 A16 16 0 1 0 3 16 A12.5 12.5 0 1 1 3 -16Z"/></g>
    <g class="cl c1"><ellipse cx="0" cy="0" rx="26" ry="6.5"/><ellipse cx="-14" cy="-3" rx="13" ry="7"/><ellipse cx="9" cy="-6" rx="14" ry="8"/><ellipse cx="22" cy="-1" rx="12" ry="5.5"/></g>
    <g class="cl c2"><ellipse cx="0" cy="0" rx="20" ry="5"/><ellipse cx="-8" cy="-3.5" rx="10" ry="5.5"/><ellipse cx="9" cy="-3" rx="11" ry="6"/></g>
    <g class="cl c3"><ellipse cx="0" cy="0" rx="30" ry="6"/><ellipse cx="-10" cy="-4" rx="14" ry="7"/><ellipse cx="14" cy="-3" rx="16" ry="6.5"/></g>
    ${bird("b1", 30, 0)}${bird("b2", 38, -6)}${bird("b3", 44, -12)}
    ${tile("l1", `<path class="mf" d="M0 100 L38 76 L66 90 L118 54 L160 86 L208 68 L258 98 L308 62 L352 84 L404 48 L452 88 L504 66 L552 92 L600 100 V150 H0Z"/><g class="pg">${pagoda(404, 49, .7)}</g><g class="cap"><path d="M118 54 L108 66 L113 64 L118 69 L123 64 L128 66Z"/><path d="M208 68 L201 77 L205 76 L208 80 L212 76 L216 77Z"/><path d="M308 62 L300 73 L304 71 L308 76 L312 71 L316 73Z"/><path d="M404 48 L394 62 L399 60 L404 65 L409 60 L414 62Z"/><path d="M504 66 L497 75 L501 74 L504 78 L508 74 L511 75Z"/></g>`)}
    <rect class="hs-mistrect" x="0" y="74" width="600" height="36" fill="url(#hsMist)"/>
    ${tile("l2", `<path class="mm" d="M0 114 C36 96 70 92 110 102 S170 76 212 94 S282 110 322 96 S400 74 450 98 S540 106 600 114 V150 H0Z"/><g class="pg">${pagoda(212, 90, .5)}</g><g class="tr">${pine(70, 99, .6)}${pine(78, 100, .5)}${pine(344, 96, .6)}${pine(470, 96, .55)}${pine(480, 98, .45)}</g>`)}
    ${tile("ms", `<ellipse cx="140" cy="104" rx="120" ry="7"/><ellipse cx="430" cy="110" rx="140" ry="6.5"/>`)}
    ${tile("l3", `<path class="mn" d="M0 130 C60 114 124 120 186 128 S304 120 366 126 S508 114 600 130 V150 H0Z"/><g class="tr">${pine(30, 122, 1)}${pine(46, 124, .8)}${pine(98, 125, 1.1)}${pine(236, 124, .9)}${pine(252, 126, .75)}${pine(330, 124, 1)}${pine(420, 119, 1.1)}${pine(438, 121, .8)}${pine(540, 119, 1)}${pine(560, 122, .8)}</g>`)}
    <path class="gr" d="M0 138 C100 133 200 140 300 136 S500 132 600 138 V150 H0Z"/>
    <path class="rd" d="M0 143 C150 139 300 146 450 141 S560 140 600 143 V150 H0Z"/>
    ${tile("l4", `<g class="gd"><path d="M30 146 l2 -3 l2 3z M120 147 l2 -3 l2 3z M260 146 l2 -4 l2 4z M380 147 l2 -3 l2 3z M500 146 l2 -3 l2 3z"/><ellipse cx="80" cy="147" rx="3" ry="1.2"/><ellipse cx="210" cy="148" rx="2.4" ry="1"/><ellipse cx="330" cy="147" rx="3" ry="1.2"/><ellipse cx="450" cy="148" rx="2.4" ry="1"/><ellipse cx="560" cy="147" rx="3" ry="1.2"/></g>`)}
    ${fxLayers()}
    <g class="hs-ff"><circle cx="90" cy="118" r="1.4"/><circle cx="200" cy="126" r="1.2"/><circle cx="330" cy="116" r="1.4"/><circle cx="450" cy="124" r="1.2"/><circle cx="540" cy="114" r="1.3"/></g>
    <rect class="hs-lava" y="96" width="600" height="54" fill="url(#hsLava)"/>
    <rect width="600" height="150" fill="url(#hsFade)"/>
  </svg>`;

  // Hạt chuyển động cho các cảnh nền mua trong cửa hàng (hoa đào, tàn lửa, tuyết, cát, đèn trời)
  const dots = (cls, n, mk) => Array.from({ length: n }, (_, i) => mk(i, (i * 53 + 17) % 600, 6 + (i * 7) % 9, -((i * 0.83) % 9))).join("");
  const fxLayers = () => `
    <g class="fx fx-petal">${dots("pt", 16, (i, x, d, dl) => `<ellipse class="pt" cx="${x}" cy="0" rx="2.4" ry="1.3" style="animation-duration:${d}s;animation-delay:${dl}s"/>`)}</g>
    <g class="fx fx-ember">${dots("em", 22, (i, x, d, dl) => `<circle class="em" cx="${x}" cy="150" r="${(1 + (i % 3) * 0.35).toFixed(2)}" style="animation-duration:${d * 0.55}s;animation-delay:${dl}s"/>`)}</g>
    <g class="fx fx-snow">${dots("sn", 26, (i, x, d, dl) => `<circle class="sn" cx="${x}" cy="0" r="${(1 + (i % 3) * 0.4).toFixed(2)}" style="animation-duration:${d * 0.9}s;animation-delay:${dl}s"/>`)}</g>
    <g class="fx fx-sand">${dots("sd", 18, (i, x, d, dl) => `<path class="sd" d="M0 ${60 + (i * 9) % 80} h${6 + (i % 4) * 3}" style="animation-duration:${3 + (i % 4)}s;animation-delay:${dl}s"/>`)}</g>
    <g class="fx fx-meteor">${dots("mt", 7, (i, x, d, dl) => `<path class="mt" d="M0 0 L-34 15" style="--x:${(i * 97 + 60) % 520}px;--y:${6 + (i * 13) % 40}px;animation-duration:${6 + (i % 5) * 2.2}s;animation-delay:${dl * 1.3}s"/>`)}</g>
    <g class="fx fx-rain">${dots("rn", 46, (i, x, d, dl) => `<path class="rn" d="M${x} 0 l-3 11" style="animation-duration:${(0.55 + (i % 4) * 0.12).toFixed(2)}s;animation-delay:${(dl / 4).toFixed(2)}s"/>`)}</g>
    <g class="fx fx-leaf">${dots("lf", 18, (i, x, d, dl) => `<ellipse class="lf l${i % 3}" cx="${x}" cy="0" rx="3.2" ry="1.7" style="animation-duration:${d + 2}s;animation-delay:${dl}s"/>`)}</g>
    <g class="fx fx-fire">${[[110, 44, 0], [300, 30, 1.6], [470, 50, 3.1]].map(([x, y, dl], i) => `<g transform="translate(${x} ${y})"><circle class="fw c${i}" r="2" fill="none" stroke-dasharray="1.6 3.4" style="animation-delay:${dl}s"/></g>`).join("")}</g>
    <rect class="hs-flash" width="600" height="150" fill="#dfe9ff"/>    <g class="fx fx-lantern">${dots("ln", 8, (i, x, d, dl) => `<g class="ln" style="animation-duration:${14 + (i % 4) * 3}s;animation-delay:${dl * 1.6}s;--x:${(i * 83 + 40) % 580}px"><circle r="9" fill="url(#hsGlow)"/><rect x="-3" y="-4" width="6" height="8" rx="2.4"/></g>`)}</g>`;
  // o: { avatar, name, sub, rank, need, pct, stops, cont, practice } — các chuỗi đã được thoát HTML ở nơi gọi
  const THEMES = ["auto", "hoaqua", "thiencung", "hoadiem", "tuyetson", "samac", "dem", "anhdao", "saobang", "muadem", "muathu", "dahoi", "cucquang", "hoangcung", "ngocthach"];
  const NIGHT = ["dem", "saobang", "dahoi", "cucquang", "hoangcung"];   // các cảnh luôn là ban đêm
  const html = (o) => `<section class="hero3" style="${sunStyle()}" data-hs="${THEMES.includes(o.theme) ? o.theme : "auto"}" data-tod="${NIGHT.includes(o.theme) ? "night" : tod()}">
    <div class="h3top"><span class="h3av">${o.avatar}</span><div class="h3t"><div class="h3hi">Chào ${o.name}!</div><div class="h3sub">${o.sub}</div></div></div>
    <div class="h3jour"><div class="h3jt"><small>Cấp độ của bạn</small><b>${o.rank}</b></div><div class="jbar"><div style="width:${o.pct}%"></div></div><div class="h3jr"><small>${o.need}</small><div class="jstops">${o.stops}</div></div></div>
    <div class="h3btns">${o.cont || ""}${o.practice || ""}</div>
    </section>`;
  const sceneHtml = (theme) => `<section class="hero3 hs-demo" style="${sunStyle()}" data-hs="${THEMES.includes(theme) ? theme : "auto"}" data-tod="${NIGHT.includes(theme) ? "night" : tod()}"><div class="h3scene">${scene()}</div></section>`;
  return { html, scene, sceneHtml, tod, THEMES, NIGHT, refresh };
})();
