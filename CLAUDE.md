# CLAUDE.md — YiQiXue 一起学 (bản đầy đủ, theme "Sticker")

Người dùng nói tiếng Việt → trả lời bằng tiếng Việt.

## Repo này là gì
- Bản sao **đầy đủ chức năng** của web học tiếng Trung **YiQiXue** (https://yiqixue.pages.dev, HSK 1–6): Trang chủ, Lộ trình, Luyện từ vựng (Flashcard), Ngữ pháp, Đọc & dịch, Phát âm, Gõ câu / Luyện nghe, Từ điển, Video, Cửa hàng, Blog, Phòng chơi, Cá nhân, minigame, thi thử HSK…
- Khác web gốc **chỉ ở giao diện**: theme riêng "Sticker" (`css/theme.css`) để không trùng với web chính.
- Mã nguồn tải từ yiqixue.pages.dev ngày 2026-12-05 (không có repo gốc trên máy). Lịch sử: commit đầu `c8af2e2` là bản rút gọn (chỉ Flashcard + Luyện nghe, có `js/lite.js`, `css/lite.css` và bản vá trong app/learn/flash/authgate.js) — đã bỏ, thay bằng bản đầy đủ.
- Mục tiêu vận hành: ~50 người dùng, chi phí thấp nhưng ổn định.

## Kiến trúc
- SPA JS thuần, **không có build step**. `index.html` nạp ~150 `<script>` theo thứ tự; module là biến global (`Core`, `AppKit`, `Flash`, `Study`, `GramLab`, `Dict`, `Cloud`, `AuthGate`, `Fx`, `Skins`…). Lưu ý: `const X` cấp script **không nằm trên `window`** (vd. `Cloud`) → dùng `typeof Cloud !== "undefined"`.
- `js/app.js` (~400KB): điều hướng — `TABS`, `TAB_ROOT`, `actions`, `curTab`, `show(crumbs, body)`; `AppKit.actions.tab(id)` để chuyển tab.
- `js/config.js`: `SITE`, `AUDIO_BASE` (R2), `CLOUD_CONFIG {url, anonKey}` (Supabase). **Để trống `CLOUD_CONFIG` ⇒ không có màn đăng nhập**, tiến độ chỉ lưu trên máy.
- Supabase dùng chung với web chính (cùng tài khoản, đồng bộ tiến độ). Bảng chính: `progress`, `leaderboard`, `friends` + nhiều RPC (feed, mail, rooms…).
- **Thiết kế DB**: `db/schema.sql` (27 bảng + RLS + 34 RPC, dựng lại từ cách code gọi Supabase — file SQL gốc không công khai; dùng cho project Supabase mới) và `db/yiqixue.dbml` (dán vào dbdiagram.io). Sửa bảng/RPC thì cập nhật cả hai file.
- Audio: ~37.700 mp3 ở `AUDIO_BASE` (`audio/`, `audiopack/`, `audiogt/`, `audionew/`). CORS R2 chỉ cho `https://yiqixue.pages.dev`; tên miền khác web tự chuyển sang tải từng mp3.
- Dữ liệu nạp lười: `data/hsk{n}.js`, `data/cvd/*` (CVDICT ~40MB), `data/dictp1-2.js`, `data/gram_extra*.js`, `data/dictx.js`, `data/msu_ex.js`, `data/topic-sents.js`, `js/videolist.js`, `js/subs/<id>.js`; ảnh đề thi HSK ở `img/thi/*.webp` (~5.600 file, ~80MB).
- 404 có sẵn từ web gốc (bỏ qua được, code tự xử lý): `data/hsk5/6/7.js`, `data/unit-sents-h*.js`, `data/thanhngu.js`, `js/videoquiz*.js`, `js/subs/*`, `img/qr.png`.

## Theme "Sticker" (`css/theme.css`)
- Nạp **sau cùng** trong `index.html` (+ font Google "Baloo 2"). Không sửa CSS gốc; mọi chỉnh giao diện làm trong file này.
- Nền xanh trời chấm bi; thẻ trắng viền mực `--ink`/`--edge` + bóng đổ cứng; nút kẹo bấm lún; chọn = vàng `--gold`; nút chính = san hô `--red`; bỏ băng keo dán và ảnh nền Skins (`#bgfx`).
- Biến màu dùng `!important` vì `Skins.js` gắn màu inline lên `<html>` theo giao diện người dùng chọn (đồng bộ từ web chính). Có bản tối (`data-theme="dark"`).
- Khi CSS gốc có `!important` cụ thể hơn (vd. `.shopcard[data-rar]`), viết selector cụ thể hơn (`#app .shopcard[data-rar]`).
- Đổi CSS/JS → tăng `?v=` tương ứng trong `index.html` (trình duyệt + service worker `sw.js` cache mạnh).

## Chạy & test
- `python -m http.server 8000` tại thư mục gốc → http://localhost:8000 (mở file trực tiếp không chạy).
- Playwright (Python có sẵn): chặn `**/js/config.js*` và thay `url` Supabase bằng `""` để vượt màn đăng nhập; hoặc giả lập Supabase bằng `page.route(SUPABASE_URL + "/**")` để test đăng ký/đăng nhập. Duyệt tab bằng `AppKit.actions.tab('<id>')`; xoá `#tour`/`.sheet-bg` nếu che màn. Chạy Python với `-I` thì thêm `sys.stdout.reconfigure(encoding="utf-8")`.
- Deploy: Cloudflare Pages (`npx wrangler pages deploy .` hoặc kéo thả). Không commit `.wrangler/`. Pages giới hạn 20.000 file, 25MB/file — repo ~6.400 file, ~143MB, ổn.

## Hạ tầng & chi phí (đã chốt)
- Cloudflare Pages + Supabase + R2 + YouTube nhúng; không cần VPS. 50 người nằm trong gói Free; chi phí gần như chỉ tên miền (~270k/năm).
- Supabase Free: tạm dừng nếu một tuần ít hoạt động, không backup tự động → backup định kỳ bằng GitHub Actions; cần thì lên Pro (25 USD/tháng).
- `pub-...r2.dev` không dành cho production → nên gắn tên miền riêng cho bucket.
- Nguồn audio miễn phí: Google TTS, Azure, MeloTTS, Tatoeba. Video: chỉ nhúng YouTube.

## Việc còn mở
- [ ] Test với Supabase thật (đăng nhập, đồng bộ tiến độ với web chính).
- [ ] Thêm tên miền mới vào CORS bucket R2 (AllowedOrigins) để tải gói audio gộp.
- [ ] Logo/linh vật (khỉ) vẫn giống web chính — có thể vẽ mới nếu muốn tách thương hiệu.
- [ ] Rà theme ở các màn sâu chưa xem: từng minigame, thi thử HSK, phòng chơi online, cửa hàng (tab khác), blog khi đã đăng nhập.
- [ ] Lỗi có sẵn từ bản gốc: các file 404 ở trên; ô biểu tượng màn "Ôn từ đến hạn" bị chữ tràn.
