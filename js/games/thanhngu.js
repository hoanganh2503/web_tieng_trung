// Đoán Thành Ngữ qua gợi ý (cat "all"): xem gợi ý (hình SVG nếu có, pinyin, nghĩa), xếp chữ Hán thành thành ngữ, đọc pinyin và nghĩa.
// Dữ liệu: window.CY.chengyu (data/chengyu.js). Cần G4 (dao.js) nạp trước.
const TNArt = (() => {
  const S = 'stroke="#3a2412" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  const bg = `<rect width="200" height="120" fill="#fbf0d4"/><rect y="96" width="200" height="24" fill="#b9d9a0"/><path d="M0 96h200" stroke="#3a2412" stroke-width="2"/>`;
  const man = (x, y, c = "#d9482f", s = 1, ex = "") => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-3 0v6M3 0v6" ${S}/><path d="M-6 0-7-20H7L6 0z" fill="${c}" ${S}/><circle cx="0" cy="-27" r="7" fill="#f2cf9a" ${S}/><path d="M-7-28Q0-38 7-28Q0-31-7-28z" fill="#3a2412"/>${ex}</g>`;
  const rab = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="-7" rx="11" ry="7" fill="#fff" ${S}/><circle cx="10" cy="-12" r="5.5" fill="#fff" ${S}/><path d="M9-17q-3-11 2-12 4 3 1 12z" fill="#fff" ${S}/><circle cx="12" cy="-13" r="1.2" fill="#2a1410"/></g>`;
  const sheep = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-6-3v7M8-3v7" ${S}/><circle cx="-6" cy="-9" r="7" fill="#fff" ${S}/><circle cx="4" cy="-11" r="8" fill="#fff" ${S}/><circle cx="12" cy="-7" r="6" fill="#fff" ${S}/><ellipse cx="19" cy="-8" rx="4.5" ry="5" fill="#3a2412"/></g>`;
  const horse = (x, y, s = 1, c = "#a8672d") => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-14-10v13M-6-10v13M8-10v13M15-10v13" ${S}/><path d="M-18-16q-10-2-12 8 5-2 11-2z" fill="${c}" ${S}/><ellipse cx="0" cy="-18" rx="19" ry="9" fill="${c}" ${S}/><path d="M12-22l10-12 8 4-2 8-6 4z" fill="${c}" ${S}/><path d="M13-26q-2-8 2-10" fill="none" ${S}/><circle cx="24" cy="-30" r="1.3" fill="#2a1410"/></g>`;
  const cow = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-14-6v8M-6-6v8M8-6v8M15-6v8" ${S}/><rect x="-20" y="-28" width="40" height="22" rx="8" fill="#fff" ${S}/><path d="M-10-26q6 4 2 10-6-2-2-10zM6-14q6-2 8 4-6 2-8-4z" fill="#3a2412"/><circle cx="24" cy="-22" r="9" fill="#fff" ${S}/><path d="M20-30l-3-6M28-30l3-6" ${S}/><ellipse cx="28" cy="-19" rx="4" ry="3" fill="#f2b6a0" ${S}/><circle cx="23" cy="-24" r="1.2" fill="#2a1410"/></g>`;
  const note = (x, y) => `<g ${S} fill="#3a2412"><ellipse cx="${x}" cy="${y}" rx="3" ry="2.2"/><path d="M${x + 3} ${y}V${y - 10}l6 2" fill="none"/></g>`;
  const ART = {
    守株待兔: () => `${bg}<rect x="104" y="80" width="26" height="18" rx="3" fill="#a8672d" ${S}/><ellipse cx="117" cy="80" rx="13" ry="4.5" fill="#d9a86a" ${S}/><path d="M112 80q5-3 10 0" fill="none" stroke="#a8672d" stroke-width="1.5"/>${rab(148, 96)}<path d="M138 70l-3-6M146 66l1-7M154 70l4-5" stroke="#e0b93a" stroke-width="2.4" stroke-linecap="round"/>${man(55, 96, "#4f6483", 1.15, `<path d="M-6-14h12" ${S}/>`)}<path d="M12 40q-4 8 2 12" fill="none"/>`,
    画蛇添足: () => `${bg}<path d="M24 78C46 40 70 112 100 80S152 56 172 82" fill="none" stroke="#3a2412" stroke-width="12" stroke-linecap="round"/><path d="M24 78C46 40 70 112 100 80S152 56 172 82" fill="none" stroke="#5aa34a" stroke-width="8" stroke-linecap="round"/><circle cx="174" cy="82" r="9" fill="#5aa34a" ${S}/><circle cx="177" cy="79" r="1.8" fill="#2a1410"/><path d="M182 86l8 2M182 86l7 5" stroke="#c0392b" stroke-width="2" stroke-linecap="round"/><path d="M62 90v10M86 88v11M118 84v13M142 78v15" stroke="#3a2412" stroke-width="3.4" stroke-linecap="round"/><path d="M30 24l24 22" stroke="#a8672d" stroke-width="4" stroke-linecap="round"/><path d="M54 46l3 5-6-1z" fill="#3a2412"/>`,
    亡羊补牢: () => `${bg}<path d="M20 96V58M44 96V58M68 96V58M132 96V58M156 96V58M180 96V58M20 66h48M20 84h48M132 66h48M132 84h48" fill="none" stroke="#a8672d" stroke-width="4" stroke-linecap="round"/>${sheep(36, 96, .8)}${sheep(160, 96, .8)}${man(100, 96, "#2f6b4a", 1.05, `<path d="M6-14l14-12" ${S}/><rect x="16" y="-34" width="10" height="6" rx="1.5" transform="rotate(-30 21 -31)" fill="#8b8478" ${S}/>`)}<path d="M96 76h-4M104 76h4" stroke="#a8672d" stroke-width="3"/>`,
    掩耳盗铃: () => `<g>${bg}<path d="M96 22h82" stroke="#a8672d" stroke-width="5" stroke-linecap="round"/><path d="M138 24v14" ${S}/><path d="M124 62q0-24 14-24t14 24z" fill="#e0b93a" ${S}/><path d="M120 62h36" ${S}/><circle cx="138" cy="66" r="3" fill="#a9781f"/>${man(88, 96, "#d9482f", 1.2, `<path d="M-6-18-10-30M6-18l12-14" ${S}/><path d="M-7-27h-3M7-27h3" ${S}/>`)}</g>`,
    对牛弹琴: () => `${bg}${cow(150, 96, 1.1)}${man(52, 96, "#4f6483", 1.1)}<rect x="28" y="82" width="46" height="8" rx="3" fill="#8a5a28" ${S}/><path d="M32 84h38M32 87h38" stroke="#fff6dc" stroke-width="1"/>${note(88, 56)}${note(100, 44)}${note(112, 54)}`,
    井底之蛙: () => `${bg.replace(/<rect y="96".*$/, "")}<rect x="52" y="14" width="96" height="102" rx="6" fill="#8b8478" ${S}/><rect x="66" y="30" width="68" height="86" fill="#3b4a5a"/><rect x="66" y="92" width="68" height="24" fill="#6fb0d8"/><circle cx="100" cy="22" r="11" fill="#bfe4f2" ${S}/><path d="M52 14h96" ${S}/><ellipse cx="100" cy="92" rx="18" ry="11" fill="#5aa34a" ${S}/><circle cx="90" cy="82" r="5" fill="#fff" ${S}/><circle cx="110" cy="82" r="5" fill="#fff" ${S}/><circle cx="90" cy="82" r="2" fill="#2a1410"/><circle cx="110" cy="82" r="2" fill="#2a1410"/><path d="M92 96q8 4 16 0" fill="none" ${S}/>`,
    狐假虎威: () => `${bg}<ellipse cx="128" cy="76" rx="38" ry="22" fill="#f2a93b" ${S}/><circle cx="92" cy="58" r="17" fill="#f2a93b" ${S}/><path d="M80 44l2-9 8 6M104 44l-2-9-8 6" fill="#f2a93b" ${S}/><path d="M116 60l-4 14M130 56l-3 18M144 60l-2 16" stroke="#3a2412" stroke-width="3.4" stroke-linecap="round"/><path d="M86 56h4M98 56h4" stroke="#3a2412" stroke-width="3" stroke-linecap="round"/><path d="M89 66q3 4 6 0" fill="none" ${S}/><path d="M112 94v6M146 94v6" ${S}/><path d="M26 82q-14-6-6-20 4 8 14 10z" fill="#e2682f" ${S}/><ellipse cx="50" cy="84" rx="22" ry="11" fill="#e2682f" ${S}/><circle cx="72" cy="76" r="9" fill="#e2682f" ${S}/><path d="M66 70l-1-9 7 4M78 70l3-9-6 4" fill="#e2682f" ${S}/><path d="M80 78l9 2" ${S}/><circle cx="73" cy="75" r="1.4" fill="#2a1410"/><path d="M34 92v6M56 92v6" ${S}/>`,
    刻舟求剑: () => `${bg.replace(/<rect y="96".*$/, "")}<rect y="76" width="200" height="44" fill="#6fb0d8"/><path d="M0 76h200" ${S}/><path d="M20 70q80 26 160 0l-12 14q-68 18-136 0z" fill="#a8672d" ${S}/><path d="M70 70v-2M100 76l-4-8M96 68l8 8" stroke="#c0392b" stroke-width="2.6" stroke-linecap="round"/>${man(140, 70, "#4f6483", .95, `<path d="M-6-14l-12 10" ${S}/>`)}<path d="M100 100v14M94 102h12" stroke="#e0b93a" stroke-width="3" stroke-linecap="round"/><path d="M96 98h8" stroke="#8a8a8a" stroke-width="3"/><path d="M28 98q8-4 16 0M150 108q8-4 16 0" fill="none" stroke="#fff" stroke-width="2"/>`,
    杯弓蛇影: () => `${bg}<path d="M150 18q22 30 0 60" fill="none" stroke="#a8672d" stroke-width="4" stroke-linecap="round"/><path d="M150 18v60" stroke="#3a2412" stroke-width="1.5"/><path d="M62 40h76l-10 52q-28 10-56 0z" fill="#fff6dc" ${S}/><path d="M70 62q12-16 24 0t24 0 18-4" fill="none" stroke="#5aa34a" stroke-width="6" stroke-linecap="round"/><circle cx="130" cy="58" r="4" fill="#5aa34a" ${S}/><path d="M92 96h24" stroke="#3a2412" stroke-width="3"/>${man(28, 96, "#d9482f", 1)}<path d="M36 56q4-6 8-2" fill="none" ${S}/>`,
    拔苗助长: () => `${bg}<g fill="none" stroke="#4f8a4a" stroke-width="3" stroke-linecap="round"><path d="M28 96v-12M24 88l-5-5M32 90l5-5M56 96v-14M52 87l-5-5M60 89l5-5M84 96v-12M80 88l-5-5M88 90l5-5"/></g><path d="M118 96v-46" stroke="#4f8a4a" stroke-width="3.4" stroke-linecap="round"/><path d="M118 62l-9-6M118 54l9-6M118 72l-8-5" stroke="#8aa63a" stroke-width="3" stroke-linecap="round"/><path d="M114 96l-4 8M122 96l4 8" stroke="#a8672d" stroke-width="2" stroke-linecap="round"/>${man(160, 96, "#2f6b4a", 1.15, `<path d="M-6-16l-30-24" ${S}/>`)}<path d="M126 56l6-8" stroke="#3a2412" stroke-width="2"/>`,
    鹤立鸡群: () => `${bg}<path d="M96 100v-30M108 100v-26" stroke="#3a2412" stroke-width="3" stroke-linecap="round"/><ellipse cx="102" cy="62" rx="20" ry="12" fill="#fff" ${S}/><path d="M118 56q10-20 4-36" fill="none" stroke="#3a2412" stroke-width="9" stroke-linecap="round"/><path d="M118 56q10-20 4-36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="122" cy="18" r="6" fill="#fff" ${S}/><path d="M118 16a5 5 0 0 1 8-1z" fill="#c0392b"/><path d="M127 20l12 3" ${S}/><path d="M86 62q-12 4-20 0 8 12 20 8z" fill="#3a2412"/>${[24, 52, 150, 176].map((x) => `<g transform="translate(${x},96)"><ellipse cx="0" cy="-7" rx="8" ry="6.5" fill="#f2c230" ${S}/><circle cx="7" cy="-12" r="4.5" fill="#f2c230" ${S}/><path d="M6-17q1-3 3 0" fill="none" stroke="#c0392b" stroke-width="2"/><path d="M11-12l4 1" ${S}/></g>`).join("")}`,
    画龙点睛: () => `${bg.replace(/<rect y="96".*$/, "")}<path d="M16 96C46 28 80 110 112 64S164 38 172 62" fill="none" stroke="#3a2412" stroke-width="18" stroke-linecap="round"/><path d="M16 96C46 28 80 110 112 64S164 38 172 62" fill="none" stroke="#3fa58a" stroke-width="13" stroke-linecap="round"/><path d="M52 58q8 12 16 4M120 54q4 12 14 6" fill="none" stroke="#bfe9d8" stroke-width="3" stroke-linecap="round"/><ellipse cx="178" cy="60" rx="15" ry="11" fill="#3fa58a" ${S}/><path d="M172 50l-5-14 10 8M184 50l5-14-10 8" fill="#e0b93a" ${S}/><circle cx="175" cy="58" r="5.5" fill="#fff" ${S}/><circle cx="175" cy="58" r="2.6" fill="#2a1410"/><path d="M190 64q8 2 8 8M190 68q6 6 4 12" fill="none" ${S}/><path d="M150 22l14 28" stroke="#a8672d" stroke-width="4" stroke-linecap="round"/><path d="M164 50l4 6-6-1z" fill="#2a1410"/><path d="M14 20q12-12 26 0t26 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    愚公移山: () => `${bg}<path d="M70 98L136 18l66 80z" fill="#8b8478" ${S}/><path d="M122 36l14-18 14 22-14-6z" fill="#fff" ${S}/><path d="M104 74l16-8 8 12" fill="none" stroke="#6f695e" stroke-width="2.4"/>${man(48, 96, "#4f6483", 1.2, `<path d="M-7-12l-12 6" ${S}/><path d="M9-26q6 2 4 12" fill="none" ${S}/>`)}<path d="M22 72l-4-14h22l-4 14z" fill="#a8672d" ${S}/><circle cx="24" cy="56" r="3.4" fill="#8b8478" ${S}/><circle cx="33" cy="56" r="3.4" fill="#8b8478" ${S}/><circle cx="82" cy="92" r="4" fill="#8b8478" ${S}/><circle cx="92" cy="94" r="3" fill="#8b8478" ${S}/>`,
    一箭双雕: () => {
      const eagle = (x, y) => `<g transform="translate(${x},${y})"><path d="M-22 4Q-12-16 0-2 12-16 22 4 10 2 0 10-10 2-22 4z" fill="#6f4a2a" ${S}/><circle cx="0" cy="-2" r="5" fill="#6f4a2a" ${S}/><path d="M3-3l7 2-7 2z" fill="#e0b93a" ${S}/></g>`;
      return `${bg.replace(/<rect y="96".*$/, "")}<rect y="0" width="200" height="120" fill="#bfe4f2"/><rect y="96" width="200" height="24" fill="#b9d9a0"/><path d="M0 96h200" ${S}/>${eagle(98, 48)}${eagle(146, 30)}<path d="M22 108L184 18" stroke="#8a5a28" stroke-width="3" stroke-linecap="round"/><path d="M184 18l-10 0 4 9z" fill="#4a4552" ${S}/><path d="M22 108l-6-2 2-6M28 104l-6-2 2-6" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><path d="M14 80q-8 22 14 28" fill="none" stroke="#a8672d" stroke-width="3.4" stroke-linecap="round"/>`;
    },
    塞翁失马: () => `${bg}<path d="M20 96V66M34 96V66M20 74h14M20 86h14" fill="none" stroke="#a8672d" stroke-width="4" stroke-linecap="round"/>${horse(160, 98, 1.05)}<path d="M120 84h-8M122 78h-10M120 72h-8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>${man(70, 96, "#8a6a2e", 1.25, `<path d="M-2-30q-5-10-9-9M0-33l-6 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M7-14l8-16" stroke="#a8672d" stroke-width="3" stroke-linecap="round"/><path d="M-3-22q3 10 0 12" fill="none" stroke="#fff" stroke-width="3"/>`)}`,
    水滴石穿: () => `${bg}<path d="M52 98q-6-32 34-38 40-4 62 12 6 14-4 26z" fill="#8b8478" ${S}/><ellipse cx="100" cy="72" rx="9" ry="12" fill="#2a3a46" ${S}/><path d="M98 72v6" stroke="#3a2412" stroke-width="1"/><path d="M100 14q-9 14-9 22a9 9 0 0 0 18 0q0-8-9-22z" fill="#6fb0d8" ${S}/><path d="M104 28q5 8 3 14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M120 44q-5 8-5 12a5 5 0 0 0 10 0q0-4-5-12z" fill="#6fb0d8" ${S}/><ellipse cx="100" cy="86" rx="22" ry="4" fill="none" stroke="#6fb0d8" stroke-width="2.4"/>`,
    画饼充饥: () => `${bg}<rect x="108" y="22" width="76" height="70" rx="4" fill="#fff6dc" ${S}/><rect x="104" y="20" width="84" height="6" rx="3" fill="#a8672d" ${S}/><circle cx="146" cy="58" r="22" fill="#e0b93a" ${S}/><path d="M132 50q14 8 28 0M134 62q12 8 24 0" fill="none" stroke="#a9781f" stroke-width="2.4" stroke-linecap="round"/><path d="M132 14q3-6 0-10M146 14q3-6 0-10M160 14q3-6 0-10" fill="none" stroke="#b8b0a0" stroke-width="2.4" stroke-linecap="round"/>${man(60, 96, "#d9482f", 1.3, `<circle cx="0" cy="-8" r="9" fill="#f2cf9a" ${S}/><path d="M-4-8q4 4 8 0" fill="none" ${S}/><path d="M6-16l26-12" ${S}/>`)}<path d="M92 66l-10-6M92 70l-12 0" stroke="#3a2412" stroke-width="2.2" stroke-linecap="round"/>`,
  };
  // Hình chung cho thành ngữ chưa có tranh riêng: cuộn tranh sơn thủy, 4 ô con dấu chờ điền chữ
  const generic = (zh) => {
    let h = 7; for (const c of zh) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const P = [["#bfe4f2", "#6f8fa3", "#4f6a7c", "#e07b3a"], ["#f7d9b0", "#a8672d", "#7a4a1a", "#c0392b"], ["#cfe5c2", "#4f8a4a", "#2f6b4a", "#e0b93a"], ["#e3d3ee", "#7a6a98", "#4f4470", "#d9482f"]][h % 4];
    const sx = 30 + (h >> 3) % 60;
    return `<rect width="200" height="120" fill="${P[0]}"/><circle cx="${sx + 70}" cy="34" r="14" fill="${P[3]}" opacity=".9"/><path d="M0 96L40 52l30 30 30-40 38 46 24-26 38 38v20H0z" fill="${P[1]}" ${S}/><path d="M0 108l50-20 50 14 50-16 50 18v16H0z" fill="${P[2]}" ${S}/>
      <path d="M${sx} 24q10-8 20 0t20 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g fill="#fff6dc" ${S}>${[0, 1, 2, 3].map((i) => `<rect x="${44 + i * 28}" y="64" width="22" height="22" rx="3"/>`).join("")}</g><g fill="#3a2412" font-size="16" font-weight="700" text-anchor="middle">${[0, 1, 2, 3].map((i) => `<text x="${55 + i * 28}" y="81">?</text>`).join("")}</g>`;
  };
  return { ART, generic };
})();

G4.css("g4tn", `.tn-pic{max-width:600px;margin:4px auto 0}.tn-pic svg{display:block;width:100%;height:auto;border-radius:14px;border:2px solid #3a2412}
.tn-slots{display:flex;gap:10px;justify-content:center;margin:14px 0 10px}
.tn-slot{width:clamp(62px,12vw,96px);height:clamp(62px,12vw,96px);border:2px dashed var(--line);border-radius:14px;font-size:clamp(32px,6vw,52px);line-height:1;display:grid;place-items:center;background:transparent;color:var(--fg);padding:0}
.tn-slot.on{border-style:solid;border-color:var(--gold);background:var(--card)}.tn-slot.lock{background:var(--gold);color:#2a1410;border-style:solid}
.tn-slot.bad{animation:tnbad .4s ease-out;border-color:var(--bad)}.tn-slot.good{border-color:var(--ok);background:var(--card);color:var(--ok)}
@keyframes tnbad{0%,100%{transform:translateX(0)}30%{transform:translateX(-5px)}70%{transform:translateX(5px)}}
.tn-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;max-width:600px;margin:0 auto}
.tn-tile{padding:12px 0;font-size:clamp(30px,5.4vw,46px);line-height:1.1;border:2px solid var(--line);border-radius:12px;background:var(--card);color:var(--fg)}
.tn-tile:disabled{opacity:.28}
.tn-res{max-width:600px;font-size:clamp(1rem,.9rem + .4vw,1.25rem);margin:10px auto 0;padding:10px 12px;border-radius:12px;background:var(--card);border:1px solid var(--line);text-align:center}
.tn-res b{font-size:1.7em;color:var(--red)}.tn-res .py{color:var(--muted)}.tn-res.fail b{color:var(--bad)}
.tn-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:200px;padding:18px;border-radius:14px;border:3px solid #3a2412;background:linear-gradient(180deg,#fff6dc,#f2dfae);color:#3a2412;text-align:center}.tn-card small{opacity:.75;font-weight:800;letter-spacing:.04em}.tn-row{display:flex;flex-direction:column;align-items:center;gap:0}.tn-row em{font-style:normal;font-size:.8rem;font-weight:800;color:#a8672d;text-transform:uppercase}.tn-card b{font-size:clamp(1.5rem,1.1rem + 1.6vw,2.4rem)}.tn-card span{font-size:clamp(1.05rem,.95rem + .6vw,1.4rem);font-weight:700}
.tn-act{display:flex;gap:10px;justify-content:center;margin-top:10px}
@media (prefers-reduced-motion:reduce){.tn-slot.bad{animation:none}}`);

Games.doanthanh = {
  diff: true,
  diffNote: ["5 thành ngữ.", "6 thành ngữ.", "8 thành ngữ."],
  id: "doanthanh", name: "Đoán Thành Ngữ Qua Gợi Ý", icon: "", cat: "all",
  desc: "Đọc gợi ý (hình minh họa nếu có, pinyin và nghĩa tiếng Việt) rồi xếp các chữ Hán lộn xộn thành thành ngữ.",
  how: "Mỗi vòng có một thành ngữ với phần gợi ý ghi rõ ở phía trên: thành ngữ có tranh thì hiện hình minh họa kèm nghĩa gợi ý; thành ngữ chưa có tranh thì hiện thẻ gợi ý gồm pinyin và nghĩa tiếng Việt. Chạm các ô chữ Hán bên dưới để xếp đủ bốn chữ theo đúng thứ tự (chạm lại chữ đã xếp để gỡ ra). Xếp đúng sẽ hiện pinyin và nghĩa tiếng Việt. Xếp sai hai lần thì lộ đáp án và mất điểm vòng đó. Nghĩa của thành ngữ luôn hiện sẵn. Nút Gợi ý: lần đầu hiện pinyin, các lần sau mở dần từng chữ đúng; dùng gợi ý thì điểm vòng giảm. Chỉ chọn thành ngữ gồm chữ Hán bạn đã học (chữ của Unit này và các bài trước).",
  available: (u) => !!(window.CY && CY.chengyu && CY.chengyu.length > 20),
  start(root, words, done, u, ctx) {
    const esc = G4.esc;
    const R = Core.dpick([5, 6, 8]), MAXW = 2;
    const lv = Math.min(6, Math.max(1, (u && u.level) || 2));
    const known = new Set(), unitCh = new Set();
    words.forEach((w) => [...(w.z || "")].forEach((c) => unitCh.add(c)));
    for (let i = 1; i <= lv; i++) { try { (Core.level(i) || []).forEach((w) => [...(w.z || "")].forEach((c) => known.add(c))); } catch (e) {} }
    const all = CY.chengyu.filter((x) => x.zh && [...x.zh].length === 4 && x.py && x.vi);
    // Chỉ chọn thành ngữ gồm toàn (hoặc gần toàn) chữ Hán đã học: chữ của Unit này và của các bài ở cấp từ đầu đến giờ
    const have = (c) => known.has(c) || unitCh.has(c);
    const cand = all.map((x) => {
      const cs = [...x.zh], ko = cs.filter(have).length, uo = cs.filter((c) => unitCh.has(c)).length, art = !!TNArt.ART[x.zh];
      return { x, art, ko, uo, s: ko * 10 + uo * 2 + (art ? 12 : 0) + Math.random() * 4 };
    }).filter((c) => c.ko >= 2).sort((a, b) => b.s - a.s);
    const good = cand.filter((c) => c.ko >= 3), band = (good.length >= R ? good : cand).slice(0, Math.max(R * 3, 12));
    const rounds = Core.shuffle(band).slice(0, R);    if (rounds.length < 2) return done({ correct: 0, total: 0, stars: 0, win: false });
    const allCh = [...new Set(all.flatMap((x) => [...x.zh]))], easyCh = [...new Set([...known, ...unitCh])].filter((c) => /^[一-鿿]$/.test(c));
    const firstClause = (s) => String(s || "").split(":")[0].trim();
    root.innerHTML = `<div class="dv"><div class="dv-hud"><span id="rn"></span><span id="hn"></span><span id="sc"></span></div>
      <div class="tn-pic" id="pic"></div><div class="dv-cap" id="clue"></div>
      <div class="tn-slots" id="slots"></div><div class="tn-tiles" id="tiles"></div>
      <div class="tn-act"><button type="button" id="hint">Thêm gợi ý</button><button type="button" id="clr">Xóa hết</button></div>
      <div id="res"></div><div class="msg" id="mg">&nbsp;</div></div>`;
    const $ = (s) => root.querySelector(s);
    let ri = -1, cur = null, slots = [], tiles = [], wrong = 0, hints = 0, litShown = true, pyShown = false, locked = false, credit = 0, solved = 0, finished = false;
    const draw = () => {
      $("#slots").innerHTML = slots.map((s, i) => `<button type="button" class="tn-slot${s.ch ? " on" : ""}${s.lock ? " lock" : ""}" data-s="${i}" ${s.lock || locked ? "disabled" : ""} aria-label="Ô ${i + 1}">${s.ch ? esc(s.ch) : ""}</button>`).join("");
      $("#tiles").innerHTML = tiles.map((t, i) => `<button type="button" class="tn-tile" data-t="${i}" ${t.used || locked ? "disabled" : ""}>${esc(t.ch)}</button>`).join("");
      $("#rn").textContent = `Vòng ${Math.min(ri + 1, R)}/${rounds.length}`; $("#hn").textContent = `Gợi ý: ${hints}`; $("#sc").textContent = `Xếp đúng ${solved}`;
    };
    function next() {
      ri++;
      if (ri >= rounds.length) return finish();
      cur = rounds[ri]; wrong = 0; hints = 0; litShown = true; pyShown = !cur.art; locked = false;
      const zs = [...cur.x.zh];
      slots = zs.map(() => ({ ch: "", ti: -1, lock: false }));
      const extra = Core.shuffle((easyCh.length >= 12 ? easyCh : allCh).filter((c) => !zs.includes(c))).slice(0, 4);
      tiles = Core.shuffle([...zs, ...extra]).map((ch) => ({ ch, used: false }));
      $("#pic").innerHTML = cur.art ? `<svg viewBox="0 0 200 120" role="img" aria-label="Hình minh họa gợi ý thành ngữ">${TNArt.ART[cur.x.zh]()}</svg>` : `<div class="tn-card"><small>GỢI Ý (thành ngữ này chưa có tranh)</small><div class="tn-row"><em>Pinyin</em><b>${esc(cur.x.py)}</b></div><div class="tn-row"><em>Nghĩa</em><span>${esc(firstClause(cur.x.vi))}</span></div></div>`;
      $("#res").innerHTML = ""; $("#mg").innerHTML = "&nbsp;"; $("#hint").disabled = false; $("#clr").disabled = false;
      setClue(); draw();
    }
    function setClue() {
      const lit = cur.x.lit || firstClause(cur.x.vi);
      $("#clue").innerHTML = (cur.art ? `Gợi ý nghĩa: ${esc(lit)}` : "Dựa vào gợi ý ở trên, xếp 4 chữ Hán thành thành ngữ") + (pyShown && cur.art ? `<div class="py">Pinyin: ${esc(cur.x.py)}</div>` : "");
    }
    const place = (ti) => {
      const k = slots.findIndex((s) => !s.ch && !s.lock); if (k < 0) return;
      slots[k].ch = tiles[ti].ch; slots[k].ti = ti; tiles[ti].used = true; G4.play("tick"); draw();
      if (slots.every((s) => s.ch)) check();
    };
    const unplace = (k) => { const s = slots[k]; if (!s || s.lock || !s.ch) return; tiles[s.ti].used = false; s.ch = ""; s.ti = -1; draw(); };
    function check() {
      const got = slots.map((s) => s.ch).join("");
      if (got === cur.x.zh) return win();
      wrong++; Core.sfx(false);
      root.querySelectorAll(".tn-slot:not(.lock)").forEach((e) => e.classList.add("bad"));
      if (wrong >= MAXW) { locked = true; setTimeout(() => lose(), 500); draw(); return; }
      $("#mg").textContent = "Chưa đúng, thử sắp lại nhé.";
      setTimeout(() => { slots.forEach((s) => { if (!s.lock && s.ch) { tiles[s.ti].used = false; s.ch = ""; s.ti = -1; } }); if (!locked) draw(); }, 450);
    }
    function reveal(good) {
      locked = true; $("#hint").disabled = true; $("#clr").disabled = true;
      const zs = [...cur.x.zh]; slots.forEach((s, i) => { s.ch = zs[i]; s.lock = false; });
      draw(); root.querySelectorAll(".tn-slot").forEach((e) => e.classList.add(good ? "good" : "bad"));
      root.querySelectorAll(".tn-tile").forEach((e) => (e.disabled = true));
      const x = cur.x;
      $("#res").innerHTML = `<div class="tn-res${good ? "" : " fail"}"><b>${esc(x.zh)}</b><div class="py">${esc(x.py)}</div><div>${esc(x.vi)}</div>${x.lit && x.lit !== x.vi ? `<div class="py">Nghĩa đen: ${esc(x.lit)}</div>` : ""}</div>`;
      Core.speak(x.zh); Core.proceed(root, next, ri + 1 >= rounds.length ? "Xem kết quả ›" : "Vòng tiếp ›");
    }
    function win() { credit += Math.max(0.25, 1 - 0.3 * hints - 0.35 * wrong); solved++; Core.sfx(true); G4.play("match"); $("#mg").textContent = "Đúng rồi!"; reveal(true); }
    function lose() { $("#mg").textContent = "Hết lượt thử, đáp án như bên dưới."; reveal(false); }
    function hint() {
      if (locked) return;
      if (!pyShown) { pyShown = true; hints++; setClue(); draw(); return; }
      const zs = [...cur.x.zh], k = slots.findIndex((s, i) => !s.lock && s.ch !== zs[i]);
      if (k < 0) return;
      if (slots[k].ch) unplace(k);
      let ti = tiles.findIndex((t, i) => !t.used && t.ch === zs[k]);
      if (ti < 0) { const j = slots.findIndex((s, i) => i !== k && !s.lock && s.ch === zs[k]); if (j >= 0) { unplace(j); ti = tiles.findIndex((t) => !t.used && t.ch === zs[k]); } }
      if (ti < 0) return;
      slots[k].ch = zs[k]; slots[k].ti = ti; slots[k].lock = true; tiles[ti].used = true; hints++; G4.play("pop");
      draw();
      if (slots.every((s) => s.ch)) check();
    }
    function finish() {
      if (finished) return; finished = true;
      const ratio = credit / rounds.length, stars = ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : solved > 0 && ratio > 0.2 ? 1 : 0;
      done({ correct: solved, total: rounds.length, stars, win: stars > 0 });
    }
    root.addEventListener("click", (e) => {
      if (locked) return;
      const t = e.target.closest(".tn-tile"), s = e.target.closest(".tn-slot");
      if (t && !t.disabled) place(+t.dataset.t); else if (s && !s.disabled) unplace(+s.dataset.s);
    });
    $("#hint").onclick = hint;
    $("#clr").onclick = () => { if (locked) return; slots.forEach((s) => { if (!s.lock && s.ch) { tiles[s.ti].used = false; s.ch = ""; s.ti = -1; } }); draw(); };
    root._cleanup = () => { finished = true; Core.stopSpeak(); };
    next();
  },
};
