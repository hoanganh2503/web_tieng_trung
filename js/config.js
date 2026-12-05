// Tên và logo web (một chỗ duy nhất): hiển thị ở màn đăng nhập, thanh trái, tiêu đề trang. Đổi tên chỉ cần sửa name ở đây, dòng <title> trong index.html và tệp manifest.webmanifest.
// Logo web (2026-11-28): mặt khỉ chibi (linh vật), viền sticker trắng. Favicon = logo.svg, icon app = icon-192/512.png.
window.SITE = {
  name: "YiQiXue", han: "一起学",
  logo: () => '<svg class="sitelogo" viewBox="0 -12 140 140" aria-hidden="true"><g transform="translate(0,3)" opacity=".18" fill="#5a3a22" stroke="#5a3a22" stroke-width="12" stroke-linejoin="round"><circle cx="22" cy="62" r="15"/><circle cx="118" cy="62" r="15"/><ellipse cx="70" cy="62" rx="48" ry="44"/></g><g fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"><circle cx="22" cy="62" r="15"/><circle cx="118" cy="62" r="15"/><ellipse cx="70" cy="62" rx="48" ry="44"/><path d="M58 22 Q63 10 70 19 Q76 8 82 22"/></g><circle cx="22" cy="62" r="15" fill="#a8743d" stroke="#5a3a22" stroke-width="2.6"/><circle cx="118" cy="62" r="15" fill="#a8743d" stroke="#5a3a22" stroke-width="2.6"/><circle cx="23" cy="62" r="8.5" fill="#ffd9b8"/><circle cx="117" cy="62" r="8.5" fill="#ffd9b8"/><ellipse cx="70" cy="62" rx="48" ry="44" fill="#b98049" stroke="#5a3a22" stroke-width="2.8"/><path d="M58 22 Q63 10 70 19 Q76 8 82 22" fill="#b98049" stroke="#5a3a22" stroke-width="2.6" stroke-linejoin="round"/><path d="M70 47 Q84 32 100 44 Q114 56 106 78 Q98 100 70 101 Q42 100 34 78 Q26 56 40 44 Q56 32 70 47Z" fill="#ffe3c6" stroke="#5a3a22" stroke-width="2.2"/><path d="M26 42 Q70 18 114 42 L112 51 Q70 29 28 51Z" fill="#ffc94d" stroke="#a06a10" stroke-width="2.4"/><path d="M34 42 Q70 24 106 42" fill="none" stroke="#fff1b8" stroke-width="2" stroke-linecap="round" opacity=".9"/><circle cx="70" cy="30" r="5.5" fill="#ff7a6b" stroke="#a06a10" stroke-width="2"/><circle cx="68.4" cy="28.4" r="1.6" fill="#fff"/><ellipse cx="40" cy="80" rx="7" ry="4.5" fill="#ff8f8f" opacity=".6"/><ellipse cx="100" cy="80" rx="7" ry="4.5" fill="#ff8f8f" opacity=".6"/><ellipse cx="70" cy="79" rx="3.6" ry="2.6" fill="#7a4a2a"/><path d="M43 68 Q53 58 63 68 M77 68 Q87 58 97 68" fill="none" stroke="#2a1a14" stroke-width="4.5" stroke-linecap="round"/><path d="M60 85 Q70 99 80 85 Z" fill="#5a2020" stroke="#5a3a22" stroke-width="1.8" stroke-linejoin="round"/><path d="M64 91 Q70 97 76 91 Q70 88 64 91Z" fill="#ff8a8a"/></svg>',
};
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