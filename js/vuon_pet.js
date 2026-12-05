// Vườn Tây Du: nuôi linh thú. Thức ăn (đào tiên) đến từ việc học (xem Vuon.onFinish trong js/vuon.js).
(() => {
  const V = Vuon, esc = V.esc;
  const SP = {
    tho: { name: "Ngọc Thố", c: "#f4efe6", d: "#d9cdb8", b: "#fff8ee", a: "#f2a7b0", need: "Có sẵn" },
    long: { name: "Tiểu Long", c: "#6dbb9d", d: "#3f8f78", b: "#f1e6b9", a: "#e0b24d", need: "Chuỗi học 3 ngày" },
    ho: { name: "Hồ Ly", c: "#e8934a", d: "#c46f2c", b: "#fff1dd", a: "#ffffff", need: "Chuỗi học 7 ngày" },
    hau: { name: "Tiểu Hầu", c: "#c99a54", d: "#9d7236", b: "#f3d9a8", a: "#d8302a", need: "Rút quẻ 10 lần" },
    phuong: { name: "Tiểu Phượng", c: "#e5603f", d: "#b83a28", b: "#ffd88a", a: "#f2b632", need: "Chuỗi học 14 ngày" },
    lan: { name: "Kỳ Lân", c: "#7fa9dc", d: "#5580b5", b: "#eaf1fb", a: "#e3b653", need: "Một linh thú đạt Thần thú" }
  };
  const IDS = Object.keys(SP);
  const STAGES = ["Trứng", "Ấu thể", "Thiếu niên", "Trưởng thành", "Thần thú"], CUT = [1, 10, 30, 80];   // số đào tiên đã ăn để lên giai đoạn 1..4
  const stageOf = (u) => (u >= 80 ? 4 : u >= 30 ? 3 : u >= 10 ? 2 : u >= 1 ? 1 : 0);
  const bestU = () => Math.max(0, ...Object.values(V.st().pet.pets).map((p) => V.num(p.u)));
  const gap = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
  const queN = () => Object.keys(V.st().que.h).length;
  function unlocked(id) {
    const v = V.st(), bs = Math.max(v.bs, V.num(Core.S.streak));
    return id === "tho" || (id === "long" && bs >= 3) || (id === "ho" && bs >= 7) || (id === "phuong" && bs >= 14) || (id === "hau" && queN() >= 10) || (id === "lan" && bestU() >= 80);
  }
  function mood() {
    const p = V.st().pet, t = V.day();
    if (p.lf === t) return "vui";
    if (!p.lf) return "thuong";
    return gap(p.lf, t) <= 1 ? "thuong" : "doi";
  }
  const SAY = {
    vui: ["No bụng rồi, cảm ơn bạn nhé.", "Hôm nay vui quá!", "Em sẽ lớn thật nhanh để đi thỉnh kinh cùng bạn."],
    thuong: ["Hôm nay bạn đã học chưa? Em đang đợi đào tiên.", "Em hơi đói, học một lượt rồi quay lại nhé.", "Có đào tiên thì cho em ăn nha."],
    doi: ["Em đói quá, mấy hôm rồi chưa được ăn.", "Bạn bận lắm hả? Em vẫn đợi bạn.", "Học một lượt thôi cũng được, em không giận đâu."]
  };

  // ----- Vẽ linh thú (SVG phẳng, viewBox 200x200) -----
  function eggSvg(id, C) {
    const dots = { tho: [[84, 104], [114, 134], [96, 150], [120, 96]], long: [[90, 100], [112, 118], [88, 136], [114, 150]], ho: [[88, 98], [116, 112], [90, 130], [112, 146]], hau: [[90, 96], [118, 110], [86, 132], [114, 146]], phuong: [[92, 98], [112, 116], [88, 134], [116, 148]], lan: [[88, 102], [114, 106], [92, 134], [112, 150]] }[id];
    return `<g class="pt-bob"><ellipse cx="100" cy="182" rx="44" ry="7" fill="#000" opacity=".12"/><g class="pt-egg"><path d="M100 64C70 64 54 108 54 138c0 26 20 42 46 42s46-16 46-42c0-30-16-74-46-74z" fill="${C.c}" stroke="${C.d}" stroke-width="3"/><path d="M62 150q38 16 76 0" fill="none" stroke="${C.d}" stroke-width="3" opacity=".5"/>${dots.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${C.a}" opacity=".85"/>`).join("")}</g></g>`;
  }
  function petSvg(id, stage, md, small) {
    const C = SP[id]; if (!C) return "";
    if (stage === 0) return `<svg class="pt-svg" viewBox="0 0 200 200" aria-hidden="true">${eggSvg(id, C)}</svg>`;
    const sc = [0, .74, .86, .96, 1][stage], ink = "#3a2a1d";
    let eyes, mouth, brow = "";
    if (md === "vui") { eyes = `<path d="M78 102q8-10 16 0M106 102q8-10 16 0" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`; mouth = `<path d="M90 117q10 11 20 0z" fill="#b3302a" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`; }
    else if (md === "doi") { eyes = `<g class="pt-blink"><circle cx="86" cy="104" r="5" fill="${ink}"/><circle cx="114" cy="104" r="5" fill="${ink}"/><circle cx="87.5" cy="102" r="1.6" fill="#fff"/><circle cx="115.5" cy="102" r="1.6" fill="#fff"/></g>`; brow = `<path d="M76 92l16 4M124 92l-16 4" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`; mouth = `<path d="M93 122q7-6 14 0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M134 80q5 8 0 12q-5-4 0-12z" fill="#7fc4e8"/>`; }
    else { eyes = `<g class="pt-blink"><circle cx="86" cy="102" r="5" fill="${ink}"/><circle cx="114" cy="102" r="5" fill="${ink}"/><circle cx="87.5" cy="100" r="1.6" fill="#fff"/><circle cx="115.5" cy="100" r="1.6" fill="#fff"/></g>`; mouth = `<path d="M92 118q8 7 16 0" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`; }
    const cheeks = md === "doi" ? "" : `<circle cx="72" cy="113" r="6.5" fill="#f4a6a0" opacity=".6"/><circle cx="128" cy="113" r="6.5" fill="#f4a6a0" opacity=".6"/>`;
    let back = "", ears = "", top = "", snout = "", front = "";
    if (id === "tho") {
      ears = `<ellipse cx="78" cy="52" rx="11" ry="30" fill="${C.c}" transform="rotate(-10 78 70)"/><ellipse cx="78" cy="54" rx="5.5" ry="21" fill="${C.a}" transform="rotate(-10 78 70)"/><ellipse cx="122" cy="52" rx="11" ry="30" fill="${C.c}" transform="rotate(10 122 70)"/><ellipse cx="122" cy="54" rx="5.5" ry="21" fill="${C.a}" transform="rotate(10 122 70)"/>`;
      back = `<circle cx="138" cy="162" r="12" fill="#fff" stroke="${C.d}" stroke-width="2"/>`; snout = `<path d="M96 108h8l-4 5z" fill="${C.a}"/>`;
    } else if (id === "long") {
      back = `<path d="M132 164q34 0 36-34q-14 16-30 14z" fill="${C.d}"/><path d="M164 134l10-6-4 12z" fill="${C.a}"/>${stage >= 3 ? `<path d="M68 132q-34-30-52-6q22-4 36 18z" fill="${C.d}" opacity=".85"/><path d="M132 132q34-30 52-6q-22-4-36 18z" fill="${C.d}" opacity=".85"/>` : ""}${stage >= 2 ? `<path d="M100 114l-7-12h14zM100 132l-6-10h12z" fill="${C.a}" opacity="0"/>` : ""}`;
      top = `<path d="M78 70L68 44l22 18zM122 70l10-26-22 18z" fill="${C.a}"/>`; ears = `<path d="M66 100l-14-4 8 12zM134 100l14-4-8 12z" fill="${C.d}"/>`;
      snout = `<ellipse cx="100" cy="116" rx="15" ry="10" fill="${C.b}"/><circle cx="94" cy="114" r="1.8" fill="${ink}"/><circle cx="106" cy="114" r="1.8" fill="${ink}"/>`;
    } else if (id === "ho") {
      const tail = (r, o) => `<g transform="rotate(${r} 100 170)" opacity="${o}"><path d="M120 170C166 176 188 134 168 100C166 132 148 146 120 150z" fill="${C.c}"/><path d="M168 100C180 118 176 132 170 140C176 128 174 114 168 100z" fill="#fff"/><ellipse cx="170" cy="112" rx="7" ry="13" fill="#fff" transform="rotate(14 170 112)"/></g>`;
      back = (stage >= 4 ? tail(-30, .9) : "") + (stage >= 3 ? tail(-14, .95) : "") + tail(0, 1);
      ears = `<path d="M64 80L58 36l34 28z" fill="${C.c}"/><path d="M68 70L65 48l16 12z" fill="${C.d}"/><path d="M136 80l6-44-34 28z" fill="${C.c}"/><path d="M132 70l3-22-16 12z" fill="${C.d}"/>`;
      snout = `<path d="M68 112q32 30 64 0q-10 24-32 24q-22 0-32-24z" fill="${C.b}"/><ellipse cx="100" cy="109" rx="4.5" ry="3.4" fill="${ink}"/>`;
    } else if (id === "hau") {
      ears = `<circle cx="62" cy="100" r="13" fill="${C.c}"/><circle cx="62" cy="100" r="7" fill="${C.b}"/><circle cx="138" cy="100" r="13" fill="${C.c}"/><circle cx="138" cy="100" r="7" fill="${C.b}"/>`;
      back = `<path d="M132 166q34 8 30-22q-3-12-14-6" fill="none" stroke="${C.d}" stroke-width="8" stroke-linecap="round"/>`;
      snout = `<path d="M74 100q26-10 52 0q10 14-4 28q-22 14-44 0q-14-14-4-28z" fill="${C.b}"/><ellipse cx="94" cy="114" rx="1.8" ry="1.4" fill="${ink}"/><ellipse cx="106" cy="114" rx="1.8" ry="1.4" fill="${ink}"/>`;
      top = stage >= 2 ? `<path d="M64 82Q100 62 136 82" fill="none" stroke="${C.a}" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="70" r="4" fill="#f2c94c"/>` : "";
    } else if (id === "phuong") {
      back = `<g transform="translate(100 172)"><ellipse rx="10" ry="44" fill="${C.c}" transform="rotate(-38) translate(0 -34)"/><ellipse rx="10" ry="50" fill="${C.a}" transform="rotate(0) translate(0 -38)" opacity=".95"/><ellipse rx="10" ry="44" fill="${C.d}" transform="rotate(38) translate(0 -34)"/></g>`;
      top = `<ellipse cx="86" cy="62" rx="6" ry="20" fill="${C.a}" transform="rotate(-24 86 70)"/><ellipse cx="100" cy="58" rx="6" ry="24" fill="${C.d}"/><ellipse cx="114" cy="62" rx="6" ry="20" fill="${C.a}" transform="rotate(24 114 70)"/>`;
      snout = `<path d="M93 110h14l-7 12z" fill="${C.a}" stroke="${C.d}" stroke-width="1.5" stroke-linejoin="round"/>`;
      front = `<ellipse cx="62" cy="150" rx="13" ry="26" fill="${C.d}" transform="rotate(18 62 150)"/><ellipse cx="138" cy="150" rx="13" ry="26" fill="${C.d}" transform="rotate(-18 138 150)"/>`;
    } else if (id === "lan") {
      top = `<path d="M95 68L100 34l5 34z" fill="${C.a}"/><path d="M96 56h8M97 46h6" stroke="#b58a2a" stroke-width="1.5"/>`;
      ears = `<path d="M62 84l-8-20 22 10zM138 84l8-20-22 10z" fill="${C.d}"/><path d="M64 98q-22-6-18-30q14 8 20 22zM136 98q22-6 18-30q-14 8-20 22z" fill="${C.a}" opacity=".9"/>`;
      back = `<path d="M134 166q24-2 30-26q-6 22-26 32z" fill="${C.a}"/><path d="M134 160q16 4 24-6" fill="none" stroke="${C.d}" stroke-width="6" stroke-linecap="round"/>`;
      snout = `<ellipse cx="100" cy="117" rx="17" ry="11" fill="${C.b}"/><circle cx="94" cy="115" r="1.8" fill="${ink}"/><circle cx="106" cy="115" r="1.8" fill="${ink}"/>`;
    }
    const feetFill = id === "lan" ? C.a : C.d;
    const aura = stage >= 4 ? `<g class="pt-aura"><circle cx="100" cy="112" r="88" fill="${C.a}" opacity=".16"/><circle cx="100" cy="112" r="88" fill="none" stroke="${C.a}" stroke-width="2" stroke-dasharray="3 9" opacity=".7"/></g><g class="pt-spark" fill="${C.a}"><path d="M30 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M170 52l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M164 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>` : "";
    const scarf = stage >= 2 ? `<path d="M66 130Q100 148 134 130L132 142Q100 160 68 142z" fill="#b3302a"/><path d="M118 144l8 16-12-4z" fill="#b3302a"/>` : "";
    const gem = stage >= 3 && id !== "lan" && id !== "phuong" && id !== "hau" ? `<path d="M100 66l5 9-5 9-5-9z" fill="#e3b653"/>` : "";
    return `<svg class="pt-svg ${small ? "sm" : ""}" viewBox="0 0 200 200" aria-hidden="true">${aura}<ellipse cx="100" cy="183" rx="${46 * sc + 10}" ry="7" fill="#000" opacity=".12"/>
      <g class="pt-bob"><g transform="translate(100 180) scale(${sc}) translate(-100 -180)">
      ${back}<ellipse cx="100" cy="148" rx="37" ry="33" fill="${C.c}"/><ellipse cx="100" cy="156" rx="23" ry="21" fill="${C.b}"/>${front}
      <ellipse cx="66" cy="152" rx="9" ry="13" fill="${C.c}" transform="rotate(14 66 152)"${id === "phuong" ? ' opacity="0"' : ""}/><ellipse cx="134" cy="152" rx="9" ry="13" fill="${C.c}" transform="rotate(-14 134 152)"${id === "phuong" ? ' opacity="0"' : ""}/>
      <ellipse cx="82" cy="178" rx="14" ry="7.5" fill="${feetFill}"/><ellipse cx="118" cy="178" rx="14" ry="7.5" fill="${feetFill}"/>
      ${ears}${top}<circle cx="100" cy="102" r="40" fill="${C.c}"/>${snout}${gem}${eyes}${brow}${cheeks}${mouth}${scarf}
      </g></g></svg>`;
  }
  const peach = (s = 18) => `<svg class="pt-peach" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7C6 5 2 10 3 15c1 5 5 8 9 8s8-3 9-8c1-5-3-10-9-8z" fill="#f2a28c"/><path d="M12 7c0 8 3 12 6 14" fill="none" stroke="#d9786a" stroke-width="1.4" opacity=".6"/><path d="M12 7C12 3 14 2 17 2c0 3-2 5-5 5z" fill="#4a8b66"/></svg>`;

  let justFed = 0;
  function renderPet() {
    const v = V.st(), p = v.pet, a = p.a, cur = a && p.pets[a], fd = V.food(), dc = v.dc.d === V.day() ? v.dc : { f: 0, p: 0 };
    const md = mood(), u = cur ? V.num(cur.u) : 0, stage = stageOf(u), sp = a && SP[a];
    const say = SAY[md][V.hash(V.day() + (a || "")) % SAY[md].length];
    let main;
    if (!sp || !cur) {
      main = `<div class="pt-stage"><div class="pt-bubble">Chọn một quả trứng để bắt đầu. Học bài mỗi ngày để có đào tiên cho linh thú ăn.</div>${petSvg("tho", 0, "thuong")}</div>`;
    } else {
      const nxt = stage < 4 ? CUT[stage] - u : 0, from = stage ? CUT[stage - 1] : 0, pct = stage >= 4 ? 100 : Math.round(((u - from) / (CUT[stage] - from)) * 100);
      main = `<div class="pt-stage md-${md} ${justFed ? "fed" : ""}"><div class="pt-bubble">${esc(stage === 0 && fd < 1 ? "Em còn trong trứng. Cho một đào tiên là em nở ngay." : justFed ? "Ngon quá, cảm ơn bạn!" : say)}</div>${petSvg(a, stage, md)}${justFed ? `<div class="pt-fx"><i></i><i></i><i></i></div>` : ""}</div>
      <div class="pt-info"><div class="pt-name"><input id="pt-name" maxlength="12" value="${esc(cur.n || sp.name)}" aria-label="Tên linh thú"><button data-act="pt-rename">Đặt tên</button></div>
      <div class="pt-lv"><b>${STAGES[stage]}</b> · Cấp ${1 + Math.floor(u / 3)} · ${md === "vui" ? "đang vui" : md === "doi" ? "đang đói" : "chờ bạn học"}</div>
      <div class="pt-bar"><div style="width:${pct}%"></div></div><small class="note">${stage >= 4 ? "Đã đạt Thần thú, tiếp tục cho ăn để lên cấp." : `Còn ${nxt} đào tiên để lên ${STAGES[stage + 1]}.`}</small></div>`;
    }
    const feed = `<div class="pt-food"><div>${peach(22)} <b>${fd}</b> đào tiên<small>Hôm nay nhận từ học: ${V.num(dc.f)}/${V.CAP_F}</small></div><button class="primary" data-act="pt-feed" ${fd > 0 && cur ? "" : "disabled"}>${cur && stage === 0 ? "Ấp trứng" : "Cho ăn"}</button></div>
      <p class="note">Mỗi lượt học xong (bài ôn, trò chơi, thi thử) cho 1 đào tiên, tối đa ${V.CAP_F} mỗi ngày. Rút quẻ cũng tặng thêm 1. Bỏ học vài ngày linh thú sẽ đói nhưng không bị mất gì.</p>`;
    const coll = IDS.map((id) => {
      const own = p.pets[id], open = unlocked(id), st = own ? stageOf(V.num(own.u)) : 0;
      const art = own ? petSvg(id, st, "thuong", true) : open ? petSvg(id, 0, "thuong", true) : `<div class="pt-lock">${petSvg(id, 1, "thuong", true)}</div>`;
      const act = own ? (a === id ? `<small class="on">Đang nuôi</small>` : `<button data-act="pt-pick" data-v="${id}">Nuôi bạn này</button>`) : open ? `<button class="primary" data-act="pt-adopt" data-v="${id}">Nhận trứng</button>` : `<small>${esc(SP[id].need)}</small>`;
      return `<div class="pt-c ${own ? "own" : open ? "open" : "lock"} ${a === id ? "cur" : ""}">${art}<b>${esc(own && own.n ? own.n : SP[id].name)}</b>${own ? `<small>${STAGES[st]}</small>` : ""}${act}</div>`;
    }).join("");
    return `<div class="pt">${main}${feed}<h3 class="pt-h">Bộ sưu tập</h3><div class="pt-coll">${coll}</div></div>`;
  }
  const rerender = () => { const k = window.AppKit; if (k && document.querySelector(".vg")) V.open(); };
  V.reg("pet", {
    label: "Linh thú", render: renderPet,
    register(A) {
      A["pt-adopt"] = (id) => { const p = V.st().pet; if (!SP[id] || !unlocked(id) || p.pets[id]) return; p.pets[id] = { u: 0, n: "" }; if (!p.a) p.a = id; else p.a = id; Core.save(); rerender(); };
      A["pt-pick"] = (id) => { const p = V.st().pet; if (!p.pets[id]) return; p.a = id; Core.save(); rerender(); };
      A["pt-feed"] = () => {
        const p = V.st().pet, c = p.a && p.pets[p.a]; if (!c || V.food() < 1) return;
        c.u = V.num(c.u) + 1; p.lf = V.day(); Core.save(); justFed = 1; rerender(); setTimeout(() => { justFed = 0; }, 2200);
      };
      A["pt-rename"] = () => { const p = V.st().pet, c = p.a && p.pets[p.a], el = document.getElementById("pt-name"); if (!c || !el) return; const n = el.value.trim().slice(0, 12); c.n = n === SP[p.a].name ? "" : n; Core.save(); window.AppKit && AppKit.toast("Đã đặt tên: " + (c.n || SP[p.a].name), null, 2500); rerender(); };
    }
  });
  V.petArt = petSvg;
})();
