// Đổi màu thời trang: màu tóc của nhân vật người và màu áo. Màu chọn lưu ở Core.S.ui.tint, chỉ đổi cách vẽ, không đổi đồ đã mua.
// Tóc: các nhân vật người (shopx3.js) ghi sẵn cặp màu gốc ở thuộc tính hc = [màu tóc, màu viền tóc]; Tint thay cặp màu đó trong nét vẽ.
// Áo: Avatar gọi Tint.robe(mã áo, bộ màu) để lấy màu đã đổi.
const Tint = (() => {
  const SW = [["Đỏ", "#e0322f"], ["Đỏ rượu", "#9c1f3a"], ["Hồng", "#f27fa8"], ["Hồng phấn", "#f7b6c8"], ["San hô", "#f2806b"], ["Cam", "#f08a1c"], ["Vàng", "#f2c230"], ["Vàng chanh", "#d7e05a"], ["Xanh lá", "#3fae6a"], ["Xanh bạc hà", "#9ad9b9"], ["Xanh ngọc", "#2fa58b"], ["Xanh trời", "#8cc8f0"], ["Xanh dương", "#3b82d6"], ["Xanh navy", "#1f3a7a"], ["Tím oải hương", "#b9a2ea"], ["Tím", "#8a5ae0"], ["Be", "#e8d2b0"], ["Nâu", "#7a4a2a"], ["Xám", "#8a8f99"], ["Đen", "#26211f"], ["Bạc", "#c9ced8"], ["Trắng", "#fafafa"]];
  // Sắc màu cho mũ, kính, cánh, thú cưng, đồ cầm tay, bóng bay: xoay cả món sang tông khác (giữ nguyên chi tiết)
  const HUES = [0, 30, 60, 90, 130, 170, 200, 230, 260, 290, 320, 345];
  const hex = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
  const mix = (c, k) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");
  const dark = (c) => mix(c, 0.55);
  const map = () => { const u = Core.S && Core.S.ui; return u ? (u.tint = u.tint || {}) : {}; };
  const re = (c) => new RegExp(c.replace(/[^\w]/g, "\\$&"), "gi");
  const orig = {};
  let sig = null;
  // Vẽ lại các nhân vật người theo màu tóc đã chọn (chỉ chạy khi bảng màu thay đổi)
  function sync() {
    if (typeof Fx === "undefined" || !Fx.CHARS || !Core.S) return;
    const t = map(), s = JSON.stringify(t);
    if (s === sig) return;
    sig = s;
    Object.keys(Fx.CHARS).forEach((id) => {
      const d = Fx.CHARS[id];
      if (!d || !d.hc) return;
      const o = orig[id] || (orig[id] = { back: d.back || "", front: d.front || "" }), x = t["hair:" + id];
      let b = o.back, f = o.front;
      if (hex(x)) {
        const sub = (str) => str.replace(re(d.hc[1]), "@@S@@").replace(re(d.hc[0]), "@@H@@").replace(/@@H@@/g, x).replace(/@@S@@/g, dark(x));
        b = sub(b); f = sub(f);
      }
      d.back = b; d.front = f;
    });
  }
  function set(slot, color) {
    const t = map();
    if (hex(color)) t[slot] = color.toLowerCase(); else delete t[slot];
    Core.save();
    sync();
  }
  // Áo: rb = [màu chính, màu đậm, ...]; t = bảng màu đi kèm tạo hình (look.tint) nên người khác cũng thấy đúng màu bạn chọn
  const robe = (id, rb, t) => { const x = (t || {})["robe:" + id]; return hex(x) && rb ? [x, dark(x), ...rb.slice(2)] : rb; };
  const hueOf = (t, kind, id) => { const d = +((t || {})["hue:" + kind + ":" + id]) || 0; return d > 0 && d < 360 ? d : 0; };
  // Bọc một phần hình SVG để xoay sắc màu (dùng bộ lọc SVG nên chạy được trên mọi trình duyệt)
  let fid = 0;
  const wrapHue = (svg, deg) => { if (!deg || !svg) return svg || ""; const id = "th" + ++fid; return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${deg}"/></filter><g filter="url(#${id})">${svg}</g>`; };
  function setHue(slot, deg) { const t = map(); deg = Math.round(+deg || 0) % 360; if (deg > 0) t[slot] = deg; else delete t[slot]; Core.save(); }
  // Phần bảng màu đi kèm tạo hình của mình: chỉ các món đang mặc, để gói tạo hình gửi lên mạng vẫn gọn
  const forLook = (o) => { const t = map(), r = {}; if (hex(t["robe:" + o.robe])) r["robe:" + o.robe] = t["robe:" + o.robe]; HUEK.forEach((k) => { const v = t["hue:" + k + ":" + o[k]]; if (v) r["hue:" + k + ":" + o[k]] = v; }); return Object.keys(r).length ? r : null; };
  const HUEK = ["hat", "glass", "wing", "pet", "hand", "balloon"];
  const hasHair = (id) => !!(typeof Fx !== "undefined" && Fx.CHARS && Fx.CHARS[id] && Fx.CHARS[id].hc);
  const cur = (slot) => map()[slot] || "";
  const swatches = (slot) => `<div class="tintsw" role="group">${SW.map(([n, c]) => `<button type="button" class="tsw ${cur(slot) === c ? "on" : ""}" style="--c:${c}" title="${n}" aria-label="${n}" data-act="tint-set" data-v="${slot}|${c}"></button>`).join("")}<label class="tsw custom" title="Chọn màu khác"><input type="color" class="tint-in" data-slot="${slot}" value="${cur(slot) || "#e0322f"}" aria-label="Chọn màu khác"></label><button type="button" class="tsreset" data-act="tint-set" data-v="${slot}|">Màu gốc</button></div>`;
  function install() {
    if (typeof Fx === "undefined") return;
    ["face", "faceEmo", "mascot"].forEach((k) => { const f = Fx[k]; if (typeof f === "function" && !f.__tint) { Fx[k] = function () { sync(); return f.apply(this, arguments); }; Fx[k].__tint = 1; } });
    document.addEventListener("change", (e) => { const el = e.target; if (el && el.classList && el.classList.contains("tint-in") && window.AppKit && AppKit.actions["tint-set"]) AppKit.actions["tint-set"](el.dataset.slot + "|" + el.value); });
  }
  return { SW, HUES, HUEK, set, setHue, robe, hueOf, wrapHue, forLook, sync, hasHair, cur, swatches, install };
})();
window.Tint = Tint;
Tint.install();
