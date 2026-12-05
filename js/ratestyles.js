// Ký hiệu đánh giá (thay cho ngôi sao) bán trong cửa hàng. Mỗi kiểu vẽ được hai trạng thái: đạt (có màu) và chưa đạt (chỉ viền mờ).
const RateStyles = (() => {
  const LIST = [
    ["may", "Mây bay", "Đám mây vàng, có sẵn.", 0],
    ["hoa", "Hoa đào", "Hoa đào năm cánh nở hồng nhụy vàng.", 120],
    ["an", "Ấn đỏ", "Con dấu đỏ khắc nét, như đóng lên bài.", 120],
    ["dao", "Đào tiên", "Quả đào chín có lá xanh trên cành.", 150],
    ["hulo", "Hồ lô", "Hồ lô thắt eo buộc dải đỏ.", 150],
    ["sen", "Đài sen", "Đóa sen hồng ba cánh trên lá xanh.", 180],
    ["kimco", "Vòng vàng", "Vòng vàng đính ngọc đỏ.", 200],
    ["ngoc", "Ngọc bội", "Miếng ngọc tròn xanh mát có dây treo.", 200],
  ];
  const P = (on, d, fill, stroke, sw = 1.2, extra = "") => `<path d="${d}" fill="${on ? fill : "none"}" stroke="${on ? stroke : "currentColor"}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const L = (on, d, color, sw = 1.3) => on ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>` : `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" opacity=".5"/>`;
  const S = {
    may: [(on) => P(on, "M7 19a4.5 4.5 0 0 1-.8-8.9A6 6 0 0 1 17.6 8.6 5 5 0 0 1 18 19z", "#ffd23f", "#b8731a", 1.3) + L(on, "M8.5 15.2q2-2 4 0t4 0", "#fff6c8", 1.5), "1 3 22 19"],
    hoa: [(on) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6.6" rx="3.7" ry="5" transform="rotate(${a} 12 12)" fill="${on ? "#ff8fab" : "none"}" stroke="${on ? "#c2415f" : "currentColor"}" stroke-width="1.1"/>`).join("") + `<circle cx="12" cy="12" r="${on ? 2.6 : 1.6}" fill="${on ? "#ffd23f" : "currentColor"}" ${on ? 'stroke="#b8860b" stroke-width="1"' : ""}/>`, "0 0 24 24"],
    an: [(on) => on ? `<rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="#c0392b" stroke="#7a1f16" stroke-width="1.5"/><rect x="5" y="5" width="14" height="14" rx="1.5" fill="none" stroke="#ffe9c4" stroke-width="1" opacity=".85"/><path d="M8.5 9.5h7M12 8v8M8.5 14.5h7" stroke="#ffe9c4" stroke-width="1.6" stroke-linecap="round" fill="none"/>` : `<rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8.5 9.5h7M12 8v8M8.5 14.5h7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>`, "0 0 24 24"],
    dao: [(on) => P(on, "M12 6C6 5 2.5 10 3.5 14.5c1 4.5 5 7.5 8.5 7.5s7.5-3 8.5-7.5C21.500 10 18 5 12 6z", "#ff9bb0", "#c2415f") + P(on, "M12 6C12 3.800 14.500 2.300 17.500 2.800 17 5.300 14.800 6.500 12 6z", "#58b368", "#2a7a43", 1.1) + L(on, "M12 7.500C10 11 10 17 12 21", "#c2415f", 1)  + (on ? '<ellipse cx="8" cy="12" rx="1.200" ry="2.200" fill="#fff" opacity=".4"/>' : ""), "0 0 24 24"],
    hulo: [(on) => P(on, "M12 2.500c-2 0-3 1.600-2.400 3.200.4 1 .4 1.600-.6 2.400C6 10 5 13 6.500 16c1.200 2.400 3.400 3.600 5.500 3.600s4.300-1.200 5.500-3.600C19 13 18 10 15 8.100c-1-.8-1-1.400-.6-2.400C15 4.100 14 2.500 12 2.500z", "#e0a040", "#7a4a10") + L(on, "M9 8.300h6", "#e63946", 1.800) + (on ? '<path d="M12 19.600v2.200" stroke="#e63946" stroke-width="1.500" stroke-linecap="round"/>' : ""), "0 0 24 24"],
    sen: [(on) => P(on, "M12 16C7 15 4 11.500 4.500 7.500 8.500 8 11 11 12 16z", "#ff9ec7", "#c2417f", 1.1) + P(on, "M12 16c5-1 8-4.500 7.500-8.500-4 .5-6.500 3.500-7.500 8.500z", "#ff9ec7", "#c2417f", 1.1) + P(on, "M12 3C9 7 8.500 11 12 16c3.500-5 3-9 0-13z", "#ffc2dc", "#c2417f", 1.1) + L(on, "M4 19c4 3 12 3 16 0", "#2f9e6a", 1.600), "0 0 24 24"],
    kimco: [(on) => `<ellipse cx="12" cy="14" rx="8" ry="4.500" fill="none" stroke="${on ? "#7a4a10" : "currentColor"}" stroke-width="${on ? 5 : 1.300}"/>` + (on ? `<ellipse cx="12" cy="14" rx="8" ry="4.500" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M12 2.500l2.200 2.800-2.200 2.800-2.200-2.800z" fill="#e63946" stroke="#7a1030" stroke-width="1"/>` : `<path d="M12 3l1.800 2.300-1.800 2.300-1.800-2.300z" fill="none" stroke="currentColor" stroke-width="1.200"/>`), "0 0 24 24"],
    ngoc: [(on) => `<path d="M12 1.500v3.500" stroke="${on ? "#c9962b" : "currentColor"}" stroke-width="1.300" stroke-linecap="round" ${on ? "" : 'opacity=".5"'}/>` + `<circle cx="12" cy="13.500" r="8" fill="${on ? "#5fcfa0" : "none"}" stroke="${on ? "#1f7a5a" : "currentColor"}" stroke-width="1.300"/><circle cx="12" cy="13.500" r="3" fill="none" stroke="${on ? "#1f7a5a" : "currentColor"}" stroke-width="1.200" ${on ? "" : 'opacity=".5"'}/>` + (on ? '<path d="M7.500 11a5 5 0 0 1 3-2.300" stroke="#fff" stroke-width="1.400" stroke-linecap="round" fill="none" opacity=".7"/>' : ""), "0 0 24 24"],
  };
  const svg = (id, on) => { const [f, vb] = S[id] || S.may; return `<svg viewBox="${vb}" class="ansvg ${on ? "on" : "off"}" aria-hidden="true">${f(on)}</svg>`; };
  return { LIST, svg, S };
})();