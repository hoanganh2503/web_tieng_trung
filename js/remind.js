// Nhắc học: người dùng chọn giờ, đến giờ mà hôm đó chưa học thì hiện thông báo (và thanh nhắc trong web).
// Web tĩnh không có máy chủ đẩy thông báo, nên nhắc hoạt động khi web đang mở (kể cả tab nền hoặc đã thêm vào màn hình chính).
// Mở lại web sau giờ nhắc mà vẫn chưa học thì nhắc bù một lần.
const Remind = (() => {
  const S = () => Core.S, st = () => (S().ui.remind = Object.assign({ on: false, time: "20:00", last: "" }, S().ui.remind || {}));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const supported = () => typeof Notification !== "undefined";
  const TIMES = ["06:30", "12:00", "19:00", "21:00"];
  async function swReg() { try { if ("serviceWorker" in navigator) return (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register("sw.js")); } catch (e) {} return null; }
  function toast(text, withGo) {
    document.getElementById("rm-toast")?.remove();
    const el = document.createElement("div"); el.id = "rm-toast"; el.className = "rm-toast";
    el.innerHTML = `<span>${esc(text)}</span>${withGo ? `<button type="button" class="primary" data-go="1">Học ngay</button>` : ""}<button type="button" class="rtool" data-x="1" aria-label="Đóng">×</button>`;
    el.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) { try { AppKit.actions.tab("learn"); } catch (er) {} el.remove(); } else if (e.target.closest("[data-x]")) el.remove(); });
    document.body.appendChild(el); setTimeout(() => el.remove(), withGo ? 25000 : 4000);
  }
  async function fire(title, body) {
    toast(body, true);
    if (supported() && Notification.permission === "granted") {
      try { const r = await swReg(); if (r && r.showNotification) return r.showNotification(title, { body, tag: "tdgame-remind" }); new Notification(title, { body, tag: "tdgame-remind" }); } catch (e) {}
    }
  }
  const message = () => { const si = Core.streakInfo(); return si.streak > 0 ? `Giữ lửa ${si.streak} ngày nào! Học một bài là xong.` : "Đến giờ học rồi, mình học một bài nhé!"; };
  function check() {
    const s = st(); if (!s.on) return;
    const today = Core.dayStr(), d = new Date(), [h, m] = String(s.time).split(":").map(Number);
    if (s.last === today || d.getHours() * 60 + d.getMinutes() < h * 60 + m) return;
    s.last = today; Core.save();
    if (Core.streakInfo().doneToday) return;
    fire((window.SITE || {}).name || "YiQiXue", message());
  }
  const render = () => { try { AppKit.refresh(); } catch (e) {} };
  function rowHtml() {
    const s = st(), perm = supported() ? Notification.permission : "unsupported";
    return `<div class="remind"><div class="rm-h"><b>${AppKit.ic("bell")} Nhắc học</b><button type="button" class="rtool ${s.on ? "on" : ""}" data-act="rm-toggle">${s.on ? "Đang bật" : "Đang tắt"}</button></div>
      ${s.on ? `<div class="rm-body"><div class="qchips">${TIMES.map((t) => `<button type="button" class="rtool ${s.time === t ? "on" : ""}" data-act="rm-time" data-v="${t}">${t}</button>`).join("")}</div>
        <div class="rm-pick"><label>Giờ nhắc <input id="rm-time" type="time" value="${esc(s.time)}"></label><button type="button" data-act="rm-save">Lưu giờ</button><button type="button" data-act="rm-test">Thử thông báo</button></div></div>` : ""}
      <small class="note">${perm === "denied" ? "Trình duyệt đang chặn thông báo, bạn vẫn thấy thanh nhắc trong web. Muốn nhận thông báo hệ thống hãy mở quyền thông báo cho trang này." : perm === "unsupported" ? "Thiết bị này không hỗ trợ thông báo hệ thống, bạn vẫn thấy thanh nhắc trong web." : "Đến giờ mà hôm đó bạn chưa học thì web nhắc. Nhắc hoạt động khi web đang mở (hoặc đã thêm vào màn hình chính); đóng hẳn trình duyệt thì không nhắc được."}</small></div>`;
  }
  function register() {
    const A = AppKit.actions;
    A["rm-toggle"] = async () => {
      const s = st();
      if (!s.on && supported() && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) {} }
      s.on = !s.on; if (s.on) { s.last = ""; swReg(); } Core.save(); render();
      if (s.on) toast(`Đã bật nhắc học lúc ${s.time}.`);
    };
    A["rm-time"] = (v) => { const s = st(); s.time = v; s.last = ""; Core.save(); render(); };
    A["rm-save"] = () => { const el = document.getElementById("rm-time"), v = el && el.value; if (!/^\d{2}:\d{2}$/.test(v || "")) return toast("Hãy chọn giờ hợp lệ."); const s = st(); s.time = v; s.last = ""; Core.save(); render(); toast(`Đã lưu: nhắc học lúc ${v}.`); };
    A["rm-test"] = async () => { if (supported() && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) {} } fire((window.SITE || {}).name || "YiQiXue", message()); };
    setInterval(check, 30000); document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); }); setTimeout(check, 3000);
    if (st().on) swReg();
  }
  return { rowHtml, register, check };
})();