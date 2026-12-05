// Service worker: (1) hiện thông báo nhắc học và mở lại web khi bấm; (2) lưu sẵn mã nguồn và dữ liệu để lần sau mở web nhanh hơn.
// Đổi CACHE mỗi lần đăng bản mới để máy người dùng bỏ bản cũ. Âm thanh (mp3) không lưu ở đây, trình duyệt tự lo.
const CACHE = "tkx20261128bt4";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const r = e.request; if (r.method !== "GET" || r.headers.has("range")) return;
  const u = new URL(r.url), same = u.origin === location.origin;
  if (!same && !/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(u.hostname)) return;   // không đụng vào Supabase và các dịch vụ khác
  if (same && /\.(mp3|mp4|wav|ogg|m4a|webm|bin)$/i.test(u.pathname)) return;
  if (r.mode === "navigate") {   // trang chính: ưu tiên bản mới từ mạng, mất mạng thì dùng bản đã lưu
    e.respondWith(fetch(r).then((res) => { const c = res.clone(); caches.open(CACHE).then((ca) => ca.put(r, c)); return res; }).catch(() => caches.match(r).then((m) => m || caches.match("./index.html"))));
    return;
  }
  // Còn lại: trả bản đã lưu ngay (rất nhanh), đồng thời tải bản mới ngầm cho lần sau
  e.respondWith(caches.open(CACHE).then((ca) => ca.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res && res.status === 200) ca.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./");
  }));
});