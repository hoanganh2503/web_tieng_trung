// Nội dung Duy tự soạn (file Excel "YiQiXue-soan-bai-HSKn.xlsx" → data/soanbai_hskN.js).
// Mỗi file dữ liệu gọi SoanBai.apply(cấp, dữ liệu). Dữ liệu ghi đè lên nội dung gốc ngay khi nạp, trước khi web dựng bài.
// g[tên ngữ pháp gốc] = { vi, r, f[], a[], ax (giải thích dễ nhầm), ok (đã duyệt: chỉ dùng ví dụ của Duy), ex[[zh, vi, py[]]] }
// v[từ|pinyin gốc] = { z, p, v, t, h, e, ep, ev } hoặc { del: 1 } · t[số bài] = [[đoạn, người nói, zh, vi, py[]], ...]
window.SoanBai = (() => {
  const G = {}, DROP = new Set();
  function apply(lv, d) {
    (d.drop || []).forEach((zh) => DROP.add(zh));   // câu bỏ khỏi kho ví dụ bổ sung (GXN, nạp lười)
    const C = window.CURR = window.CURR || {}; C.gd = C.gd || {}; C.gvi = C.gvi || {};
    Object.entries(d.g || {}).forEach(([zh, s]) => {
      G[zh] = s;
      const o = C.gd[zh] || (C.gd[zh] = { r: "", ex: [], f: [], a: [] });
      if (s.r != null) o.r = s.r; if (s.f) o.f = s.f; if (s.a) o.a = s.a; if (s.ex) o.ex = s.ex;
      if (s.vi != null) C.gvi[zh] = s.vi;
      if (s.ex && C.gx) delete C.gx[zh];   // ví dụ của Duy thay hẳn kho ví dụ bổ sung
    });
    const V = window.VOCAB && VOCAB[lv];
    if (V && d.v) {
      for (let i = V.length - 1; i >= 0; i--) {
        const w = V[i], s = d.v[w.z + "|" + w.p]; if (!s) continue;
        if (s.del) { V.splice(i, 1); continue; }
        if (window.VIFIX && w.e) delete VIFIX[w.e];
        Object.assign(w, s);
      }
      (d.vNew || []).forEach((w) => V.push(w));
    }
    const B = C.std && C.std.books && C.std.books[lv - 1];
    if (B && d.t) Object.entries(d.t).forEach(([n, rows]) => {
      const L = B.lessons.find((l) => String(l.n) === String(n)); if (!L) return;
      const parts = []; rows.forEach(([a, who, zh, vi, py]) => { let t = parts.find((x) => x.a === a); if (!t) parts.push(t = { a, title: "", tv: "", ti: [], lines: [] }); t.lines.push({ who, zh, vi, py: py || [] }); });
      L.r = L.r || {}; L.r.texts = parts;
    });
  }
  // Dành cho Luyện ngữ pháp: điểm đã duyệt thì không tự nhặt thêm câu từ kho.
  const of = (zh) => G[zh] || null;
  const dropped = (zh) => DROP.has(zh);
  return { apply, of, dropped };
})();
