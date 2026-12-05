// Màn đăng nhập / đăng ký chắn trước web: chưa đăng nhập thì chưa vào được nội dung. Có "Ghi nhớ đăng nhập" để lần sau vào thẳng.
// Nếu web chưa cấu hình đăng nhập (không có Supabase) thì không chắn, web chạy như bản dùng một mình trên máy.
const AuthGate = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const REM = "tdgame.remember", SESS = "tdgame.sess", DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // bản thử trên máy: luôn nhớ đăng nhập
  let el = null, mode = "in", started = false, ready = false, hold = false;
  const lantern = (c) => `<svg viewBox="0 0 80 114" class="ag-ln"><rect x="34" y="0" width="12" height="8" rx="3" fill="#6a4a10"/><rect x="22" y="6" width="36" height="9" rx="3" fill="#c9962b" stroke="#6a4a10" stroke-width="1.4"/><path d="M22 15 Q-2 58 22 99 H58 Q82 58 58 15Z" fill="${c}" stroke="#5a1a10" stroke-width="2"/><path d="M30 16 Q12 58 30 98 M40 15 V99 M50 16 Q68 58 50 98" fill="none" stroke="#5a1a10" stroke-width="1.5" opacity=".4"/><rect x="22" y="98" width="36" height="9" rx="3" fill="#c9962b" stroke="#6a4a10" stroke-width="1.4"/><path d="M40 107V114M34 107V113M46 107V113" stroke="#e0b13a" stroke-width="2" stroke-linecap="round"/></svg>`;
  const mascot = () => { try { const id = ((Core.S.ui.shop || {}).mascot) || "gautruc"; return Fx.face(id); } catch (e) { return ""; } };
  const lock = (on) => document.documentElement.classList.toggle("auth-locked", on);
  // Phần giới thiệu bên trái màn đăng nhập (kiểu trang chào: tiêu đề lớn, câu mẫu, các thẻ tính năng dán băng keo)
  const FEATS = [["打", "Gõ câu", "Gõ pinyin theo câu, sai đâu biết đó", "pink"], ["词", "Từ vựng", "Thẻ ôn ngắt quãng, nhớ lâu hơn", "blue"], ["语", "Ngữ pháp", "Lộ trình từng điểm, có ví dụ", "lemon"], ["考", "Đề thi HSK", "Làm đề thật, chấm điểm ngay", "green"], ["看", "Video", "Học qua video, nghe và nhại theo", "lav"], ["玩", "Phòng chơi", "Chơi cùng bạn bè, đua bảng xếp hạng", "peach"]];
  const DEMO = [["wǒ", "我", "Đại từ"], ["xǐhuan", "喜欢", "Động từ"], ["xué", "学", "Động từ"], ["Zhōngwén", "中文", "Danh từ"]];
  const hero = () => `<section class="ag-hero" aria-label="Giới thiệu">
      <span class="ag-pill">Học tiếng Trung · HSK 1 đến 6</span>
      <h2 class="ag-h">Học tiếng Trung <mark>mỗi ngày</mark>, <br>vui như chơi game</h2>
      <p class="ag-sub">Gõ câu, từ vựng, ngữ pháp, đề thi HSK và phòng chơi cùng bạn bè. Tất cả gói gọn trong một web.</p>
      <div class="ag-demo"><div class="ag-dw">${DEMO.map(([py, hz, wc]) => `<span><small>${wc}</small><i>${py}</i><b>${hz}</b></span>`).join("")}<span class="ag-dp"><b>。</b></span></div><p>Tôi thích học tiếng Trung.</p></div>
      <div class="ag-feats">${FEATS.map(([hz, t, d, c], i) => `<div class="ag-ft" style="--c:var(--t-${c});--r:${[-2, 1.5, -1, 2, -1.5, 1][i]}deg"><b>${hz}</b><div><strong>${t}</strong><small>${d}</small></div></div>`).join("")}</div>
    </section>`;
  function build() {
    el = document.createElement("div"); el.id = "authgate";
    el.innerHTML = `<div class="ag-sky"><i class="ag-moon"></i><span class="ag-l l1">${lantern("#d4401f")}</span><span class="ag-l l2">${lantern("#e8a020")}</span><span class="ag-l l3">${lantern("#c0392b")}</span><span class="ag-l l4">${lantern("#e8702a")}</span>
      <svg class="ag-mt" viewBox="0 0 600 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 160V90l80-52 70 40 90-60 100 70 80-40 90 50 90-34v96z" fill="#1c1238"/><path d="M0 160V118l110-40 90 36 110-44 100 48 190-30v72z" fill="#120a28"/></svg></div>
      <div class="ag-wrap">${hero()}<div class="ag-card" role="dialog" aria-label="Đăng nhập"><div class="ag-body"></div></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", onClick); el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); submit(); } });
    return el;
  }
  function view() {
    const b = el.querySelector(".ag-body"), up = mode === "up", msg = Cloud.message || "";
    if (!ready) { b.innerHTML = `<div class="ag-brand"><span class="seal logo">${(window.SITE || {}).logo ? SITE.logo() : ""}</span><div><h1>${esc((window.SITE||{}).name||"YiQiXue")}</h1><small>${esc((window.SITE||{}).han||"")}</small></div></div><p class="ag-load">Đang tải…</p>`; return; }
    b.innerHTML = `<div class="ag-brand"><span class="seal logo">${(window.SITE || {}).logo ? SITE.logo() : ""}</span><div><h1>${esc((window.SITE||{}).name||"YiQiXue")}</h1><small>${esc((window.SITE||{}).han||"")}</small></div></div>
      <div class="ag-mas"><div class="ag-face mface">${mascot()}</div><div class="ag-say">${up ? "Tạo tài khoản để mình đồng hành cùng bạn nhé! Tiến độ của bạn sẽ được lưu lại." : "Chào mừng trở lại! Đăng nhập để tiếp tục học nhé."}</div></div>
      <div class="ag-tabs"><button type="button" class="${up ? "" : "on"}" data-ag="in">Đăng nhập</button><button type="button" class="${up ? "on" : ""}" data-ag="up">Đăng ký</button></div>
      <label>Email<input id="ag-email" type="email" autocomplete="email" inputmode="email" placeholder="ten@email.com"></label>
      ${up ? `<label>Biệt danh (hiện trên bảng xếp hạng)<input id="ag-nick" type="text" maxlength="16" autocomplete="nickname" placeholder="2 đến 16 ký tự"></label><label>Ngày tháng năm sinh<input id="ag-birth" type="date" min="1920-01-01" max="${new Date().toISOString().slice(0, 10)}"><small class="ag-hint">Chỉ dùng để thống kê độ tuổi người học, không hiện cho người khác.</small></label>` : ""}
      <label>Mật khẩu<span class="ag-pw"><input id="ag-pass" type="password" autocomplete="${up ? "new-password" : "current-password"}" placeholder="${up ? "Từ 6 ký tự" : "Nhập mật khẩu"}"><button type="button" data-ag="show">Hiện</button></span></label>
      ${up ? `<label>Nhập lại mật khẩu<input id="ag-pass2" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu"></label>` : ""}
      <div class="ag-opt"><label class="ag-chk"><input id="ag-rem" type="checkbox" ${localStorage.getItem(REM) === "0" ? "" : "checked"}> Ghi nhớ đăng nhập</label>${up ? "" : `<button type="button" class="link" data-ag="forgot">Quên mật khẩu?</button>`}</div>
      <p class="ag-msg" id="ag-msg" role="status">${esc(msg)}</p>${/xác nhận/i.test(msg) ? `<button type="button" class="link ag-resend" data-ag="resend">Gửi lại email xác nhận</button>` : ""}
      <button type="button" class="primary ag-go" data-ag="go" ${Cloud.busy ? "disabled" : ""}>${Cloud.busy ? "Đang xử lý…" : up ? "Tạo tài khoản" : "Đăng nhập"}</button>
      `;
  }
  // Màn "Đăng ký thành công" rồi tự vào web
  function success() {
    if (!el || el.dataset.ok) return; el.dataset.ok = "1";
    el.querySelector(".ag-body").innerHTML = `<div class="ag-brand"><span class="seal logo">${(window.SITE || {}).logo ? SITE.logo() : ""}</span><div><h1>${esc((window.SITE||{}).name||"YiQiXue")}</h1><small>${esc((window.SITE||{}).han||"")}</small></div></div><div class="ag-ok"><div class="ag-face mface cheer">${mascot()}</div><h2>Đăng ký thành công!</h2><p>Chào mừng ${esc(Core.nick() || "bạn")}. Đang đưa bạn vào web…</p><div class="ag-spin"></div></div>`;
    setTimeout(() => { hold = false; if (el) delete el.dataset.ok; sync(); }, 1700);
  }
  function note(t) { const m = el && el.querySelector("#ag-msg"); if (m) m.textContent = t; }
  async function submit() {
    const v = (id) => ((el.querySelector(id) || {}).value || "").trim(), email = v("#ag-email"), pass = ((el.querySelector("#ag-pass") || {}).value || "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return note("Hãy nhập email hợp lệ.");
    if (!/^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) return note(`Email có ký tự lạ (${(email.match(/[^A-Za-z0-9._%+'@-]/) || ["?"])[0]}). Hãy xóa ký tự đó rồi thử lại.`);
    if (pass.length < 6) return note("Mật khẩu cần từ 6 ký tự.");
    try { localStorage.setItem(REM, el.querySelector("#ag-rem").checked ? "1" : "0"); sessionStorage.setItem(SESS, "1"); } catch (e) {}
    if (mode === "up") {
      const nick = v("#ag-nick"), p2 = (el.querySelector("#ag-pass2") || {}).value || "";
      const birth = v("#ag-birth"), by = +birth.slice(0, 4), cy = new Date().getFullYear();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || by < 1920 || by > cy - 4) return note("Hãy chọn đúng ngày tháng năm sinh của bạn.");
      if (nick.length < 2 || nick.length > 16) return note("Biệt danh cần từ 2 đến 16 ký tự."); if (pass !== p2) return note("Hai mật khẩu chưa giống nhau.");
      if (await Cloud.nickTaken(nick)) return note("Biệt danh này đã có người dùng, hãy chọn biệt danh khác.");
      hold = true; const r = await Cloud.signUp(email, pass, nick, birth);
      if (!(r && r.ok)) hold = false;
      sync(); return;
    }
    note("Đang đăng nhập…");
    try { await Cloud.signIn(email, pass); } catch (e) { note(Cloud.errText ? Cloud.errText(e) : String(e.message || e)); return; }
    setTimeout(() => { if (el && !Cloud.user) note(Cloud.message || "Chưa đăng nhập được. Hãy kiểm tra email và mật khẩu."); }, 80);   // luôn hiện kết quả, kể cả khi trạng thái chưa kịp cập nhật
  }
  function onClick(e) {
    const b = e.target.closest("[data-ag]"); if (!b) return; const a = b.dataset.ag;
    if (a === "in" || a === "up") { mode = a; Cloud.clearMessage && Cloud.clearMessage(); view(); return; }
    if (a === "show") { const i = el.querySelector("#ag-pass"); i.type = i.type === "password" ? "text" : "password"; b.textContent = i.type === "password" ? "Hiện" : "Ẩn"; return; }
    if (a === "forgot") { const m = (el.querySelector("#ag-email") || {}).value || ""; if (!/^\S+@\S+\.\S+$/.test(m.trim())) return note("Nhập email của bạn ở ô trên rồi bấm lại."); return Cloud.resetPassword(m.trim()); }
    if (a === "resend") { const m = ((el.querySelector("#ag-email") || {}).value || "").trim(); if (!/^\S+@\S+\.\S+$/.test(m)) return note("Nhập email của bạn ở ô trên rồi bấm lại."); return Cloud.resendConfirm(m); }
    if (a === "go") submit();
  }
  // Cập nhật theo trạng thái đăng nhập: có tài khoản thì mở khóa, không thì hiện màn chắn
  function sync() {
    if (!started) return;
    const need = Cloud.configured && Cloud.available && !Cloud.user && !Cloud.recovering;
    if (hold && Cloud.user && el) { success(); return; }
    if (need) { if (!el) build(); lock(true); if (!ready) { ready = true; view(); } else { const m = el.querySelector("#ag-msg"), g = el.querySelector(".ag-go"); if (m) { m.textContent = Cloud.message || ""; if (Cloud.message) m.scrollIntoView({ block: "nearest" }); } const rs = el.querySelector(".ag-resend"); if (/xác nhận/i.test(Cloud.message || "")) { if (!rs) { const b = document.createElement("button"); b.type = "button"; b.className = "link ag-resend"; b.dataset.ag = "resend"; b.textContent = "Gửi lại email xác nhận"; m.after(b); } } else if (rs) rs.remove(); if (g) { g.disabled = !!Cloud.busy; g.textContent = Cloud.busy ? "Đang xử lý…" : mode === "up" ? "Tạo tài khoản" : "Đăng nhập"; } } }
    else if (el) { el.remove(); el = null; lock(false); ready = false; try { sessionStorage.setItem(SESS, "1"); } catch (e) {} try { AppKit.actions.tab("learn"); AppKit.startTour && setTimeout(() => AppKit.startTour(false), 600); } catch (e) {} setTimeout(askBirth, 6000); }
    else { lock(false); setTimeout(askBirth, 4000); }
  }
  // Tài khoản cũ chưa có ngày sinh: hỏi bổ sung một lần mỗi phiên (có nút Để sau)
  let asked = false;
  function askBirth() {
    if (asked || !(Cloud.configured && Cloud.user) || Cloud.birthOf() || document.getElementById("birth-ask")) return; asked = true;
    const b = document.createElement("div"); b.id = "birth-ask"; b.className = "sheet-bg";
    b.innerHTML = `<div class="sheet"><div class="sheet-h"><b>Bổ sung ngày sinh</b></div><p class="note">Giúp mình biết bạn thuộc nhóm tuổi nào để làm web phù hợp hơn. Thông tin chỉ dùng để thống kê, không hiện cho người khác.</p><input id="ba-date" type="date" min="1920-01-01" max="${new Date().toISOString().slice(0, 10)}" class="typein"><p class="note" id="ba-msg"></p><div class="row"><button class="primary" data-b="ok">Lưu</button><button data-b="no">Để sau</button></div></div>`;
    b.addEventListener("click", async (e) => { const x = e.target.closest("[data-b]"); if (!x) return; if (x.dataset.b === "no") return b.remove(); const v = b.querySelector("#ba-date").value, by = +v.slice(0, 4); if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || by < 1920 || by > new Date().getFullYear() - 4) { b.querySelector("#ba-msg").textContent = "Hãy chọn đúng ngày tháng năm sinh."; return; } try { await Cloud.setBirth(v); b.remove(); } catch (er) { b.querySelector("#ba-msg").textContent = Cloud.errText ? Cloud.errText(er) : String(er); } });
    document.body.appendChild(b);
  }
  // Gọi sớm (trước khi biết đã đăng nhập chưa) để khỏi lóe nội dung web
  function boot() {
    if (!(window.CLOUD_CONFIG && CLOUD_CONFIG.url && CLOUD_CONFIG.anonKey)) return;
    // Máy này đã đăng nhập từ trước (có phiên lưu sẵn) thì không bật màn đăng nhập ngay, vào thẳng web; chỉ hiện khi máy chủ báo phiên hết hạn
    let saved = false; try { saved = Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)) && (DEV || localStorage.getItem(REM) !== "0"); } catch (e) {}
    if (!saved) { lock(true); build(); view(); }
    if (window.__cloudReady) start();
    setTimeout(() => { if (!started) { started = true; Cloud.onChange(sync); sync(); } }, 8000);
  }
  async function start() {
    // Người đã bỏ chọn "Ghi nhớ" thì sang phiên trình duyệt mới phải đăng nhập lại
    try { if (!DEV && Cloud.user && localStorage.getItem(REM) === "0" && !sessionStorage.getItem(SESS)) await Cloud.signOut(); } catch (e) {}
    started = true; Cloud.onChange(sync); sync();
  }
  return { boot, start };
})();
window.AuthGate = AuthGate;   // để app.js gọi được AuthGate.start() sau khi Cloud sẵn sàng (const ở cấp script không nằm trong window)