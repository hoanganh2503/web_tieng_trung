// Một số nơi lưu trữ (ví dụ Netlify khi chưa nhận site hoặc hết hạn mức) tự chèn khung/nút quảng cáo cố định ở đáy màn hình, đè lên thanh tab.
// Đoạn này nhận ra có vật lạ nằm đè ở đáy màn hình thì nâng thanh tab lên cao hơn để các nút không bị che.
(() => {
  const OURS = "#app, #guide, #tour, #cel, .sheet-bg, .rm-toast, .fx-layer, #mascot";
  const foreign = () => {
    const W = window.innerWidth, H = window.innerHeight; if (W > 900) return false;
    for (const [x, y] of [[W - 40, H - 36], [W - 120, H - 36], [W / 2, H - 14]]) {
      const el = document.elementFromPoint(x, y);
      if (el && el !== document.body && el !== document.documentElement && !el.closest(OURS)) return true;
    }
    return false;
  };
  const check = () => document.documentElement.classList.toggle("nf-badge", foreign());
  window.addEventListener("resize", check); setInterval(check, 1200); setTimeout(check, 600);
})();
// Trên màn hình cảm ứng, hiệu ứng :hover bị "dính" vào ô vừa chạm: sang câu hỏi mới, ô nằm đúng chỗ đó lại sáng màu vàng.
// Máy cảm ứng không cần hover nên gỡ hết các luật :hover cho gọn.
(() => {
  // owner = tờ style hoặc luật nhóm (@media...) đang chứa danh sách luật: xóa đúng chỗ, không xóa nhầm luật ở ngoài cùng
  const strip = (rules, owner) => { for (let i = rules.length - 1; i >= 0; i--) { const r = rules[i]; try { if (r.cssRules && r.type !== 1) strip(r.cssRules, r); else if (r.selectorText && /:hover/.test(r.selectorText)) { const keep = r.selectorText.split(",").map((s) => s.trim()).filter((s) => !/:hover/.test(s)); if (keep.length) r.selectorText = keep.join(", "); else owner.deleteRule(i); } } catch (e) {} } };
  window.stripHover = () => { for (const sh of document.styleSheets) { try { strip(sh.cssRules, sh); } catch (e) {} } };
  if (window.matchMedia && matchMedia("(hover: none)").matches) { window.stripHover(); setTimeout(window.stripHover, 1500); }
})();