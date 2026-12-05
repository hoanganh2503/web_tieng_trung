// Tranh nhỏ vẽ tay cho các bộ câu theo chủ đề của Gõ câu (cùng phong cách js/pics.js). Dùng: TPIC.get("dulich").
window.TPIC = (() => {
  const L = 'stroke="#5b4636" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"';
  const W = (b) => `<svg class="pic" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${b}</svg>`;
  const P = {
    // Du lịch: vali có nhãn và quai xách
    dulich: W(`<path d="M12 9V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" ${L}/><rect x="5" y="9" width="22" height="17" rx="3.5" fill="#f08a7a" ${L}/><path d="M11 9v17M21 9v17" stroke="#5b4636" stroke-width="1.2"/><rect x="13" y="14" width="6" height="5" rx="1.4" fill="#fff8e6" ${L}/><circle cx="24.5" cy="5.5" r="2.3" fill="#f7d154" ${L}/>`),
    // Nhà hàng: bát mì có đũa
    nhahang: W(`<path d="M4.5 15h23a11.5 9 0 0 1-23 0z" fill="#8fb8f0" ${L}/><path d="M7 15c1-3 4-4.5 9-4.5s8 1.5 9 4.5z" fill="#f7d154" ${L}/><path d="M11 13l1.4-1.4M16 12.6v-1.6M21 13l-1.4-1.4" stroke="#fff8e6" stroke-width="1.3" stroke-linecap="round"/><path d="m18 9 8-6M21 10l7-5" stroke="#d98b4e" stroke-width="1.5" stroke-linecap="round"/><path d="M11 27h10" stroke="#5b4636" stroke-width="1.4" stroke-linecap="round"/>`),
    // Mua sắm: túi mua sắm quai xách
    muasam: W(`<path d="M11 10V8a5 5 0 0 1 10 0v2" fill="none" ${L}/><path d="M6 10.5h20l-1.5 15a2 2 0 0 1-2 1.8h-13a2 2 0 0 1-2-1.8z" fill="#f4a6b8" ${L}/><circle cx="16" cy="19" r="3.4" fill="#fff8e6" ${L}/><path d="M14.6 19l1 1 1.9-2" fill="none" stroke="#4fae7b" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`),
    // Y tế: hộp cứu thương chữ thập
    yte: W(`<path d="M12 9V7.5A1.5 1.5 0 0 1 13.5 6h5A1.5 1.5 0 0 1 20 7.5V9" fill="none" ${L}/><rect x="4" y="9" width="24" height="17" rx="3.5" fill="#fff8e6" ${L}/><path d="M16 12.5v10M11 17.5h10" stroke="#e5534b" stroke-width="3.4" stroke-linecap="round"/>`),
    // Nhà cửa: ngôi nhà mái đỏ có cửa
    nhacua: W(`<path d="M5 15 16 5l11 10z" fill="#f08a7a" ${L}/><path d="M7.5 14v12.5h17V14" fill="#fff8e6" ${L}/><rect x="13" y="18" width="6" height="8.5" rx="1.4" fill="#8fb8f0" ${L}/><rect x="21.5" y="6.5" width="3" height="5" fill="#c9b9a6" ${L}/><circle cx="17.8" cy="22.5" r=".7" fill="#5b4636"/>`),
    // Thời tiết: mặt trời ló sau đám mây
    thoitiet: W(`<circle cx="21" cy="11" r="5.2" fill="#f7d154" ${L}/><path d="M21 2.5v2M28.5 11h2M27 5l-1.4 1.4M14.5 5l1.4 1.4" stroke="#f59a4a" stroke-width="1.5" stroke-linecap="round"/><path d="M8.5 25a5 5 0 0 1-.4-10 6 6 0 0 1 11.3 1.4A4.3 4.3 0 0 1 19.5 25z" fill="#ffffff" ${L}/><path d="M11 28l-1 2M16 28l-1 2" stroke="#8fb8f0" stroke-width="1.5" stroke-linecap="round"/>`),
    // Giao thông: xe buýt nhìn ngang
    giaothong: W(`<rect x="3.5" y="7" width="25" height="16" rx="4" fill="#f7d154" ${L}/><rect x="6" y="10" width="6" height="5.5" rx="1.2" fill="#dff0ff" ${L}/><rect x="13.5" y="10" width="6" height="5.5" rx="1.2" fill="#dff0ff" ${L}/><rect x="21" y="10" width="5" height="5.5" rx="1.2" fill="#dff0ff" ${L}/><path d="M3.5 19h25" stroke="#5b4636" stroke-width="1.1"/><circle cx="9.5" cy="24" r="3" fill="#5b4636"/><circle cx="22.5" cy="24" r="3" fill="#5b4636"/><circle cx="9.5" cy="24" r="1.1" fill="#c9b9a6"/><circle cx="22.5" cy="24" r="1.1" fill="#c9b9a6"/>`),
    // Ngân hàng: thẻ và đồng xu
    nganhang: W(`<rect x="3.5" y="8" width="21" height="14" rx="3" fill="#8fb8f0" ${L}/><path d="M3.5 12.5h21" stroke="#5b4636" stroke-width="2.6"/><path d="M7 18h6" stroke="#fff8e6" stroke-width="1.6" stroke-linecap="round"/><circle cx="23.5" cy="21.5" r="6" fill="#f7d154" ${L}/><path d="M23.5 18.5v6M21.5 20.2c.7-1 3.3-1 4 0M21.5 23c.7 1 3.3 1 4 0" fill="none" stroke="#5b4636" stroke-width="1.1" stroke-linecap="round"/>`),
    // Hẹn hò: phong bì có trái tim
    henho: W(`<rect x="4" y="9" width="24" height="17" rx="3" fill="#fff8e6" ${L}/><path d="m4.5 10.5 11.5 9 11.5-9" fill="none" ${L}/><path d="M16 5.5c1-2.2 4.6-2.2 4.6.6 0 2.2-2.6 3.4-4.6 5.2-2-1.8-4.6-3-4.6-5.2 0-2.8 3.6-2.8 4.6-.6z" fill="#f08a7a" ${L}/>`),
    // Cảm xúc: mặt cười má hồng
    camxuc: W(`<circle cx="16" cy="16" r="12" fill="#f7d154" ${L}/><circle cx="11.5" cy="14" r="1.5" fill="#5b4636"/><circle cx="20.5" cy="14" r="1.5" fill="#5b4636"/><path d="M10.5 19.5c1.6 3 9.4 3 11 0" fill="none" ${L}/><circle cx="8.5" cy="18.5" r="2" fill="#f4a6b8" fill-opacity=".8"/><circle cx="23.5" cy="18.5" r="2" fill="#f4a6b8" fill-opacity=".8"/>`),
    // Sự kiện: hộp quà có nơ
    sukien: W(`<rect x="5" y="13" width="22" height="14" rx="2.5" fill="#c9b6f0" ${L}/><rect x="4" y="9.5" width="24" height="5.5" rx="2" fill="#f08a7a" ${L}/><path d="M16 9.5V27" stroke="#f7d154" stroke-width="3"/><path d="M16 9.5C13 4 8.5 5.5 10.5 8.5S15 9.5 16 9.5zM16 9.5c3-5.5 7.5-4 5.5-1S17 9.5 16 9.5z" fill="#f7d154" ${L}/>`),
    // Thuê nhà: chìa khóa treo thẻ nhà
    thuenha: W(`<circle cx="10" cy="11" r="5.5" fill="#f7d154" ${L}/><circle cx="10" cy="11" r="1.8" fill="#fff8e6" ${L}/><path d="m14 14.5 12 12M21 21.5l3-3M24 24.5l2.5-2.5" fill="none" stroke="#5b4636" stroke-width="2.6" stroke-linecap="round"/><path d="m14 14.5 12 12M21 21.5l3-3" fill="none" stroke="#f7d154" stroke-width="1.2" stroke-linecap="round"/><path d="M5 26.5 9 23l4 3.5v3.5H5z" fill="#fff8e6" ${L}/>`),
    // Văn phòng: cặp tài liệu
    vanphong: W(`<path d="M12 9V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" ${L}/><rect x="4" y="9" width="24" height="17" rx="3" fill="#c98f5c" ${L}/><path d="M4 16h24" stroke="#5b4636" stroke-width="1.2"/><rect x="13.5" y="14" width="5" height="4.5" rx="1.2" fill="#f7d154" ${L}/><path d="M8 5.5h5" stroke="#8fb8f0" stroke-width="1.6" stroke-linecap="round"/>`),
    // Email: thư có cánh bay
    email: W(`<rect x="4" y="10" width="19" height="14" rx="2.5" fill="#ffffff" ${L}/><path d="m4.5 11.5 9 7 9-7" fill="none" ${L}/><path d="m23 12 6-3-1.6 7.5z" fill="#8fb8f0" ${L}/><path d="M26 18.5l-4 2.5" stroke="#8fb8f0" stroke-width="1.5" stroke-linecap="round"/><path d="M5 27h8M3.5 24h4" stroke="#c9b9a6" stroke-width="1.4" stroke-linecap="round"/>`),
    // Họp hành: bảng trình chiếu có biểu đồ
    hop: W(`<rect x="4" y="5" width="24" height="16" rx="2.5" fill="#ffffff" ${L}/><rect x="8" y="13" width="3.4" height="5" rx=".8" fill="#8fb8f0"/><rect x="13.5" y="10" width="3.4" height="8" rx=".8" fill="#7cc79a"/><rect x="19" y="8" width="3.4" height="10" rx=".8" fill="#f7d154"/><path d="M16 21v4M10 27.5l6-2.5 6 2.5" fill="none" ${L}/>`),
    // Phỏng vấn: hồ sơ có bút và ảnh
    phongvan: W(`<rect x="6" y="4.5" width="18" height="23" rx="3" fill="#ffffff" ${L}/><circle cx="12" cy="11.5" r="2.7" fill="#f6c9a0" ${L}/><path d="M7.8 18.5c.4-2.4 2-3.4 4.2-3.4s3.8 1 4.2 3.4z" fill="#8fb8f0" ${L}/><path d="M18 10h4M18 13.5h4M9 22.5h11" stroke="#c9b9a6" stroke-width="1.5" stroke-linecap="round"/><path d="m21 27 7-8.5 2.4 1.8-7 8.5-3 .6z" fill="#f4d35e" ${L}/>`),
    // Đàm phán: cán cân
    damphan: W(`<path d="M16 5v20M10 27h12" stroke="#5b4636" stroke-width="2" stroke-linecap="round"/><path d="M5 10h22" stroke="#5b4636" stroke-width="1.8" stroke-linecap="round"/><path d="m5 10-3 8a3.6 3.6 0 0 0 6 0zM27 10l-3 8a3.6 3.6 0 0 0 6 0z" fill="#f7d154" ${L}/><circle cx="16" cy="5" r="2" fill="#f08a7a" ${L}/>`),
    // Networking: ba người nối nhau
    networking: W(`<circle cx="16" cy="8.5" r="3.6" fill="#f6c9a0" ${L}/><circle cx="7.5" cy="20" r="3.4" fill="#f6c9a0" ${L}/><circle cx="24.5" cy="20" r="3.4" fill="#f6c9a0" ${L}/><path d="M11 17l3-5M21 17l-3-5M11.5 21h9" stroke="#8fb8f0" stroke-width="1.6" stroke-linecap="round"/><path d="M2.5 28c.4-3.4 2.4-5 5-5s4.6 1.6 5 5zM19.5 28c.4-3.4 2.4-5 5-5s4.6 1.6 5 5zM10.4 17c.5-2.4 2.4-3.4 5.6-3.4s5 1 5.6 3.4z" fill="#f08a7a" ${L}/>`),
    // Marketing: loa phát thanh
    marketing: W(`<path d="M5 13h5l11-6v18l-11-6H5z" fill="#f08a7a" ${L}/><path d="M10 19l1.5 7h3.5l-1-5.5" fill="#f7d154" ${L}/><path d="M24 11.5a6 6 0 0 1 0 9M27 8a10.5 10.5 0 0 1 0 16" fill="none" stroke="#8fb8f0" stroke-width="1.8" stroke-linecap="round"/>`),
    // IT: màn hình có dấu mã
    it: W(`<rect x="3.5" y="5" width="25" height="17" rx="3" fill="#8fb8f0" ${L}/><rect x="6" y="7.5" width="20" height="12" rx="1.5" fill="#2f3b52"/><path d="m11 11-3 3 3 3M21 11l3 3-3 3M17.5 10l-3 8" fill="none" stroke="#7cc79a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 27h8M16 22v5" stroke="#5b4636" stroke-width="1.5" stroke-linecap="round"/>`),
    // Tài chính: máy tính bỏ túi
    taichinh: W(`<rect x="6" y="3.5" width="20" height="25" rx="3.5" fill="#c9b6f0" ${L}/><rect x="9" y="7" width="14" height="6" rx="1.4" fill="#dff0ff" ${L}/><g fill="#fff8e6"><circle cx="11.5" cy="17.5" r="1.7"/><circle cx="16" cy="17.5" r="1.7"/><circle cx="20.5" cy="17.5" r="1.7"/><circle cx="11.5" cy="22.5" r="1.7"/><circle cx="16" cy="22.5" r="1.7"/></g><rect x="19" y="20.8" width="3.6" height="5.2" rx="1.7" fill="#f7d154" ${L}/>`),
    // Giáo dục: mũ cử nhân trên quyển sách
    giaoduc: W(`<rect x="6" y="19" width="20" height="7" rx="1.8" fill="#f6b26b" ${L}/><path d="M9 19v-2h14v2" fill="#fff8e6" ${L}/><path d="M16 5.5 4.5 11 16 16.5 27.5 11z" fill="#4a5d8a" ${L}/><path d="M9.5 13.5v3.4c0 1.2 2.9 2.4 6.5 2.4s6.5-1.2 6.5-2.4v-3.4" fill="#6b82b8" ${L}/><path d="M27.5 11v5.5" stroke="#f7d154" stroke-width="1.5" stroke-linecap="round"/>`),
    // Lộ trình: bậc thang lên cờ
    road: W(`<path d="M4 26h7v-5h7v-5h7v-5h3" fill="none" stroke="#5b4636" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 26h7v-5h7v-5h7v-5h3" fill="none" stroke="#7cc79a" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 5v8" stroke="#5b4636" stroke-width="1.5" stroke-linecap="round"/><path d="M26.5 5.5h4.5l-1.4 2 1.4 2h-4.5z" fill="#f08a7a" ${L}/>`),
  };
  return { get: (k) => P[k] || "", all: () => Object.keys(P) };
})();
