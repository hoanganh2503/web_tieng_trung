// Bản rút gọn YiQiXue: chỉ Luyện từ vựng (Flashcard) và Luyện nghe.
// Vào thẳng Luyện từ vựng; nút tài khoản ở thanh trái mở một bảng gọn (tên, email, đăng xuất) thay cho trang Cá nhân của bản đầy đủ.
(() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function acct() {
    if (document.getElementById("lite-acct")) return;
    const C = window.Cloud || {}, u = C.user, nick = (window.Core && Core.nick && Core.nick()) || "Bạn";
    const el = document.createElement("div"); el.id = "lite-acct"; el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet lite-acct" role="dialog" aria-label="Tài khoản">
      <div class="sheet-h"><b>Tài khoản</b><button type="button" class="rtool" data-x="1" aria-label="Đóng">✕</button></div>
      <div class="lite-acct-b">
        <p class="lite-nick">${esc(nick)}</p>
        <p class="note">${u ? "Đăng nhập bằng " + esc(u.email || "") + ". Tiến độ được lưu lên đám mây." : "Chưa đăng nhập. Tiến độ chỉ lưu trên máy này."}</p>
        ${u ? `<button type="button" class="btn" data-out="1">Đăng xuất</button>` : ""}
      </div></div>`;
    el.addEventListener("click", async (e) => {
      if (e.target === el || e.target.closest("[data-x]")) return el.remove();
      if (e.target.closest("[data-out]")) { try { await C.signOut(); } catch (er) {} location.reload(); }
    });
    document.body.appendChild(el);
  }
  const boot = () => {
    try {
      if (window.AppKit && AppKit.actions) { AppKit.actions["lite-acct"] = acct; AppKit.actions.tab("flash"); }
    } catch (e) {}
  };
  if (document.readyState === "complete") setTimeout(boot, 0); else window.addEventListener("load", () => setTimeout(boot, 0));
})();
