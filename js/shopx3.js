// Linh vật và nhân vật mới: mười hai con giáp, thêm nhiều nhân vật nam và nữ. Khuôn mặt vẽ SVG phẳng trên lưới 80x80, dùng chung bộ nét mặt (đúng, thắng, sai, biểu cảm) của Fx.
(function () {
  if (typeof Fx === "undefined" || !Fx.CHARS || !Fx.ST) return;
  const ST = Fx.ST, C = Fx.CHARS, SK = (typeof Avatar !== "undefined" && Avatar.SKIN) || {};
  const ears = (skin) => `<circle cx="12" cy="46" r="6" ${ST(skin)}/><circle cx="68" cy="46" r="6" ${ST(skin)}/>`;
  const hp = (d, f, s) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="2" stroke-linejoin="round"/>`;
  const circ = (arr, r, f, s) => arr.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`).join("");
  const FR = "M12 42 Q12 12 40 12 Q68 12 68 42 Q58 24 40 29 Q22 24 12 42Z";
  // Kiểu tóc: trả về { back, front }
  const HAIR = {
    short: (h, s, k) => ({ back: ears(k), front: hp("M12 42 Q12 10 40 10 Q68 10 68 42 Q62 26 46 24 Q50 32 36 30 Q22 28 12 42Z", h, s) }),
    spiky: (h, s, k) => ({ back: ears(k), front: hp("M12 40 Q10 14 22 12 L26 3 L32 12 L40 2 L48 12 L54 3 L58 12 Q70 14 68 40 Q58 26 40 30 Q22 26 12 40Z", h, s) }),
    curly: (h, s, k) => ({ back: ears(k) + circ([[16, 22], [28, 12], [40, 9], [52, 12], [64, 22], [9, 36], [71, 36]], 9, h, s), front: circ([[24, 20], [36, 16], [48, 16], [58, 22]], 7, h, s) }),
    long: (h, s) => ({ back: hp("M6 40 Q6 6 40 6 Q74 6 74 40 L76 78 Q64 72 60 62 L20 62 Q16 72 4 78Z", h, s), front: hp(FR, h, s) }),
    bob: (h, s) => ({ back: hp("M8 40 Q8 8 40 8 Q72 8 72 40 L72 64 Q60 58 58 48 L22 48 Q20 58 8 64Z", h, s), front: hp("M12 42 Q12 12 40 12 Q68 12 68 42 L68 28 Q40 20 12 28Z", h, s) }),
    buns: (h, s, k) => ({ back: ears(k) + circ([[14, 22], [66, 22]], 10, h, s), front: hp(FR, h, s) }),
    twin: (h, s, k) => ({ back: ears(k) + hp("M8 38 Q-4 52 6 78 Q14 62 14 44Z M72 38 Q84 52 74 78 Q66 62 66 44Z", h, s), front: hp(FR, h, s) }),
    pony: (h, s, k) => ({ back: ears(k) + hp("M56 14 Q86 22 78 76 Q70 52 60 38Z", h, s), front: hp(FR, h, s) }),
    bun: (h, s, k) => ({ back: ears(k) + circ([[40, 9]], 7, h, s), front: hp("M12 42 Q12 10 40 12 Q68 10 68 42 Q58 24 40 29 Q22 24 12 42Z", h, s) }),
  };
  // Phụ kiện đặt trên tóc
  const ACC = {
    headband: (c) => `<path d="M13 30 Q40 18 67 30" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="60" cy="26" r="3.2" fill="${c}"/>`,
    ribbon: (c) => `<path d="M56 16 L66 10 L66 24Z M56 16 L46 10 L46 24Z" fill="${c}" stroke="#7a1f16" stroke-width="1.4" stroke-linejoin="round"/><circle cx="56" cy="16" r="3" fill="${c}" stroke="#7a1f16" stroke-width="1.2"/>`,
    flowers: () => [[22, 22], [32, 16], [44, 14], [55, 17], [62, 24]].map(([x, y], i) => `<g><circle cx="${x}" cy="${y}" r="4.2" fill="${["#ffb3c8", "#fff", "#ffd84d", "#ffb3c8", "#fff"][i]}" stroke="#d6607f" stroke-width="1"/><circle cx="${x}" cy="${y}" r="1.6" fill="#ffd84d"/></g>`).join(""),
    pilot: () => `<path d="M10 34 Q10 6 40 6 Q70 6 70 34 Q56 22 40 24 Q24 22 10 34Z" fill="#7a4a2a" stroke="#3a1e0c" stroke-width="2" stroke-linejoin="round"/><rect x="22" y="20" width="15" height="9" rx="4.5" fill="#9fe0ff" stroke="#222" stroke-width="1.6"/><rect x="43" y="20" width="15" height="9" rx="4.5" fill="#9fe0ff" stroke="#222" stroke-width="1.6"/><path d="M37 24 H43" stroke="#222" stroke-width="1.6"/>`,
    chef: () => `<rect x="22" y="8" width="36" height="9" rx="2" fill="#fff" stroke="#9aa6bc" stroke-width="1.6"/><circle cx="26" cy="6" r="7" fill="#fff" stroke="#9aa6bc" stroke-width="1.6"/><circle cx="40" cy="3" r="8" fill="#fff" stroke="#9aa6bc" stroke-width="1.6"/><circle cx="54" cy="6" r="7" fill="#fff" stroke="#9aa6bc" stroke-width="1.6"/>`,
    beret: (c) => `<ellipse cx="42" cy="12" rx="26" ry="9" fill="${c}" stroke="#4a1010" stroke-width="2"/><circle cx="44" cy="3" r="2.6" fill="${c}" stroke="#4a1010" stroke-width="1.4"/>`,
    nurse: () => `<path d="M20 20 L24 4 H56 L60 20Z" fill="#fff" stroke="#9aa6bc" stroke-width="1.6" stroke-linejoin="round"/><path d="M40 7 V17 M35 12 H45" stroke="#e8304a" stroke-width="3" stroke-linecap="round"/>`,
    scarf: (c) => `<path d="M14 62 Q40 76 66 62 L64 70 Q40 84 16 70Z" fill="${c}" stroke="#4a1010" stroke-width="1.6" stroke-linejoin="round"/>`,
  };
  const human = (skin, hair, hs, style, acc) => { const b = HAIR[style](hair, hs, skin); return { fur: skin, nomask: 1, back: b.back, front: b.front + (acc || ""), hc: [hair, hs] }; };
  const reg = (id, def, skinCol) => { C[id] = def; SK[id] = skinCol || def.fur; };
  // ---------- Nhân vật nam mới ----------
  const M = "#f6d3a8", M2 = "#e8c08a", M3 = "#c8946a";
  reg("hs-nam", human(M, "#2a1a14", "#1a0e0a", "short", ""));
  reg("tocdo-nam", human(M, "#d9362b", "#7a1410", "spiky", ACC.headband("#fff")));
  reg("tocvang-nam", human(M, "#f2c230", "#a8801a", "spiky", ""));
  reg("tocxanh-nam", human(M, "#3a8ae0", "#1d4f9a", "short", ""));
  reg("phicong", human(M2, "#3a2a22", "#1a0e0a", "short", ACC.pilot()));
  reg("daubep-nam", human(M, "#3a2a22", "#1a0e0a", "short", ACC.chef()));
  reg("hoasi", human(M2, "#2a1a14", "#1a0e0a", "short", ACC.beret("#e8304a")));
  reg("tocxoan-nam", human(M3, "#2a1a14", "#1a0e0a", "curly", ""));
  reg("toctim-nam", human(M, "#8a5ae0", "#4a2a9a", "spiky", ACC.scarf("#e8304a")));
  // ---------- Nhân vật nữ mới ----------
  const F = "#fbdcc0", F2 = "#f2c7a0", F3 = "#d8a07a";
  reg("hs-nu", human(F, "#2a1a14", "#1a0e0a", "bob", ACC.ribbon("#e8304a")));
  reg("tochong-nu", human(F, "#ff8ab0", "#c8406a", "buns", ""));
  reg("tocdo-nu", human(F, "#d9362b", "#7a1410", "pony", ACC.ribbon("#ffd84d")));
  reg("tocvang-nu", human(F, "#f2c230", "#a8801a", "long", ""));
  reg("tocxanh-nu", human(F, "#3aa8e0", "#1d6a9a", "twin", ACC.ribbon("#fff")));
  reg("yta", human(F, "#7a4a2a", "#3a1e0c", "bun", ACC.nurse()));
  reg("tienhoa", human(F2, "#3fbf7a", "#1d7a4a", "long", ACC.flowers()));
  reg("tocxoan-nu", human(F3, "#7a4a2a", "#3a1e0c", "curly", ACC.ribbon("#ff8ab0")));
  reg("tocbac-nu", human(F, "#dfe3ee", "#8a93a6", "long", ACC.headband("#8b5cf6")));
  // ---------- Mười hai con giáp (các con có sẵn: Thân = Tôn Ngộ Không, Hợi = Trư Bát Giới, Mão = mèo, Thìn = rồng, Ngọ = ngựa) ----------
  const dark = "#2a1810";
  reg("chuot", { fur: "#b8bcc8", mask: "#f2e8e8",
    back: `<circle cx="16" cy="18" r="13" ${ST("#b8bcc8")}/><circle cx="64" cy="18" r="13" ${ST("#b8bcc8")}/><circle cx="16" cy="18" r="7" fill="#f5b9c4"/><circle cx="64" cy="18" r="7" fill="#f5b9c4"/>`,
    front: `<ellipse cx="40" cy="51" rx="3.4" ry="2.4" fill="#f08aa0" stroke="${dark}" stroke-width="1"/><path d="M18 52 l-14 -3 M18 56 l-14 3 M62 52 l14 -3 M62 56 l14 3" stroke="#4a2c12" stroke-width="1.5" stroke-linecap="round"/>` });
  reg("trau", { fur: "#8a6a4a", mask: "#e8d4b8",
    back: `<path d="M16 28 Q-2 22 4 4 Q18 8 26 22Z" ${ST("#f4e8c8")}/><path d="M64 28 Q82 22 76 4 Q62 8 54 22Z" ${ST("#f4e8c8")}/><ellipse cx="6" cy="42" rx="9" ry="6" transform="rotate(-20 6 42)" ${ST("#8a6a4a")}/><ellipse cx="74" cy="42" rx="9" ry="6" transform="rotate(20 74 42)" ${ST("#8a6a4a")}/>`,
    front: `<path d="M30 15 Q40 7 50 15 Q40 14 30 15Z" fill="#5a3f26" stroke="#3a2412" stroke-width="1.4"/><ellipse cx="34" cy="53" rx="2.2" ry="3.2" fill="${dark}"/><ellipse cx="46" cy="53" rx="2.2" ry="3.2" fill="${dark}"/>` });
  reg("ho", { fur: "#f0a030", mask: "#fff0d0",
    back: `<circle cx="14" cy="18" r="10" ${ST("#f0a030")}/><circle cx="66" cy="18" r="10" ${ST("#f0a030")}/><circle cx="14" cy="19" r="5" fill="#fff0d0"/><circle cx="66" cy="19" r="5" fill="#fff0d0"/>`,
    front: `<path d="M34 14 H46 M35 19 H45 M40 12 V24" stroke="${dark}" stroke-width="3" stroke-linecap="round"/><path d="M12 44 l9 3 M12 52 l9 -2 M68 44 l-9 3 M68 52 l-9 -2" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/><path d="M36 50 h8 l-4 4z" fill="#e57a8a"/>` });
  reg("ran", { fur: "#6ac060", mask: "#e0f4b8",
    back: `<path d="M6 44 Q2 12 40 8 Q78 12 74 44 Q72 62 60 68 L20 68 Q8 62 6 44Z" ${ST("#4aa04a")}/>`,
    front: `<path d="M40 12 l5 8 -5 8 -5 -8z" fill="#2a7a3a" stroke="#1d5a28" stroke-width="1.2"/><path d="M34 66 V80 M34 80 l-4 4 M34 80 l4 4" transform="translate(6 0)" stroke="#e8304a" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="26" cy="36" r="2" fill="#2a7a3a"/><circle cx="54" cy="36" r="2" fill="#2a7a3a"/>` });
  reg("de", { fur: "#f4f0e8", mask: "#ffffff",
    back: `<path d="M18 30 Q-4 24 6 4 Q20 6 24 20Z" ${ST("#c8a870")}/><path d="M62 30 Q84 24 74 4 Q60 6 56 20Z" ${ST("#c8a870")}/><ellipse cx="6" cy="44" rx="10" ry="5" transform="rotate(25 6 44)" ${ST("#f4f0e8")}/><ellipse cx="74" cy="44" rx="10" ry="5" transform="rotate(-25 74 44)" ${ST("#f4f0e8")}/>`,
    front: `<path d="M36 68 L40 82 L44 68Z" fill="#fff" stroke="#4a2c12" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="40" cy="52" rx="3.4" ry="2.4" fill="#e8b0b8" stroke="${dark}" stroke-width="1"/>` });
  reg("ga", { fur: "#fff4e0", mask: "#ffffff",
    back: `<circle cx="28" cy="9" r="8" ${ST("#e8304a")}/><circle cx="40" cy="4" r="8" ${ST("#e8304a")}/><circle cx="52" cy="9" r="8" ${ST("#e8304a")}/>`,
    front: `<path d="M33 49 L47 49 L40 61Z" fill="#ff9a2a" stroke="#a85a00" stroke-width="2" stroke-linejoin="round"/><ellipse cx="40" cy="72" rx="5" ry="7" fill="#e8304a" stroke="#7a1020" stroke-width="1.6"/>` });
  reg("cho", { fur: "#e8b66a", mask: "#fff0d8",
    back: `<ellipse cx="9" cy="36" rx="9" ry="17" transform="rotate(12 9 36)" ${ST("#8a5a2a")}/><ellipse cx="71" cy="36" rx="9" ry="17" transform="rotate(-12 71 36)" ${ST("#8a5a2a")}/>`,
    front: `<ellipse cx="53" cy="44" rx="9" ry="8" fill="#8a5a2a" opacity=".85"/><ellipse cx="40" cy="51" rx="4.4" ry="3.2" fill="${dark}"/><path d="M36 62 Q40 70 44 62Z" fill="#f08a9a" stroke="#7a3a44" stroke-width="1.2"/>` });
  // ---------- Danh sách cửa hàng ----------
  window.SHOPX_MASCOT = (mkSet) => [
    ...mkSet("char", "Mười hai con giáp", "mascot", [
      ["chuot", "Tý · Chuột", "Chú chuột xám tai tròn, râu nhỏ.", 200],
      ["trau", "Sửu · Trâu", "Chú trâu có đôi sừng cong màu kem.", 220],
      ["ho", "Dần · Hổ", "Chú hổ vằn với chữ Vương trên trán.", 260],
      ["meo", "Mão · Mèo", "Chú mèo mướp vằn vện có râu.", 200],
      ["rong", "Thìn · Rồng", "Rồng xanh ngọc có sừng vàng.", 300],
      ["ran", "Tỵ · Rắn", "Rắn xanh lá mang hoa văn kim cương, lưỡi đỏ.", 260],
      ["ngua", "Ngọ · Ngựa", "Ngựa trắng bờm xanh.", 250],
      ["de", "Mùi · Dê", "Chú dê trắng có sừng và chòm râu.", 220],
      ["wukong", "Thân · Khỉ", "Chú khỉ vàng, linh vật mặc định.", 0],
      ["ga", "Dậu · Gà", "Chú gà trống mào đỏ, mỏ cam.", 200],
      ["cho", "Tuất · Chó", "Chú chó vàng tai cụp, có đốm mắt.", 200],
      ["bajie", "Hợi · Heo", "Chú heo ham ăn.", 200],
    ]),
    ...mkSet("char", "Linh vật nhân vật", "mascot", [
      ["tangseng", "Chú tiểu", "Chú tiểu với nốt chu sa giữa trán.", 200],
      ["shatang", "Chàng da xám", "Da xanh xám, chuỗi hạt quanh cổ.", 250],
      ["honghai", "Cậu bé lửa", "Cậu bé lửa búi tóc.", 250],
      ["cao", "Hồ ly", "Cáo lửa tai đen, má trắng.", 250],
      ["gautruc", "Gấu trúc", "Gấu trúc mắt đen tròn.", 220],
      ["tho", "Thỏ ngọc", "Thỏ trắng tai dài của Hằng Nga.", 220],
    ]),
  ];
  (window.SHOPX_LISTS = window.SHOPX_LISTS || []).push((mkSet) => [
    ...mkSet("char", "Nhân vật nam", "mascot", [
      ["thusinh", "Thư sinh", "Cậu bé thư sinh búi tóc.", 200],
      ["hoathuong", "Tiểu hòa thượng", "Chú tiểu đầu trọc có nốt chu sa.", 220],
      ["hs-nam", "Học sinh nam", "Cậu học sinh tóc đen gọn gàng.", 200],
      ["tocdo-nam", "Cậu bé tóc đỏ", "Tóc đỏ dựng đứng, băng trán trắng.", 240],
      ["tocvang-nam", "Chàng tóc vàng", "Mái tóc vàng dựng nhọn.", 240],
      ["tocxanh-nam", "Chàng tóc xanh", "Tóc xanh dương ngắn gọn.", 240],
      ["phicong", "Phi công", "Mũ da nâu và kính bay trên trán.", 280],
      ["daubep-nam", "Đầu bếp", "Mũ đầu bếp trắng phồng.", 260],
      ["hoasi", "Họa sĩ", "Chiếc mũ nồi đỏ nghệ sĩ.", 260],
      ["tocxoan-nam", "Chàng tóc xoăn", "Mái tóc xoăn bồng bềnh.", 260],
      ["toctim-nam", "Chàng khăn đỏ", "Tóc tím dựng, quàng khăn đỏ.", 300],
    ]),
    ...mkSet("char", "Nhân vật nữ", "mascot", [
      ["tieuthu", "Tiểu thư", "Cô bé hai búi tóc, nơ đỏ.", 200],
      ["tienu", "Tiên nữ", "Tóc tím dài, cài hoa đào.", 280],
      ["hs-nu", "Học sinh nữ", "Cô học sinh tóc bob, nơ đỏ.", 200],
      ["tochong-nu", "Cô bé tóc hồng", "Hai búi tóc hồng đáng yêu.", 240],
      ["tocdo-nu", "Cô nàng tóc đỏ", "Đuôi ngựa đỏ buộc nơ vàng.", 240],
      ["tocvang-nu", "Cô gái tóc vàng", "Mái tóc vàng dài óng ả.", 260],
      ["tocxanh-nu", "Cô gái tóc xanh dương", "Hai bím tóc xanh, nơ trắng.", 260],
      ["yta", "Cô y tá", "Mũ y tá trắng có chữ thập đỏ.", 260],
      ["tienhoa", "Nàng tiên hoa", "Tóc xanh lá dài, vòng hoa trên đầu.", 300],
      ["tocxoan-nu", "Cô gái tóc xoăn", "Tóc nâu xoăn, nơ hồng.", 260],
      ["tocbac-nu", "Cô gái tóc bạc", "Tóc bạc dài, băng đô tím.", 300],
    ]),
  ]);
})();
