// Tên và logo web (một chỗ duy nhất): hiển thị ở màn đăng nhập, thanh trái, tiêu đề trang. Đổi tên chỉ cần sửa name ở đây, dòng <title> trong index.html và tệp manifest.webmanifest.
// Logo web (2026-12-05, bản PandaGo): gấu trúc đội lá tre trên huy hiệu tròn xanh trời. Favicon = logo.svg, icon app = icon-192/512.png.
window.SITE = {
  name: "PandaGo", han: "熊猫学",
  logo: () => '<svg class="sitelogo" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="62" r="54" fill="#1f9be8"/><circle cx="60" cy="58" r="54" fill="#33b5ff" stroke="#fff" stroke-width="6"/><path d="M14 74 Q60 104 106 74 Q100 108 60 112 Q20 108 14 74Z" fill="#69c93f"/><circle cx="34" cy="38" r="14" fill="#2b2d3f"/><circle cx="86" cy="38" r="14" fill="#2b2d3f"/><circle cx="34" cy="38" r="6" fill="#4a4d66"/><circle cx="86" cy="38" r="6" fill="#4a4d66"/><ellipse cx="60" cy="64" rx="37" ry="33" fill="#fff" stroke="#2b2d3f" stroke-width="3.5"/><ellipse cx="45" cy="62" rx="10" ry="13" transform="rotate(-28 45 62)" fill="#2b2d3f"/><ellipse cx="75" cy="62" rx="10" ry="13" transform="rotate(28 75 62)" fill="#2b2d3f"/><circle cx="46.5" cy="60.5" r="4.6" fill="#fff"/><circle cx="73.5" cy="60.5" r="4.6" fill="#fff"/><circle cx="47.5" cy="61.5" r="2.4" fill="#2b2d3f"/><circle cx="72.5" cy="61.5" r="2.4" fill="#2b2d3f"/><ellipse cx="60" cy="74" rx="5.5" ry="3.8" fill="#2b2d3f"/><path d="M53 80 Q60 87 67 80" fill="none" stroke="#2b2d3f" stroke-width="3" stroke-linecap="round"/><ellipse cx="36" cy="78" rx="6" ry="3.8" fill="#ff8fb1" opacity=".75"/><ellipse cx="84" cy="78" rx="6" ry="3.8" fill="#ff8fb1" opacity=".75"/><path d="M60 33 C55 20 64 10 78 9 C76 22 70 30 60 33Z" fill="#4cc93f" stroke="#2a8a22" stroke-width="2.5" stroke-linejoin="round"/><path d="M61 31 Q67 21 75 13" fill="none" stroke="#2a8a22" stroke-width="2" stroke-linecap="round"/></svg>',
};
// Các mục đang mở cho người dùng (id tab trong js/app.js TABS). Mục khác bị ẩn khỏi menu; lệnh mở mục ẩn sẽ đưa về mục đầu tiên.
// Đầy đủ: learn path flash gram read pron type dict video shop feed room me. Để [] hoặc xoá dòng này = hiện tất cả.
window.PG_TABS = ["flash", "pron"];
// Địa chỉ gốc của âm thanh (audiopack/, audio/thi/, audio_msu/, audiogt/). Để "" = đọc từ chính web này (Netlify).
// Điền địa chỉ công khai của kho Cloudflare R2, ví dụ "https://pub-xxxx.r2.dev/" (có dấu / cuối) = đọc từ R2; lỗi thì tự quay về Netlify.
window.AUDIO_BASE = "https://pub-d2f827d4b3404a19b342b7ba95ae8407.r2.dev/";
// Cấu hình đăng nhập và lưu tiến độ lên đám mây (Supabase, có gói miễn phí).
// Để trống thì web vẫn chạy bình thường và chỉ lưu tiến độ trên máy người chơi.
window.CLOUD_CONFIG = {
  url: "https://hfpbemjzeixrzuggslgk.supabase.co",
  anonKey: "sb_publishable_qo7vlJ8jvbcmnDzGfYa0tA_Ciwndzc8",
};
// Nút ủng hộ (hiện ở tab Cá nhân). Điền thông tin của bạn. Nếu để trống, nút vẫn hiện nhưng báo chưa cài thông tin.
//  - qrImage: đường dẫn ảnh mã QR của bạn đặt trong thư mục web, ví dụ "img/qr.png" (ưu tiên nếu có)
//  - hoặc bank (mã ngân hàng viết tắt, ví dụ "VCB", "MB", "TCB", "ACB") + account (số tài khoản) + name (tên chủ tài khoản)
//    thì web tự tạo mã QR chuyển khoản VietQR cho người ủng hộ quét.
window.DONATE = {
  title: "Ủng hộ tác giả",
  message: "",
  qrImage: "",
  bank: "VCB",
  account: "9763631433",
  name: "PHAN LE HOANG DUY",
  note: "Ung ho web hoc tieng Trung",
};
// Hai gói cá nhân (hiện ở trang Quyền lợi). Giá tính bằng đồng. Sửa tự do.
//  - names: tên hai gói. tier 1 = Hành Giả (vai trò "vip" trên máy chủ), tier 2 = Đại Thánh (vai trò "vip2"). Cần chạy supabase-goi.sql một lần.
//  - plans: mỗi dòng là một gói bán. tier là bậc (1 hoặc 2), days là số ngày. Muốn thêm gói 3 tháng: thêm { id: "hg3", tier: 1, name: "Hành Giả · 3 tháng", price: 99000, days: 90, note: "Tiết kiệm" }
//  - contact: cách học sinh liên hệ bạn sau khi chuyển khoản (ví dụ "Zalo 09xx xxx xxx" hoặc link Facebook)
// VIP_OFF = true: web miễn phí hoàn toàn, không bán gói, không khóa tính năng, không hiện huy hiệu gói. Muốn bán lại: đặt false, điền plans, bật FREEMIUM.on.
window.VIP_OFF = true;
window.VIP_PLANS = {
  contact: "Zalo 0763631433",
  names: { 1: "Hành Giả", 2: "Đại Thánh" },
  plans: [
    // { id: "hg1", tier: 1, name: "Hành Giả · 1 tháng", price: 25000, days: 30, note: "" },
    // { id: "dt1", tier: 2, name: "Đại Thánh · 1 tháng", price: 49000, days: 30, note: "Có mọi quyền lợi của Hành Giả" },
  ],
};
// Email chủ ứng dụng: đăng nhập bằng email này thì hiện sẵn Bảng điều khiển chủ (quyền thật trên máy chủ vẫn do supabase-dacquyen.sql cấp)
window.OWNER_EMAIL = "hoangduy040705@gmail.com";
// Bạn máy trên bảng xếp hạng (người chơi giả cho bảng bớt vắng).
//  - on: false để tắt hẳn bạn máy. xp: hệ số nhân điểm EXP của họ (1 = như cũ, 0.5 = một nửa, 0.2 = thấp hơn nhiều). Tăng hoặc giảm tùy ý.
window.BOTS_CFG = { on: true, xp: 0.35 };
// Giới hạn cho người dùng miễn phí. on: false để tắt hết giới hạn.
//  - dailyPlays: số lượt ôn tập trong Unit mỗi ngày của người miễn phí. tierPlays: số lượt của từng gói (1 = Hành Giả); gói không ghi ở đây thì không giới hạn (Đại Thánh).
//  - freeUnits: số Unit đầu tiên của mỗi cấp mà người miễn phí được học. Cấp không ghi thì học hết. Số 0 là khoá cả cấp.
//  - unitTier: gói tối thiểu để học hết các Unit của cấp đó (1 = Hành Giả, 2 = Đại Thánh).
//  - thiTier: gói tối thiểu để vào Luyện thi HSK từng cấp; hskkTier: như vậy cho HSKK sơ, trung, cao; sayTier: chế độ Tự nói.
//  - dailyGold: vàng nhận mỗi ngày theo gói.
window.FREEMIUM = {
  on: false, dailyPlays: 10, tierPlays: { 1: 30 },
  // quota: tỉ lệ đề thi thử / bộ luyện được làm theo bậc (0 = người thường, 1 = Hành Giả, 2 = Đại Thánh). Ví dụ HSK có 30 đề: thường 10, Hành Giả 20, Đại Thánh 30.
  quota: { 0: 1 / 3, 1: 2 / 3, 2: 1 },
  // sayDaily: số lượt Tự nói mỗi ngày; bậc không ghi thì không giới hạn.
  sayDaily: { 0: 3, 1: 15 },
  freeUnits: { 3: 6, 4: 4, 5: 2, 6: 2, 7: 2 },
  unitTier: { 3: 1, 4: 1, 5: 2, 6: 2, 7: 2 },
  thiTier: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2 },
  hskkTier: { so: 1, trung: 1, cao: 2 },
  sayTier: 1,
  dailyGold: { 0: 20, 1: 50, 2: 100 },
};