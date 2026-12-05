// Chế độ xem thử giao diện điện thoại ngay trên máy tính: chỉ hiện cho chủ ứng dụng. Mở chính web này trong khung điện thoại (cùng tài khoản, cùng dữ liệu), bấm lần nữa để quay lại.
(function () {
  if (window.self !== window.top) return;   // đang nằm trong khung điện thoại thì không hiện nút
  const OWNER = "hoangduy040705@gmail.com", KEY = "tdgame.phone", WKEY = "tdgame.phonew";
  const isOwner = () => { try { return !!(window.Cloud && Cloud.user && (Cloud.realPerk === "owner" || String(Cloud.user.email || "").toLowerCase() === OWNER)); } catch (e) { return false; } };
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const st = document.createElement("style");
  st.textContent = `#phone-fab{position:fixed;left:10px;bottom:92px;z-index:70;width:46px;height:46px;border-radius:50%;border:2px solid var(--gold,#c8a000);background:var(--card,#fff);color:var(--fg,#222);box-shadow:0 4px 12px rgba(0,0,0,.25);font-size:1.3rem;cursor:pointer;padding:0}
  #phone-wrap{position:fixed;inset:0;z-index:9999;background:#1b1626;display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px;overflow:auto}
  #phone-wrap .pbar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;color:#fff}
  #phone-wrap .pbar button{padding:6px 12px;border-radius:999px;border:1px solid #6b5f85;background:#2a2340;color:#fff;cursor:pointer;font:600 .85rem system-ui}
  #phone-wrap .pbar button.on{background:#e0481a;border-color:#e0481a}
  #phone-wrap .frame{flex:none;border:10px solid #0d0a14;border-radius:36px;overflow:hidden;background:#fff;box-shadow:0 0 0 2px #4a4062,0 12px 40px rgba(0,0,0,.5)}
  #phone-wrap iframe{display:block;width:100%;height:100%;border:0;background:#fff}`;
  document.head.appendChild(st);
  let wrap = null, fab = null;
  function open() {
    if (wrap) return; set(KEY, "1");
    const w = +get(WKEY, "390") || 390, h = Math.max(520, Math.min(window.innerHeight - 90, 900));
    wrap = document.createElement("div"); wrap.id = "phone-wrap";
    wrap.innerHTML = `<div class="pbar"><button data-p="exit">⬅ Về giao diện máy tính</button>${[360, 390, 430].map((n) => `<button data-p="w" data-w="${n}" class="${n === w ? "on" : ""}">${n}px</button>`).join("")}<button data-p="reload">⟳ Tải lại</button></div><div class="frame" style="width:${w + 20}px;height:${h + 20}px"><iframe src="${location.pathname}${location.search}" title="Giao diện điện thoại"></iframe></div>`;
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]"); if (!b) return; const a = b.dataset.p;
      if (a === "exit") close(); else if (a === "reload") wrap.querySelector("iframe").contentWindow.location.reload();
      else if (a === "w") { set(WKEY, b.dataset.w); close(true); open(); }
    });
    document.body.appendChild(wrap); if (fab) fab.style.display = "none";
  }
  function close(keep) { if (wrap) { wrap.remove(); wrap = null; } if (!keep) set(KEY, "0"); if (fab) fab.style.display = ""; }
  function tick() {
    const ok = isOwner();
    if (ok && !fab) { fab = document.createElement("button"); fab.id = "phone-fab"; fab.type = "button"; fab.title = "Xem thử giao diện điện thoại"; fab.setAttribute("aria-label", "Xem thử giao diện điện thoại"); fab.textContent = "📱"; fab.onclick = () => (wrap ? close() : open()); document.body.appendChild(fab); if (get(KEY, "0") === "1") open(); }
    if (!ok && fab) { close(true); fab.remove(); fab = null; }
  }
  setInterval(tick, 1500); setTimeout(tick, 600);
})();