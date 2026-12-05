// Điều hướng: Trang chủ → HSK 2.0 / 3.0 → Cấp HSK → Unit (lộ trình các mục học) → Mục học (lý thuyết) → Ôn tập (game).
(() => {
  const root = document.getElementById("app");
  const S = Core.S;
  Core.init();
  Skins.init();
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Ký hiệu đánh giá (thay cho ngôi sao) theo kiểu người chơi chọn trong cửa hàng, mặc định là Mây bay.
  const sealSvg = (on) => RateStyles.svg((S.ui.shop && S.ui.shop.rate) || "may", on);
  const stars = (n) => `<span class="starrow">${[0, 1, 2].map((i) => sealSvg(i < n)).join("")}</span>`;  const GAME_IC = { batloi: "search", dichcau: "languages", blast: "blocks", bong: "circle-dot", chem: "sword", chepchinh: "keyboard", dienngp: "text-cursor-input", dientu: "pen-line", doanpy: "case-sensitive", dua: "cloud", ghepnghia: "link", hangngay: "calendar-check", hoidap: "message-circle", latbai: "layers", loghep: "cooking-pot", mua: "cloud-rain", nghesapxep: "headphones", nhabothu: "house", vuotai: "castle", capnhanh: "zap", onsai: "repeat", thinhphong: "ear", thuam: "mic", tongon: "swords", noitong: "magnet", xepcau: "blocks", yeuquai: "swords" };
  Object.assign(GAME_IC, { wordle: "case-sensitive", timchu: "search", domino: "puzzle", noiduoi: "link", dapquai: "swords", kela: "eye" });
  Object.assign(GAME_IC, { dauboss: "boss-oni", bayqua: "fly-cloud", bando: "map-route" });
  Object.assign(GAME_IC, { daovang: "dv-hook", cantdau: "dv-lane", doanthanh: "dv-picture", batga: "dv-chicken", hole: "dv-hole", banbia: "dv-target" });
  const gameIcon = (g) => (GAME_IC[g.id] ? ic(GAME_IC[g.id]) : esc(g.icon));
  const PYIC = { p1: "audio-waveform", p2: "case-sensitive", p3: "case-sensitive", p4: "case-sensitive", p5: "case-sensitive", p6: "audio-lines", p7: "audio-lines", p8: "blocks", p9: "scroll-text" };

  const nav = { track: "", level: 0, units: [], ui: 0, unit: null, items: [], ii: 0, scope: null };
  const rd = { py: true, vi: true, key: "" };
  // Từ HSK 2 trở đi, pinyin mặc định tắt khi mở một Unit mới (vẫn bật lại được bằng nút Pinyin).
  const rdInit = (u) => { if (u && rd.key !== u.key) { rd.key = u.key; rd.py = !(u.level >= 2); } };
  let audio = null;

  const gamesOf = (cat) => Object.values(Games).filter((g) => (g.cat || "vocab") === cat);
  // Trò đã ẩn khỏi bảng Ôn tập (trùng cách chơi với trò khác, chỉ bấm chọn đáp án). Chỉ ẩn, không xóa: sao đã đạt vẫn được tính
  const HIDE_GAMES = new Set(["yeuquai", "tongon", "dua", "noitong", "ghepnghia"]);
  const catOf = (it) => it.type;                       // vocab | grammar | reading
  const itemKey = (u, it) => `${u.key}#${it ? it.id : "all"}`;
  const itemStars = (u, it) => it.type === "nghe" ? Core.starsOf(itemKey(u, it), "nghe") : it.type === "talk" ?Core.starsOf(itemKey(u, it), "kich") : it.type === "sbt" ? Core.starsOf(itemKey(u, it), "sbt") : Math.max(0, ...gamesOf(catOf(it)).map((g) => Core.starsOf(itemKey(u, it), g.id)));
  const stopAudio = () => { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } Core.stopSpeak(); };
  const cleanup = () => { stopAudio(); Core.setScope(null); if (root._cleanup) { root._cleanup(); root._cleanup = null; } };

  // ---------- Khung chung: thanh trên (nút quay lại), thanh tab dưới ----------
  let curTab = "learn";
  const TAB_ROOT = { learn: () => viewHome(), path: () => (window.Road ? Road.view() : viewHome()), practice: () => { curTab = "learn"; viewHome(); }, flash: () => (typeof Flash !== "undefined" ? Flash.home() : viewHome()), gram: () => actions["st-grammar"](), read: () => actions["tr-home"](), pron: () => (window.Luyen ? Luyen.pron() : viewPy()), listen: () => { curTab = "learn"; viewHome(); },   // mục Nghe chép & Nhại theo đã bỏ (2026-11-23)
 type: () => actions["st-typesent"](), dict: () => (window.Dict ? Dict.view() : viewHome()), video: () => (window.VideoLab ? VideoLab.view() : viewHome()), rank: () => { curTab = "learn"; viewHome(); setTimeout(() => { const e = document.getElementById("home-rank"); if (e) e.scrollIntoView({ block: "start", behavior: "smooth" }); }, 400); }, shop: () => viewShop(), feed: () => viewSocial("feed"), room: () => viewSocial("rm"), social: () => viewSocial(so.tab === "msg" ? "msg" : "fr"), me: () => viewMe() };
  const TABS = [["learn", "house", "Trang chủ"], ["path", "route", "Lộ trình"], ["flash", "layers", "Luyện từ vựng"], ["gram", "pen-line", "Luyện ngữ pháp"], ["read", "book-open", "Luyện đọc & dịch"], ["pron", "mic", "Luyện phát âm"], ["type", "keyboard", "Học qua gõ câu"], ["dict", "book-marked", "Từ điển"], ["video", "play", "Video"], ["shop", "store", "Cửa hàng"], ["feed", "newspaper", "Blog"], ["room", "gamepad-2", "Phòng chơi"], ["me", "user-round", "Cá nhân"]];
  // Các mục luyện kỹ năng (trước gom chung trong tab Luyện): mỗi mục là một tab riêng, thanh trái máy tính có tiêu đề nhóm "Luyện kỹ năng"
  const LUYEN = ["flash", "gram", "read", "pron", "type"];
  // Thanh dưới điện thoại chỉ giữ vài mục chính (nhãn ngắn); các mục còn lại nằm trong nút Menu (bảng trượt lên)
  const MBAR = { learn: "Trang chủ", flash: "Từ vựng", gram: "Ngữ pháp", type: "Gõ câu" };
  // Thanh bài học: tiến độ lấy thẳng từ trang (nhãn "Từ 1/8", "Câu 2/10"… và ô % ở cột trái) nên mọi loại bài đều dùng được
  function barSync() {
    const bar = root.querySelector("header.lbar"); if (!bar) return;
    const box = bar.querySelector(".bprog"), lb = root.querySelector(".glt"), pc = root.querySelector(".glpct b, .glpct strong");
    const m = lb && /(\d+)\s*\/\s*(\d+)/.exec(lb.textContent || ""), pv = pc ? parseInt(pc.textContent, 10) : NaN;
    if (!m && isNaN(pv)) { box.hidden = true; return; }
    const pct = !isNaN(pv) ? pv : Math.round((+m[1] / +m[2]) * 100);
    box.hidden = false;
    bar.querySelector(".bp-l").innerHTML = m ? `${esc((lb.textContent || "").replace(m[0], "").trim() || "Bước")} <b>${m[1]}</b>/${m[2]}` : esc((lb && lb.textContent) || "Tiến độ");
    bar.querySelector(".bp-p").textContent = pct + "%"; bar.querySelector(".bp-bar i").style.width = Math.max(0, Math.min(100, pct)) + "%";
  }
  // Trang Đọc từ mới (máy tính): khung Cách viết hiện sẵn bên phải, khỏi phải bấm nút
  function hzAuto() {
    if (innerWidth < 900 || document.querySelector(".hz-bg-sheet")) return;
    const b = root.querySelector(".vlz .glbody .vlhead .wstroke"); if (!b) return;
    const body = b.closest(".glbody"), w = b.dataset.v || "";
    const h = body.querySelector(":scope > .hz-inline");
    if (h && h.dataset.w === w && hz.el === h) return;
    if (h) h.remove();
    if (hz.el && hz.el.classList && hz.el.classList.contains("hz-inline")) hzStop();
    const host = document.createElement("div"); body.prepend(host);
    hzOpen(w, b.dataset.p || "", b.dataset.m || "", host).catch(() => {}); host.dataset.w = w;
  }
  let barT = 0; new MutationObserver(() => { clearTimeout(barT); barT = setTimeout(barSync, 60); }).observe(root, { childList: true, subtree: true, characterData: true });
  document.addEventListener("fullscreenchange", () => { root.querySelectorAll('[data-act="bar-full"]').forEach((b) => { b.innerHTML = ic(document.fullscreenElement ? "minimize" : "maximize"); }); });
  // Menu nhanh: đi tới các mục chính mà không cần thoát hẳn ra ngoài
  function barMenu() {
    const old = document.getElementById("bar-pop"); if (old) return old.remove(); if (Date.now() - (barMenu.t || 0) < 350) return;
    const b = root.querySelector(".bmenu"), r = b ? b.getBoundingClientRect() : { left: 12, bottom: 60 };
    const el = document.createElement("div"); el.id = "bar-pop"; el.className = "barpop"; el.style.left = Math.max(8, r.left) + "px"; el.style.top = r.bottom + 8 + "px";
    el.innerHTML = TABS.map((t) => `<button type="button" data-act="tab" data-v="${t[0]}">${(window.PIC && PIC.get(t[0])) || ic(t[1])}<span>${t[2]}</span></button>`).join("");
    document.body.appendChild(el);
    setTimeout(() => { const off = (e) => { if (!el.contains(e.target) || e.target.closest("[data-act]")) { barMenu.t = Date.now(); setTimeout(() => el.remove(), 0); document.removeEventListener("click", off, true); } }; document.addEventListener("click", off, true); }, 0);
    el.addEventListener("click", (e) => { const x = e.target.closest("[data-act]"); if (x) { el.remove(); actions.tab(x.dataset.v); } });
  }
  // Tra từ nhanh ngay trong bài, không phải rời bài học
  function barDict() {
    if (document.getElementById("bar-dict")) return;
    const el = document.createElement("div"); el.id = "bar-dict"; el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet bdict"><div class="sheet-h"><b>${ic("book-open")} Tra từ nhanh</b><button type="button" class="rtool" data-x="1" aria-label="Đóng">${ic("x")}</button></div><input type="search" class="typein" id="bd-q" placeholder="Gõ chữ Hán, pinyin, Hán Việt hoặc nghĩa" autocomplete="off"><div class="bd-res" id="bd-res"><p class="note">Ví dụ: 学习, xuexi, học tập</p></div></div>`;
    document.body.appendChild(el);
    const q = el.querySelector("#bd-q"), out = el.querySelector("#bd-res"); let t = 0;
    const close = () => el.remove();
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-x]")) return close(); const s = e.target.closest("[data-say]"); if (s) Core.speak(s.dataset.say); });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(async () => {
      const v = q.value.trim(); if (!v) { out.innerHTML = ""; return; }
      let ws = []; try { ws = window.Dict && Dict.lookup ? await Dict.lookup(v) : []; } catch (e) {}
      if (q.value.trim() !== v) return;
      out.innerHTML = ws.length ? ws.slice(0, 20).map((w) => `<button type="button" class="bd-row" data-say="${esc(w.z)}"><b class="zh">${esc(w.z)}</b><span><small>${esc(w.p || "")}</small><em>${esc(w.sv || w.v || "")}</em></span><i>HSK ${esc(w.lvl || "")}</i></button>`).join("") : `<p class="note">Không tìm thấy từ nào.</p>`;
    }, 150); });
    setTimeout(() => q.focus(), 30);
  }
  function shell(crumbs, body) {
    const r = Core.rank(), st = Core.streakInfo();
    const chipIn = `${typeof Inbox !== "undefined" ? Inbox.chip() : ""}${Core.boostLeft() > 0 ? `<span class="chip boost" title="Siêu XP x2">${ic("zap")} x2</span>` : ""}${Core.goldBoostLeft() > 0 ? `<span class="chip boost gold" title="Vàng x2">${ic("coins")} x2</span>` : ""}${Cloud.realPerk === "owner" ? `<button class="chip ownchip" data-act="owner-open" title="Bảng điều khiển (chỉ bạn thấy)">${ic("panel")}</button>` : ""}`, chips = `<div class="chips">${chipIn}</div>`;   // Điểm danh, chuỗi lửa, bùa nằm trong khung điểm danh ở trang Học; sáng/tối nằm trong Cá nhân > Giao diện
    let top;
    if (!crumbs.length) {
      top = `<header class="top"><div class="brand"><span class="seal logo" aria-hidden="true">${(window.SITE || {}).logo ? SITE.logo() : ""}</span><div><h1>${esc((window.SITE || {}).name || "YiQiXue")}</h1><div class="sub">${r.title}${r.need ? ` · còn ${r.need} XP lên ${r.nextTitle}` : ""}</div></div></div>${chips}</header>
        <div class="xpbar"><div style="width:${r.pct}%"></div></div>`;
    } else {
      const back = crumbs.slice(0, -1).reverse().find((c) => c[1]);
      const trail = crumbs.slice(1, -1).map((c) => c[0]).join(" › ");
      // Thanh bài học kiểu AIO: quay lại, menu, nhãn + tiêu đề, tiến độ bài (lấy từ trang), tra từ nhanh, toàn màn hình. Không còn vàng/sao/chuông ở đây.
      top = `<header class="bar lbar"><button class="bbtn" data-act="${nav.fromRoad ? "tab-root" : back ? back[1] : "tab-root"}" aria-label="Quay lại">←</button><button type="button" class="bico bmenu" data-act="bar-menu" aria-label="Menu" title="Menu"><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><div class="btitle">${trail ? `<small>${esc(trail)}</small>` : ""}<b>${esc(crumbs[crumbs.length - 1][0])}</b></div><div class="bprog" hidden><div class="bp-t"><span class="bp-l"></span><span class="bp-p"></span></div><div class="bp-bar"><i></i></div></div><div class="chips"></div><button type="button" class="bico" data-act="bar-dict" aria-label="Tra từ nhanh" title="Tra từ nhanh">${ic("book-open")}</button><button type="button" class="bico" data-act="bar-full" aria-label="Toàn màn hình" title="Toàn màn hình">${ic(document.fullscreenElement ? "minimize" : "maximize")}</button></header>`;
    }
    // Thanh trái (máy tính) và thanh dưới (điện thoại) dùng chung một khối; phần thương hiệu và thẻ người dùng chỉ hiện ở máy tính (css/pastel.css)
    const sb = window.SITE || {}, me = Core.nick() || "Bạn";
    const tabs = `<nav class="tabbar" aria-label="Menu chính"><div class="sb-brand"><span class="sb-seal" aria-hidden="true">${(window.SITE || {}).logo ? SITE.logo() : ""}</span><span class="sb-name"><b>${esc(sb.name || "YiQiXue")}</b><small>${esc(sb.han || "")}</small></span><div class="chips sb-chips sb-tools">${chipIn}</div></div><div class="sb-menu">${TABS.map((t) => `${t[0] === "flash" ? `<i class="lg-h" aria-hidden="true">Luyện kỹ năng</i>` : ""}<button class="${t[0] === curTab ? "on" : ""}${LUYEN.includes(t[0]) ? " lg" : ""}${MBAR[t[0]] ? " mb" : ""}" data-act="tab" data-v="${t[0]}"><span>${(window.PIC && PIC.get(t[0])) || ic(t[1])}${t[0] === "social" && so.unread ? `<i class="badge">${so.unread > 9 ? "9+" : so.unread}</i>` : ""}${t[0] === "me" && window.__reqN ? `<i class="badge">${window.__reqN > 9 ? "9+" : window.__reqN}</i>` : ""}</span><small${MBAR[t[0]] ? ` data-s="${MBAR[t[0]]}"` : ""}>${t[2]}</small></button>`).join("")}<button type="button" class="mmenu ${MBAR[curTab] ? "" : "on"}" data-act="full-menu" aria-label="Mở menu đầy đủ"><span><svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><small>Menu</small></button><i class="sb-sep" aria-hidden="true"></i>${(() => { let due = 0; try { due = Core.dueCount(); } catch (e) {} const Q = [["srs", "srs", "repeat", "Ôn từ đến hạn", "var(--t-blue)", due], ["so-tab", "room", "gamepad-2", "Phòng chơi", "var(--t-lav)", 0, "rm"], ["st-nk", "nk", "calendar-check", "Nhật ký học tập", "var(--t-peach)", 0]]; return Q.map(([act, pk, i, n, c, b, v]) => `<button class="sb-extra sb-quick${pk === curTab ? " on" : ""}" data-act="${act}" ${v ? `data-v="${v}"` : ""} style="--ti:${c}"><span>${(window.PIC && PIC.get(pk)) || ic(i)}${b ? `<i class="badge">${b > 99 ? "99+" : b}</i>` : ""}</span><small>${n}</small></button>`).join(""); })()}<button class="sb-extra" data-act="ideas" style="--ti:var(--t-pink)"><span>${(window.PIC && PIC.get("ideas")) || ic("lightbulb")}</span><small>Yêu cầu tính năng</small></button>${Cloud.realPerk === "owner" ? `<button class="sb-extra sb-owner" data-act="owner-open" style="--ti:var(--t-lemon)"><span>${(window.PIC && PIC.get("panel")) || ic("panel")}</span><small>Bảng điều khiển</small></button>` : ""}</div><button type="button" class="sb-user" data-act="tab" data-v="me" aria-label="Mở trang Cá nhân">${typeof Avatar !== "undefined" ? Avatar.html(Avatar.mine(), me, "hudav") : ""}<span class="sb-un"><b>${esc(me)}</b><small>${esc(r.title)} · ${S.xp} XP</small></span>${ic("settings")}</button></nav>`;
    return `${top}${body}<div class="tabpad"></div>${tabs}`;
  }
  // Một số thao tác chỉ đổi nội dung trong cùng màn hình: giữ nguyên vị trí cuộn thay vì nhảy về đầu trang.
  const KEEP_SCROLL = new Set(["skin", "bg", "preset", "round", "cc-reset", "theme", "cy-py", "cy-vi", "rd-py", "rd-vi", "py-tone", "kich-py", "bg-pick"]);
  let keepScroll = false;
  // Vẽ lại cùng một màn hình (cùng thanh điều hướng, tab và tiêu đề) thì giữ nguyên vị trí cuộn; chuyển sang màn khác thì về đầu trang.
  let lastSig = "", forceTop = false, prevRoot = true, rootMemo = null, ySaved = 0, tShow = 0, prevDepth = 0; const scrollMemo = {};
  // Ghi nhớ vị trí cuộn gần nhất (bỏ qua các lần cuộn do chính việc vẽ lại trang gây ra)
  window.addEventListener("scroll", () => { if (Date.now() - tShow > 700) ySaved = window.scrollY; }, { passive: true });
  // Bấm ở đâu thì ở yên đó: vẽ lại cùng một màn hình (cùng thanh điều hướng và tab) thì giữ nguyên vị trí cuộn, kể cả khi nội dung đổi
  // (sang tab con, bật tắt, màn "Đang tải…" rồi dữ liệu thật). Chỉ về đầu trang khi sang màn khác.
  const show = (crumbs, body) => {
    cleanup(); const now = Date.now();
    document.body.classList.toggle("sb-focus", crumbs.length > 0 && !["Nhật ký học tập", "Tiến độ & Bạn bè"].includes(crumbs[crumbs.length - 1][0]));   // vào màn học/con thì ẩn thanh bên cho người học tập trung; chỉ trang chính của từng tab mới hiện

    const y = now - tShow < 2500 ? Math.max(window.scrollY, ySaved) : window.scrollY;   // màn "Đang tải…" ngắn làm trình duyệt kéo cuộn lên: dùng vị trí đã lưu
    if (crumbs.length && prevRoot) rootMemo = { tab: curTab, y };
    prevRoot = !crumbs.length;
    const sig = JSON.stringify(crumbs) + "|" + curTab, same = sig === lastSig, keep = (keepScroll || same) && !forceTop;
    // Quay lại màn nông hơn (Quay lại, thoát trò chơi...): về đúng vị trí đã cuộn lúc rời màn đó, không nhảy về đầu trang
    if (lastSig && !same) scrollMemo[lastSig] = y;
    const backTo = !keep && !forceTop && crumbs.length < prevDepth && scrollMemo[sig] != null ? scrollMemo[sig] : null; prevDepth = crumbs.length;
    lastSig = sig;
    const html = shell(crumbs, body);
    // Vẽ lại cùng một màn hình: chỉ thay những khối thật sự đổi và tắt hiệu ứng hiện dần, để bấm xong không bị nháy cả trang
    root.classList.toggle("noanim", keep);
    if (keep && root.children.length) {
      const tmp = document.createElement("div"); tmp.innerHTML = html;
      const nk = [...tmp.children], ok = [...root.children];
      nk.forEach((n, i) => { const o = ok[i]; if (!o) root.appendChild(n); else if (o.outerHTML !== n.outerHTML) root.replaceChild(n, o); });
      for (let i = ok.length - 1; i >= nk.length; i--) root.removeChild(ok[i]);
    } else root.innerHTML = html;
    window.scrollTo(0, keep ? y : backTo != null ? backTo : 0); if (!keep) ySaved = backTo != null ? backTo : 0;
    if (backTo != null) { let k = 0; const fix = () => { if (document.documentElement.scrollHeight >= backTo + window.innerHeight * 0.9 || ++k > 30) { window.scrollTo(0, backTo); return; } setTimeout(fix, 60); }; setTimeout(fix, 30); }
    tShow = now; keepScroll = false; forceTop = false;
  };  // Thông báo nhỏ nổi phía trên thanh tab (tự tắt); go = nút hành động tùy chọn
  function toast(text, go, ms = 5000) {
    document.getElementById("app-toast")?.remove();
    const el = document.createElement("div"); el.id = "app-toast"; el.className = "rm-toast";
    el.innerHTML = `<span>${esc(text)}</span>${go ? `<button type="button" class="primary" data-go="1">${esc(go.label)}</button>` : ""}<button type="button" class="rtool" data-x="1" aria-label="Đóng">×</button>`;
    el.addEventListener("click", (e) => { if (e.target.closest("[data-go]")) { go.fn(); el.remove(); } else if (e.target.closest("[data-x]")) el.remove(); });
    document.body.appendChild(el); setTimeout(() => el.remove(), ms);
  }
  // Quay lại đúng tab và đúng vị trí cuộn của màn gốc đã mở màn chi tiết (ví dụ từ Xếp hạng bấm vào hồ sơ rồi thoát thì về lại Xếp hạng)
  function backRoot() {
    nav.fromRoad = false;
    const m = rootMemo; if (!m || !TAB_ROOT[m.tab]) return TAB_ROOT[curTab]();
    curTab = m.tab; keepScroll = false; forceTop = false; TAB_ROOT[m.tab]();
    let n = 0; const fix = () => { if (document.documentElement.scrollHeight >= m.y + window.innerHeight * 0.9 || ++n > 40) { window.scrollTo(0, m.y); return; } setTimeout(fix, 60); }; setTimeout(fix, 30);
  }
  const tabLabel = () => { const t = TABS.find((x) => x[0] === (rootMemo ? rootMemo.tab : curTab)); return t ? t[2] : "Quay lại"; };
  const baseCrumbs = () => {
    const t = nav.track ? Core.TRACKS[nav.track] : null;
    return t ? [["Trang chủ", "home"], [t.name, "levels"], [Core.levelLabel(nav.level), "units"]] : [["Trang chủ", "home"]];
  };

  // ---------- Chữ Hán có pinyin phía trên, từ mới tô sáng ----------
  function rubyLine(zh, py, words) {
    const ranges = [];
    const sorted = (words || []).slice().sort((a, b) => b.z.length - a.z.length);
    for (let i = 0; i < zh.length;) {
      const w = sorted.find((x) => zh.startsWith(x.z, i));
      if (w) { ranges.push([i, i + w.z.length]); i += w.z.length; } else i++;
    }
    const arr = Array.isArray(py) ? py : null;
    let html = "";
    [...zh].forEach((ch, i) => {
      if (ranges.some((x) => x[0] === i)) html += `<mark class="hl">`;
      const p = arr && arr[i];
      html += p ? `<ruby>${esc(ch)}<rt>${esc(p)}</rt></ruby>` : esc(ch);
      if (ranges.some((x) => x[1] === i + 1)) html += `</mark>`;
    });
    return html;
  }

  // ---------- Chuỗi ngày học ----------
  // Chọn hoạt cảnh theo trạng thái chuỗi hiện tại
  const skScene = (st) => (st.doneToday ? "calm" : st.atRisk ? "risk" : st.broken ? "broken" : st.streak ? "up" : "first");
  function streakCard() {
    const st = Core.streakInfo();
    const dots = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5), k = Core.dayStr(d);
      const wd = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()];
      dots.push(`<span class="dot ${S.days[k] ? "on" : ""} ${i === 0 ? "today" : ""}"><i>${S.days[k] ? ic("flame") : ""}</i><small>${wd}</small></span>`);
    }
    let line;
    if (st.doneToday) line = "Hôm nay bạn đã giữ chuỗi. Hẹn gặp lại ngày mai!";
    else if (st.atRisk) line = st.willUse ? `Bạn đã nghỉ ${st.willUse} ngày, chơi 1 ải hôm nay để dùng bùa giữ lửa và giữ chuỗi.` : "Chơi 1 ải hôm nay để giữ chuỗi nhé!";
    else if (st.broken) line = st.canRestore ? `Chuỗi ${st.old} ngày vừa bị đứt. Bạn có thể phục hồi lại trong trang Chuỗi ngày học.` : "Chuỗi đã bị đứt. Chơi 1 ải hôm nay để bắt đầu chuỗi mới.";
    else line = "Chơi 1 ải mỗi ngày để bắt đầu chuỗi.";
    const kind = skScene(st);
    return `<div class="streak ${st.atRisk ? "risk" : ""}" data-act="streak" style="cursor:pointer">
      <div class="sk-top"><b>${ic("flame")} ${st.streak} ngày liên tiếp</b><span class="sk-fz" title="Đủ 7 ngày liên tiếp được tặng 1 bùa giữ lửa, tối đa 2. Bùa dư đổi thành 100 vàng">${ic("charm")} ${st.freezes}/2 bùa</span></div>
      <div class="sk-mid">${Scenes.stage(kind, null, "mini")}<div class="sk-line">${line}</div></div>
      <div class="dots">${dots.join("")}</div>${(() => { const pi = Core.pledgeInfo(); return pi && !pi.failed ? `<div class="sk-pl">${ic("flag")} Lời thề ${pi.d} ngày: ${pi.done}/${pi.d}</div>` : ""; })()}</div>`;
  }

  // ---------- Tài khoản / đồng bộ ----------
  function accountSheet() {
    document.querySelector(".acct-bg")?.remove();
    const el = document.createElement("div");
    el.className = "sheet-bg acct-bg";
    const st = { mode: "in", edit: "" };
    const msgEl = () => el.querySelector(".msg");
    const render = () => {
      const keep = {};
      el.querySelectorAll("input").forEach((i) => { keep[i.id] = i.value; });
      const u = Cloud.user;
      let body;
      if (!Cloud.configured) {
        body = `<p>Chưa bật lưu trên mạng. Tiến độ hiện lưu <b>trên máy này</b> (XP, chuỗi ngày học, mây, sổ sai).</p>
          <p class="note">Muốn đăng nhập và dùng trên nhiều thiết bị, người quản trị cần làm theo file <code>HUONG-DAN-DANG-NHAP.md</code> (khoảng 10 phút, miễn phí).</p>`;
      } else if (!Cloud.available) {
        body = `<p class="note">${esc(Cloud.message || "Đang tải…")}</p>`;
      } else if (Cloud.recovering) {
        body = `<p>Nhập mật khẩu mới cho tài khoản của bạn.</p>
          <input id="ac-new" class="typein" type="password" placeholder="Mật khẩu mới (từ 6 ký tự)" autocomplete="new-password">
          <input id="ac-new2" class="typein" type="password" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" style="margin-top:8px">
          <div class="row"><button class="primary" data-a="newpass" ${Cloud.busy ? "disabled" : ""}>Đổi mật khẩu</button></div>`;
      } else if (u) {
        body = `<div class="acinfo"><span class="note">Tên tài khoản</span><b>${esc(u.email || "")}</b>
          <span class="note">Biệt danh trên bảng xếp hạng</span><b>${esc(Core.nick() || "(chưa đặt)")}</b></div>
          ${st.edit === "nick" ? `<input id="ac-nick" class="typein" maxlength="16" placeholder="Biệt danh mới (2 đến 16 ký tự)" value="${esc(Core.nick())}" autocomplete="off"><div class="row"><button class="primary" data-a="savenick">Lưu biệt danh</button><button data-a="canceledit">Hủy</button></div>` : ""}
          ${st.edit === "pw" ? `<input id="ac-new" class="typein" type="password" placeholder="Mật khẩu mới (từ 6 ký tự)" autocomplete="new-password"><input id="ac-new2" class="typein" type="password" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" style="margin-top:8px"><div class="row"><button class="primary" data-a="savepw">Đổi mật khẩu</button><button data-a="canceledit">Hủy</button></div>` : ""}
          ${st.edit ? "" : `<div class="row stack"><button data-a="editnick">${ic("pencil-line")} Đổi tên (biệt danh)</button><button data-a="editpw">${ic("lock")} Đổi mật khẩu</button><button class="primary" data-a="sync" ${Cloud.busy ? "disabled" : ""}>Đồng bộ ngay</button><button data-a="out">Đăng xuất</button></div>`}`;
      } else {
        const tabs = `<div class="tabs"><button class="${st.mode === "in" ? "on" : ""}" data-a="mode" data-m="in">Đăng nhập</button><button class="${st.mode === "up" ? "on" : ""}" data-a="mode" data-m="up">Đăng ký</button></div>`;
        body = st.mode === "in"
          ? `${tabs}<p class="note">Đăng nhập để lưu tiến độ, giữ chuỗi ngày học và chơi tiếp trên máy khác.</p>
            <input id="ac-mail" class="typein" type="email" placeholder="Tên tài khoản (email)" autocomplete="email">
            <input id="ac-pass" class="typein" type="password" placeholder="Mật khẩu" autocomplete="current-password" style="margin-top:8px">
            <div class="row"><button class="primary" data-a="in" ${Cloud.busy ? "disabled" : ""}>Đăng nhập</button></div>
            <p style="margin-top:10px"><a href="#" data-a="forgot">Quên mật khẩu?</a></p>`
          : `${tabs}<p class="note">Tạo tài khoản mới. <b>Biệt danh</b> sẽ được dùng ngay để tham gia bảng xếp hạng cùng các bạn (bạn có thể đổi sau).</p>
            <input id="ac-mail" class="typein" type="email" placeholder="Tên tài khoản (email)" autocomplete="email">
            <input id="ac-nick" class="typein" maxlength="16" placeholder="Biệt danh (2 đến 16 ký tự)" autocomplete="off" style="margin-top:8px">
            <input id="ac-pass" class="typein" type="password" placeholder="Mật khẩu (từ 6 ký tự)" autocomplete="new-password" style="margin-top:8px">
            <input id="ac-pass2" class="typein" type="password" placeholder="Xác nhận mật khẩu" autocomplete="new-password" style="margin-top:8px">
            <div class="row"><button class="primary" data-a="up" ${Cloud.busy ? "disabled" : ""}>Tạo tài khoản</button></div>
            <p class="note">Email dùng để đăng nhập và lấy lại mật khẩu khi quên.</p>`;
      }
      el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${ic("user-round")} Tài khoản</b><button class="x" data-a="close">${ic("x")}</button></div>${body}
        <p class="msg">${esc(Cloud.message || "")}</p></div>`;
      Object.entries(keep).forEach(([id, v]) => { const i = el.querySelector("#" + id); if (i && v) i.value = v; });
    };
    render();
    document.body.appendChild(el);
    const off = () => { el.remove(); };
    Cloud.onChange(() => { if (el.isConnected) render(); });
    const bad = (t) => { msgEl().textContent = t; };
    el.addEventListener("click", (e) => {
      if (e.target === el) return off();
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (!a) return;
      const v = (id) => (el.querySelector("#" + id)?.value || "");
      const mail = v("ac-mail").trim(), pass = v("ac-pass");
      if (a === "close") off();
      else if (a === "mode") { st.mode = e.target.closest("[data-a]").dataset.m; Cloud.clearMessage(); render(); }
      else if (a === "sync") Cloud.sync();
      else if (a === "editnick") { st.edit = "nick"; render(); }
      else if (a === "editpw") { st.edit = "pw"; render(); }
      else if (a === "canceledit") { st.edit = ""; Cloud.clearMessage(); render(); }
      else if (a === "savenick") { const n = v("ac-nick").trim(); if (n.length < 2 || n.length > 16) return bad("Biệt danh cần từ 2 đến 16 ký tự."); Cloud.changeNick(n).then(() => { st.edit = ""; render(); }); }
      else if (a === "savepw") { const p1 = v("ac-new"), p2 = v("ac-new2"); if (p1.length < 6) return bad("Mật khẩu cần ít nhất 6 ký tự."); if (p1 !== p2) return bad("Hai mật khẩu chưa giống nhau."); Cloud.changePassword(p1).then(() => { st.edit = ""; render(); }); }
      else if (a === "forgot") { e.preventDefault(); if (!mail) bad("Nhập email của bạn ở ô trên rồi bấm Quên mật khẩu."); else Cloud.resetPassword(mail); }
      else if (a === "newpass") { const p1 = v("ac-new"), p2 = v("ac-new2"); if (p1.length < 6) return bad("Mật khẩu cần ít nhất 6 ký tự."); if (p1 !== p2) return bad("Hai mật khẩu chưa giống nhau."); Cloud.setNewPassword(p1); }
      else if (a === "out") Cloud.signOut().then(() => { if (el.isConnected) render(); });
      else if (a === "in") { if (!mail || !pass) return bad("Hãy nhập tên tài khoản (email) và mật khẩu."); Cloud.signIn(mail, pass); }
      else if (a === "up") {
        const nick = v("ac-nick").trim(), p2 = v("ac-pass2");
        if (!/^\S+@\S+\.\S+$/.test(mail)) return bad("Hãy nhập một email hợp lệ làm tên tài khoản.");
        if (nick.length < 2 || nick.length > 16) return bad("Biệt danh cần từ 2 đến 16 ký tự.");
        if (pass.length < 6) return bad("Mật khẩu cần ít nhất 6 ký tự.");
        if (pass !== p2) return bad("Mật khẩu và phần xác nhận chưa giống nhau.");
        Cloud.signUp(mail, pass, nick);
      }
    });
  }

  // ---------- Tab Học ----------
  // Trang Học: lưới "Hôm nay học gì?" dẫn tới các mục luyện kỹ năng (thay cho lưới thẻ của tab Luyện cũ)
  function todayGrid() {
    let due = 0; try { due = Core.dueCount(); } catch (e) {}
    const C = [["type", "tone-blue", "Gõ câu", "Gõ lại câu mẫu, sai đâu sửa đó", "HSK 1–6"], ["flash", "tone-lav", "Từ vựng", "Học từ mới, ôn khi sắp quên", due ? due + " từ đến hạn" : "Thẻ lật"], ["gram", "tone-peach", "Ngữ pháp", "Học từng điểm, chắc từng cấp", "HSK 1–6"],
      ["read", "tone-green", "Đọc & dịch", "Dịch từng câu, có chấm điểm", "Song ngữ"], ["pron", "tone-pink", "Phát âm", "Thanh điệu, thanh mẫu, vận mẫu", "Pinyin"], ["video", "tone-lemon", "Video", "Xem video có phụ đề, nghe chép từng câu", "Luyện tai"]];
    return `<h2 class="h2">Hôm nay học gì?</h2><div class="ly-today">${C.map(([v, tone, t, d, tag]) => `<button type="button" class="ly-tc ${tone}" data-act="tab" data-v="${v}"><em>${esc(tag)}</em><b>${esc(t)}</b><small>${esc(d)}</small><span class="ly-tart">${(window.PIC && PIC.get(v)) || ic("target")}</span></button>`).join("")}</div>`;
  }
  function viewHome() {
    curTab = "learn"; nav.track = "";
    const L = S.ui.last, lt = L && Core.TRACKS[L.track];
    const card = (t) => {
      const have = t.levels.filter((n) => Core.unitCount(t.id, n) > 0).length;
      return `<button class="opt-card ${t.id}" data-act="track" data-v="${t.id}">
        <i class="wm">${ic(t.id === "std" ? "scroll-text" : "graduation-cap")}</i><b>${t.name}</b><span>${t.sub}</span><small>${have}/${t.levels.length} cấp đã có bài</small></button>`;
    };
    const RK = ["Người mới", "Học viên", "Chăm chỉ", "Vững vàng", "Thành thạo", "Bậc thầy"], rk0 = Core.rank(), ri = Math.max(0, RK.indexOf(rk0.title));
    const stops = RK.map((n, i) => `<span class="jstop ${i < ri ? "done" : i === ri ? "now" : ""}" title="${n}"></span>`).join("");
    const nick = Core.nick() || "Bạn", hs = (shopState().hscene) || "auto";
    const journey = Hero.html({
      avatar: Avatar.html(Avatar.mine(), nick, "sm"), name: esc(nick), sub: `${esc(rk0.title)} · ${S.xp || 0} XP`, rank: esc(rk0.title), pct: rk0.pct,
      need: rk0.need ? `Còn ${rk0.need} XP đến ${esc(rk0.nextTitle)}` : "Bạn đã đạt cấp cao nhất", stops, theme: hs, dark: Core.theme() === "dark",
      cont: L && lt ? `<button class="primary" data-act="continue">${ic("play")}<span><b>Tiếp tục học</b><small>${esc(lt.name)} · ${esc(L.label || "")}${L.title ? " · " + esc(L.title) : ""}</small></span></button>` : "",
      practice: "",
    });    const dz = window.Dash ? 1 : 0;
    show([], `
      ${dz ? Dash.top() : journey}
      ${Gate.note()}
      ${todayGrid()}
      ${dz ? Dash.html() : ""}
      <h2 class="h2">Học thêm</h2>
      <div class="opt-cards">
        <button class="opt-card thi" data-act="thi"><i class="wm">${ic("list-checks")}</i><b>Luyện thi</b><span>HSK và HSKK</span><small>Nghe, nói, đọc, viết, đề thi thử</small></button>
        <button class="opt-card cy" data-act="cy"><i class="wm">${ic("scroll-text")}</i><b>Thành ngữ</b><span>Tục ngữ và truyện</span><small>${(window.CY && CY.chengyu.length) || 0} thành ngữ · ${(window.CY && CY.proverbs.length) || 0} tục ngữ · ${(window.CY && CY.stories.length) || 0} truyện</small></button>
      </div>
      ${/* Đang ẩn Thủ Kinh Tiểu Quán theo yêu cầu: mở lại bằng cách đổi false thành true */ false && typeof Quan !== "undefined" ? `<h2 class="h2">Giải trí</h2><div class="opt-cards">${Quan.card()}</div>` : ""}`);
    if (dz) Dash.hydrate();
    homeRank();
  }
  // Bảng xếp hạng nằm ở Trang chủ (2026-11-23, kiểu AIO): chờ phiên đăng nhập khôi phục xong rồi mới tải
  let hrTries = 0;
  function homeRank() {
    const e = document.getElementById("home-rank"); if (!e) return;
    if (Cloud.configured && Cloud.available && !Cloud.user && hrTries < 12) { hrTries++; setTimeout(homeRank, 800); return; }
    hrTries = 0; viewRank(null, e).catch(() => {});
  }
  // ---------- Nhiệm vụ hôm nay (trước nằm ở tab Luyện; tab Luyện đã tách thành các mục riêng trên menu) ----------
  function viewQuests() {
    nav.track = "";
    show([[tabLabel(), "tab-root"], ["Nhiệm vụ hôm nay"]], `
      <section class="pcard tone-lemon lyq"><header class="pc-h"><span class="pc-i">${picOr("target")}</span><h2>Nhiệm vụ hôm nay</h2></header>
      <p class="note">Làm đủ nhiệm vụ để mở rương: nhận XP, và rương thứ ba còn tặng Siêu XP x2 trong 15 phút.</p>
      ${Core.boostLeft() > 0 ? `<div class="boostbar">${ic("zap")} Siêu XP x2 đang bật, còn ${fmtLeft(Core.boostLeft())}</div>` : ""}
      <div class="qpanel">${questRows(Core.quests())}</div>${monthBar()}
      <div class="row"><button type="button" class="primary" data-act="daily">${ic("calendar-check")} ${(S.ui.daily || {})[Core.dayStr()] ? "Làm lại Thử thách hôm nay" : "Thử thách hôm nay · 10 câu"}</button></div></section>
      <section class="pcard tone-peach lyq"><header class="pc-h"><span class="pc-i">${picOr("calendar-check")}</span><h2>Nhiệm vụ tuần</h2></header>${weekBar()}</section>`);
  }
  // Điện thoại: nút Menu ở thanh dưới mở bảng trượt lên với đủ các mục, thẻ hồ sơ và Cài đặt ở cuối
  function fullMenu() {
    const old = document.getElementById("mm-pop"); if (old) return old.remove();
    const me = Core.nick() || "Bạn", r = Core.rank(), st = Core.streakInfo ? Core.streakInfo() : null;
    let due = 0; try { due = Core.dueCount(); } catch (e) {}
    const row = (act, v, pk, i, n, b) => `<button type="button" class="mmrow ${v === curTab ? "on" : ""}" data-a="${act}" ${v ? `data-v="${v}"` : ""}><span class="mmi mmi-${pk}">${(window.PIC && PIC.get(pk)) || ic(i)}${b ? `<i class="badge">${b > 99 ? "99+" : b}</i>` : ""}</span><b>${n}</b></button>`;
    const tabs = TABS.filter((t) => !MBAR[t[0]] && t[0] !== "me").map((t) => row("tab", t[0], t[0], t[1], t[2], t[0] === "social" ? so.unread : 0)).join("");
    const extra = [row("srs", "", "srs", "repeat", "Ôn từ đến hạn", due), row("quests", "", "target", "target", "Nhiệm vụ hôm nay", 0), row("st-nk", "", "nk", "calendar-check", "Nhật ký học tập", 0), row("ideas", "", "ideas", "lightbulb", "Yêu cầu tính năng", 0)].join("");
    const el = document.createElement("div"); el.id = "mm-pop"; el.className = "mm-bg";
    el.innerHTML = `<div class="mm-sheet" role="dialog" aria-label="Menu"><i class="mm-grip" aria-hidden="true"></i><div class="mm-list">${tabs}<i class="mm-sep" aria-hidden="true"></i>${extra}</div>
      <div class="mm-me"><button type="button" class="mm-user" data-a="tab" data-v="me">${typeof Avatar !== "undefined" ? Avatar.html(Avatar.mine(), me, "hudav") : ""}<span><b>${esc(me)}</b><small>${esc(r.title)}</small></span><em>${ic("settings")} Cài đặt</em></button>
      <div class="mm-stats"><span><b>${ic("flame")} ${st ? st.streak || 0 : 0}</b><small>ngày liền</small></span><span><b>${S.xp || 0}</b><small>XP</small></span></div></div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("open"));
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const close = () => { document.removeEventListener("keydown", onKey); el.classList.remove("open"); setTimeout(() => el.remove(), 220); };
    document.addEventListener("keydown", onKey);
    el.addEventListener("click", (e) => {
      if (e.target === el) return close();
      const b = e.target.closest("[data-a]"); if (!b) return;
      document.removeEventListener("keydown", onKey); el.remove(); const a = b.dataset.a;
      if (a === "tab") return actions.tab(b.dataset.v);
      if (actions[a]) actions[a](b.dataset.v);
    });
  }
  // ---------- Ôn nhiều Unit: chọn tùy ý các Unit (nhiều cấp cũng được) rồi vào danh sách trò ôn tập ----------
  const mu = { track: "std", level: 1, sel: new Map(), scope: "all" };
  const MU_T = { vocab: ["Ôn nhiều Unit · Từ vựng", "Chọn các Unit muốn ôn, ở cấp nào cũng được. Chỉ ôn phần từ vựng của các Unit đã chọn."], grammar: ["Ôn nhiều Unit · Ngữ pháp", "Chọn các Unit muốn ôn, ở cấp nào cũng được. Chỉ ôn phần ngữ pháp của các Unit đã chọn."], all: ["Ôn nhiều Unit · Tổng hợp", "Chọn các Unit muốn ôn, ở cấp nào cũng được. Trộn từ vựng, ngữ pháp và bài khóa của tất cả Unit đã chọn."] };
  async function openMulti(scope) {
    mu.scope = MU_T[scope] ? scope : curTab === "flash" ? "vocab" : curTab === "gram" ? "grammar" : "all";
    if (!Core.visibleTracks().some((t) => t.id === mu.track)) mu.track = "std";
    const [muTitle, muNote] = MU_T[mu.scope];
    document.querySelectorAll(".mu-bg").forEach((x) => x.remove());
    const el = document.createElement("div"); el.className = "sheet-bg mu-bg"; document.body.appendChild(el);
    const key = (i) => `${mu.track}|${mu.level}|${i}`;
    async function draw() {
      const T = Core.TRACKS, lvs = T[mu.track].levels.filter((n) => Core.unitCount(mu.track, n) > 0);
      if (!lvs.includes(mu.level)) mu.level = lvs[0] || 1;
      el.innerHTML = `<div class="sheet mu"><div class="sheet-h"><b>${ic("layers")} ${muTitle}</b><button class="x" data-a="close">${ic("x")}</button></div><p class="note">${muNote}</p><p class="note">Đang tải…</p></div>`;
      if (mu.track === "new") await Core.ensureLevel(mu.level);
      const us = Core.units(mu.track, mu.level);
      const n = mu.sel.size, wc = new Set([...mu.sel.values()].flatMap((x) => x.u.words.map((w) => w.k))).size;
      el.innerHTML = `<div class="sheet mu"><div class="sheet-h"><b>${ic("layers")} ${muTitle}</b><button class="x" data-a="close">${ic("x")}</button></div>
        <p class="note">${muNote}</p>
        ${Core.visibleTracks().length > 1 ? `<div class="mu-row">${Core.visibleTracks().map((t) => t.id).map((k) => `<button class="mu-chip ${mu.track === k ? "on" : ""}" data-a="track" data-v="${k}">${esc(T[k].name)}</button>`).join("")}</div>` : ""}
        <div class="mu-row">${lvs.map((l) => { const c = [...mu.sel.keys()].filter((k) => k.startsWith(mu.track + "|" + l + "|")).length; return `<button class="mu-chip ${mu.level === l ? "on" : ""}" data-a="lv" data-v="${l}">${esc(Core.levelLabel(l))}${c ? `<i>${c}</i>` : ""}</button>`; }).join("")}</div>
        <div class="mu-row"><button class="mu-link" data-a="all">Chọn cả cấp</button><button class="mu-link" data-a="none">Bỏ chọn cấp này</button><button class="mu-link" data-a="clear">Bỏ chọn tất cả</button></div>
        <div class="mu-grid">${us.length ? us.map((u, i) => { const lock = Gate.unitLocked(mu.level, i), on = mu.sel.has(key(i)); return `<button class="mu-u ${on ? "on" : ""} ${lock ? "lock" : ""}" data-a="u" data-v="${i}" ${lock ? "disabled" : ""} title="${esc(u.title || "")}">${on ? "✓ " : lock ? "🔒 " : ""}${esc(u.label)}</button>`; }).join("") : `<p class="note">Cấp này chưa có Unit.</p>`}</div>
        <p class="mu-sum">${n ? `Đã chọn <b>${n}</b> Unit · <b>${wc}</b> từ` : "Chưa chọn Unit nào"}</p>
        <div class="row"><button class="primary big" data-a="go" ${n ? "" : "disabled"}>Tiếp tục ${ic("arrow-right")}</button></div></div>`;
    }
    el.addEventListener("click", async (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a, v = b.dataset.v;
      if (a === "close") return el.remove();
      if (a === "track") { mu.track = v; mu.level = T[v].levels[0]; return draw(); }
      if (a === "lv") { mu.level = +v; return draw(); }
      if (a === "clear") { mu.sel.clear(); return draw(); }
      if (a === "all" || a === "none" || a === "u") {
        if (mu.track === "new") await Core.ensureLevel(mu.level);
        const us = Core.units(mu.track, mu.level), pick = (i) => mu.sel.set(key(i), { u: us[i], i, list: us, track: mu.track, level: mu.level });
        if (a === "u") { const i = +v; mu.sel.has(key(i)) ? mu.sel.delete(key(i)) : pick(i); }
        else us.forEach((_, i) => { if (a === "none") mu.sel.delete(key(i)); else if (!Gate.unitLocked(mu.level, i)) pick(i); });
        return draw();
      }
      if (a === "go") {
        const P = [...mu.sel.values()]; if (!P.length) return;
        const words = [], seen = new Set(), grammar = [], gs = new Set(), texts = [], known = new Set();
        P.forEach(({ u, i, list }) => {
          u.words.forEach((w) => { if (!seen.has(w.k)) { seen.add(w.k); words.push(w); } });
          (u.grammar || []).forEach((g) => { if (!gs.has(g.zh)) { gs.add(g.zh); grammar.push(g); } });
          ((u.reading && u.reading.texts) || []).forEach((t) => texts.push(t));
          list.slice(0, i + 1).forEach((x) => x.words.forEach((w) => known.add(w.z)));
        });
        el.remove(); cleanup();
        const lvs = [...new Set(P.map((x) => x.level))].sort((a, b) => a - b);
        nav.unit = { key: "multi", label: "Ôn nhiều Unit", title: `${P.length} Unit`, words, grammar, reading: texts.length ? { texts } : null, track: P[0].track, level: Math.max(...P.map((x) => x.level)), knownWords: [...known], muLv: lvs };
        chooseWay();
      }
    });
    draw();
  }  // Sau khi chọn Unit: khung "Chọn cách học" kiểu AIO (Gõ câu hoặc Minigame), chỉ nội dung của mục đang mở
  function muSents(sc) {
    const u = nav.unit, out = [], seen = new Set(), add = (zh, vi) => { zh = String(zh || "").trim(); if (!zh || !vi || seen.has(zh)) return; seen.add(zh); out.push({ zh, vi }); };
    if (sc !== "grammar") (u.words || []).forEach((w) => add(w.e, w.ev));
    if (sc !== "vocab") (u.grammar || []).forEach((g) => ((g.d && g.d.ex) || []).forEach((x) => add(x[0], x[1])));
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out.slice(0, 60);
  }
  function chooseWay() {
    const u = nav.unit, sc = mu.scope || "all", cat = sc, sents = muSents(sc);
    const nG = gamesOf(cat).filter((g) => !HIDE_GAMES.has(g.id) && !(u.skip || []).includes(g.id) && (!g.available || g.available(u, scopeFor(cat, null).ctx))).length;
    const lvTxt = (u.muLv || []).map((l) => Core.levelLabel(l)).join(", "), what = sc === "vocab" ? `${u.words.length} từ` : sc === "grammar" ? `${u.grammar.length} điểm ngữ pháp` : `${u.words.length} từ · ${u.grammar.length} điểm ngữ pháp`;
    const all = sc === "all", O = [
      ["type", "keyboard", all ? "Gõ câu tổng hợp" : "Ôn qua gõ câu", sents.length ? `${sents.length} câu ví dụ, gõ lại từng từ, từng cụm rồi cả câu` : "Các Unit này chưa có câu ví dụ", !sents.length],
      ["quiz", "list-checks", "Bài tập nhiều dạng", (u.words || []).length || sents.length ? "Trắc nghiệm, điền, sắp xếp, nghe, nối cặp… tự chọn dạng bài" : "Các Unit này chưa có từ hoặc câu", !((u.words || []).length || sents.length) || !(window.GramLab && GramLab.custom)],
      ["mini", "gamepad-2", all ? "Minigame tổng hợp" : "Minigame", nG ? `${nG} trò ${sc === "vocab" ? "về từ vựng" : sc === "grammar" ? "về ngữ pháp" : "trộn từ vựng, ngữ pháp, bài khóa"}` : "Chưa có trò phù hợp", !nG]];
    let pick = (O.find((o) => !o[4]) || O[0])[0];
    const el = document.createElement("div"); el.className = "sheet-bg cw-bg"; document.body.appendChild(el);
    const draw = () => { el.innerHTML = `<div class="sheet cw" role="dialog" aria-modal="true" aria-label="Chọn cách học"><div class="cw-h"><b>Chọn cách học</b><button class="x" data-a="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="cw-info"><b>${esc(u.title)} · ${esc(lvTxt)}</b><small>${esc({ vocab: "Từ vựng", grammar: "Ngữ pháp", all: "Tổng hợp" }[sc])} · ${what}</small></div>
      <div class="cw-opts">${O.map(([k, i, t, d, off]) => `<button type="button" class="cw-o ${pick === k ? "on" : ""}" data-a="pick" data-v="${k}" ${off ? "disabled" : ""} aria-pressed="${pick === k}"><span class="cw-i">${ic(i)}</span><span><b>${t}</b><small>${esc(d)}</small></span></button>`).join("")}</div>
      <div class="cw-f"><button type="button" class="ghost" data-a="close">Huỷ</button><button type="button" class="cw-go" data-a="go">Bắt đầu ${ic("arrow-right")}</button></div></div>`; };
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "close") return el.remove();
      if (a === "pick") { pick = b.dataset.v; return draw(); }
      if (a === "go") {
        el.remove(); cleanup();
        if (pick === "type") { if (window.Study && Study.customStart) Study.customStart({ key: "mu:" + sc + ":" + Date.now().toString(36), title: (all ? "Gõ câu tổng hợp" : "Gõ câu") + " · " + u.title, sents, back: { flash: "Luyện từ vựng", gram: "Luyện ngữ pháp", path: "Lộ trình" }[curTab] || "Quay lại", scope: sc }); return; }
        if (pick === "quiz") { const back = { flash: "Luyện từ vựng", gram: "Luyện ngữ pháp", path: "Lộ trình" }[curTab] || "Quay lại", tb = curTab; GramLab.custom({ fixed: sc === "vocab", key: "mu:" + sc + ":" + (u.key || u.title), title: "Bài tập · " + u.title, words: sc === "grammar" ? [] : u.words || [], sents: sc === "vocab" ? [] : sents, gram: sc === "vocab" ? [] : (u.grammar || []).map((g) => g.zh), head: [[back]], back: () => actions.tab(tb) }); return; }
        reviewSheet(null, cat);
      }
    });
    draw();
  }
  // ---------- Tab Cá nhân ----------
  // Thanh cá nhân hiện khi vào chơi: ảnh đại diện, bảng tên, huy hiệu, cấp độ, thanh XP, vàng
  const hudHtml = () => { const look = Avatar.mine(), nick = Core.nick() || "Bạn", xp = S.xp || 0, lv = Avatar.levelOf(xp), a = Avatar.xpAt(lv), n = Avatar.xpAt(lv + 1), pct = Math.max(2, Math.min(100, Math.round(((xp - a) / (n - a)) * 100)));
    return `<div class="hud" data-act="pf-me">${Avatar.html(look, nick, "hudav")}<div class="hudm"><div class="hudn">${look.vip ? Avatar.vipMark(look.vip) : ""}${Avatar.badgeSvg(look)}${Avatar.plateHtml(look, nick, "fill")}${Avatar.levelFlag(lv)}</div><div class="hudx" title="${xp} XP"><i style="width:${pct}%"></i></div></div><span class="hudc">${ic("coins")} ${Core.coins()}</span></div>`; };
  // Dải đặc quyền và nút ủng hộ ở tab Cá nhân
  const isAdmin = () => Cloud.perk === "owner" || Cloud.perk === "admin";
  const langRow = () => (typeof I18n !== "undefined" ? I18n.pickerHtml() : "");
  const ownerBar = () => Cloud.realPerk === "owner" ? `<div class="perkbar owner">${ic("crown")}<span>Chủ ứng dụng · Chế độ chủ ${Cloud.ownerOn ? "đang BẬT (đủ mọi quyền)" : "đang TẮT (dùng như người thường)"}${Core.teach() ? " · Dạy học BẬT" : ""}</span><button type="button" data-act="owner-open">Bảng điều khiển</button><button type="button" data-act="owner-toggle">${Cloud.ownerOn ? "Tắt" : "Bật"}</button></div>` : "";
  const perkRow = () => `${ownerBar()}${Cloud.realPerk === "owner" ? `<div id="me-reqs"></div>` : ""}`;
  function donateSheet() {
    const D = window.DONATE || {}, hasBank = D.bank && D.account, enc = encodeURIComponent;
    const img = D.qrImage || (hasBank ? `https://img.vietqr.io/image/${enc(D.bank)}-${enc(D.account)}-compact2.png?accountName=${enc(D.name || "")}&addInfo=${enc(D.note || "")}` : "");
    const el = document.createElement("div"); el.className = "sheet-bg";
    el.innerHTML = `<div class="sheet donsheet"><div class="sheet-h"><b>${ic("heart")} ${esc(D.title || "Ủng hộ tác giả")}</b><button class="x" data-a="close">${ic("x")}</button></div>
      <p class="note">${esc(D.message || "")}</p>
      ${img ? `<div class="donqr"><img src="${esc(img)}" alt="Mã QR ủng hộ" loading="lazy"></div>` : `<div class="fbk low">Chủ ứng dụng chưa cài thông tin ủng hộ.${Cloud.perk === "owner" ? " Bạn mở tệp js/config.js, điền mục DONATE (mã QR hoặc ngân hàng, số tài khoản, tên) rồi đăng lại web." : ""}</div>`}
      ${hasBank ? `<div class="donrows"><div><small>Ngân hàng</small><b>${esc(D.bank)}</b></div><div><small>Số tài khoản</small><b>${esc(D.account)}</b><button type="button" data-a="copy" data-t="${esc(D.account)}">Chép</button></div>${D.name ? `<div><small>Chủ tài khoản</small><b>${esc(D.name)}</b></div>` : ""}${D.note ? `<div><small>Nội dung</small><b>${esc(D.note)}</b></div>` : ""}</div>` : ""}
      <div class="row"><button data-a="close">Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "close") el.remove(); if (b.dataset.a === "copy") { try { navigator.clipboard.writeText(b.dataset.t); b.textContent = "Đã chép"; } catch (er) {} } });
  }  const profileCard = () => `<button class="pfme" data-act="pf-me">${Avatar.html(Avatar.mine(), Core.nick() || "Bạn", "md")}<span><b>${esc(Core.nick() || "Bạn")}</b><small>Trang cá nhân · ${esc(Core.rank().title)}</small></span><i>${ic("chevron-right")}</i></button><div class="pftiles${signed() ? " two" : " one"}"><button type="button" class="pft t2" data-act="inv"><span class="pfti">${picOr("backpack")}${invBadge()}</span><b>Kho đồ</b><small>Vật phẩm, giao diện, nhân vật, thử đồ</small></button>${signed() ? `<button type="button" class="pft t3" data-act="share-look"><span class="pfti">${picOr("share-2")}</span><b>Khoe tạo hình</b><small>Đăng lên bảng tin</small></button>` : ""}</div>`;
  // Các mục dài ở tab Cá nhân (Giao diện, Hướng dẫn, Tài khoản) là ngăn kéo: mặc định thu gọn, bấm vào thì xổ ra và nhớ trạng thái khi vẽ lại.
  const meOpen = {};
  const sec = (id, title, html) => `<details class="mesec" data-sec="${id}" ${meOpen[id] ? "open" : ""}><summary><h2 class="h2">${title}</h2><span class="mchev">${ic("chevron-right")}</span></summary><div class="mesec-b">${html}</div></details>`;
  root.addEventListener("toggle", (e) => { const d = e.target; if (d && d.dataset && d.dataset.sec) meOpen[d.dataset.sec] = d.open; }, true);
  function viewMe() {
    if (curTab === "me" && document.querySelector(".pfme")) keepScroll = true;
    curTab = "me"; nav.track = "";
    const r = Core.rank();
    const P = typeof PastelSet !== "undefined" ? PastelSet : null;
    const card = (id, tone, icon, title, body) => P.card(id, tone, icon, title, body);
    show([], `
      <div class="pset">${P.tabs()}
      <div class="pset-grid">
      ${card("profile", "pink", "user-round", "Hồ sơ", `${profileCard()}<div class="melist"><button class="mebtn" data-act="nick-edit2"><span>${picOr("pencil-line")}</span><b>Biệt danh xếp hạng${Core.nick() ? ": " + esc(Core.nick()) : ""}</b><i>${ic("chevron-right")}</i></button><button class="mebtn" data-act="pf-me"><span>${picOr("user-round")}</span><b>Trang cá nhân của tôi</b><i>${ic("chevron-right")}</i></button></div>`)}
      ${card("friends", "peach", "users-round", "Bạn bè", P.friendsHtml())}
      ${card("goal", "lemon", "flag", "Mục tiêu hằng ngày", `${P.goalHtml()}${typeof Remind !== "undefined" ? Remind.rowHtml() : ""}`)}
      ${card("look", "green", "palette", "Giao diện", `${P.themeHtml()}
        <div class="melist"><button class="mebtn" data-act="inv-look"><span>${picOr("backpack")}</span><b>Đổi màu, hình nền, hiệu ứng ở Kho đồ</b><i>${ic("chevron-right")}</i></button>
        <button class="mebtn swrow" data-act="sfx-toggle" role="switch" aria-checked="${!S.ui.mute}" aria-label="Âm thanh hiệu ứng"><span>${picOr(S.ui.mute ? "volume-x" : "volume-2")}</span><b>Âm thanh hiệu ứng</b><span class="sw ${S.ui.mute ? "" : "on"}"><i></i></span></button></div>${langRow()}`)}
      ${card("level", "lav", "crown", "Cấp độ", `${perkRow()}${Cloud.realPerk === "owner" ? `<div class="melist"><button class="mebtn" data-act="owner-open"><span>${picOr("panel")}</span><b>Bảng điều khiển</b><i>${ic("chevron-right")}</i></button></div>` : ""}<div class="panel"><b>${esc(r.title)}</b> · ${S.xp} XP${r.need ? `<div class="note">Còn ${r.need} XP lên ${esc(r.nextTitle)}</div>` : ""}<div class="xpbar"><div style="width:${r.pct}%"></div></div><div class="note">Đã nhớ vững ${Core.mastered()} từ · XP tuần này ${Core.weekInfo().xp}</div></div>`)}
      ${card("streak", "peach", "flame", "Chuỗi ngày học", streakCard())}
      ${sec("guide", "Hướng dẫn", `
      <p class="note">Bấm vào một mục để app <b>tự thao tác cho bạn xem</b> (con trỏ chạy tới nút rồi bấm thật), hoặc <b>tự bấm theo</b> từng bước.</p>
      <div class="guidelist">${Guide.list().map(([id, n]) => `<button class="mebtn" data-act="guide" data-v="${id}"><span>${picOr("lightbulb")}</span><b>${esc(n)}</b><i>${ic("chevron-right")}</i></button>`).join("")}</div>
      <div class="melist"><button class="mebtn" data-act="tour"><span>${picOr("lightbulb")}</span><b>Giới thiệu nhanh các tab (có chú thích)</b><i>${ic("chevron-right")}</i></button></div>
      <div class="helplist">
        <details><summary>Cửa hàng, thành tựu và quà</summary><p>Tab Cửa hàng ở thanh dưới. Vàng kiếm khi học xong bài, làm nhiệm vụ, hoàn thành thành tựu và giữ lửa. Tab Giao diện có ký hiệu đánh giá (thay cho sao) và kiểu trang Unit để bạn đổi theo ý thích. Tab Thành tựu chia nhóm Học tập, Chuỗi lửa, Sưu tầm, Tốc độ: đạt mốc thì nhận vàng và quà như rương, thẻ Siêu XP, thẻ Vàng x2 (cất ở Kho đồ trong tab Cá nhân). Thành tựu đạt rồi có nút chia sẻ lên bảng tin.</p></details>
        <details><summary>Lời thề giữ lửa, bùa và phục hồi chuỗi</summary><p>Bấm chip ngọn lửa ở đầu trang để mở trang Chuỗi ngày học. Lập lời thề giữ lửa 3, 7, 14 hoặc 30 ngày: giữ đủ thì nhận vàng, rương và bùa, rồi lập lời thề tiếp. Bùa giữ lửa tự che chở khi bạn lỡ nghỉ (tối đa 2, đủ rồi thì bùa dư đổi thành 100 vàng). Chuỗi vừa đứt thì bấm Phục hồi chuỗi ở cùng trang (tốn bùa hoặc vàng).</p></details>
        <details><summary>Điểm danh hằng ngày</summary><p>Bấm biểu tượng lịch ở đầu trang chủ để điểm danh mỗi ngày, nhận vàng và vật phẩm. Bảng có 28 ngày, bỏ lỡ một ngày không bị mất tiến độ. Các mốc ngày 7, 14, 21 và 28 có quà đặc biệt (vàng, rương, thẻ Siêu XP, thẻ Vàng, bùa giữ lửa). Xong ngày 28 thì bắt đầu vòng mới.</p></details>
        <details><summary>Độ khó Dễ, Vừa, Khó</summary><p>Một số trò (Mưa Chữ, Đua Mây, Đập Yêu Quái, Chém Hoa Quả, Nổ Bóng…) có thanh chọn độ khó ngay trên màn chơi. Càng khó thì quái chạy nhanh hơn, ít thời gian và ít tim hơn, bù lại XP và vàng nhận được nhân thêm (Dễ x0.8, Vừa x1, Khó x1.5).</p></details>
        <details><summary>Tốc Ấn và ký hiệu đánh giá</summary><p>Trả lời đúng nhiều trong thời gian ngắn thì cuối bài được đóng Tốc Ấn (tối đa 5 mây Mây bay) kèm vàng thưởng. Mỗi trò được chấm bằng 3 ký hiệu; bạn mua ký hiệu khác trong Cửa hàng, tab Giao diện.</p></details>
        <details><summary>Blog, bình luận và nhắn tin</summary><p>Mục Blog trên menu: xem bài của mọi người, đăng trạng thái, thả tim, bình luận, chia sẻ thành tựu hay tạo hình. Mục Bạn bè, thẻ Tin nhắn: nhập biệt danh để nhắn; nếu chưa là bạn bè thì app gửi lời mời kết bạn trước. Cần đăng nhập và đặt biệt danh.</p></details>
        <details><summary>Nhắc học mỗi ngày</summary><p>Ở tab Cá nhân, mục Nhắc học: bật lên rồi chọn giờ. Đến giờ mà hôm đó bạn chưa học thì web nhắc. Nhắc hoạt động khi web đang mở hoặc đã thêm vào màn hình chính.</p></details>
        <details><summary>Học một bài thế nào?</summary><p>Vào tab Trang chủ, chọn giáo trình, cấp, rồi Unit. Mỗi Unit gồm từ vựng, ngữ pháp, bài khóa và tình huống giao tiếp. Đọc phần lý thuyết rồi bấm Ôn tập để chơi game.</p></details>
        <details><summary>Ôn nhiều Unit cùng lúc</summary><p>Ở tab Trang chủ, mục Học thêm, bấm thẻ Ôn nhiều Unit (hoặc nút Ôn nhiều Unit ở trang Luyện ngữ pháp). Chọn giáo trình, chọn cấp rồi bấm từng Unit muốn ôn (đổi sang cấp khác để chọn thêm, hoặc bấm Chọn cả cấp). Sau đó bấm Chọn trò để ôn: từ vựng, ngữ pháp và bài khóa của tất cả Unit đã chọn được trộn lại, chỉ dùng từ trong phạm vi đã chọn.</p></details>
        <details><summary>Mẹo chơi một số trò</summary><p>Mưa Chữ: gõ nhầm hoặc gõ dở mà chữ rơi mất thì bấm Shift hoặc Delete (hay nút Xóa) để xóa nhanh rồi gõ lại. Các trò nối cặp (Nối Tổng Hợp, Ghép Câu – Nghĩa, Ghép Cặp Tốc Độ): chạm cột nào trước cũng được, ô đang chọn sẽ nổi lên có dấu tích; chạm lại ô đó để bỏ chọn. Đập Yêu Quái: đập xong đọc đáp án rồi tự sang câu sau, không cần bấm Tiếp tục. Phím tắt trên máy tính: Enter = Tiếp tục; A, B, C, D = chọn đáp án tương ứng; ở trò nối cặp bấm số (cột trái) và chữ (cột phải), bấm lại để bỏ chọn. Trong lúc chơi có nút Chơi lại và Đổi game ngay trên thanh trò chơi. Dịch Câu (mục Bài khóa trong phần Ôn tập): dịch Việt sang Trung bằng cách xếp từ, và chọn nghĩa đúng cho câu tiếng Trung. Từ HSK 2 trở đi các trò không hiện pinyin để bạn tự nhớ.</p></details>
        <details><summary>Chưa biết gì thì bắt đầu từ đâu?</summary><p>Vào Học, bấm "Mới bắt đầu? Học Pinyin từ số 0". Học lần lượt 9 bài, nghe mẫu và luyện tập ở từng bài.</p></details>
        <details><summary>Xem và tập viết chữ Hán</summary><p>Ở thẻ từ vựng, bấm Cách viết. Tab Xem cho thấy thứ tự nét. Tab Tập viết cho bạn vẽ đè lên nét mờ, web sẽ chấm từng nét.</p></details>
        <details><summary>Chuỗi ngày học và XP</summary><p>Chơi ít nhất một ải mỗi ngày để giữ chuỗi. Đủ 7 ngày liên tiếp được tặng một bùa giữ lửa (tối đa 2, nếu đã đủ thì bùa dư đổi thành 100 vàng). XP càng nhiều thì danh hiệu càng cao.</p></details>
        <details><summary>Đăng nhập và dùng nhiều thiết bị</summary><p>Bấm "Đăng nhập, lưu tiến độ" ở trên, dùng cùng email trên các máy để đồng bộ. Quên mật khẩu thì bấm "Quên mật khẩu?" ở màn hình đăng nhập.</p></details>
        <details><summary>Giải đấu tuần</summary><p>Đặt biệt danh rồi chơi để có XP. Mỗi tuần người đứng đầu nhóm lên hạng, người cuối rớt hạng.</p></details>
        <details><summary>Chơi cùng bạn bè trong phòng</summary><p>Vào tab Bạn bè, chọn Phòng chơi. Bấm Tạo phòng để chọn trò, cấp HSK, số người và mật khẩu (nếu muốn), rồi gửi mã phòng cho bạn. Bạn bè vào bằng cách nhập mã, hoặc chọn phòng đang chờ trong Sảnh chờ, hoặc bấm Vào nhanh. Cần đăng nhập. Muốn thử một mình thì chọn Chơi thử với máy (có bot, không tính thưởng).</p></details>
        <details><summary>Trong phòng chờ: chọn đội, đổi trò, chat, mic</summary><p>Mỗi người chọn một màu đội. Chủ phòng bấm Cài đặt phòng để đổi trò, cấp độ hay số người mà không cần tạo lại phòng. Khung Trò chuyện nhắn tin cho cả phòng. Bấm Vào đàm thoại để nói chuyện bằng mic (trình duyệt sẽ hỏi quyền micro, nên đeo tai nghe). Thắng có vàng và XP cố định, mỗi ngày có giới hạn.</p></details>
        <details><summary>Trang cá nhân và kết bạn</summary><p>Bấm vào tên một người ở bảng xếp hạng, bảng tin, danh sách bạn bè hoặc trong phòng để xem trang cá nhân của họ rồi bấm Kết bạn, Nhắn tin hay Mời vào phòng. Trang cá nhân của bạn ở tab Cá nhân: có nhân vật, bảng tên, huy hiệu, cờ cấp độ, lời giới thiệu. Chạm vào nhân vật để xem động tác.</p></details>
        <details><summary>Cửa hàng, vàng và thử đồ</summary><p>Vàng kiếm được khi học xong bài, điểm danh, làm nhiệm vụ và thành tựu. Ở Cửa hàng, tab Thời trang có Gương Thần cố định phía trên: lia chuột hoặc chạm vào món để xem thử (thử nhiều món cùng lúc), rồi bấm Mua và mặc, Đặt lại hoặc Cởi hết. Trong Kho đồ, Gương Thần còn cho xem cả giao diện, hình nền, nút bấm và các kiểu trò chơi phối cùng nhau. Các tab khác có trái cây, vết chém, giao diện, linh vật. Món mua xong dùng được mãi, đồ trong Kho đồ do bạn tự bấm dùng.</p></details>
        <details><summary>Biểu cảm và động tác nhân vật</summary><p>Ở Thời trang chọn mục Biểu cảm hoặc Động tác để đặt kiểu mặt và động tác lúc đứng chờ, lúc thắng và lúc thua. Nhân vật sẽ làm đúng biểu cảm đó khi bạn trả lời đúng hoặc sai, và làm động tác thắng hay thua ở cuối ván.</p></details>
      </div>`)}
      ${card("privacy", "blue", "shield-check", "Quyền riêng tư và tài khoản", `<p class="note">Ngày sinh chỉ dùng để thống kê độ tuổi, không hiện cho người khác. Biệt danh và XP hiện trên bảng xếp hạng và bảng tin; bạn tự chọn ẩn hay hiện tên ở từng nơi. Khi ẩn, người lạ thấy tên con vật ẩn danh, bạn bè vẫn thấy biệt danh của bạn.</p><div class="melist">
        <button class="mebtn" data-act="account"><span>${ic(Cloud.user ? "user-round-check" : "log-in")}</span><b>${Cloud.user ? "Đã đăng nhập · đồng bộ" : "Đăng nhập, lưu tiến độ"}</b><i>${ic("chevron-right")}</i></button>${Cloud.user ? `<div id="pv-nick"><button class="mebtn" data-act="pv-nick"><span>${ic("at-sign")}</span><b>Biệt danh: <em class="pvname">${Core.nick() ? esc(Core.nick()) : "chưa đặt"}</em><small class="pvsub">Bấm để đổi biệt danh · mỗi 30 ngày đổi được 1 lần</small></b><i>${ic("pencil-line")}</i></button></div>
        <button class="mebtn swrow pvtog" id="rank-hide-btn" data-act="rank-hide" role="switch" aria-checked="true"><span>${ic("trophy")}</span><b>Hiện tên trong bảng xếp hạng<small class="pvsub">đang tải…</small></b><span class="sw"><i></i></span></button>
        <button class="mebtn swrow pvtog" id="feed-name-btn" data-act="feed-name" role="switch" aria-checked="false"><span>${ic("eye")}</span><b>Hiện tên trong bảng tin<small class="pvsub">đang tải…</small></b><span class="sw"><i></i></span></button>` : ""}</div>`)}
      ${card("request", "green", "lightbulb", "Yêu cầu tính năng", P.requestHtml())}
      </div></div>
      <footer class="foot"><button class="link" data-act="reset">Xóa toàn bộ tiến độ trên máy này</button></footer>`);
    if (Cloud.realPerk === "owner" && window.Profile && Profile.meReqs) Profile.meReqs();
  }

  // ---------- 2. Chọn cấp HSK ----------
  function viewLevels() {
    const t = Core.TRACKS[nav.track];
    show([["Trang chủ", "home"], [t.name]], `
      <h2 class="h2">${t.name} · chọn cấp độ</h2>
      <div class="lv-grid">${t.levels.map((n) => {
        const c = Core.unitCount(nav.track, n);
        return `<button class="lv ${c ? "" : "off"}" ${c ? `data-act="level" data-v="${n}"` : "disabled"}>
          <b>${Core.levelLabel(n)}</b><small>${c ? c + " Unit" : "Đang cập nhật"}</small></button>`;
      }).join("")}</div>
      <p class="note">${nav.track === "msu" ? "Giáo trình 速通汉语 (MSUTONG): từ vựng, ngữ pháp tóm tắt và file nghe. Gồm Trung cấp 1–4 và Sơ cấp 1–4." : nav.track === "std" ? "HSK 2.0 gồm 6 cấp. Các cấp chưa có bài sẽ được bổ sung dần." : "HSK 3.0 gồm 9 cấp; Excel gộp 7–9 thành một nhóm."}</p>`);
  }

  // ---------- 3. Danh sách Unit ----------
  async function viewUnits() {
    const t = Core.TRACKS[nav.track];
    show([["Trang chủ", "home"], [t.name, "levels"], [Core.levelLabel(nav.level)]], `<p class="note">Đang tải…</p>`);
    if (nav.track === "new") await Core.ensureLevel(nav.level);
    nav.units = Core.units(nav.track, nav.level);
    show([["Trang chủ", "home"], [t.name, "levels"], [Core.levelLabel(nav.level)]], `
      <h2 class="h2">${Core.levelLabel(nav.level)} · chọn Unit</h2>
      <div class="unit-list">${nav.units.map((u, i) => {
        const its = Core.unitItems(u), done = its.filter((it) => itemStars(u, it) > 0).length;
        const lk = Gate.unitLocked(nav.level, i);
        return `<button class="unit${lk ? " locked" : ""}" data-act="unit" data-v="${i}">
          <span class="ub">${esc(u.label.replace("Unit ", ""))}</span>
          <span class="ut"><b>${esc(u.label)}${u.title ? " · " + esc(u.title) : ""}</b>
            <small>${u.words.length} từ${u.grammar.length ? " · " + u.grammar.length + " ngữ pháp" : ""}${u.reading && u.reading.texts ? " · " + u.reading.texts.length + " bài khóa" : ""}</small></span>
          <span class="us">${lk ? ic("lock") : done + "/" + its.length}</span></button>`;
      }).join("")}</div>${nav.track === "msu" && window.MSU ? MSU.exButton(nav.level) : ""}`);
  }

  // ---------- 4. Một Unit: lộ trình các mục học ----------
  // Biểu tượng riêng cho các mục trong Unit: bút lông (ngữ pháp), cuộn kinh (bài khóa), mây thoại (giao tiếp), pháp luân (ôn tập)
  const LAN_ICONS = {
    grammar: '<path d="M22 3.5 L28.5 10 L14.5 24 L8 17.5Z"/><path d="M8 17.5 C4.5 19.5 4 25 3 29 C8 28.5 12 27.5 14.5 24"/><path d="M20 6 L26 12"/><circle cx="25.5" cy="26.5" r="1.8" fill="currentColor" stroke="none"/>',
    reading: '<rect x="4.5" y="3.5" width="23" height="3.5" rx="1.75"/><rect x="4.5" y="25" width="23" height="3.5" rx="1.75"/><path d="M8 7 V25 M24 7 V25"/><path d="M12 12 H20 M12 16 H20 M12 20 H17"/>',
    talk: '<path d="M10 23 C4 23.5 2.5 15.5 8 14 C8.5 8.5 15.5 6.5 18.5 10.5 C23.5 8.5 29 13 26 18.5 C29 22 25 25 21 24 L15 24 L11 29Z"/><circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none"/><circle cx="17" cy="17" r="1.4" fill="currentColor" stroke="none"/><circle cx="22" cy="17" r="1.4" fill="currentColor" stroke="none"/>',
    wheel: '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="3.5"/><path d="M16 5 V12.5 M16 19.5 V27 M5 16 H12.5 M19.5 16 H27 M8.2 8.2 L13.4 13.4 M18.6 18.6 L23.8 23.8 M23.8 8.2 L18.6 13.4 M13.4 18.6 L8.2 23.8"/>',
  };
  const lanIcon = (k) => `<svg viewBox="0 0 32 32" class="lani" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LAN_ICONS[k === "grammar" || k === "talk" || k === "wheel" ? k : "reading"]}</svg>`;
  function viewUnit() {
    const u = nav.unit;
    nav.items = Core.unitItems(u);
    const crumbs = nav.track ? [...baseCrumbs(), [u.label]] : [["Trang chủ", "home"], ["Sổ sai"]];
    const done = nav.items.filter((it) => itemStars(u, it) > 0).length;
    const tile = (it) => it.type === "vocab" ? `<span class="pic vocab">${esc(it.icon)}</span>` : it.type === "grammar" ? `<span class="pic grammar">${ic("pen-line")}</span>` : it.type === "talk" ? `<span class="pic reading">${ic("messages-square")}</span>` : `<span class="pic reading">${ic("book-open")}</span>`;
    show(crumbs, `
      ${u.key === "review" ? `<div class="sosai-hero"><span class="sosai-ic">${ic("book-marked")}</span><div><b>Sổ sai</b><p>Những từ bạn hay nhầm, ôn lại cho thật chắc</p><small>${nav.items.length} nhóm · đã ôn ${done}/${nav.items.length}</small></div><button type="button" class="sosai-go" data-act="review-unit">${ic("repeat")} Ôn tất cả</button></div>`
        : `<div class="unit-head"><span class="ub big">${esc(u.label.replace("Unit ", "") || "·")}</span><div><b>${esc(u.label)}</b><div class="zh">${esc(u.title)}</div><small class="note">Đã ôn ${done}/${nav.items.length} mục</small></div></div>
      <button class="lan-review" data-act="review-unit"><i class="cap l"></i><span class="sc-in">${lanIcon("wheel")}<b>Ôn tập cả Unit</b></span><i class="cap r"></i></button>
      ${typeof Flash !== "undefined" && u.words && u.words.length ? `<button type="button" class="fc-unitbtn" data-act="fc-unit">${ic("layers")}<span><b>Luyện từ vựng Unit này</b><small>${u.words.length} từ · ôn nhanh bằng thẻ lật hoặc ôn sâu bằng cách gõ lại từ</small></span></button>` : ""}`}
      <div class="urows">${(() => { const next = nav.items.findIndex((it) => !itemStars(u, it)); return nav.items.map((it, i) => { const st = itemStars(u, it), kind = it.type === "vocab" ? "v" : it.type === "grammar" ? "g" : it.type === "talk" ? "t" : "r", inner = it.type === "vocab" ? `<span class="uri zh">${esc(it.icon)}</span>` : `<span class="uri">${ic(it.type === "grammar" ? "pen-line" : it.type === "talk" ? "messages-square" : "book-open")}</span>`; return `
        <button class="urow k-${kind} ${st ? "lit" : ""} ${i === next ? "next" : ""}" data-act="item" data-v="${i}">
          ${inner}<span class="urt"><small>${esc(it.sub)}</small><b>${esc(it.title)}</b></span>
          ${i === next && !st ? `<em class="urn">Tiếp theo</em>` : ""}<span class="urc ${st ? "on" : ""}">${st ? ic("circle-check") : ""}</span></button>`; }).join(""); })()}</div></div>`);
  }

  // ---------- 5. Một mục học: lý thuyết + nút Ôn tập ----------
  const grammarCtx = (u, gi) => {
    const pts = gi == null ? u.grammar : [u.grammar[gi]];
    const sents = [];
    const seenZh = new Set();   // câu gốc trong giáo trình đi trước, câu bổ sung (CURR.gx, nhãn x:1) chỉ thêm nếu chưa trùng
    pts.forEach((g) => {
      if (!g || !g.d) return;
      g.d.ex.forEach((e) => { seenZh.add(e[0]); sents.push({ zh: e[0], vi: e[1], py: (e[2] || []).join(" "), f: g.d.f || [], a: g.d.a || [] }); });
      ((window.CURR && CURR.gx && CURR.gx[g.zh]) || []).forEach((e) => { if (!seenZh.has(e[0])) { seenZh.add(e[0]); sents.push({ zh: e[0], vi: e[1], py: e[2] || "", f: e[3] ? [e[3]] : g.d.f || [], a: g.d.a || [], x: 1 }); } });
    });
    return { sents, title: gi == null ? "Cả Unit" : u.grammar[gi].zh };
  };
  const readingCtx = (u, ri) => {
    const texts = (u.reading && u.reading.texts) || [];
    if (texts.length) {
      let sel = ri == null || ri < 0 ? texts : [texts[ri]];
      if (sel.length === 1 && sel[0].lines.length < 4) sel = texts;   // bài khóa ngắn: ôn cùng các bài khóa khác của Unit
      const sents = [];
      sel.forEach((t, ti) => t.lines.forEach((l) => sents.push({ zh: l.zh, vi: l.vi || "", py: Array.isArray(l.py) ? l.py.join(" ") : "", who: l.who || "", text: ti })));
      return { texts: sel, sents, real: true };
    }
    return { texts: [], sents: [], real: false };
  };
  const scopeFor = (cat, it) => {
    const u = nav.unit;
    if (cat === "grammar") return { words: u.words, ctx: grammarCtx(u, it ? it.gi : null) };
    if (cat === "reading") return { words: u.words, ctx: readingCtx(u, it ? it.ri : null) };
    if (cat === "all") return { words: u.words, ctx: { g: grammarCtx(u, null), r: readingCtx(u, null) } };
    return { words: it ? it.words : u.words, ctx: undefined };
  };

  // Cấu tạo chữ: 海 = 氵 (nước) + 每
  const btLine = (z) => {
    const T = window.BT; if (!T) return "";
    const parts = [...z].filter((c) => T.c[c]).slice(0, 3).map((c) => {
      const e = T.c[c], nm = (x, h) => (T.n[x] ? T.n[x].vi : h || "");
      const f = (x, h) => esc(x) + (nm(x, h) ? `<small>(${esc(nm(x, h))})</small>` : "");
      return `<span class="bl"><b>${esc(c)}</b> = ${f(e.a, e.ha)} + ${f(e.b, e.hb)}</span>`;
    });
    return parts.length ? `<div class="btline">${parts.join("")}</div>` : "";
  };
  const POS_SHORT =(t) => (t || "").toUpperCase();
  function vocabHtml(it) {
    return `<div class="wlist">${it.words.map((w) => `
      <div class="wcard" data-act="speak" data-v="${esc(w.z)}">
        <div class="wc-top"><div class="wc-l"><small>${esc(w.p)}</small><b>${esc(w.z)}</b><button class="wstroke" data-act="hz" data-v="${esc(w.z)}" data-p="${esc(w.p)}" data-m="${esc(w.sv)}" aria-label="Xem cách viết chữ ${esc(w.z)}">${ic("pencil-line")} Cách viết</button></div>
          <div class="wc-m"><small>${esc(POS_SHORT(w.t))}${w.h ? " · " + esc(w.h) : ""}</small><span>${esc(w.sv)}</span></div></div>
        ${btLine(w.z)}
        ${w.e ? `<div class="wc-ex"><span>${esc(w.e)}</span><small>${esc(w.ep)}</small><small>${esc(w.ev)}</small></div>` : ""}
      </div>`).join("")}</div>`;
  }
  function grammarHtml(u, it) {
    rdInit(u);
    const g = u.grammar[it.gi], d = g.d;
    const rule = d && d.r ? d.r.split("\n").map((p) => `<p>${esc(p)}</p>`).join("") : `<p class="note">Phần lý thuyết của điểm này đang được cập nhật.</p>`;
    const focus = d && d.f ? d.f.map((z) => ({ z })) : [];
    const ex = d ? d.ex.map((e) => `<div class="ex" data-act="speak" data-v="${esc(e[0])}"><div class="exz ${rd.py ? "" : "nopy"}">${rubyLine(e[0], e[2], focus)}</div><small>${esc(e[1])}</small></div>`).join("") : "";
    return `<div class="gp-title"><span class="gzbig">${esc(g.zh)}</span><div class="gvbig">${esc(g.vi || "")}</div></div>
      <section class="panel"><div class="rh"><b>理论</b><span class="tag">LÝ THUYẾT</span></div><div class="theory">${rule}</div>
        ${d ? `<div class="rh"><b>例句</b><span class="tag">VÍ DỤ</span><span class="sp"></span><button class="rtool ${rd.py ? "on" : ""}" data-act="rd-py">Pinyin</button></div><div class="exs">${ex}</div>` : ""}</section>`;
  }
  function readingHtml(u, it) {
    rdInit(u);
    const ctx = readingCtx(u, it.ri);
    if (!ctx.real) {
      const ss = Core.sentences(u.words);
      return `<p class="note">Các câu ví dụ của từ trong Unit này. Chạm vào câu để nghe đọc.</p>
        <div class="rcard">${ss.map((s) => `<div class="sx" data-act="speak" data-v="${esc(s.zh)}"><p>${esc(s.zh)}</p><small class="spy">${esc(s.py || "")}</small><small>${esc(s.vi)}</small></div>`).join("")}</div>`;
    }
    const t = u.reading.texts[it.ri];
    const all = t.lines.map((l) => l.zh).join("") + (t.title || "");
    const used = u.words.filter((w) => all.includes(w.z)).sort((a, b) => all.indexOf(a.z) - all.indexOf(b.z)).slice(0, 12);
    const hasWho = t.lines.some((l) => l.who);
    const url = t.a && u.track === "msu" ? (u.au && u.au.includes(t.a) ? `audio_msu/${u.level > 30 ? "c" + (u.level - 30) : u.level > 20 ? "t" + (u.level - 20) : "l" + (u.level - 10)}/${t.a}.mp3` : "") : t.a && u.track === "std" ? Core.audioUrl(u.level, u.lesson, t.a) : "";
    const page = u.track === "std" ? Core.audioPage(u.level, u.lesson) : "";
    return `
      <div class="rd ${rd.py ? "" : "nopy"}">
        <div class="rtabs">
          ${url ? `<button class="rtool on" data-act="rd-orig" data-v="${esc(url)}">${ic("headphones")} Giọng mẫu</button>` : ""}
          <button class="rtool" data-act="rd-play">${ic("volume-2")} Máy đọc</button>
          <span class="sp"></span>
          <button class="rtool ${rd.py ? "on" : ""}" data-act="rd-py">Pinyin</button>
          <button class="rtool ${rd.vi ? "on" : ""}" data-act="rd-vi">Dịch</button></div>
        <h3 class="rtitle">${rubyLine(t.title || "", t.ti, [])}</h3>
        ${t.tv ? `<div class="rsub">${esc(t.tv)}</div>` : ""}
        <div class="rcard">${t.lines.map((l, i) => `<div class="rline ${hasWho ? "dlg" : ""}" data-i="${i}">${hasWho ? `<span class="who">${esc(l.who || "·")}</span>` : ""}
          <span class="rz" data-act="speak" data-v="${esc(l.zh)}">${rubyLine(l.zh, l.py, u.words)}</span>
          <button class="mic" data-act="rec" data-v="${i}" title="Thu âm và chấm điểm câu này" aria-label="Thu âm">${ic("mic")}</button>
          <div class="rres" id="rres-${i}"></div></div>`).join("")}</div>
        <p class="note">Bấm micro cạnh mỗi câu để đọc theo và được chấm điểm phát âm${Speech.supported ? "." : " (cần Chrome hoặc Edge)."}</p>
        ${url && u.track !== "msu" ? `<p class="note src">Âm thanh gốc: Giáo trình chuẩn HSK ${u.level}, <a href="${page}" target="_blank" rel="noopener">Nhân Trí Việt</a>.</p>` : ""}
        ${used.length ? `<div class="rh"><b>生词</b><span class="tag">TỪ MỚI</span></div>
          <div class="rvocab">${used.map((w, i) => `<div class="rv" data-act="speak" data-v="${esc(w.z)}"><span class="no">${i + 1}</span><div class="rvb"><small>${esc(w.p)}</small><b>${esc(w.z)}</b></div><div class="rvm"><small>${esc(POS_SHORT(w.t))}</small><span>${esc(w.sv)}</span></div></div>`).join("")}</div>` : ""}
        ${rd.vi && t.lines.some((l) => l.vi) ? `<div class="rh"><b>翻译</b><span class="tag">DỊCH NGHĨA</span></div>
          <div class="rtrans">${t.lines.map((l) => `<p>${hasWho && l.who ? `<b>${esc(l.who)}:</b> ` : ""}${esc(l.vi || "")}</p>`).join("")}</div>` : ""}
      </div>`;
  }

  // Trang từ vựng kiểu bảng điều khiển: bậc học, nút Học, nút Ôn tập.
  function vocabHero(u, it) {
    const key = itemKey(u, it), lr = (Core.S.ui.lrn || {})[key] || { n: 0, best: 0 }, rk = lr.best >= 90 ? 3 : lr.best >= 70 ? 2 : lr.n ? 1 : 0;
    const RK = ["Chưa học", "Làm quen", "Đã nắm", "Thuần thục"], sc = itemStars(u, it);
    const row = (n, t, d) => `<li class="gprk ${rk >= n ? "ok" : ""}"><span class="gpck">${rk >= n ? ic("check") : n}</span><div><b>${t}</b><small>${d}</small></div>${rk >= n ? `<i class="gpstamp">ĐÃ XONG</i>` : ""}</li>`;
    const last = nav.ii >= nav.items.length - 1;
    return `<div class="gp vgp"><header class="gphead"><div class="gpline"><span class="gpico vico">${esc(it.icon)}</span><h1>${esc(it.title)}</h1><span class="gpchip">${it.words.length} từ mới</span><span class="gpchip">${ic("trophy")} ${RK[rk]} · bậc ${rk}/3</span><span class="gpgrow"></span>${nav.ii ? `<button type="button" class="gpghost" data-act="item-nav" data-v="-1">${ic("arrow-left")} Mục trước</button>` : ""}${last ? "" : `<button type="button" class="gpnext" data-act="item-nav" data-v="1">Mục tiếp theo ${ic("chevron-right")}</button>`}</div>
      <div class="gpline"><p class="gpsub">Gõ từ, điền chỗ trống và gõ câu ví dụ để nhớ lâu hơn; rồi ôn bằng trò chơi.</p></div></header>
      <div class="gpcols"><section class="pcard gpcard"><div class="gptop"><div class="glbig" style="--p:${Math.round((rk / 3) * 100)}%"><b>${rk}/3</b></div><div><small>Bậc hiện tại của bạn</small><h2 class="glname">${RK[rk]}</h2></div></div>
          <ul class="gpranks">${row(1, "Làm quen", lr.n ? "Đã học " + lr.n + " lượt" : "Học xong một lượt")}${row(2, "Đã nắm", "Đạt từ 70% khi học · tốt nhất " + (lr.best ? lr.best + "%" : "chưa có"))}${row(3, "Thuần thục", "Đạt từ 90% khi học")}</ul></section>
        <div class="gpright"><section class="pcard gpcard gpguide"><span class="gpok ${lr.n ? "on" : ""}">${lr.n ? ic("check") : ic("pen-line")}</span><div class="gpgrow"><h2>Học</h2><small>${lr.n ? "Tốt nhất " + lr.best + "%" : "Chưa học"} · gõ từ, điền chỗ trống, gõ câu ví dụ</small></div><button type="button" class="gpgo" data-act="learn-item">${lr.n ? "Học lại" : "Bắt đầu"}</button></section>
          <section class="pcard gpcard gpguide"><span class="gpok">${ic("list-checks")}</span><div class="gpgrow"><h2>Luyện tập nhiều dạng</h2><small>Chọn nghĩa, chọn chữ Hán, pinyin, nghe, nối cặp, điền từ, sắp xếp câu · tự chọn dạng bài</small></div><button type="button" class="gpgo" data-act="vq-open">Chọn dạng bài</button></section>
          <section class="pcard gpcard gpguide"><span class="gpok ${sc ? "on" : ""}">${ic("target")}</span><div class="gpgrow"><h2>Ôn tập</h2><small>${sc ? "Đã có " + sc + " sao" : "Chưa chơi"} · bài tập hoặc trò chơi với từ của mục này</small></div><button type="button" class="gpghost" data-act="ontap-item">Chọn cách ôn</button><button type="button" class="gpghost" data-act="review-item">Chơi game</button></section></div></div></div>`;
  }
  // Khung chung cho trang Ngữ pháp và Bài khóa: cùng kiểu bảng điều khiển với trang từ vựng.
  function heroShell(it, o) {
    const RK = ["Chưa học", "Làm quen", "Đã nắm", "Thuần thục"], rk = o.rk, last = nav.ii >= nav.items.length - 1;
    const row = (n, t, d) => `<li class="gprk ${rk >= n ? "ok" : ""}"><span class="gpck">${rk >= n ? ic("check") : n}</span><div><b>${t}</b><small>${d}</small></div>${rk >= n ? `<i class="gpstamp">ĐÃ XONG</i>` : ""}</li>`;
    return `<div class="gp vgp"><header class="gphead"><div class="gpline"><span class="gpico">${ic(o.icon)}</span><h1 class="${o.zh ? "zh" : ""}">${esc(it.title)}</h1>${o.chips.map((c) => `<span class="gpchip">${c}</span>`).join("")}<span class="gpchip">${ic("trophy")} ${RK[rk]} · bậc ${rk}/3</span><span class="gpgrow"></span>${nav.ii ? `<button type="button" class="gpghost" data-act="item-nav" data-v="-1">${ic("arrow-left")} Mục trước</button>` : ""}${last ? "" : `<button type="button" class="gpnext" data-act="item-nav" data-v="1">Mục tiếp theo ${ic("chevron-right")}</button>`}</div>
      <div class="gpline"><p class="gpsub">${esc(o.sub)}</p>${o.doc ? `<button type="button" class="gpghost gpdoc" data-act="doc-open">${ic("book-open")} Đọc tài liệu</button>` : ""}</div></header>
      <div class="gpcols"><section class="pcard gpcard"><div class="gptop"><div class="glbig" style="--p:${Math.round((rk / 3) * 100)}%"><b>${rk}/3</b></div><div><small>Bậc hiện tại của bạn</small><h2 class="glname">${RK[rk]}</h2></div></div>
          <ul class="gpranks">${o.ranks.map((r, i) => row(i + 1, r[0], r[1])).join("")}</ul></section>
        <div class="gpright">${o.cards}</div></div></div>`;
  }
  const guideCard = (done, icon, title, sub, btns) => `<section class="pcard gpcard gpguide"><span class="gpok ${done ? "on" : ""}">${done ? ic("check") : ic(icon)}</span><div class="gpgrow"><h2>${title}</h2><small>${sub}</small></div>${btns}</section>`;
  function grammarHero(u, it) {
    const g = u.grammar[it.gi], sc = itemStars(u, it), ok = window.GramLab && GramLab.has(g);
    const st = ok ? GramLab.stat(g) : { r: { l: 0, n: 0, b20: 0, b40: 0 }, s: 0 }, r = st.r, best = (k) => (r[k] ? r[k] + "%" : "chưa làm");
    const cards = (ok ? guideCard(r.l, "book-open", "Học", `${r.l ? "Đã xong" : "Chưa học"} · điểm nhấn, quy tắc, ví dụ, từ dễ nhầm, 5 câu kiểm tra`, `<button type="button" class="${r.l ? "gpghost" : "gpgo"}" data-act="gl-open" data-v="lesson">${r.l ? "Học lại" : "Bắt đầu"}</button>`)
      + `<section class="pcard gpcard gpguide"><span class="gpok ${r.b20 || r.b40 ? "on" : ""}">${r.b20 || r.b40 ? ic("check") : ic("pencil-line")}</span><div class="gpgrow"><h2>Luyện tập</h2><small>Tự chọn dạng bài và số câu · có gợi ý: ${best("b20")} · không gợi ý: ${best("b40")}</small></div><button type="button" class="gpghost" data-act="gl-open" data-v="20">20 câu</button><button type="button" class="gpghost" data-act="gl-open" data-v="40">40 câu</button></section>` : "")
      + guideCard(sc, "target", "Ôn tập", `${sc ? "Đã có " + sc + " sao" : "Chưa chơi"} · bài tập nhiều dạng hoặc trò chơi với điểm ngữ pháp này`, `${ok ? `<button type="button" class="gpghost" data-act="ontap-item">Chọn cách ôn</button>` : ""}<button type="button" class="gpghost" data-act="review-item">Chơi game</button>`);
    return heroShell(it, { icon: "pen-line", zh: 1, doc: 1, rk: st.s, chips: ["Ngữ pháp"], sub: g.vi || "Lý thuyết và ví dụ", cards,
      ranks: [["Làm quen", r.l ? "Bài hướng dẫn đã xong" : "Học bài hướng dẫn hoặc làm một lượt"], ["Đã nắm", "Bài 20 câu từ 80% · tốt nhất " + best("b20")], ["Thuần thục", "Bài 40 câu từ 90% · tốt nhất " + best("b40")]] });
  }
  function readingHero(u, it) {
    const key = itemKey(u, it), lr = (Core.S.ui.lrn || {})[key] || { n: 0 }, sc = itemStars(u, it), rk = sc >= 3 ? 3 : sc >= 2 ? 2 : lr.n || sc ? 1 : 0;
    const t = ((u.reading && u.reading.texts) || [])[it.ri], n = t ? t.lines.length : 0;
    const rl = window.RdLab && RdLab.has(u, it), rs = rl ? RdLab.stat(u, it) : {}, rb = (k) => (rs[k] ? rs[k] + "%" : "chưa làm");
    const cards = guideCard(lr.n, "book-open", "Đọc", `${lr.n ? "Đã đọc xong" : "Chưa đọc"} · nghe giọng mẫu, đọc theo bằng micro`, `<button type="button" class="gpghost" data-act="rd-scroll">Xuống bài đọc</button><button type="button" class="${lr.n ? "gpghost" : "gpgo"}" data-act="rd-done">${lr.n ? "Đọc lại" : "Đã đọc xong"}</button>`)
      + (rl ? guideCard(Object.keys(RdLab.modes).some((m) => rs[m]), "pen-line", "Luyện bài khóa", `${Object.keys(RdLab.modes).filter((m) => rs[m]).map((m) => RdLab.modes[m][0] + ": " + rb(m)).join(" · ") || "Tổng hợp, trả lời câu hỏi, điền từ, sắp xếp hội thoại, nghe và chép, nghe chọn câu, dịch"}`, `<button type="button" class="gpgo" data-act="ontap-item">Chọn cách luyện</button>`) : "")
      + guideCard(sc, "target", "Ôn tập", `${sc ? "Đã có " + sc + " sao" : "Chưa chơi"} · bài tập hoặc trò chơi với bài khóa này`, `${rl ? `<button type="button" class="gpghost" data-act="ontap-item">Chọn cách ôn</button>` : ""}<button type="button" class="gpghost" data-act="review-item">Chơi game</button>`);
    return heroShell(it, { icon: "book-open", rk, chips: [n ? n + " câu" : "Bài đọc"], sub: (t && t.tv) || "Đọc, nghe và đọc theo", cards,
      ranks: [["Làm quen", lr.n ? "Đã đọc " + lr.n + " lượt" : "Đọc xong bài một lượt hoặc chơi một trò"], ["Đã nắm", "Đạt 2 sao ở trò ôn tập · hiện " + sc + " sao"], ["Thuần thục", "Đạt 3 sao ở trò ôn tập"]] });
  }
  function viewItem() {
    const u = nav.unit, it = nav.items[nav.ii];
    if (nav.track) {
      const L = { track: nav.track, level: nav.level, ui: nav.ui, ii: nav.ii, label: `${Core.levelLabel(nav.level)} · ${u.label}`, title: it.title };
      if (JSON.stringify(L) !== JSON.stringify(S.ui.last)) { S.ui.last = L; Core.save(); }
    }
    const crumbs = nav.track ? [...baseCrumbs(), [u.label, "unit-top"], [it.title]] : [["Trang chủ", "home"], ["Sổ sai", "unit-top"], [it.title]];
    if (it.type === "talk") {
      const sc = window.KICHU[u.key], best = Core.starsOf(itemKey(u, it), "kich"), free = sc.nodes.every((n) => n.ch.some((c) => c.k && c.k.length));
      return show(crumbs, `<div class="item-head"><span class="pic reading">${ic("messages-square")}</span><div><b>${esc(sc.title)}</b><small>Tình huống giao tiếp · gặp ${esc(sc.npc)}</small></div></div>
        <div class="card"><p>${esc(sc.intro)}</p>
        <p class="note">Mỗi lượt chọn câu trả lời phù hợp nhất. Dùng từ và ngữ pháp vừa học trong Unit này.</p>
        ${best ? `<p>Kết quả tốt nhất: ${stars(best)}</p>` : ""}</div>
        ${free ? `<div class="row"><button data-act="talk-start" data-v="pick">Chọn đáp án</button></div>` : ""}${free ? `<p class="note">Chế độ Tự nói: bạn tự gõ hoặc nói câu trả lời, không có đáp án sẵn; bí thì bấm Gợi ý.</p>` : ""}
        <div class="dock">
          <button data-act="item-nav" data-v="-1" ${nav.ii === 0 ? "disabled" : ""}>←</button>
          <button class="primary big" data-act="talk-start" data-v="${free ? "say" : "pick"}">${free ? ic("mic") + " Tự nói" : "Bắt đầu"}</button>
          <button data-act="item-nav" data-v="1" ${nav.ii >= nav.items.length - 1 ? "disabled" : ""}>→</button>
        </div>`);
    }
    if (it.type === "nghe") {
      const o = { ic, stars, key: itemKey(u, it), stars_n: itemStars(u, it), nav: { first: nav.ii === 0, last: nav.ii >= nav.items.length - 1 } };
      show(crumbs, MSU.html(u, it, o));
      return MSU.mount(root, u, it, o);
    }
    if (it.type === "sbt") {
      show(crumbs, SBTUI.html(u, it, { ic, stars, key: itemKey(u, it), nav: { first: nav.ii === 0, last: nav.ii >= nav.items.length - 1 } }));
      return SBTUI.mount(root, u, it, { ic, stars, key: itemKey(u, it), nav: {} });
    }
    const body = it.type === "vocab" ? (window.VLesson ? "" : vocabHtml(it)) : it.type === "grammar" ? "" : readingHtml(u, it);
    const vh = it.type === "vocab" ? vocabHero(u, it) : "";
    const head = it.type === "vocab" ? vh
      : it.type === "grammar" ? grammarHero(u, it)
      : (u.reading && u.reading.texts && u.reading.texts[it.ri]) ? readingHero(u, it)
      : `<div class="item-head"><span class="pic reading">${ic("book-open")}</span><div><b>${esc(it.title)}</b><small>Đọc, nghe và đọc theo</small></div></div>`;
    show(crumbs, `${head}${body}
      <div class="dock">
        <button data-act="item-nav" data-v="-1" ${nav.ii === 0 ? "disabled" : ""}>←</button>
        ${it.type === "vocab" && window.Study ? `<button class="big learnbtn" data-act="learn-item">${ic("pen-line")} Học</button>` : ""}
        ${it.type === "grammar" && window.GramLab && GramLab.has(u.grammar[it.gi]) ? `<button class="big learnbtn" data-act="gl-open" data-v="lesson">${ic("pen-line")} Học</button>` : ""}
        <button class="primary big" data-act="ontap-item">${ic("target")} Ôn tập</button>
        <button data-act="item-nav" data-v="1" ${nav.ii >= nav.items.length - 1 ? "disabled" : ""}>→</button>
      </div>`);
  }
  // Nút Ôn tập: bảng "Chọn cách ôn" gồm các dạng bài tập (không chỉ game) + trò chơi
  function ontapSheet() {
    const u = nav.unit, it = nav.items[nav.ii]; if (!u || !it) return;
    const O = [];   // [hành động, giá trị, icon, tên, mô tả, tắt]
    if (it.type === "vocab") {
      if (window.Study) O.push(["learn-item", "", "keyboard", "Học kiểu gõ", "Đọc từ mới, gõ từ, điền chỗ trống, gõ câu ví dụ"]);
      if (window.GramLab && GramLab.custom) O.push(["vq-open", "", "list-checks", "Bài tập nhiều dạng", "Chọn nghĩa, chọn chữ Hán, pinyin, nghe, nối cặp, điền từ, sắp xếp câu"]);
    } else if (it.type === "grammar" && window.GramLab && GramLab.has(u.grammar[it.gi])) {
      O.push(["gl-open", "lesson", "book-open", "Bài hướng dẫn", "Điểm nhấn, quy tắc, ví dụ, kiểm tra cuối bài"]);
      O.push(["gl-open", "20", "list-checks", "Luyện tập có gợi ý", "Tự chọn dạng: trắc nghiệm, điền, sắp xếp, nghe, nối, chọn vị trí, đúng sai, viết câu"]);
      O.push(["gl-open", "40", "pen-line", "Luyện tập không gợi ý", "Như trên nhưng không có gợi ý, để kiểm tra mức thuần thục"]);
    } else if (window.RdLab && RdLab.has(u, it)) {
      const st = RdLab.stat(u, it);
      Object.keys(RdLab.modes).forEach((m) => { const n = RdLab.count(u, it, m); O.push(["rdl-start", m, RdLab.modes[m][1], RdLab.modes[m][0], (RdLab.sub ? RdLab.sub[m] || "" : "") + (n ? ` · ${n} câu` : " · bài này chưa đủ câu") + (st[m] ? ` · tốt nhất ${st[m]}%` : ""), !n]); });
    }
    O.push(["review-item", "", "gamepad-2", "Chơi game", "Các trò chơi ôn tập, có sao và điểm"]);
    let pick = Math.max(0, O.findIndex((o) => !o[5])), rn = +(S.ui.rdlN || 0);
    const isRd = O.some((o) => o[0] === "rdl-start");
    const el = document.createElement("div"); el.className = "sheet-bg cw-bg"; document.body.appendChild(el);
    const draw = () => { el.innerHTML = `<div class="sheet cw" role="dialog" aria-modal="true" aria-label="Chọn cách ôn"><div class="cw-h"><b>Chọn cách ôn</b><button class="x" data-a="close" aria-label="Đóng">${ic("x")}</button></div>
      <div class="cw-info"><b>${esc(it.title)}</b><small>${esc(u.label || "")}${u.title ? " · " + esc(u.title) : ""}</small></div>
      <div class="cw-opts">${O.map((o, k) => `<button type="button" class="cw-o ${pick === k ? "on" : ""}" data-a="pick" data-v="${k}" ${o[5] ? "disabled" : ""} aria-pressed="${pick === k}"><span class="cw-i">${ic(o[2])}</span><span><b>${esc(o[3])}</b><small>${esc(o[4])}</small></span></button>`).join("")}</div>
      ${isRd && O[pick][0] === "rdl-start" ? `<div class="gl-tyn"><span>Số câu</span>${[0, 10, 20, 30].map((k) => `<button type="button" class="ppill ${rn === k ? "on" : ""}" data-a="n" data-v="${k}">${k ? k : "Tất cả"}</button>`).join("")}</div>` : ""}
      <div class="cw-f"><button type="button" class="ghost" data-a="close">Huỷ</button><button type="button" class="cw-go" data-a="go">Bắt đầu ${ic("arrow-right")}</button></div></div>`; };
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
      if (a === "close") return el.remove();
      if (a === "pick") { pick = +b.dataset.v; return draw(); }
      if (a === "n") { rn = +b.dataset.v; S.ui.rdlN = rn; Core.save(); return draw(); }
      if (a === "go") { const o = O[pick]; el.remove(); actions[o[0]](o[0] === "rdl-start" && rn ? o[1] + ":" + rn : o[1]); }
    });
    draw();
  }

  // ---------- 6. Ôn tập: gộp mọi game thành một nút ----------
  const CAT_TITLE = { all: "Tổng hợp cả Unit", vocab: "Từ vựng", grammar: "Ngữ pháp", reading: "Bài đọc" };
  let rvOpen = "";   // mục đang mở trong bảng chọn trò (chỉ mở một mục một lúc)
  // Lý thuyết và ví dụ ngữ pháp mở trong khung "Đọc tài liệu"
  function docSheet() {
    const u = nav.unit, it = nav.items[nav.ii]; if (!u || !it || it.type !== "grammar") return;
    const el = document.createElement("div");
    el.className = "sheet-bg doc-bg";
    const draw = () => { el.innerHTML = `<div class="sheet docsheet"><div class="sheet-h"><b>${ic("book-open")} Tài liệu · ${esc(it.title)}</b><button class="x" data-a="close">${ic("x")}</button></div>${grammarHtml(u, it)}</div>`; };
    draw(); document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a],[data-act]"); if (!b) return;
      if (b.dataset.a === "close") return el.remove();
      if (b.dataset.act === "rd-py") { rd.py = !rd.py; const y = el.querySelector(".sheet").scrollTop; draw(); el.querySelector(".sheet").scrollTop = y; return; }
      if (b.dataset.act === "speak") Core.speak(b.dataset.v);
    });
  }
  function reviewSheet(it, only) {
    const u = nav.unit;
    nav.scope = it || null;
    const cats = only ? [only] : it ? [catOf(it)] : ["all", "vocab", "grammar", "reading"];
    const sections = cats.map((cat) => {
      const sc = scopeFor(cat, it);
      return { cat, gs: gamesOf(cat).concat(cat === "vocab" && String(u.key).startsWith("cyg-") ? Object.values(Games).filter((g) => g.cy && (g.cat || "vocab") !== "vocab") : []).filter((g) => !HIDE_GAMES.has(g.id) && !(u.skip || []).includes(g.id) && (!g.available || g.available(u, sc.ctx))) };
    }).filter((s) => s.gs.length);
    const el = document.createElement("div");
    el.className = "sheet-bg rv-bg"; Gate.refresh();
    el.innerHTML = `<div class="sheet">
      <div class="sheet-h"><b>${ic(u.key === "multi" ? "gamepad-2" : "target")} ${u.key === "multi" ? `Chọn minigame · ${esc(CAT_TITLE[only] || "Tổng hợp")}` : `Ôn tập · ${esc(it ? it.title : u.label)}`}</b><button class="x" data-a="close">${ic("x")}</button></div>${Gate.note()}
      ${sections.length ? sections.map((s) => `${cats.length > 1 ? `<button type="button" class="rv-sec ${rvOpen === s.cat ? "open" : ""}" data-a="sec" data-c="${s.cat}"><b>${CAT_TITLE[s.cat]}</b><small>${s.gs.length} trò</small>${ic("chevron-right")}</button>` : ""}
        <div class="games" ${cats.length > 1 ? `data-c="${s.cat}" ${rvOpen === s.cat ? "" : "hidden"}` : ""}>${s.gs.map((g) => `<button class="gbtn" data-a="play" data-g="${g.id}"><span class="gi">${gameIcon(g)}</span><span><b>${g.name}</b><small>${g.desc}</small></span><span class="gs">${stars(Core.starsOf(itemKey(u, it), g.id))}</span></button>`).join("")}</div>`).join("")
        : `<p class="note">Mục này chưa có trò chơi phù hợp.</p>`}
    </div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]");
      if (!b) return;
      if (b.dataset.a === "close") return el.remove();
      if (b.dataset.a === "sec") {
        const c = b.dataset.c; rvOpen = rvOpen === c ? "" : c;
        el.querySelectorAll(".rv-sec").forEach((x) => x.classList.toggle("open", x.dataset.c === rvOpen));
        el.querySelectorAll(".games[data-c]").forEach((x) => { x.hidden = x.dataset.c !== rvOpen; });
        return;
      }
      if (b.dataset.a === "play") { el.remove(); play(b.dataset.g); }
    });
  }

  // ---------- 7. Chơi game ----------
  const backLabel = () => (nav.scope ? nav.scope.title : nav.unit.label);
  const isThi = () => /^(thi|cyg)-/.test(String(nav.unit.key));
  const goBack = () => (String(nav.unit.key).startsWith("cyg-story-") ? viewStory(nav.unit.sid) : String(nav.unit.key).startsWith("cyg-") ? viewCy() : isThi() ? viewThiLv() : String(nav.unit.key).startsWith("daily") || nav.unit.key === "multi" ? backRoot() : nav.scope ? viewItem() : viewUnit());
  function play(gid) { Gate.run(() => playNow(gid)); }
  // ---------- Điểm danh hằng ngày: bảng 28 ngày, mốc 7/14/21/28 có quà đặc biệt, bỏ lỡ ngày không bị mất tiến độ ----------
  const CI_MS = {
    7: { gold: 100, items: [["chest", 1], ["boost30", 1]], freeze: 0, name: "Quà tuần đầu" },
    14: { gold: 200, items: [["chest", 2], ["gold30", 1]], freeze: 0, name: "Quà nửa chặng" },
    21: { gold: 300, items: [["chest", 2], ["boost30", 1]], freeze: 1, name: "Quà tuần ba" },
    28: { gold: 500, items: [["chest", 3], ["gold30", 1], ["boost30", 1]], freeze: 1, name: "Đại lễ điểm danh" },
  };
  const ciGift = (d) => {
    if (CI_MS[d]) return { ...CI_MS[d], ms: true };
    const wk = Math.floor((d - 1) / 7), r = d % 7;
    const g = { gold: 10 + 3 * wk, items: [], freeze: 0, name: "" };
    if (r === 3) g.items.push(["boost15", 1]);
    if (r === 5) g.freeze = 1;
    return g;
  };
  const ciText = (g) => [`${g.gold} vàng`, ...g.items.map(([id, n]) => `${n} ${{ chest: "rương bí ẩn", boost15: "thẻ Siêu XP 15 phút", boost30: "thẻ Siêu XP 30 phút", gold30: "thẻ Vàng x2" }[id]}`), ...(g.freeze ? ["1 bùa giữ lửa"] : [])].join(" · ");
  const ciState = () => { const c = (S.ui.ci = S.ui.ci || { n: 0, last: "", cyc: 0 }); return c; };
  const ciCan = () => ciState().last !== Core.dayStr();
  window.__ciCan = () => { try { return ciCan(); } catch (e) { return false; } };   // để khung điểm danh (dash.js) biết hôm nay đã điểm danh chưa
  // Bấm Điểm danh là điểm danh luôn (kiểu AIO): không mở bảng, chỉ báo quà nhận được
  function checkinNow() {
    if (!ciCan()) { toast("Hôm nay bạn đã điểm danh rồi. Hẹn mai nhé!", null, 3000); return; }
    const cc = ciState(); if (cc.n >= 28) { cc.n = 0; cc.cyc = (cc.cyc || 0) + 1; }
    cc.n++; cc.last = Core.dayStr(); (cc.days = cc.days || {})[cc.last] = 1;
    const g = ciGift(cc.n); Core.addCoins(g.gold); g.items.forEach(([id, n]) => Core.addItem(id, n));
    let extra = ""; if (g.freeze) { if ((S.freezes || 0) < 2) S.freezes = (S.freezes || 0) + 1; else { Core.addCoins(30); extra = " (đủ 2 bùa nên đổi thành 30 vàng)"; } }
    Core.sfx(true); Core.save();
    try { const b = document.querySelector(".dck-w .dcheck"); if (b) { const r = b.getBoundingClientRect(); Fx.burst(r.left + r.width / 2, r.top, "conf", 16); } Fx.mascot("cheer", "Điểm danh!"); } catch (e) {}
    toast(`Đã điểm danh! ${g.ms && g.name ? g.name + ": " : ""}+${ciText(g)}${extra}`, null, 4000);
    if (curTab === "learn" && !nav.unit) { keepScroll = true; viewHome(); } else { keepScroll = true; TAB_ROOT[curTab](); }
  }
  function openCheckin(msg) {
    document.querySelectorAll(".ci-bg").forEach((x) => x.remove());
    const c = ciState(), can = ciCan(), shown = c.n >= 28 && can ? 0 : c.n, next = shown + 1;
    const cells = Array.from({ length: 28 }, (_, i) => {
      const d = i + 1, g = ciGift(d), done = d <= shown, cur = can && d === next;
      return `<div class="ci-c ${done ? "done" : ""} ${cur ? "cur" : ""} ${g.ms ? "ms" : ""}" title="Ngày ${d}: ${esc(ciText(g))}"><small>${d}</small>${done ? ic("check") : g.ms ? ic("gift") : `<span>${g.gold}</span>`}${g.ms ? `<em>${g.gold}</em>` : g.items.length || g.freeze ? `<i>+</i>` : ""}</div>`;
    }).join("");
    const nm = [7, 14, 21, 28].find((m) => m > shown) || 28, ng = ciGift(next > 28 ? 1 : next);
    const el = document.createElement("div"); el.className = "sheet-bg ci-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${ic("calendar-check")} Điểm danh hằng ngày</b></div>
      <p class="note">Đã điểm danh <b>${shown}/28</b> ngày${c.cyc ? ` · hoàn thành ${c.cyc} vòng` : ""}. Bỏ lỡ một ngày không bị mất tiến độ.</p>
      <div class="ci-grid">${cells}</div>
      <p class="ci-next">${msg ? msg : can ? `Hôm nay (ngày ${next > 28 ? 1 : next}): <b>${esc(ciText(ng))}</b>` : `Hôm nay bạn đã điểm danh. Quay lại ngày mai nhé!`}</p>
      <p class="note">Mốc lớn kế tiếp: ngày ${nm} · ${esc(ciText(ciGift(nm)))}</p>
      <div class="row">${can ? `<button class="primary big" data-ci="claim">Điểm danh hôm nay</button>` : ""}<button data-ci="x">Đóng</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ci]");
      if (e.target === el || (b && b.dataset.ci === "x")) { el.remove(); return; }
      if (b && b.dataset.ci === "claim" && ciCan()) {
        const cc = ciState(); if (cc.n >= 28) { cc.n = 0; cc.cyc = (cc.cyc || 0) + 1; }
        cc.n++; cc.last = Core.dayStr();
        const g = ciGift(cc.n); Core.addCoins(g.gold); g.items.forEach(([id, n]) => Core.addItem(id, n));
        let extra = ""; if (g.freeze) { if ((S.freezes || 0) < 2) S.freezes = (S.freezes || 0) + 1; else { Core.addCoins(30); extra = " (đã đủ 2 bùa nên đổi thành 30 vàng)"; } }
        Core.sfx(true); Core.save();
        openCheckin(`${g.ms ? `<b>${esc(g.name)}!</b> ` : ""}Bạn nhận được: <b>${esc(ciText(g))}</b>${extra}`);
      }
    });
  }
  const diffOf = (gid) => { const d = (S.ui.diff || {})[gid]; return d === 0 || d === 2 ? d : 1; };
  const diffBar = (gid) => `<div class="diffbar" role="group" aria-label="Độ khó">${["Dễ", "Vừa", "Khó"].map((n, i) => `<button type="button" class="${diffOf(gid) === i ? "on" : ""}" data-act="diff" data-v="${gid}:${i}">${n}<small>thưởng x${Core.DIFF_MUL[i]}</small></button>`).join("")}</div>${((Games[gid] || {}).diffNote || [])[diffOf(gid)] ? `<div class="diffnote"><b>${["Dễ", "Vừa", "Khó"][diffOf(gid)]}:</b> ${Games[gid].diffNote[diffOf(gid)]}</div>` : ""}`;
  function playNow(gid) {
    cleanup();
    const g = Games[gid], u = nav.unit, it = nav.scope;
    Core.setDiff(g.diff ? diffOf(gid) : 1);
    Core.setScope(u);
    const sc = scopeFor(g.cat || "vocab", it);
    root.innerHTML = `<div class="gamebar"><button data-act="game-back">← ${esc(backLabel())}</button><span>${gameIcon(g)} ${g.name}</span><button class="helpbtn" data-act="play" data-v="${gid}" aria-label="Chơi lại" title="Chơi lại">${ic("rotate-ccw")}</button><button class="helpbtn" data-act="review-again" aria-label="Đổi game" title="Đổi game">${ic("repeat")}</button><button class="helpbtn" data-act="game-help" data-v="${gid}" aria-label="Cách chơi" title="Cách chơi">?</button></div>${g.diff ? diffBar(gid) : ""}${hudHtml()}<div id="gm" class="gm"></div>`;
    window.scrollTo(0, 0);
    const gm = root.querySelector("#gm");
    const begin = () => g.start(gm, sc.words, (res) => {
      if (res.aborted) return goBack();
      results(gid, res);
    }, u, sc.ctx);
    // Lần chơi đầu tiên của mỗi trò: hiện hướng dẫn trước, bấm "Chơi thôi" mới bắt đầu
    const seen = (S.ui.seenHelp = S.ui.seenHelp || {});
    if (seen[gid]) begin(); else { seen[gid] = 1; Core.save(); gameHelp(gid, begin); }
    root._cleanup = () => { if (gm._cleanup) gm._cleanup(); };
  }

  // Bảng hướng dẫn chơi: tự hiện ở lần đầu, nút "?" trên thanh trò chơi để xem lại
  function gameHelp(gid, onGo) {
    const g = Games[gid]; if (!g) return;
    document.querySelectorAll(".gh-bg").forEach((x) => x.remove());
    const el = document.createElement("div"); el.className = "sheet-bg gh-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${gameIcon(g)} ${esc(g.name)}</b></div><p>${esc(g.how || g.desc || "")}</p><ul class="ghl"><li>Chạm vào đáp án (hoặc vuốt, kéo với trò chơi cần vuốt, kéo).</li><li>Với các trò đọc câu: nghe xong rồi bấm <b>Tiếp tục</b> để sang câu sau.</li><li>Có tim hoặc đồng hồ thì sai hay chậm sẽ bị trừ; chơi lại bao nhiêu lần cũng được.</li><li><b>Phím tắt (máy tính):</b> <b>Enter</b> = Tiếp tục; <b>A, B, C, D</b> = chọn đáp án tương ứng; trò nối cặp bấm <b>số</b> (cột trái) rồi <b>chữ</b> (cột phải), bấm lại để bỏ chọn.</li><li>Nút <b>Chơi lại</b> và <b>Đổi game</b> nằm ngay trên thanh trò chơi.</li>${g.diff ? "<li>Chọn độ khó <b>Dễ / Vừa / Khó</b> ngay trên màn chơi: càng khó (quái nhanh hơn, ít thời gian và ít tim hơn) thì thưởng XP và vàng càng cao.</li>" : ""}<li>Bấm nút <b>?</b> trên thanh trò chơi để xem lại hướng dẫn này.</li></ul><div class="row"><button class="primary big" data-a="go">${onGo ? "Chơi thôi!" : "Đã hiểu"}</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-a=go]")) { el.remove(); if (onGo) onGo(); } });
  }

  function results(gid, res) {
    cleanup();
    const u = nav.unit;
    const before = Core.rank().title;
    if (Games[gid] && Games[gid].diff) res.diff = Core.diff();
    const out = Core.finish(itemKey(u, nav.scope), gid, res);
    Gate.consume();
    const after = Core.rank().title;
    const headline = res.win === false ? "Thất bại, thử lại nhé!" : res.stars === 3 ? "Xuất sắc!" : res.stars >= 1 ? "Qua ải!" : "Cố lên!";
    root.innerHTML = `
      <div class="result">
        <div class="trophy">${ic(res.win === false ? "circle-x" : "trophy")}</div>
        <h2>${headline}</h2>
        <div class="big-stars">${stars(res.stars)}</div>
        <p>Đúng <b>${res.correct}/${res.total}</b> · +${out.xp} XP ${out.best && res.stars ? "· kỷ lục mới!" : ""}</p>${res.diff != null ? `<p class="note">Độ khó: ${Core.DIFF_NAME[res.diff]} · thưởng x${Core.DIFF_MUL[res.diff]}</p>` : ""}
        ${before !== after ? `<p class="rankup">${ic("crown")} Thăng cấp: ${after}</p>` : ""}
        <div class="row">
          <button class="primary" data-act="play" data-v="${gid}">Chơi lại</button>
          <button data-act="review-again">Chọn game khác</button>
          <button data-act="game-back">Về ${esc(backLabel())}</button>
        </div>
      </div>`;
  }

  // ---------- Luyện đọc theo: chấm điểm phát âm ----------
  async function recordLine(i, btn) {
    const u = nav.unit, it = nav.items[nav.ii], t = u.reading.texts[it.ri], line = t.lines[i];
    const out = root.querySelector(`#rres-${i}`);
    if (!Speech.supported) { out.innerHTML = `<span class="bad">${esc(Speech.errText(new Error("unsupported")))}</span>`; return; }
    stopAudio();
    out.innerHTML = `<span class="note">Đang nghe… hãy đọc câu trên</span>`;
    try {
      const r = await Speech.session(btn, ic("mic"), line.zh);
      const cls = r.score >= 80 ? "good" : r.score >= 50 ? "mid" : "low";
      out.innerHTML = `<div class="score ${cls}"><b>${r.score}</b><small>điểm</small></div>
        <div class="chk">${r.chars.map((c) => `<span class="${c.ok ? "ok" : "no"}">${esc(c.ch)}</span>`).join("")}</div>
        <div class="heard">${r.heard ? "Máy nghe được: " + esc(r.heard) : "Chưa nghe rõ, hãy thử lại."}</div>
        <div class="rrow"><button class="rtool" data-act="speak" data-v="${esc(line.zh)}">${ic("volume-2")} Mẫu</button>${r.url ? `<button class="rtool" data-act="play-url" data-v="${esc(r.url)}">${ic("play")} Nghe lại</button>` : ""}<button class="rtool" data-act="rec" data-v="${i}">${ic("rotate-ccw")} Thử lại</button></div>`;
      Core.record(null, r.score >= 70);
    } catch (e) {
      out.innerHTML = `<span class="bad">${esc(Speech.errText(e))}</span>`;
    }
  }

  // ---------- Thử thách hôm nay / Ôn từ đến hạn ----------
  function startDaily() {
    const day = Core.dayStr();
    const seen = new Set(), words = [];
    const add = (w) => { if (w && !seen.has(w.k)) { seen.add(w.k); words.push(w); } };
    Core.dueWords(6).forEach(add);
    Core.shuffleSeed(Core.level(1).concat(Core.level(2), Core.level(3)).filter((w) => !/\//.test(w.p)), "d" + day).forEach((w) => { if (words.length < 16) add(w); });
    nav.track = ""; nav.scope = null; nav.gp = null;
    nav.unit = { key: "daily-" + day, label: "Thử thách hôm nay", title: "", words, grammar: [], reading: null };
    play("hangngay");
  }
  function startSrs() {
    const ws = Core.dueWords(12);
    if (ws.length < 4) {
      show([["Trang chủ", "home"], ["Ôn từ đến hạn"]], `<h2 class="h2">Ôn từ đến hạn</h2>
        <p class="note">Hôm nay chưa có đủ từ đến hạn ôn (cần ít nhất 4). Hãy chơi thêm vài game, những từ bạn đã học sẽ tự xuất hiện lại sau 1, 3, 7, 14 và 30 ngày.</p>
        <p class="note">Từ trả lời sai sẽ được ôn lại ngay hôm đó.</p>`);
      return;
    }
    nav.track = ""; nav.scope = null;
    nav.unit = { key: "srs", label: "Ôn từ đến hạn", title: "Những từ đến hạn ôn lại hôm nay", words: ws, grammar: [], reading: null };
    viewUnit();
  }

  // ---------- Tình huống giao tiếp (hội thoại chọn nhánh) ----------
  const kichKey = (id) => "kich-" + id;
  const kl = { level: 0 };
  const kichFree = (sc) => sc.nodes.every((n) => n.ch.some((c) => c.k && c.k.length));
  const kichUnits = () => {
    const out = {};
    Object.entries(window.KICHU || {}).forEach(([key, sc]) => { const m = /^std-(\d+)-(\d+)$/.exec(key); if (m) (out[+m[1]] = out[+m[1]] || []).push({ key, n: +m[2], sc }); });
    Object.values(out).forEach((a) => a.sort((x, y) => x.n - y.n));
    return out;
  };
  function viewKich(lv) {
    if (typeof lv === "number") kl.level = lv;
    const K = window.KICH || [], U = kichUnits(), levels = Object.keys(U).map(Number).sort((a, b) => a - b);
    if (kl.level && !U[kl.level]) kl.level = 0;
    const total = levels.reduce((n, l) => n + U[l].length, 0) + K.length;
    const tabs = `<div class="tabs kt"><button class="${kl.level === 0 ? "on" : ""}" data-act="kich-lv" data-v="0">Tổng hợp</button>${levels.map((l) => `<button class="${kl.level === l ? "on" : ""}" data-act="kich-lv" data-v="${l}">HSK ${l}</button>`).join("")}</div>`;
    const list = kl.level === 0
      ? K.map((s, i) => `<button class="unit" data-act="kich-play" data-v="${i}"><span class="ub">${ic("messages-square")}</span><span class="ut"><b>${esc(s.title)}</b><small>${esc(s.level)} · gặp ${esc(s.npc)}</small></span><span class="us">${stars(Core.starsOf(kichKey(s.id), "kich"))}</span></button>`).join("")
      : U[kl.level].map((x) => `<button class="unit" data-act="kich-open" data-v="${x.key}"><span class="ub">${x.n}</span><span class="ut"><b>${esc(x.sc.title)}</b><small>Unit ${x.n} · gặp ${esc(x.sc.npc)}</small></span><span class="us">${stars(Core.starsOf(x.key + "#t1", "kich"))}</span></button>`).join("");
    show([["Trang chủ", "home"], ["Tình huống giao tiếp"]], `
      <h2 class="h2">Tình huống giao tiếp</h2>
      <p class="note">${total} tình huống nhập vai. Chọn cấp HSK, rồi chọn Unit. Bạn có thể tự nói hoặc gõ câu trả lời (bí thì bấm Gợi ý), hoặc chọn đáp án có sẵn.</p>
      ${tabs}<div class="unit-list">${list}</div>`);
  }
  function kichOpen(key) {
    const sc = window.KICHU[key], m = /^std-(\d+)-(\d+)$/.exec(key), free = kichFree(sc);
    show([["Trang chủ", "home"], ["Tình huống giao tiếp", "kich"], [`HSK ${m[1]} · Unit ${m[2]}`]], `
      <div class="item-head"><span class="pic reading">${ic("messages-square")}</span><div><b>${esc(sc.title)}</b><small>HSK ${m[1]} · Unit ${m[2]} · gặp ${esc(sc.npc)}</small></div></div>
      <div class="card"><p>${esc(sc.intro)}</p></div>
      <div class="row stack">${free ? `<button class="primary big" data-act="kich-start" data-v="${key}|say">${ic("mic")} Tự nói / gõ</button>` : ""}<button class="${free ? "" : "primary "}big" data-act="kich-start" data-v="${key}|pick">Chọn đáp án</button></div>
      ${free ? `<p class="note">Tự nói: không có đáp án sẵn; bí thì bấm Gợi ý.</p>` : ""}`);
  }
  function kichStart(key, mode) { startScenario(window.KICHU[key], key + "#t1", false, mode, key); }
  const kst = { s: null, i: 0, pts: 0, log: [], py: true, mode: "pick", tries: 0, hint: false, key: "", unit: false };
  const zhOnly = (s) => (s || "").replace(/[^一-鿿]/g, "");
  const bub = (l, s, py) => `<div class="msgb ${l.me ? "me" : ""}"><span class="av">${ic(l.me ? "user-round" : "message-circle")}</span><div class="bub2 ${l.cls || ""}">${py && l.py ? rubyLine(l.zh, l.py, []) : esc(l.zh)}<small>${esc(l.vi || "")}</small></div></div>`;
  const clsOf = (p) => (p === 2 ? "good" : p === 1 ? "mid" : "low");
  function startScenario(s, key, unit, mode, gkey) {
    Object.assign(kst, { s, key, unit, gkey: gkey || "", mode: mode || "pick", i: 0, pts: 0, log: [], tries: 0, hint: false });
    if (kst.lastKey !== key) { kst.lastKey = key; kst.py = !(unit && nav.unit && nav.unit.level >= 2); }
    kichStep();
  }
  function playKich(idx) { const s = window.KICH[idx]; startScenario(s, kichKey(s.id), false, "pick"); }
  function playTalk(mode) {
    if (mode === "say" && !Gate.sayOk()) return;
    const u = nav.unit, it = nav.items[nav.ii];
    startScenario(window.KICHU[u.key], itemKey(u, it), true, typeof mode === "string" && mode ? mode : kst.mode);
  }
  const hasFree = () => kst.s.nodes.every((n) => n.ch.some((c) => c.k && c.k.length));
  function choiceList(n) {
    const good = n.ch.filter((c) => c.pts === 2), pool = [good[Math.floor(Math.random() * good.length)], ...n.ch.filter((c) => c.pts < 2)];
    return Core.shuffle(pool.map((c) => ({ c, ci: n.ch.indexOf(c) })));
  }
  function kichStep(note) {
    const s = kst.s, n = s.nodes[kst.i], say = kst.mode === "say";
    const choices = (list) => `<div class="cchoices">${list.map(({ c, ci }) => `<button class="cch" data-act="kich-pick" data-v="${ci}">${kst.py && c.py ? rubyLine(c.zh, c.py, []) : esc(c.zh)}<small>${esc(c.vi)}</small></button>`).join("")}</div>`;
    root.innerHTML = `<div class="gamebar"><button data-act="kich-exit">← Thoát</button><span>${esc(s.title)}</span></div>
      <div class="hud"><span>Lượt ${kst.i + 1}/${s.nodes.length}</span><span>Điểm: ${kst.pts}/${s.nodes.length * 2}</span></div>
      <div class="chat">${kst.log.map((l) => bub(l, s, kst.py)).join("")}
        <div class="msgb"><span class="av">${s.icon}</span><div class="bub2" data-act="speak" data-v="${esc(n.npc)}"><b class="who2">${esc(s.npc)}</b>${kst.py ? rubyLine(n.npc, n.npy, []) : esc(n.npc)}<small>${esc(n.nv)}</small></div></div></div>
      <div class="row"><button class="rtool ${kst.py ? "on" : ""}" data-act="kich-py">Pinyin</button></div>
      ${note ? `<div class="fbk low">${esc(note)}</div>` : ""}
      ${say ? `<input id="say-in" class="typein" placeholder="Gõ hoặc nói câu trả lời bằng tiếng Trung…" autocomplete="off" lang="zh">
        <div class="row"><button class="primary" data-act="kich-say">Gửi</button>${Speech.supported ? `<button data-act="kich-mic">${ic("mic")} Nói</button>` : ""}<button data-act="kich-hint">${ic("lightbulb")} Gợi ý</button></div>
        <p class="note" id="say-msg"></p>${kst.hint ? choices(choiceList(n)) : ""}`
        : choices(choiceList(n))}`;
    window.scrollTo(0, document.body.scrollHeight);
    if (!note) Core.speak(n.npc);
    const inp = document.getElementById("say-in");
    if (inp) inp.addEventListener("keydown", (e) => { if (e.key === "Enter") sayDone(inp.value); });
  }
  function reply(c, meText, usedHint) {
    const s = kst.s, n = s.nodes[kst.i];
    kst.pts += c.pts; Core.sfx(c.pts > 0);
    kst.log.push({ zh: n.npc, py: n.npy, vi: n.nv });
    const mine = meText ? { me: true, zh: meText, vi: "", cls: clsOf(c.pts) } : { me: true, zh: c.zh, py: c.py, vi: c.vi, cls: clsOf(c.pts) };
    kst.log.push(mine);
    if (c.r) kst.log.push({ zh: c.r.zh, py: c.r.py, vi: c.r.vi });
    const best = n.ch.find((x) => x.pts === 2);
    const tip = c.pts < 2 && best ? ` Có thể nói: ${best.zh}` : "";
    const fb = { cls: clsOf(c.pts), txt: (c.pts === 2 ? ic("circle-check") + " Rất tốt! " : c.pts === 1 ? "Tạm được. " : ic("circle-x") + " Chưa sát. ") + esc(c.why || "") + esc(tip) };
    Core.speak(c.r ? c.r.zh : c.zh);
    kst.i++; kst.tries = 0; kst.hint = false;
    kichStepFb(fb);
  }
  function kichPick(ci) { reply(kst.s.nodes[kst.i].ch[ci], null); }
  function sayDone(text) {
    const n = kst.s.nodes[kst.i], T = zhOnly(text);
    if (!T) { const m = document.getElementById("say-msg"); if (m) m.textContent = "Hãy nhập hoặc nói một câu tiếng Trung."; return; }
    let best = null, bh = 0;
    n.ch.forEach((c) => { if (!c.k) return; const h = c.k.filter((w) => T.includes(w)).length; if (h && (!best || c.pts > best.pts || (c.pts === best.pts && h > bh))) { best = c; bh = h; } });
    if (best) return reply(best, text.trim());
    kst.tries++;
    if (kst.tries < 2) return kichStep("Mình chưa hiểu ý bạn. Hãy thử nói cách khác, hoặc bấm Gợi ý.");
    const fallback = n.ch.find((c) => c.pts === 0) || n.ch[n.ch.length - 1];
    reply({ ...fallback, why: "Câu trả lời chưa phù hợp với câu hỏi." }, text.trim());
  }
  async function sayMic(btn) {
    try {
      const r = await Speech.session(btn, ic("mic") + " Nói", null);
      const t = (r.alts && r.alts.length ? r.alts : [r.text]).filter(Boolean);
      if (!t.length) throw new Error("no-speech");
      const n = kst.s.nodes[kst.i];
      const pick = t.find((x) => n.ch.some((c) => c.k && c.k.some((w) => zhOnly(x).includes(w)))) || t[0];
      document.getElementById("say-in").value = pick; sayDone(pick);
    } catch (e) { const m = document.getElementById("say-msg"); if (m) m.textContent = Speech.errText(e); }
  }
  function kichStepFb(fb) {
    const s = kst.s;
    root.innerHTML = `<div class="gamebar"><button data-act="kich-exit">← Thoát</button><span>${esc(s.title)}</span></div>
      <div class="hud"><span>Lượt ${Math.min(kst.i, s.nodes.length)}/${s.nodes.length}</span><span>Điểm: ${kst.pts}/${s.nodes.length * 2}</span></div>
      <div class="chat">${kst.log.map((l) => bub(l, s, kst.py)).join("")}</div>
      <div class="fbk ${fb.cls}">${fb.txt}</div>
      <div class="row"><button class="primary" data-act="kich-next">${kst.i >= s.nodes.length ? "Xem kết quả" : "Tiếp tục"}</button></div>`;
    window.scrollTo(0, document.body.scrollHeight);
  }
  function kichNext() {
    const s = kst.s;
    if (kst.i < s.nodes.length) return kichStep();
    const max = s.nodes.length * 2, ratio = kst.pts / max;
    const stars3 = ratio >= 0.85 ? 3 : ratio >= 0.6 ? 2 : 1;
    const before = Core.rank().title, out = Core.finish(kst.key, "kich", { correct: kst.pts, total: max, stars: stars3 });
    if (kst.mode === "say") Gate.sayConsume();
    const after = Core.rank().title;
    root.innerHTML = `<div class="result"><div class="trophy">${ic("trophy")}</div><h2>${ratio >= 0.85 ? "Giao tiếp xuất sắc!" : ratio >= 0.6 ? "Giao tiếp tốt!" : "Cần luyện thêm!"}</h2>
      <div class="big-stars">${stars(stars3)}</div><p>Điểm <b>${kst.pts}/${max}</b> · +${out.xp} XP</p>${before !== after ? `<p class="rankup">${ic("crown")} Thăng cấp: ${after}</p>` : ""}
      <div class="chat">${kst.log.map((l) => bub(l, s, false)).join("")}</div>
      <div class="row"><button class="primary" data-act="kich-again">Chơi lại</button><button data-act="kich-exit">${kst.unit ? "Quay lại Unit" : "Chọn tình huống khác"}</button></div></div>`;
  }
  // ---------- Xếp hạng và giải đấu tuần ----------
  const rk = { tab: "week" };
  const LEAGUES = [
    ["Đào Tiên", "#e8708a"], ["Hồ Lô", "#c8873a"], ["Ngọc Long", "#3b82d6"], ["Ba Tiêu", "#e0623a"],
    ["Liên Hoa", "#2bb5c9"], ["Tường Vân", "#8b5cf6"], ["Vòng vàng", "#d4a017"], ["Đỏ son", "#c0392b"],
    ["Kim Cô Bổng", "#e0a82e"], ["Lò Bát Quái", "#d9582b"], ["Linh Chi", "#7b5cd6"], ["Thiên Đình", "#c9a227"],
    // Đại Hội Thiên Đình: từ Thiên Đình trở lên là vòng đấu loại trực tiếp, đi tiếp mãi đến Đương kim Vô địch
    ["Vòng loại Đại Hội", "#2f9e8f"], ["Tứ kết", "#3b82d6"], ["Bán kết", "#8b5cf6"], ["Chung kết", "#e0623a"], ["Đương kim Vô địch I", "#d4a017"], ["Đương kim Vô địch II", "#c0392b"],
  ];
  window.LEAGUE_MAX = LEAGUES.length - 1; window.LEAGUE_NAMES = LEAGUES.map((x) => x[0]);
  const rkAv = (r, cls) => { try { return Avatar.html((r.user_id && r.user_id === Cloud.uid && Avatar.mine()) || (r.look && Avatar.unpack(r.look)) || { mascot: r.mascot || (r.user_id === Cloud.uid ? ((S.ui.shop || {}).mascot || "wukong") : "wukong") }, r.nick, cls); } catch (e) { return `<span class="${cls}">${esc(String(r.nick || "?").charAt(0).toUpperCase())}</span>`; } };
  const leagueRow = (cur) => `<div class="lgrow">${LEAGUES.map((l, i) => `<span class="lgt ${i === cur ? "cur" : i > cur ? "lock" : ""}" title="${esc(l[0])}">${Emblem.league(i, i > cur ? "#8a8a96" : l[1])}${i > cur ? ic("lock", "lk") : ""}</span>`).join("")}</div>`;
  // Kết quả giải đấu tuần trước (kiểu Duolingo): hiện một lần sau khi tuần mới chốt hạng
  function weekResult() {
    const n = S.ui.lnote; if (!n || n.pop || !n.top || document.querySelector(".wr-bg") || document.getElementById("welcome") || document.getElementById("tour")) return;
    n.pop = true; n.seen = true; Core.save();
    const L = LEAGUES, up = n.to > n.from, dn = n.to < n.from, name = (i) => esc((L[i] || L[0])[0]);
    const em = (i, k) => (i < 0 || i >= L.length ? `<span class="wr-em ${k} none"></span>` : `<span class="wr-em ${k}">${Emblem.league(i, k === "lock" ? "#8a8a96" : L[i][1], k === "mid" ? "big" : "")}${k === "lock" ? ic("lock", "lk") : ""}</span>`);
    const av = (r) => { try { return Avatar.html(r.me ? Avatar.mine() : (r.look && Avatar.unpack(r.look)) || { mascot: r.mascot || "gautruc" }, r.nick, "lavi"); } catch (e) { return `<span class="lavi">${esc(String(r.nick || "?").charAt(0))}</span>`; } };
    const rows = n.top.map((r, i) => `${i === 5 ? `<div class="wr-gap">…</div>` : ""}<div class="wr-row ${r.me ? "me" : ""}"><b class="wr-n m${r.n <= 3 ? r.n : 0}">${r.n}</b><span class="wr-av">${av(r)}</span><span class="wr-nk">${esc(r.nick)}${r.me ? " (bạn)" : ""}</span><em>${r.xp} XP</em></div>${n.up && r.n === n.up && i < 5 ? `<div class="wr-zone">${ic("arrow-up")} Vùng thăng hạng ${ic("arrow-up")}</div>` : ""}`).join("");
    const el = document.createElement("div"); el.className = "sheet-bg wr-bg";
    el.innerHTML = `<div class="sheet wr ${up ? "up" : dn ? "down" : "keep"}" role="dialog" aria-modal="true" aria-label="Kết quả giải đấu tuần"><div class="wr-ems">${em(n.to - 1, "side")}${em(n.to, "mid")}${em(n.to + 1, "lock")}</div>
      <h2>${up ? `Chúc mừng! Bạn đã lên giải ${name(n.to)}` : dn ? `Tiếc quá, bạn rớt xuống giải ${name(n.to)}` : `Bạn giữ hạng ở giải ${name(n.to)}`}</h2>
      <p class="wr-sub">Bạn xếp hạng <b>#${n.rank}</b>/${n.size} tuần trước với <b>${n.xp} XP</b>.${dn ? " Tuần này cố lên để lấy lại hạng nhé!" : up ? "" : " Vào nhóm đầu để lên giải tiếp theo."}</p>
      <div class="wr-list">${rows}</div><button type="button" class="primary wr-go" data-a="close">Tiếp tục</button></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest('[data-a="close"]')) el.remove(); });
  }
  async function viewRank(tab, el) {
    if (tab) rk.tab = tab;
    if (rk.tab !== "fr") rk.tab = "week";   // đã bỏ bảng Tổng điểm
    if (!el) curTab = "rank";
    let lgName = "", lgHome = "";
    const left = Math.max(1, 7 - ((new Date().getDay() + 6) % 7));
    const tabs = `<div class="tabs"><button class="${rk.tab === "week" ? "on" : ""}" data-act="rank-tab" data-v="week">Giải đấu tuần</button><button class="${rk.tab === "fr" ? "on" : ""}" data-act="rank-tab" data-v="fr">Bạn bè</button></div>`;
    const htabs = `<div class="hrk-tabs"><button type="button" class="${rk.tab === "week" ? "on" : ""}" data-act="rank-tab" data-v="week">Tất cả</button><button type="button" class="${rk.tab === "fr" ? "on" : ""}" data-act="rank-tab" data-v="fr">Bạn bè</button></div>`;
    const page = el
      ? (body) => { if (!el.isConnected) return; el.innerHTML = `<div class="dph hrk-h"><span class="dpic">${ic("trophy")}</span><div class="hrk-t"><h3>Xếp hạng XP tuần.</h3><small>Kết thúc sau ${left} ngày${lgName ? " · Giải " + esc(lgName) : ""}</small></div>${htabs}</div><div class="hrk-b">${lgHome}${body}</div>`; }
      : (body, head = `<h2 class="h2">Xếp hạng</h2>`) => show([], head + tabs + body);
    if (!Cloud.configured || !Cloud.available) return page(`<p class="note">Cần bật đăng nhập để dùng bảng xếp hạng.</p>`);
    if (!Cloud.user) return page(`<p>Hãy đăng nhập để tham gia giải đấu cùng các bạn.</p><div class="row"><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`);
    if (!Core.nick()) return page(`<p>Đặt <b>biệt danh</b> hiển thị trên bảng xếp hạng (không dùng email).</p>
      <input id="nick-in" class="typein" maxlength="16" placeholder="Biệt danh (tối đa 16 ký tự)" autocomplete="off">
      <div class="row"><button class="primary" data-act="nick-save">Lưu biệt danh</button></div>`);
    page(`<p class="note">Đang tải…</p>`);
    try { await Cloud.pushRank(); } catch (e) {
      const m = String((e && e.message) || e), staff = Cloud.perk === "owner" || Cloud.perk === "admin";
      if (/nick_uniq|duplicate key/i.test(m)) return page(`<p>Biệt danh <b>${esc(Core.nick())}</b> đã có người khác dùng nên chưa lên được bảng xếp hạng. Hãy đổi sang biệt danh khác nhé.</p><input id="nick-in" class="typein" maxlength="16" placeholder="Biệt danh mới (tối đa 16 ký tự)" autocomplete="off"><div class="row"><button class="primary" data-act="nick-save">Đổi biệt danh</button></div>`);
      return page(`<p class="note">Chưa lưu được điểm lên bảng, bạn thử lại sau ít phút nhé.${staff ? ` <small>(Dành cho chủ web: ${esc(m)}. Kiểm tra đã chạy supabase-xephang.sql và supabase-giaidau.sql chưa.)</small>` : ""}</p>`);
    }
    let res;
    const friendsBoard = async () => { const [wk, f] = await Promise.all([Cloud.board("week"), Cloud.friends()]); const meRow = { user_id: Cloud.uid, nick: Core.nick(), week_xp: Core.weekInfo().xp, total_xp: S.xp || 0, streak: Core.streakInfo().streak, league: wk.league }; return { league: wk.league, rows: [meRow, ...f.friends.map((x) => ({ user_id: x.id, nick: x.nick, week_xp: x.weekXp, total_xp: x.totalXp, streak: x.streak, league: x.league || 0 }))] }; };
    try { res = rk.tab === "fr" ? await friendsBoard() : await Cloud.board(rk.tab); } catch (e) { return page(`<p class="note">Chưa tải được bảng xếp hạng: ${esc(e.message || e)}.</p>`); }
    const real = res.rows, me = Cloud.uid, val = (r) => (rk.tab === "all" ? r.total_xp : r.week_xp);
    const bots = rk.tab === "fr" ? [] : Bots.rows(Core.weekInfo().w, res.league, real, { kind: rk.tab }), rows = [...real, ...bots].sort((a, b) => val(b) - val(a)), owner = Cloud.realPerk === "owner" && S.ui.ownerTags !== false, myPos = rows.findIndex((r) => r.user_id === me);
    const vipSet = await Cloud.perkFlags(real.map((r) => r.user_id));
    const lgBadge = (r) => { const li = Math.max(0, Math.min(LEAGUES.length - 1, +r.league || 0)); return `<span class="lgmini" title="Giải ${esc(LEAGUES[li][0])}">${Emblem.league(li, LEAGUES[li][1])}</span>`; };
    const lvOf = (r) => { try { return Avatar.levelOf(r.total_xp || 0); } catch (e) { return 1; } };
    const pfa = (r) => (r.hidden ? "" : `data-act="pf-open" data-v="${r.user_id}:${esc(r.nick)}"`), hidTag = (r) => (r.user_id === me && r.rank_hide ? `<em class="bottag pvhid" title="Người lạ thấy bạn là tên con vật ẩn danh">Đang ẩn tên</em>` : "");
    const rowHtml = (r, i, extra = "") => `<div class="lrow ${r.user_id === me ? "me" : ""} ${extra}"><b class="rpos ${i < 3 ? "bv bv" + (i + 1) : ""}">${i < 3 ? `<span class="seal-rk" title="${["Trạng nguyên", "Bảng nhãn", "Thám hoa"][i]}">${["状", "榜", "探"][i]}</span>` : i + 1}</b><span class="rkav sm lav" ${pfa(r)}>${rkAv(r, "lavi")}</span><span class="rnick ${r.hidden ? "anon" : "lnk"}" ${pfa(r)}>${vipSet.has(r.user_id) ? Avatar.vipMark(vipSet.get(r.user_id)) : ""}${esc(r.nick)}${hidTag(r)}${owner && r.user_id !== me ? (r.bot ? `<em class="bottag">Máy</em>` : `<em class="bottag real">Thật</em>`) : ""}<small>Cấp ${lvOf(r)}</small></span>${lgBadge(r)}${r.streak ? `<span class="rstk">${ic("flame")}${r.streak}</span>` : ""}<b class="rxp">${val(r).toLocaleString("vi-VN")} XP</b></div>`;
    const podOn = rows.length >= 3, ini = (r) => esc(String(r.nick || "?").trim().charAt(0).toUpperCase());
    const podium = podOn ? `<div class="rkpod">${[1, 0, 2].map((i) => { const r = rows[i]; return `<div class="rkp p${i + 1} ${r.user_id === me ? "me" : ""}" ${pfa(r)}>${i === 0 ? `<span class="rkcrown">${ic("crown")}</span>` : ""}<span class="rkav">${rkAv(r, "lavi")}</span><b>${esc(r.nick)}</b><em>${val(r)} XP</em>${r.streak ? `<small>${ic("flame")} ${r.streak}</small>` : ""}<span class="rkstep">${i + 1}</span></div>`; }).join("")}</div>` : "";
    const myBar = myPos >= 3 || (myPos >= 0 && !podOn) ? `<div class="rkme"><b>#${myPos + 1}</b><span class="rkav sm">${rkAv(rows[myPos], "lavi")}</span><span class="rkn">${esc(rows[myPos].nick)}<small>${esc(Core.rankTitle(rows[myPos].total_xp))}</small></span><em>${val(rows[myPos])} XP</em></div>` : "";
    let body = "", head = `<h2 class="h2">Xếp hạng</h2>`;
    if (rk.tab === "week") {
      const canUp = res.league < LEAGUES.length - 1, canDown = res.league > 0;
      const L = LEAGUES[res.league] || LEAGUES[0]; lgName = L[0]; const n = rows.length, rule = leagueRule(res.league), cup = res.league >= 11, up = canUp && n >= 3 ? Math.max(1, Math.ceil(n * rule.up)) : 0, down = canDown && n >= rule.minDown ? Math.floor(n * rule.down) : 0, nx = canUp ? LEAGUES[res.league + 1][0] : "", pv = canDown ? LEAGUES[res.league - 1][0] : "";
      const stat = myPos < 0 ? ["mid", "Chưa có điểm tuần này", "Chơi một ải để vào bảng."] : up && myPos < up ? ["good", "Đang trong nhóm lên hạng", (cup ? "Giữ vững đến Chủ nhật để vào " : "Giữ vững đến Chủ nhật để lên giải ") + nx + "."] : down && myPos >= n - down ? ["low", (cup ? "Nguy cơ bị loại" : "Nguy cơ rớt hạng"), (cup ? "Bạn đang ở nhóm cuối, sẽ bị loại xuống " + pv + ". Kiếm thêm XP để đi tiếp." : "Bạn đang ở nhóm cuối. Kiếm thêm XP để ở lại giải " + L[0] + ".")] : ["mid", "An toàn", canUp ? "Chưa lên hạng nhưng cũng chưa bị rớt." : (cup ? "Bạn đang là Đương kim Vô địch, hãy bảo vệ ngôi vương." : "Bạn đã ở giải cao nhất, giữ vững vị trí.")];
      lgHome = `<div class="hrk-lg" style="--lg:${L[1]}"><span class="hrk-lgn">${Emblem.league(Math.max(0, LEAGUES.indexOf(L)), L[1])}<span><small>${cup ? "Đại Hội Thiên Đình" : "Giải đấu tuần"}</small><b>${esc(L[0])}</b></span></span>${leagueRow(res.league)}</div>`;
      const statusCard = `<div class="fbk ${stat[0]} lgstat"><b>${stat[1]}</b><span>${stat[2]}</span></div>`;
      const note = S.ui.lnote && !S.ui.lnote.seen ? S.ui.lnote : null;
      if (note) { S.ui.lnote.seen = true; Core.save(); }
      head = `<div class="lghead" style="--lg:${L[1]}">${Emblem.league(Math.max(0, LEAGUES.indexOf(L)), L[1], "big")}<h2>${cup ? "Đại Hội Thiên Đình · " : "Giải "}${esc(L[0])}</h2><div class="lgtime">${ic("clock")} ${left} ngày</div></div>${leagueRow(res.league)}`;
      body = `${statusCard}${note ? `<div class="fbk ${note.to > note.from ? "good" : note.to < note.from ? "low" : "mid"}">Tuần trước bạn đứng hạng ${note.rank}/${note.size} ở giải ${esc(LEAGUES[note.from][0])}: ${note.to > note.from ? "lên hạng " + esc(LEAGUES[note.to][0]) + "!" : note.to < note.from ? "xuống hạng " + esc(LEAGUES[note.to][0]) + "." : "giữ nguyên hạng."}</div>` : ""}
        <p class="note">${cup ? `<b>Đại Hội Thiên Đình</b> là vòng đấu loại trực tiếp: chỉ ${Math.round(rule.up * 100)}% đứng đầu mỗi tuần được đi tiếp (Vòng loại → Tứ kết → Bán kết → Chung kết → Đương kim Vô địch), ${Math.round(rule.down * 100)}% cuối bị loại xuống một vòng. ` : ""}${up ? `${up} người đứng đầu ${cup ? "đi tiếp" : "vượt Vũ Môn lên hạng"}${down ? `, ${down} người cuối ${cup ? "bị loại" : "rớt hạng"}` : ""}. ` : "Cần thêm người chơi cùng hạng để có thăng hạng. "}Giải đấu chốt vào Chủ nhật.</p>
        ${myPos >= 0 ? `<p>Hạng của bạn: <b>#${myPos + 1}</b> · ${val(rows[myPos])} XP</p>` : `<p class="note">Bạn chưa có điểm tuần này. Chơi một ải để vào bảng!</p>`}
        ${podium}<div class="rank-list">${rows.length ? rows.map((r, i) => {
          return `${podOn && i < 3 ? "" : rowHtml(r, i, i < up ? "top" : down && i >= n - down ? "dn" : "")}${i + 1 === up ? `<div class="zone up"><i></i><span>${cup ? "Đi tiếp · vào " + esc(nx) : "Vượt Vũ Môn · lên hạng"}</span><i></i></div>` : ""}${down && i + 1 === n - down ? `<div class="zone down"><i></i><span>${cup ? "Bị loại · xuống " + esc(pv) : "Ngoài cổng · rớt hạng"}</span><i></i></div>` : ""}`;
        }).join("") : `<p class="note">Chưa có ai trong giải đấu này.</p>`}</div>${myBar}`;
    } else if (rk.tab === "fr") {
      body = `<p class="note">Xếp theo <b>XP tuần này</b> giữa bạn và bạn bè. Mỗi người kèm giải đấu họ đang thi đấu; XP tuần tính lại mỗi Chủ nhật.</p>${rows.length < 2 ? `<p class="note">Bạn chưa có bạn bè nào. Kết bạn ở tab Bạn bè để so điểm tuần với nhau.</p><div class="row"><button class="primary" data-act="tab" data-v="social">Mở Bạn bè</button></div>` : ""}${myPos >= 0 ? `<p>Hạng của bạn trong nhóm bạn bè: <b>#${myPos + 1}</b> · ${val(rows[myPos])} XP tuần</p>` : ""}${podium}<div class="rank-list">${rows.map((r, i) => (podOn && i < 3 ? "" : rowHtml(r, i, i < 3 ? "top" : ""))).join("")}</div>${myBar}`;
    } else {
      body = `<p class="note">Xếp theo <b>tổng XP</b> bạn đã kiếm được từ lúc bắt đầu học đến nay, không bị tính lại mỗi tuần.</p>${myPos >= 0 ? `<p>Hạng của bạn: <b>#${myPos + 1}</b> · ${val(rows[myPos])} XP</p>` : ""}${podium}<div class="rank-list">${rows.length ? rows.map((r, i) => podOn && i < 3 ? "" : rowHtml(r, i, i < 3 ? "top" : "")).join("") : `<p class="note">Chưa có ai trên bảng.</p>`}</div>${myBar}`;
    }
    if (el) el.classList.add("ok");
    page(`${body}<div class="row"><button data-act="nick-edit">${ic("pencil-line")} Đổi biệt danh</button></div>`, head);
  }

  // ---------- Nhập môn Pinyin ----------
  const pq = { l: 0, game: "", qs: [], i: 0, ok: 0, b: { i: "", f: "", t: 0 } };
  const pyc = { tone: 1 };
  const PG = () => PinyinData.GAMES;
  const toneSvg = (n) => {
    const pts = { 1: "6,8 34,8", 2: "6,28 34,8", 3: "6,16 16,32 34,10", 4: "6,6 34,34", 5: "14,20 22,20" }[n];
    return `<svg class="tsvg" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  const pyKey = (l) => `pinyin#${l ? l.id : "all"}`;
  const pyStars = (l) => Math.max(0, ...(l ? l.games : ["total"]).map((g) => Core.starsOf(pyKey(l), "g_" + g)));
  const pyStarCell = (n) => `<span class="pstar ${n ? "on" : ""}">${n ? stars(n) : ""}</span>`;
  function viewPy() {
    const L = PinyinData.LESSONS;
    show([[tabLabel(), "tab-root"], ["Nhập môn Pinyin"]], `
      <h2 class="h2">Nhập môn Pinyin</h2>
      <p class="note">Dành cho bạn chưa biết gì. Học theo thứ tự: nghe mẫu và đọc lý thuyết ở mỗi bài, rồi bấm <b>Ôn tập</b> để chơi các trò nghe, nhìn, ghép, đặt dấu. Khi học xong có thể thử <b>Ôn tổng hợp</b>.</p>
      <div class="path">${L.map((l, i) => `<button class="pitem" data-act="py-lesson" data-v="${i}"><span class="pic grammar">${ic(PYIC[l.id])}</span><span class="pt"><b>Bài ${i + 1}. ${esc(l.title)}</b><small>${esc(l.sub)}</small></span>${pyStarCell(pyStars(l))}<i>${ic("chevron-right")}</i></button>`).join("")}
        <button class="pitem" data-act="py-total"><span class="pic vocab">${ic("crown")}</span><span class="pt"><b>Ôn tổng hợp</b><small>20 câu trộn đủ loại từ mọi bài</small></span>${pyStarCell(pyStars(null))}<i>${ic("chevron-right")}</i></button>
        <button class="pitem" data-act="py-chart"><span class="pic reading">${ic("table-2")}</span><span class="pt"><b>Bảng âm tiết</b><small>Bấm vào từng ô để nghe mọi cách ghép phụ âm và vần</small></span><i>${ic("chevron-right")}</i></button></div>`);
  }
  function viewPyLesson(i) {
    const l = PinyinData.LESSONS[i];
    pq.l = i;
    const tile = (it, tones) => `<button class="pyt" data-act="py-say" data-v="${esc(it.ch)}"><span class="pyt-top"><b class="pyp">${esc(it.p)}</b>${it.ipa ? `<small class="ipa">${esc(it.ipa)}</small>` : ""}${tones ? toneSvg(it.p === "ma" ? 5 : [..."āáǎà"].findIndex((c) => it.p.includes(c)) + 1) : `<small class="pyex">${esc(it.p === it.py ? it.ch : it.ch + " " + it.py)}</small>`}</span><span class="pyd">${it.vi}</span></button>`;
    const groups = l.groups.map((g) => `<h4 class="h4">${esc(g.title)}</h4><div class="pygrid">${g.items.map((it) => tile(it, g.tones && it.ipa)).join("")}</div>`).join("");
    const rules = (l.rules || []).map((r) => `<div class="gram"><b>${esc(r.t)}</b><p>${r.d}</p><div class="pyrow">${r.ex.map(([p, c]) => `<button class="pychip" data-act="py-say" data-v="${esc(c)}">${esc(p)} <small>${esc(c)}</small></button>`).join("")}</div></div>`).join("");
    show([[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], [`Bài ${i + 1}`]], `
      <div class="item-head"><span class="pic grammar">${ic(PYIC[l.id])}</span><div><b>Bài ${i + 1}. ${esc(l.title)}</b><small>${esc(l.sub)}</small></div></div>
      <div class="card">${l.intro}</div>${groups}${rules}${l.tips || ""}
      <div class="dock">
        <button data-act="py-nav" data-v="-1" ${i === 0 ? "disabled" : ""}>←</button>
        <button class="primary big" data-act="py-sheet">${ic("target")} Ôn tập</button>
        <button data-act="py-nav" data-v="1" ${i >= PinyinData.LESSONS.length - 1 ? "disabled" : ""}>→</button>
      </div>`);
  }
  function pySheet() {
    const l = PinyinData.LESSONS[pq.l], G = PG();
    document.querySelector(".py-bg")?.remove();
    const el = document.createElement("div");
    el.className = "sheet-bg py-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${ic("target")} Ôn tập · Bài ${pq.l + 1}</b><button class="x" data-a="close">${ic("x")}</button></div>
      <div class="games">${l.games.map((g) => `<button class="gbtn" data-a="game" data-g="${g}"><span class="gi">${ic(G[g].ic)}</span><span><b>${G[g].name}</b><small>${G[g].desc}</small></span><span class="gs">${stars(Core.starsOf(pyKey(l), "g_" + g))}</span></button>`).join("")}</div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]");
      if (!b) return;
      if (b.dataset.a === "close") return el.remove();
      if (b.dataset.a === "game") { el.remove(); pyStart(b.dataset.g); }
    });
  }
  function pyStart(game) {
    pq.game = game;
    pq.qs = game === "total" ? PinyinData.makeTotal(20) : PinyinData.makeQuestions(PinyinData.LESSONS[pq.l], game, 10);
    Object.assign(pq, { i: 0, ok: 0, b: { i: "", f: "", t: 0 } });
    pyAsk();
  }
  function pyBuildHtml(q, fb) {
    const b = pq.b, D = PinyinData.display;
    const grp = (title, tiles, kind, cur) => `<h4 class="h4">${title}</h4><div class="btiles">${tiles.map((x) => `<button class="btile ${String(cur) === String(x) ? "on" : ""}" data-act="py-b" data-v="${kind}|${x}" ${fb ? "disabled" : ""}>${kind === "t" ? toneSvg(x) + x : esc(D(x))}</button>`).join("")}</div>`;
    return `<div class="slots"><span class="slot">${esc(b.i || "?")}</span><span class="slot">${esc(b.f ? D(b.f) : "?")}</span><span class="slot">${b.t || "?"}</span></div>
      ${grp("Phụ âm đầu", q.tilesI, "i", b.i)}${grp("Vần", q.tilesF, "f", b.f)}${grp("Thanh điệu", [1, 2, 3, 4], "t", b.t)}
      ${fb ? "" : `<div class="row"><button class="primary" data-act="py-bcheck">Kiểm tra</button></div><p class="note" id="py-bmsg"></p>`}`;
  }
  function pyAsk(fb) {
    const l = pq.game === "total" ? null : PinyinData.LESSONS[pq.l], q = pq.qs[pq.i];
    const crumbs = l ? [[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], [`Bài ${pq.l + 1}`, "py-back"], [PG()[pq.game].name]] : [[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], ["Ôn tổng hợp"]];
    const head = q.says
      ? `<div class="pair"><button class="spk" data-act="py-say" data-v="${esc(q.says[0])}" aria-label="Nghe âm 1">${ic("volume-2")}<small>Âm 1</small></button><button class="spk" data-act="py-say" data-v="${esc(q.says[1])}" aria-label="Nghe âm 2">${ic("volume-2")}<small>Âm 2</small></button></div>`
      : q.big ? `<div class="big">${esc(q.big)}</div>`
      : q.show ? `<div class="big pyshow">${esc(q.show)}</div>`
      : `<button class="spk" data-act="py-say" data-v="${esc(q.say)}" aria-label="Nghe lại">${ic("volume-2")}</button>`;
    let body;
    if (q.build) body = pyBuildHtml(q, fb);
    else if (q.opts[0].audio) body = `<div class="aopts">${q.opts.map((o, k) => `<div class="aopt"><button class="rtool" data-act="py-say" data-v="${esc(o.audio)}">${ic("volume-2")} Nghe ${"ABCD"[k]}</button><button class="opt ${fb ? (o.ok ? "right" : fb.k === k ? "wrong" : "") : ""}" data-act="py-pick" data-v="${k}" ${fb ? "disabled" : ""}>${fb ? `<b class="pyo">${esc(o.hint || "")}</b>` : `Chọn ${"ABCD"[k]}`}</button></div>`).join("")}</div>`;
    else body = `<div class="opts">${q.opts.map((o, k) => `<button class="opt ${fb ? (o.ok ? "right" : fb.k === k ? "wrong" : "") : ""}" data-act="py-pick" data-v="${k}" ${fb ? "disabled" : ""}>${o.tone ? toneSvg(o.tone) : ""}<b class="pyo">${esc(o.label)}</b></button>`).join("")}</div>`;
    show(crumbs, `
      <div class="hud"><span>Câu ${pq.i + 1}/${pq.qs.length}</span><span>Đúng: ${pq.ok}</span></div>
      <div class="qbox">${head}<p class="note">${esc(q.prompt)}</p></div>
      ${body}
      ${fb ? `<div class="fbk ${fb.ok ? "good" : "low"}">${fb.ok ? ic("circle-check") + " Đúng rồi!" : ic("circle-x") + " Chưa đúng."} ${esc(q.why || "")}</div><div class="row"><button class="primary" data-act="py-next">${pq.i + 1 >= pq.qs.length ? "Xem kết quả" : "Câu tiếp"}</button></div>` : ""}`);
    if (!fb) setTimeout(() => { stopAudio(); if (q.says) Core.speakQueue(q.says); else if (q.say) Core.speak(q.say); }, 20);
  }
  function pyPick(k) {
    const q = pq.qs[pq.i], ok = q.opts[k].ok;
    if (ok) pq.ok++;
    Core.sfx(ok);
    pyAsk({ ok, k });
    if (q.speakAfter) { stopAudio(); Core.speak(q.speakAfter); }
  }
  function pyBuild(v) { const [k, x] = v.split("|"); pq.b[k] = k === "t" ? +x : x; pyAsk(); }
  function pyBuildCheck() {
    const q = pq.qs[pq.i], b = pq.b;
    if (!b.i || !b.f || !b.t) { const m = document.getElementById("py-bmsg"); if (m) m.textContent = "Hãy chọn đủ phụ âm, vần và thanh điệu."; return; }
    const ok = b.i === q.target.i && b.f === q.target.f && b.t === q.target.t;
    if (ok) pq.ok++;
    Core.sfx(ok);
    pyAsk({ ok });
    stopAudio(); Core.speak(q.say);
  }
  function pyNext() {
    pq.i++; pq.b = { i: "", f: "", t: 0 };
    if (pq.i < pq.qs.length) return pyAsk();
    const l = pq.game === "total" ? null : PinyinData.LESSONS[pq.l], total = pq.qs.length, r = pq.ok / total, st = r >= 0.9 ? 3 : r >= 0.7 ? 2 : 1;
    const out = Core.finish(pyKey(l), "g_" + pq.game, { correct: pq.ok, total, stars: st });
    const crumbs = l ? [[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], [`Bài ${pq.l + 1}`, "py-back"], ["Kết quả"]] : [[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], ["Kết quả"]];
    show(crumbs, `
      <div class="result"><div class="trophy">${ic(PG()[pq.game].ic)}</div><h2>${r >= 0.9 ? "Rất tốt!" : r >= 0.7 ? "Khá lắm!" : "Luyện thêm nhé!"}</h2>
      <div class="big-stars">${stars(st)}</div><p>Đúng <b>${pq.ok}/${total}</b> · +${out.xp} XP</p>
      <div class="row"><button class="primary" data-act="py-again">Chơi lại</button>${l ? `<button data-act="py-sheet">Trò khác</button><button data-act="py-back">Về bài học</button>` : `<button data-act="py">Về danh sách</button>`}</div></div>`);
  }
  function viewPyChart() {
    const P = PinyinData, t = pyc.tone;
    const head = P.CHART_FINALS.map((f) => `<th>${esc(P.display(f))}</th>`).join("");
    const rows = P.CHART_INITS.map((ini) => `<tr><th>${esc(ini || "∅")}</th>${P.CHART_FINALS.map((f) => { const c = P.cell(ini, f, t); return c ? `<td><button class="cc${c.alt ? " alt" : ""}" data-act="py-say" data-v="${esc(c.ch)}">${esc(c.label)}</button></td>` : `<td class="no">·</td>`; }).join("")}</tr>`).join("");
    show([[tabLabel(), "tab-root"], ["Nhập môn Pinyin", "py"], ["Bảng âm tiết"]], `
      <h2 class="h2">Bảng âm tiết</h2>
      <p class="note">Hàng là phụ âm đầu (∅ là không có phụ âm), cột là vần. Chọn thanh điệu rồi bấm ô để nghe. Ô mờ nghĩa là âm đó không có ở thanh đã chọn nên hiển thị thanh khác. Ô trống (·) là tiếng Trung không dùng âm đó.</p>
      <div class="tabs">${[1, 2, 3, 4].map((n) => `<button class="${n === t ? "on" : ""}" data-act="py-tone" data-v="${n}">${toneSvg(n)} Thanh ${n}</button>`).join("")}</div>
      <div class="chart-wrap"><table class="pychart"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`);
  }

  // ---------- Cách viết chữ Hán: xem hoạt ảnh và tập viết ----------
  const hz = { word: "", idx: 0, k: 0, playing: false, anim: false, timer: null, el: null, py: "", vi: "", mode: "watch" };
  const pr = { k: 0, miss: 0, total: 0, hint: false, hard: false, done: false, msg: "", pts: null };
  let hzXLoaded = false;
  const loadJs = (src) => new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  async function hzData(ch) {
    if (!window.HZ) await loadJs("data/hanzi.js");
    if (!HZ[ch] && !hzXLoaded) { hzXLoaded = true; await loadJs("data/hanzi_x.js"); }
    return HZ[ch] || null;
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const plen = (m) => { let L = 0; for (let i = 1; i < m.length; i++) L += dist(m[i], m[i - 1]); return L; };
  const hzLen = (m) => Math.round(plen(m)) + 1;
  const hzDur = (m) => Math.max(450, (hzLen(m) / 1100) * 1000);
  const hzChars = () => [...new Set([...hz.word].filter((c) => c >= "一" && c <= "鿿"))];
  const curD = () => window.HZ && HZ[hzChars()[hz.idx]];
  function resample(pts, n) {
    const seg = [0];
    for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + dist(pts[i], pts[i - 1]));
    const L = seg[seg.length - 1];
    if (!L) return Array.from({ length: n }, () => pts[0]);
    const out = [];
    for (let j = 0; j < n; j++) {
      const t = (L * j) / (n - 1);
      let i = 1; while (i < seg.length - 1 && seg[i] < t) i++;
      const f = (t - seg[i - 1]) / ((seg[i] - seg[i - 1]) || 1);
      out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
    }
    return out;
  }
  // So nét học sinh vẽ với đường trung tâm của nét chuẩn (cùng hệ toạ độ dữ liệu, y hướng lên).
  function hzMatch(user, med) {
    const lm = plen(med), lu = plen(user);
    if (lm < 160) return user.length >= 1 && dist(user[0], med[0]) <= 260 && lu < 460;
    if (user.length < 2 || lu < 60) return false;
    const u = resample(user, 20), m = resample(med, 20);
    let avg = 0; for (let i = 0; i < 20; i++) avg += dist(u[i], m[i]); avg /= 20;
    const ratio = lu / lm;
    return avg <= 150 && dist(u[0], m[0]) <= 260 && dist(u[19], m[19]) <= 260 && ratio > 0.45 && ratio < 2.3;
  }
  function hzSvg(d, k, anim) {
    let g = d.s.map((pth) => `<path d="${pth}" class="hz-bg"/>`).join("");
    for (let i = 0; i < d.s.length; i++) {
      if (i < k) g += `<path d="${d.s[i]}" class="hz-done"/>`;
      else if (i === k && anim) g += `<clipPath id="hzc"><path d="${d.s[i]}"/></clipPath><path d="M ${d.m[i].map((q) => q.join(" ")).join(" L ")}" clip-path="url(#hzc)" class="hz-anim" style="--len:${hzLen(d.m[i])};animation-duration:${hzDur(d.m[i]) / 1000}s"/>`;
    }
    const nums = d.m.slice(0, Math.min(d.s.length, k + (anim ? 1 : 0))).map((m, i) => `<text x="${m[0][0] + 28}" y="${900 - m[0][1] - 18}" class="hz-n">${i + 1}</text>`).join("");
    return `<svg viewBox="0 0 1024 1024" class="hz" role="img" aria-label="Thứ tự nét của chữ ${esc(hzChars()[hz.idx] || "")}"><path d="M0 0L1024 1024M1024 0L0 1024M512 0V1024M0 512H1024" class="hz-grid"/><g transform="scale(1,-1) translate(0,-900)">${g}</g>${nums}</svg>`;
  }
  function prSvg(d) {
    let g = pr.hard ? "" : d.s.map((pth) => `<path d="${pth}" class="hz-guide"/>`).join("");
    for (let i = 0; i < pr.k; i++) g += `<path d="${d.s[i]}" class="hz-done"/>`;
    if (pr.hint && pr.k < d.s.length) g += `<clipPath id="hzc"><path d="${d.s[pr.k]}"/></clipPath><path d="M ${d.m[pr.k].map((q) => q.join(" ")).join(" L ")}" clip-path="url(#hzc)" class="hz-anim hz-hint" style="--len:${hzLen(d.m[pr.k])};animation-duration:${hzDur(d.m[pr.k]) / 1000}s"/>`;
    return `<svg viewBox="0 0 1024 1024" class="hz hz-pad" aria-label="Khung tập viết"><path d="M0 0L1024 1024M1024 0L0 1024M512 0V1024M0 512H1024" class="hz-grid"/><g transform="scale(1,-1) translate(0,-900)">${g}</g><polyline class="hz-user" points=""/></svg>`;
  }
  function hzCtrlHtml() {
    if (hz.mode === "write") return `<button data-a="hint" aria-label="Gợi ý nét">${ic("lightbulb")}</button><button data-a="guide" aria-label="Bật tắt nét mờ" class="${pr.hard ? "" : "on"}">${ic("eye")}</button><button data-a="clear" aria-label="Làm lại từ đầu">${ic("rotate-ccw")}</button>`;
    return `<button data-a="prev" aria-label="Nét trước">${ic("skip-back")}</button><button class="primary" data-a="play" aria-label="Phát">${ic(hz.playing ? "pause" : "play")}</button><button data-a="next" aria-label="Nét sau">${ic("skip-forward")}</button><button data-a="replay" aria-label="Viết lại từ đầu">${ic("rotate-ccw")}</button>`;
  }
  function hzRender() {
    const el = hz.el; if (!el) return;
    const d = curD(), n = d ? d.s.length : 0;
    const box = el.querySelector(".hz-box"), info = el.querySelector(".hz-info"), msg = el.querySelector(".hz-msg");
    if (!d) { box.innerHTML = `<p class="note">Chưa có dữ liệu nét cho chữ này.</p>`; info.textContent = ""; return; }
    if (hz.mode === "write") {
      box.innerHTML = prSvg(d);
      info.textContent = pr.done ? `Hoàn thành · ${pr.total} lần sai` : `Nét ${Math.min(n, pr.k + 1)}/${n} · ${pr.total} lần sai`;
      msg.textContent = pr.msg; msg.className = "hz-msg " + (pr.done ? "ok" : pr.msg ? "bad" : "");
    } else {
      box.innerHTML = hzSvg(d, hz.k, hz.anim);
      info.textContent = `Nét ${Math.min(n, hz.k + (hz.anim ? 1 : 0))}/${n}`; msg.textContent = ""; msg.className = "hz-msg";
    }
    el.querySelector(".hz-ctrl").innerHTML = hzCtrlHtml();
    el.querySelectorAll(".hz-tab").forEach((b, i) => b.classList.toggle("on", i === hz.idx));
    el.querySelectorAll(".hz-mode").forEach((b) => b.classList.toggle("on", b.dataset.m === hz.mode));
    el.querySelector(".hz-next")?.remove();
    if (hz.mode === "write" && pr.done && hz.idx < hzChars().length - 1) el.querySelector(".hz-ctrl").insertAdjacentHTML("beforeend", `<button class="primary hz-next" data-a="nextchar">Chữ tiếp theo ${ic("chevron-right")}</button>`);
  }
  function hzTick() {
    clearTimeout(hz.timer);
    const d = curD();
    if (!d || !hz.playing || hz.mode !== "watch") { hz.anim = false; return hzRender(); }
    if (hz.k >= d.s.length) { hz.playing = false; hz.anim = false; return hzRender(); }
    hz.anim = true; hzRender();
    hz.timer = setTimeout(() => { hz.k++; hz.anim = false; hz.playing ? hzTick() : hzRender(); }, hzDur(d.m[hz.k]) + 150);
  }
  function hzStop() { clearTimeout(hz.timer); hz.playing = false; hz.anim = false; }
  function prReset() { Object.assign(pr, { k: 0, miss: 0, total: 0, hint: false, done: false, msg: "" }); }
  function prFinish() {
    const ch = hzChars()[hz.idx], n = curD().s.length, st = pr.total === 0 ? 3 : pr.total <= 2 ? 2 : 1;
    pr.done = true; pr.msg = "Giỏi lắm! Bạn đã viết đúng cả chữ.";
    const out = Core.finish(`hz#${ch}`, "viet", { correct: Math.max(1, Math.round(n / 2)), total: n, stars: st });
    pr.msg += ` +${out.xp} XP`;
  }
  function prCheck(user) {
    const d = curD(); if (!d || pr.done) return;
    const med = d.m[pr.k];
    if (hzMatch(user, med)) {
      pr.k++; pr.miss = 0; pr.hint = false; pr.msg = "";
      Core.sfx(true);
      if (pr.k >= d.s.length) prFinish();
    } else {
      pr.total++; pr.miss++; Core.sfx(false);
      const later = d.m.findIndex((m, j) => j > pr.k && hzMatch(user, m));
      pr.msg = later > pr.k ? `Sai thứ tự nét. Nét tiếp theo là nét số ${pr.k + 1}.` : "Chưa đúng, thử lại nhé. Chú ý hướng và vị trí của nét.";
      pr.hint = pr.miss >= 2;
    }
    hzRender();
  }
  function prPointer(box) {
    let drawing = false, pts = [];
    const toData = (e) => { const svg = box.querySelector("svg"), r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1024, 900 - ((e.clientY - r.top) / r.height) * 1024]; };
    const upd = () => { const pl = box.querySelector(".hz-user"); if (pl) pl.setAttribute("points", pts.map((q) => `${Math.round(q[0])},${Math.round(900 - q[1])}`).join(" ")); };
    box.addEventListener("pointerdown", (e) => { if (hz.mode !== "write" || pr.done || !box.querySelector("svg.hz-pad")) return; drawing = true; pts = [toData(e)]; try { box.setPointerCapture(e.pointerId); } catch (x) {} upd(); e.preventDefault(); });
    box.addEventListener("pointermove", (e) => { if (!drawing) return; pts.push(toData(e)); upd(); });
    const end = () => { if (!drawing) return; drawing = false; const u = pts; pts = []; prCheck(u); };
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
  }
  async function hzOpen(word, py, vi, host) {
    if (!host) document.querySelector(".hz-bg-sheet")?.remove();
    Object.assign(hz, { word, py, vi, idx: 0, k: 0, playing: false, anim: false, mode: "watch" });
    prReset(); pr.hard = false;
    const el = host || document.createElement("div");
    el.className = host ? "hz-inline" : "sheet-bg hz-bg-sheet";
    hz.el = el;
    const chars = hzChars();
    el.innerHTML = `<div class="${host ? "hz-card" : "sheet"}">${host ? `<div class="hz-ih"><b>${ic("pencil-line")} Cách viết</b><small>Bấm ▶ để xem lại, hoặc Tập viết để tự viết</small></div>` : `<div class="sheet-h"><b>Cách viết · ${esc(word)}</b><button class="x" data-a="close">${ic("x")}</button></div>
      <p class="note">${esc(py)}${vi ? " · " + esc(vi) : ""}</p>`}
      <div class="hz-modes"><button class="hz-mode on" data-a="mode" data-m="watch">${ic("eye")} Xem</button><button class="hz-mode" data-a="mode" data-m="write">${ic("pencil-line")} Tập viết</button></div>
      ${chars.length > 1 ? `<div class="hz-tabs">${chars.map((c, i) => `<button class="hz-tab ${i === 0 ? "on" : ""}" data-a="char" data-i="${i}">${esc(c)}</button>`).join("")}</div>` : ""}
      <div class="hz-box"><p class="note">Đang tải…</p></div>
      <div class="hz-info note"></div><div class="hz-msg"></div>
      <div class="hz-ctrl"></div>
      <p class="note src">Dữ liệu nét: Make Me a Hanzi (Arphic Public License).</p></div>`;
    if (!host) document.body.appendChild(el);
    prPointer(el.querySelector(".hz-box"));
    const done = () => { if (host) return; hzStop(); el.remove(); hz.el = null; };
    const gotoChar = (i) => { hzStop(); hz.idx = i; hz.k = 0; prReset(); return hzData(hzChars()[i]).then(() => { if (hz.mode === "watch") { hz.playing = true; hzTick(); } else hzRender(); }); };
    el.addEventListener("click", (e) => {
      if (e.target === el) return done();
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (hz.el !== el) return;   // khung này đã cũ (đã mở khung Cách viết khác)
      const a = b.dataset.a, d = curD(), n = d ? d.s.length : 0;
      if (a === "close") return done();
      if (a === "char") return gotoChar(+b.dataset.i);
      if (a === "nextchar") return gotoChar(hz.idx + 1);
      if (a === "mode") { hzStop(); hz.mode = b.dataset.m; hz.k = 0; prReset(); if (hz.mode === "watch") { hz.playing = true; hzTick(); } else hzRender(); return; }
      if (!d) return;
      if (a === "play") { if (hz.playing) { hzStop(); hzRender(); } else { if (hz.k >= n) hz.k = 0; hz.playing = true; hzTick(); } }
      else if (a === "replay") { hzStop(); hz.k = 0; hz.playing = true; hzTick(); }
      else if (a === "prev") { hzStop(); hz.k = Math.max(0, hz.k - 1); hzRender(); }
      else if (a === "next") { hzStop(); if (hz.k < n) { hz.anim = true; hzRender(); hz.timer = setTimeout(() => { hz.k++; hz.anim = false; hzRender(); }, hzDur(d.m[hz.k]) + 100); } }
      else if (a === "hint") { pr.hint = true; pr.msg = "Gợi ý: nét màu đỏ là nét cần viết tiếp."; hzRender(); }
      else if (a === "guide") { pr.hard = !pr.hard; hzRender(); }
      else if (a === "clear") { prReset(); hzRender(); }
    });
    await hzData(chars[0]);
    hz.playing = true; hzTick();
  }

  // ---------- Hướng dẫn sử dụng từng bước (có nút Bỏ qua) ----------
  // Linh vật Tiểu Ngộ dẫn đường: giới thiệu mọi thứ trong web, người dùng có thể bấm Bỏ qua bất cứ lúc nào.
  // 2026-11-23: viết lại theo kiểu AIO: mỗi bước 1-2 câu, chỉ đúng vào từng khối của Trang chủ theo thứ tự cuộn xuống
  const phoneW = () => innerWidth < 900;
  const TOUR = [
    { t: "Chào bạn, mình là Tiểu Ngộ!", d: "Mình dẫn bạn đi một vòng Trang chủ trong khoảng 1 phút. Bấm Bắt đầu, hoặc Bỏ qua nếu bạn đã quen rồi.", mood: "cheer" },
    { sel: ".dtop", t: "Điểm danh mỗi ngày", d: "Bấm Điểm danh một lần mỗi ngày là nhận quà ngay. Dãy T2 đến CN cho biết tuần này bạn đã học mấy ngày, bấm vào ngọn lửa để xem chuỗi ngày học.", demo: "streak" },
    { sel: ".ly-today", t: "Hôm nay học gì?", d: "Chọn nhanh một kỹ năng muốn luyện: Gõ câu, Từ vựng, Ngữ pháp, Đọc & dịch, Phát âm hay Video." },
    { sel: ".dplan", t: "Kế hoạch hôm nay", d: "Những việc nên làm hôm nay: ôn từ hay nhầm, bài tiếp theo, thử thách và nhiệm vụ. Làm xong việc nào là được đánh dấu việc đó." },
    { sel: ".hroad", t: "Lộ trình", d: "Mỗi Unit là một chương. Bấm một chương để mở trang Lộ trình đúng chương đó, học từng bài theo thứ tự. Học xong bấm ← là về thẳng Lộ trình. Đủ 80% thì làm Bài kiểm tra lên cấp." },
    { sel: "#home-rank", t: "Xếp hạng tuần", d: "Học để kiếm XP và leo hạng cùng mọi người. Bấm Bạn bè để chỉ so với bạn bè. Bảng chốt vào Chủ nhật." },
    { sel: ".dfeed", t: "Bảng tin", d: "Xem ai vừa học xong và bấm Kết bạn để học cùng nhau." },
    { sel: "#tl .tl-fab", t: "Linh vật trợ lý", d: "Nút linh vật ở góc dưới phải: Báo lỗi, Tin nhắn và Bạn bè, Từ điển nhanh, Nhiệm vụ hằng ngày. Trên máy tính chỉ cần rê chuột vào là hiện." },
    { sel: ".opt-cards", t: "Học thêm", d: "Cuối Trang chủ có Luyện thi (HSK, HSKK, đề thi thử) và kho Thành ngữ, tục ngữ, truyện để học thêm khi rảnh." },
    { get sel() { return phoneW() ? '.tabbar [data-act="full-menu"]' : ".tabbar .sb-menu"; }, get t() { return phoneW() ? "Nút Menu" : "Menu bên trái"; }, get d() { return phoneW() ? "Bấm Menu để mở mọi mục khác: Lộ trình, Luyện kỹ năng, Từ điển, Video, Cửa hàng, Blog, Phòng chơi, Cá nhân và Cài đặt. Tin nhắn và Bạn bè nằm ở nút linh vật góc dưới phải." : "Mọi mục của web ở đây: Lộ trình, các mục Luyện kỹ năng, Từ điển, Video, Cửa hàng, Blog và Phòng chơi. Trong Luyện từ vựng và Luyện ngữ pháp có nút Ôn nhiều Unit để ôn gộp bằng gõ câu hoặc minigame."; } },
    { sel: ".tabbar .sb-user", t: "Cá nhân", d: "Bấm vào tên bạn để mở trang cá nhân, kho đồ, đổi giao diện, bật nhắc học và xem lại hướng dẫn này.", demo: "remind" },
    { t: "Xong rồi, chúc bạn học vui!", d: "Muốn xem lại thì vào Cá nhân, mục Hướng dẫn. Ở đó mình còn làm mẫu từng thao tác cho bạn xem.", mood: "cheer", last: true },
  ];  const tour = { i: 0, steps: [], el: null };
  // Hộp hướng dẫn kiểu "chỉ thẳng vào từng phần": khung sáng quanh phần đang giới thiệu, mũi nhọn chỉ vào, số bước 1/N, nút Tiếp to.
  // Dễ bấm: bấm Tiếp, bấm vào phần đang được chỉ, bấm ra ngoài vùng tối, hoặc phím Enter / mũi tên phải đều sang bước sau.
  let tourLast = 0;
  function tourEnd() { if (tour.el) { tour.el.remove(); tour.el = null; } window.removeEventListener("resize", tourPlace); window.removeEventListener("scroll", tourPlace, true); document.removeEventListener("keydown", tourKey, true); S.ui.tourDone = true; Core.save(); }
  function tourGo(d) {
    const now = Date.now(); if (now - tourLast < 220) return; tourLast = now;   // chặn bấm đúp nhảy 2 bước
    if (d > 0 && tour.i >= tour.steps.length - 1) return tourEnd();
    tour.i = Math.max(0, Math.min(tour.steps.length - 1, tour.i + d)); tourShow();
  }
  function tourKey(e) {
    if (!tour.el) return;
    if (e.key === "Escape") { e.preventDefault(); return tourEnd(); }
    if (e.key === "Enter" || e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); e.stopPropagation(); return tourGo(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); return tourGo(-1); }
  }
  function tourPlace() {
    if (!tour.el) return;
    const s = tour.steps[tour.i], spot = tour.el.querySelector(".tspot"), card = tour.el.querySelector(".tcard"), arr = tour.el.querySelector(".tarr");
    if (!s || !spot || !card) return;
    const target = s.sel && document.querySelector(s.sel), r = target && target.getBoundingClientRect();
    const W = window.innerWidth, H = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, gap = 16;
    if (r && r.width && r.height) {
      const pad = 6;
      const sT = Math.max(-pad, r.top - pad), sB = Math.min(H + pad, r.bottom + pad);   // khung sáng không vượt quá màn hình
      Object.assign(spot.style, { left: r.left - pad + "px", top: sT + "px", width: r.width + pad * 2 + "px", height: Math.max(0, sB - sT) + "px", opacity: 1 }); tour.el.classList.remove("nospot");
      // Ưu tiên đặt dưới, rồi trên, rồi bên phải (thanh bên trái trên máy tính), cuối cùng là giữa màn hình
      let top, left, side;
      if (r.right < W * .3 && r.right + gap + cw < W - 8 && W > 860) { side = "r"; left = r.right + gap; top = r.top + r.height / 2 - ch / 2; }   // thanh bên trái: hộp nằm bên phải
      else if (r.bottom + gap + ch < H - 8) { side = "b"; top = r.bottom + gap; left = r.left + r.width / 2 - cw / 2; }
      else if (r.top - gap - ch > 8) { side = "t"; top = r.top - gap - ch; left = r.left + r.width / 2 - cw / 2; }
      else if (r.right + gap + cw < W - 8) { side = "r"; left = r.right + gap; top = r.top + r.height / 2 - ch / 2; }
      else { side = ""; top = H - ch - 12; left = (W - cw) / 2; }   // khối quá cao: hộp nằm sát đáy, vẫn thấy phần đầu khối đang nói tới
      left = Math.max(12, Math.min(W - cw - 12, left)); top = Math.max(8, Math.min(H - ch - 8, top));
      card.style.top = top + "px"; card.style.left = left + "px"; card.dataset.side = side;
      if (side === "b" || side === "t") arr.style.left = Math.max(18, Math.min(cw - 18, r.left + r.width / 2 - left)) + "px", arr.style.top = "";
      else if (side === "r") arr.style.top = Math.max(18, Math.min(ch - 18, r.top + r.height / 2 - top)) + "px", arr.style.left = "";
    } else {
      Object.assign(spot.style, { left: W / 2 + "px", top: H / 2 + "px", width: "0px", height: "0px", opacity: 0 }); tour.el.classList.add("nospot");
      card.style.top = Math.max(12, (H - ch) / 2) + "px"; card.style.left = Math.max(12, (W - cw) / 2) + "px"; card.dataset.side = "";
    }
  }
  function tourShow() {
    if (!tour.el) return;
    const s = tour.steps[tour.i], last = tour.i === tour.steps.length - 1, n = tour.steps.length;
    const target = s.sel && document.querySelector(s.sel);
    if (target && target.getBoundingClientRect && !target.closest(".tabbar")) {
      const r0 = target.getBoundingClientRect(), H0 = window.innerHeight, hb = (document.querySelector("#app > header.top") || { offsetHeight: 0 }).offsetHeight;
      const y = r0.height > H0 * 0.55 ? r0.top + scrollY - hb - 16 : r0.top + scrollY - (H0 - r0.height) / 2;
      window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
    } else if (target && target.scrollIntoView) target.scrollIntoView({ block: "nearest", behavior: "instant" });
    const mood = s.mood === "cheer" ? "cheer" : "", big = !s.sel;
    const face = (() => { try { return Fx.face(shopState().mascot || "gautruc"); } catch (er) { return ""; } })();
    tour.el.innerHTML = `<div class="tspot"></div><div class="tcard ${big ? "tbig" : ""}" role="dialog" aria-label="Hướng dẫn sử dụng"><i class="tarr"></i>
      <div class="thead"><span class="tnum">${tour.i + 1}/${n}</span><span class="tdots">${tour.steps.map((_, i) => `<i class="${i === tour.i ? "on" : i < tour.i ? "done" : ""}"></i>`).join("")}</span></div>
      <div class="tbody"><div class="tmas mface ${mood} ${big ? "" : "sm"}">${face}</div><div class="tsay"><b>${esc(s.t)}</b><p>${esc(s.d)}</p></div></div>
      <div class="trow"><button type="button" class="tskip" data-t="skip">Bỏ qua</button><span class="tsp"></span>${tour.i > 0 ? `<button type="button" class="tback" data-t="back" aria-label="Quay lại">←</button>` : ""}${s.last ? `<button type="button" class="tgh" data-t="guides">Hướng dẫn thao tác</button>` : ""}${s.demo ? `<button type="button" class="tgh" data-t="demo">Xem mẫu</button>` : ""}<button type="button" class="tnext" data-t="next">${last ? "Xong" : tour.i === 0 ? "Bắt đầu" : "Tiếp"} <span aria-hidden="true">→</span></button></div></div>`;
    tourPlace(); requestAnimationFrame(tourPlace); setTimeout(tourPlace, 120); setTimeout(tourPlace, 400);   // đặt lại khi trang vừa cuộn / vừa vẽ xong
    const nb = tour.el.querySelector(".tnext"); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) {}
  }
  function tourStart(force) {
    if (tour.el && !tour.el.isConnected) tour.el = null;   // khung cũ bị trang vẽ lại xóa mất: cho mở lại
    if (tour.el || (!force && S.ui.tourDone)) return;
    tour.steps = TOUR.filter((s) => { if (!s.sel) return true; const el = document.querySelector(s.sel); return !!el && el.getClientRects().length > 0; });   // điện thoại: các tab nằm trong Menu thì bỏ bước chỉ vào nút bị ẩn
    tour.i = 0;
    tour.el = document.createElement("div"); tour.el.id = "tour";
    tour.el.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-t]");
      if (!b) { if (!e.target.closest(".tcard")) tourGo(1); return; }   // bấm vào vùng tối hoặc phần đang chỉ: sang bước sau
      const a = b.dataset.t;
      if (a === "skip") return tourEnd();
      if (a === "guides") { tourEnd(); meOpen.guide = true; return actions.tab("me"); }
      if (a === "demo") { const d = tour.steps[tour.i].demo; tourEnd(); return Guide.start(d, "demo"); }
      if (a === "back") return tourGo(-1);
      if (a === "next") return tourGo(1);
    });
    document.body.appendChild(tour.el);
    window.addEventListener("resize", tourPlace); window.addEventListener("scroll", tourPlace, true); document.addEventListener("keydown", tourKey, true);
    tourShow();
  }

  // ---------- Trang Chuỗi ngày học: lịch streak, cột mốc, bạn bè ----------
  const sk = { tab: "me", ym: "" };
  const SK_GOALS = [3, 7, 14, 30, 50, 100, 150, 200, 365, 500, 1000];
  const pad2 = (n) => String(n).padStart(2, "0");
  function calHtml(ym) {
    const [Y, M] = ym.split("-").map(Number), nd = new Date(Y, M, 0).getDate(), lead = (new Date(Y, M - 1, 1).getDay() + 6) % 7, today = Core.dayStr();
    const fz = S.ui.fz || {}, cells = Array(lead).fill(null);
    for (let d = 1; d <= nd; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);
    const st = (d) => { if (!d) return ""; const k = `${ym}-${pad2(d)}`; return S.days[k] ? "on" : fz[k] ? "ice" : ""; };
    let rows = "";
    for (let r = 0; r < cells.length; r += 7) {
      rows += `<div class="calrow">${cells.slice(r, r + 7).map((d, i) => {
        const s = st(d), prev = i > 0 ? st(cells[r + i - 1]) : "", next = i < 6 ? st(cells[r + i + 1]) : "";
        const k = d ? `${ym}-${pad2(d)}` : "";
        return `<span class="cal ${s} ${s && prev ? "l" : ""} ${s && next ? "r" : ""} ${k === today ? "now" : ""} ${k > today ? "fut" : ""}">${d ? (s === "ice" ? ic("charm") : d) : ""}</span>`;
      }).join("")}</div>`;
    }
    return `<div class="calhead"><button class="rtool" data-act="sk-m" data-v="-1" aria-label="Tháng trước">${ic("arrow-left")}</button><b>tháng ${M} năm ${Y}</b><button class="rtool" data-act="sk-m" data-v="1" ${ym >= today.slice(0, 7) ? "disabled" : ""} aria-label="Tháng sau">${ic("chevron-right")}</button></div>
      <div class="calwd">${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((x) => `<span>${x}</span>`).join("")}</div>${rows}`;
  }
  const rwText = (rw) => `+${rw.gold} vàng${rw.chest ? ` · ${rw.chest} rương` : ""}${rw.charm ? " · 1 bùa" : ""}`;
  function pledgePanel() {
    const pi = Core.pledgeInfo(), opts = Core.PLEDGES.map((x) => `<button class="pl-opt" data-act="sk-pledge" data-v="${x.d}"><b>${x.d} ngày</b><small>${rwText(x)}</small></button>`).join("");
    let head, body;
    if (pi && !pi.failed) {
      head = `Lời thề: giữ lửa ${pi.d} ngày`; body = `<div class="qbar"><i style="width:${Math.round((pi.done / pi.d) * 100)}%"></i><span>${pi.done} / ${pi.d} ngày</span></div><p class="note">Còn ${pi.left} ngày liên tiếp nữa là nhận <b>${rwText(pi.rw)}</b>. Nếu chuỗi đứt thì lời thề tan.</p><button class="rtool" data-act="sk-pledge-x">Bỏ lời thề này</button>`;
    } else {
      head = pi ? "Lời thề đã tan" : "Lập lời thề giữ lửa"; body = `<p class="note">${pi ? "Chuỗi bị đứt nên lời thề không còn. Lập lời thề mới để thử lại nhé." : "Chọn số ngày bạn hứa giữ lửa liên tiếp. Giữ được thì nhận thưởng, rồi lại lập lời thề tiếp theo."}</p><div class="pl-opts">${opts}</div>`;
    }
    return `<div class="pledge ${pi && pi.failed ? "fail" : ""}"><h3 class="h3">${ic("flag")} ${head}</h3>${body}${S.ui.pledgeDone ? `<small class="note">Đã hoàn thành ${S.ui.pledgeDone} lời thề.</small>` : ""}</div>`;
  }
  function restorePanel(st) {
    if (!st.broken || !st.canRestore) return "";
    const lack = st.cost > Core.coins();
    return `<div class="skrestore">${Scenes.stage("broken", null, "mini")}<div><b>Chuỗi ${st.old} ngày vừa đứt</b><small>Bạn nghỉ ${st.missed} ngày. Phục hồi để thắp lại lửa${st.freezes ? `, bùa giữ lửa sẽ được dùng trước` : ""}.</small></div><button class="primary" data-act="sk-restore" ${lack ? "disabled" : ""}>${st.cost ? `Phục hồi · ${st.cost} vàng` : "Phục hồi miễn phí"}</button></div>${lack ? `<p class="note">Bạn chưa đủ vàng. Chơi thêm vài ải để kiếm vàng rồi quay lại nhé.</p>` : ""}`;
  }
  function viewStreak(tab) {
    if (tab) sk.tab = tab;
    if (!sk.ym) sk.ym = Core.dayStr().slice(0, 7);
    const st = Core.streakInfo(), tabs = `<div class="tabs"><button class="${sk.tab === "me" ? "on" : ""}" data-act="sk-tab" data-v="me">Cá nhân</button><button class="${sk.tab === "fr" ? "on" : ""}" data-act="sk-tab" data-v="fr">Bạn bè</button></div>`;
    let body;
    if (sk.tab === "me") {
      const next = SK_GOALS.find((g) => g > st.streak) || st.streak + 100, left = next - st.streak;
      const goals = `<div class="skpath">${SK_GOALS.map((g, i) => { const done = st.streak >= g, cur = !done && (i === 0 || st.streak >= SK_GOALS[i - 1]), pct = cur ? Math.round(((st.streak - (SK_GOALS[i - 1] || 0)) / (g - (SK_GOALS[i - 1] || 0))) * 100) : 0; return `<div class="skn ${done ? "done" : cur ? "cur" : ""}" ${cur ? `style="--p:${pct}"` : ""}><span class="skn-fl">${done ? ic("flame") : cur ? ic("flame") : ic("lock")}</span><b>${g}</b><small>ngày</small>${cur ? `<em>còn ${g - st.streak}</em>` : ""}</div>`; }).join("")}</div>`;
      body = `<div class="skhero"><div><b class="skn">${st.streak}</b><span class="skl">ngày streak!</span></div>${Scenes.stage(skScene(st), null, "hero")}</div>
        ${restorePanel(st)}${pledgePanel()}
        <div class="scn-gallery"><h3 class="h3">Hoạt cảnh giữ lửa</h3><p class="note">Các hoạt cảnh này tự hiện khi bạn học (xong bài, bùa che chở, đạt mốc...). Ở đây bạn bấm vào từng ô để xem thử.</p><div class="scn-row">${[["first", "Nhóm lửa"], ["up", "Giữ lửa"], ["calm", "Ngủ ngon"], ["risk", "Gió thổi"], ["guard", "Bùa che chở"], ["earn", "Bùa từ trời"], ["milestone", "Cột mốc"], ["broken", "Lửa tắt"], ["restore", "Thắp lại"], ["full", "Đủ bùa"]].map(([k, n]) => `<button class="scn-it" data-act="sk-scene" data-v="${k}">${Scenes.stage(k, null, "mini")}<small>${n}</small></button>`).join("")}</div></div>
        <div class="skmile">${ic("flag")}<span>${st.streak ? `Bạn sẽ đạt cột mốc streak tiếp theo (${next} ngày) sau <b>${left} ngày</b> nữa!` : "Học một bài hôm nay để bắt đầu chuỗi mới."}</span></div>
        <h3 class="h3">Lịch streak</h3><div class="calbox">${calHtml(sk.ym)}</div>
        <p class="note"><span class="legend on"></span> ngày đã học <span class="legend ice"></span> ngày được bùa giữ lửa bảo vệ · bùa còn ${st.freezes}/2</p>
        <h3 class="h3">Đường lửa</h3><p class="note">Mỗi mốc là một chặng bạn đã vượt. Hãy lập lời thề ở trên để mỗi lần đạt mục tiêu là nhận thưởng.</p>${goals}`;
    } else {
      body = `<div id="fr-body"><p class="note">Đang tải…</p></div>`;
    }
    show([["Trang chủ", "home"], ["Chuỗi ngày học"]], `<h2 class="h2">Chuỗi ngày học</h2>${tabs}${body}`);
    if (sk.tab === "fr") loadFriends();
  }
  let frMsg = "";
  // Ảnh đại diện thật (bộ đồ nhân vật trên bảng xếp hạng) cho trang Bạn bè; chưa có thì hiện chữ cái trên nền pastel
  const lookCache = {};
  async function loadLooks(ids) {
    const need = [...new Set(ids.filter((x) => x && !(x in lookCache)))]; if (!need.length || !Cloud.sbc) return;
    need.forEach((x) => { lookCache[x] = null; });
    try { const r = await Cloud.sbc.from("leaderboard").select("user_id,look,mascot").in("user_id", need.slice(0, 200)); (r.data || []).forEach((p) => { lookCache[p.user_id] = (p.look && Avatar.unpack(p.look)) || (p.mascot ? { mascot: p.mascot } : null); }); } catch (e) {}
  }
  const frAvatar = (n, uid) => {
    const look = uid && (uid === Cloud.uid ? Avatar.mine() : lookCache[uid]);
    if (look) { try { return `<span class="fav fav-pic">${Avatar.html(look, n || "?", "")}</span>`; } catch (e) {} }
    const s = String(n || "?").trim(), h = [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    return `<span class="fav" style="--fh:${h}">${esc(s.slice(0, 1).toUpperCase())}</span>`;
  };
  function frHtml(f) {
    const today = Core.dayStr(), me = { nick: Core.nick() || "Bạn", streak: Core.streakInfo().streak, lastDay: S.last, weekXp: Core.weekInfo().xp, me: true };
    const list = [...f.friends, me].sort((a, b) => b.streak - a.streak || b.weekXp - a.weekXp);
    const row = (x) => `<div class="frow ${x.me ? "me" : ""}">${frAvatar(x.nick, x.me ? Cloud.uid : x.id)}<div class="fn"><b ${x.me ? "" : `class="lnk" data-act="pf-open" data-v="${x.id}:${esc(x.nick)}"`}>${esc(x.nick)}${x.me ? " (bạn)" : ""}</b><small>XP tuần này: ${x.weekXp}</small></div><span class="fstreak ${x.lastDay === today ? "on" : ""}">${ic("flame")} ${x.streak}</span>${x.me ? "" : `<button class="rtool" data-act="fr-rm" data-v="${x.rowId}" aria-label="Xóa bạn">${ic("x")}</button>`}</div>`;
    return `${f.incoming.length ? `<h3 class="h3">Lời mời kết bạn</h3>${f.incoming.map((x) => `<div class="frow">${frAvatar(x.nick, x.id)}<div class="fn"><b>${esc(x.nick)}</b><small>muốn kết bạn với bạn</small></div><button class="rtool on" data-act="fr-ok" data-v="${x.rowId}">Chấp nhận</button><button class="rtool" data-act="fr-no" data-v="${x.rowId}">Từ chối</button></div>`).join("")}` : ""}
      <h3 class="h3">Streak bạn bè</h3><div class="frlist">${list.map(row).join("")}</div>
      ${f.friends.length ? `<p class="note">Ngọn lửa cam nghĩa là bạn ấy đã học hôm nay. Nhắn bạn ấy học cùng để giữ chuỗi nhé!</p>` : `<p class="note">Chưa có bạn bè nào. Gửi lời mời bằng biệt danh ở trên, hoặc chia sẻ link web cho bạn.</p>`}
      ${f.outgoing.length ? `<h3 class="h3">Đã gửi lời mời</h3>${f.outgoing.map((x) => `<div class="frow">${frAvatar(x.nick, x.id)}<div class="fn"><b>${esc(x.nick)}</b><small>đang chờ chấp nhận</small></div><button class="rtool" data-act="fr-rm" data-v="${x.rowId}">Hủy</button></div>`).join("")}` : ""}`;
  }
  async function loadFriends() {
    const box = root.querySelector("#fr-body");
    if (!box) return;
    if (!Cloud.configured || !Cloud.user) {
      box.innerHTML = `<div class="panel"><b>Cần đăng nhập</b><p class="note">Đăng nhập và đặt biệt danh để kết bạn, xem streak của nhau và học cùng nhau.</p><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`;
      return;
    }
    box.innerHTML = `${profileCard()}<div class="fradd"><input id="fr-nick" type="text" maxlength="16" placeholder="Biệt danh của bạn bè" autocomplete="off"><button class="primary" data-act="fr-add">${ic("user-round-plus")} Kết bạn</button></div>
      <p class="note" id="fr-msg">${esc(frMsg)}</p><div id="fr-list"><p class="note">Đang tải…</p></div>
      <div class="row" style="justify-content:flex-start"><button data-act="fr-share">${ic("share-2")} Mời bạn bè dùng web</button></div>`;
    frMsg = "";
    try { const f = await Cloud.friends(); await loadLooks([...f.friends, ...f.incoming, ...f.outgoing].map((x) => x.id)); const l = root.querySelector("#fr-list"); if (l) l.innerHTML = frHtml(f); }
    catch (e) { const l = root.querySelector("#fr-list"); if (l) l.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  async function frDo(fn, ok) {
    try { await fn(); frMsg = ok || ""; } catch (e) { frMsg = Cloud.errText(e); }
    if (root.querySelector("#fr-body")) loadFriends();
  }
  // ---------- Cộng đồng: bảng tin, tin nhắn, bạn bè ----------
  const so = { tab: "feed", unread: 0 }, ch = { id: "", nick: "", sig: "", timer: null };
  const ago = (iso) => { const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000); return s < 60 ? "vừa xong" : s < 3600 ? Math.floor(s / 60) + " phút" : s < 86400 ? Math.floor(s / 3600) + " giờ" : Math.floor(s / 86400) + " ngày"; };
  const QUICK = ["Hôm nay mình học xong rồi!", "Ai học cùng mình không?", "Mình vừa qua một bài khó!", "Cố lên, giữ streak nào!"];
  const needLogin = (what) => `<div class="panel"><b>Cần đăng nhập</b><p class="note">Đăng nhập và đặt biệt danh để ${what}.</p><button class="primary" data-act="account">${ic("log-in")} Đăng nhập</button></div>`;
  const signed = () => Cloud.configured && !!Cloud.user;
  async function refreshUnread() {
    if (!signed()) { so.unread = 0; return; }
    try { so.unread = await Cloud.unread(); } catch (e) { return; }
    const sp = document.querySelector('.tabbar [data-v="social"] > span'); if (!sp) return;
    let b = sp.querySelector(".badge");
    if (!so.unread) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("i"); b.className = "badge"; sp.appendChild(b); }
    b.textContent = so.unread > 9 ? "9+" : so.unread;
  }
  setInterval(refreshUnread, 45000); setTimeout(refreshUnread, 4000); Cloud.onChange(() => refreshUnread());
  // Đầu trang cộng đồng (tiêu đề và thanh tab), các màn khác như Phòng chơi dùng lại để không mất thanh này
  // Bảng tin và Phòng chơi là hai mục riêng trên menu; mục Bạn bè chỉ còn hai thẻ Bạn bè và Tin nhắn
  const soCur = () => so.tab === "feed" ? "feed" : so.tab === "rm" ? "room" : "social";
  function socialHead(tab) {
    if (tab) so.tab = tab; curTab = soCur(); nav.track = "";
    if (so.tab === "feed") return `<h2 class="h2">Blog</h2><p class="note">Bài đăng của mọi người đang học trên PandaGo.</p>`;
    if (so.tab === "rm") return "";   // trang Phòng chơi đã có tiêu đề lớn riêng
    return `<h2 class="h2">${so.tab === "msg" ? "Tin nhắn" : "Bạn bè"}</h2>${soTabs()}`;
  }
  function soTabs() {
    return `<div class="tabs"><button class="${so.tab === "fr" ? "on" : ""}" data-act="so-tab" data-v="fr">Bạn bè</button><button class="${so.tab === "msg" ? "on" : ""}" data-act="so-tab" data-v="msg">Tin nhắn${so.unread ? ` (${so.unread})` : ""}</button></div>`;
  }
  function viewSocial(tab) {
    if (tab) so.tab = tab;
    if (so.tab === "rm") return Rooms.viewHome();   // vẽ lại bằng socialHead("rm")
    show([], `${socialHead()}<div id="${so.tab === "fr" ? "fr-body" : "so-body"}"><p class="note">Đang tải…</p></div>`);
    if (so.tab === "fr") return loadFriends();
    if (!signed()) { root.querySelector("#so-body").innerHTML = needLogin(so.tab === "feed" ? "đăng bài và xem bảng tin của mọi người" : "nhắn tin cho bạn bè"); return; }
    if (so.tab === "feed") loadFeed(); else loadThreads();
  }
  const postArt = (p) => p.kind === "ach" ? `<div class="pa tr">${ic("gift")}<b>${esc(p.data.n || "")}</b></div>` : p.kind === "pledge" ? `<div class="pa fl">${ic("flag")}<b>${esc(p.data.n || "")}</b></div>` : p.kind === "seal" ? `<div class="pa tr"><span class="starrow big">${[1, 1, 1, 1, 1].map((o, i) => RateStyles.svg("may", i < (p.data.n || 0))).join("")}</span></div>` : p.kind === "look" ? `<div class="pa lk">${Avatar.fullHtml(Avatar.unpack(p.data.look) || { mascot: "wukong" }, p.nick, "mini")}</div>` : p.kind === "streak" ? `<div class="pa fl">${ic("flame")}<b>${esc(p.data.n || "")}</b></div>` : p.kind === "perfect" ? `<div class="pa tr">${ic("trophy")}</div>` : p.kind === "month" ? `<div class="pa tr">${ic("crown")}</div>` : "";
  const cmOpen = new Set();
  const cmHtml = (p, ok) => {
    const cs = (p.comments || []).map((c) => `<div class="cmt"><b class="lnk" data-act="pf-open" data-v="${c.userId}:${esc(c.nick)}">${esc(c.nick)}</b> <span>${esc(c.body)}</span> <small>${ago(c.at)}</small>${c.mine || p.mine || Cloud.realPerk === "owner" ? `<button class="rtool cdel" data-act="so-cdel" data-v="${c.id}" aria-label="Xóa bình luận">${ic("x")}</button>` : ""}</div>`).join("");
    const open = cmOpen.has(p.id) || (p.comments || []).length > 0;
    if (!open) return "";
    return `<div class="cmts">${cs}${ok === false ? `<p class="note">Bình luận chưa bật. Giáo viên cần chạy tệp supabase-binhluan.sql trên Supabase một lần.</p>` : `<div class="cmform"><input id="cm-${p.id}" class="typein" maxlength="200" placeholder="Viết bình luận…" autocomplete="off" data-cm="${p.id}"><button class="primary" data-act="so-cm" data-v="${p.id}">Gửi</button></div>`}</div>`;
  };
  function feedHtml(list) {
    const compose = `<div class="compose"><div class="cp-in">${frAvatar(Core.nick(), Cloud.uid)}<textarea id="so-text" maxlength="140" rows="2" placeholder="Hôm nay bạn học được gì?"></textarea></div><div class="cp-ft"><div class="qchips">${QUICK.map((q, i) => `<button class="rtool" data-act="so-quick" data-v="${i}">${esc(q)}</button>`).join("")}</div><button class="primary" data-act="so-post">${ic("send")} Đăng</button></div></div><p class="note" id="so-msg">${esc(frMsg)}</p>`;
    frMsg = "";
    if (!list.length) return compose + `<p class="note">Chưa có bài nào. Hãy là người đăng bài đầu tiên nhé.</p>`;
    return compose + `<div class="feedlist">` + list.map((p) => {
      const mine = p.likes.some((l) => l.mine), others = p.likes.filter((l) => !l.mine).map((l) => l.nick);
      const who = p.likes.length ? `<div class="plikes">${esc(mine ? "Bạn" + (others.length ? ` và ${others.length} người khác` : "") : others.length > 1 ? `${others[0]} và ${others.length - 1} người khác` : others[0])} đã thích</div>` : "";
      return `<article class="post${p.kind === "notice" ? " notice" : ""}"><div class="ph">${frAvatar(p.nick, p.userId)}<div><b class="lnk" data-act="pf-open" data-v="${p.userId}:${esc(p.nick)}">${esc(p.nick)}${p.mine ? " (bạn)" : ""}</b>${p.kind === "notice" ? `<em class="bottag">Thông báo</em>` : ""}<small>${ago(p.at)}</small></div>${p.mine || Cloud.realPerk === "owner" ? `<button class="pdel" data-act="so-del" data-v="${p.id}" aria-label="Xóa bài" title="Xóa bài">${ic("trash-2")}</button>` : ""}</div>
        <div class="pb"><p>${esc(p.body)}</p>${postArt(p)}</div>
        <div class="pact"><button class="rtool ${mine ? "on" : ""}" data-act="so-like" data-v="${p.id}:${mine ? 0 : 1}">${ic("heart")} ${p.likes.length || ""}</button><button class="rtool" data-act="so-cm-toggle" data-v="${p.id}">${ic("messages-square")} ${(p.comments || []).length || ""} Bình luận</button>${p.mine ? "" : `<button class="rtool" data-act="chat-open" data-v="${p.userId}:${esc(p.nick)}">${ic("send")} Nhắn tin</button>`}</div>${who}${cmHtml(p, list.cmOk)}</article>`;
    }).join("") + `</div>`;
  }
  async function loadFeed() {
    const box = root.querySelector("#so-body"); if (!box) return;
    try { const list = await Cloud.feed(); await loadLooks(list.map((p) => p.userId)); const b = root.querySelector("#so-body"); if (b && so.tab === "feed") b.innerHTML = feedHtml(list); }
    catch (e) { const b = root.querySelector("#so-body"); if (b) b.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  async function loadThreads() {
    try {
      const ts = await Cloud.threads(); await loadLooks(ts.map((x) => x.id)); const b = root.querySelector("#so-body"); if (!b || so.tab !== "msg") return;
      const newBox = `<div class="fradd"><input id="msg-nick" type="text" maxlength="16" placeholder="Nhắn cho ai? Nhập biệt danh" autocomplete="off"><button class="primary" data-act="msg-new">${ic("send")} Nhắn tin</button></div><p class="note" id="msg-note">${esc(frMsg)}</p>`; frMsg = "";
      b.innerHTML = newBox + (ts.length ? `<div class="frlist">${ts.map((t) => `<button class="frow thread" data-act="chat-open" data-v="${t.id}:${esc(t.nick)}">${frAvatar(t.nick, t.id)}<div class="fn"><b>${esc(t.nick)}</b><small>${t.last ? esc(t.last.kind === "gift" ? "Quà tặng" : t.last.kind === "nudge" ? "Lời nhắc học" : t.last.body).slice(0, 50) + " · " + ago(t.last.created_at) : "Chưa có tin nhắn. Nhắn tin chào bạn ấy nhé."}</small></div>${t.unread ? `<i class="badge on">${t.unread}</i>` : ""}</button>`).join("")}</div>` : `<p class="note">Bạn chưa có bạn bè nào. Nhập biệt danh ở trên để gửi lời mời kết bạn. Khi bạn ấy chấp nhận là hai bạn nhắn tin được ngay.</p>`);
      so.unread = ts.reduce((a, t) => a + t.unread, 0);
    } catch (e) { const b = root.querySelector("#so-body"); if (b) b.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  async function soDo(fn, ok) { try { await fn(); frMsg = ok || ""; } catch (e) { frMsg = Cloud.errText(e); } if (so.tab === "feed" && root.querySelector("#so-body")) loadFeed(); }
  // ---- Trò chuyện ----
  const chatMsg = (m) => {
    if (m.kind === "nudge") return `<div class="cm sys">${ic("flame")} ${m.mine ? "Bạn đã nhắc bạn ấy học bài" : "Bạn ấy nhắc bạn học bài hôm nay"}</div>`;
    if (m.kind === "invite") { let o = {}; try { o = JSON.parse(m.body); } catch (e) {} return `<div class="cm gift ${m.mine ? "me" : ""}">${ic("users-round")}<div><b>${m.mine ? "Bạn đã mời vào phòng chơi" : esc(ch.nick) + " mời bạn vào phòng chơi"}</b><small>Mã phòng: ${esc(o.id || "?")}</small>${m.mine ? "" : `<button class="primary" data-act="rm-join-id" data-v="${esc(o.id || "")}:${esc(o.pass || "")}">Vào phòng</button>`}</div></div>`; }
    if (m.kind === "gift") return `<div class="cm gift ${m.mine ? "me" : ""}">${ic("gift")}<div><b>${m.mine ? "Bạn đã tặng một món quà" : esc(ch.nick) + " tặng bạn một món quà"}</b><small>Siêu XP x2 trong 15 phút</small>${m.mine ? "" : m.claimed ? `<small>Đã nhận</small>` : `<button class="primary" data-act="chat-claim" data-v="${m.id}">Nhận quà</button>`}</div></div>`;
    return `<div class="cm ${m.mine ? "me" : ""}"><span>${esc(m.body)}</span><small>${ago(m.at)}</small></div>`;
  };
  async function chatLoad(first) {
    const box = root.querySelector("#chat-msgs"); if (!box) return;
    try {
      const ms = await Cloud.chat(ch.id), sig = ms.length + ":" + (ms.length ? ms[ms.length - 1].id : 0) + ":" + ms.filter((x) => x.claimed).length;
      if (first || sig !== ch.sig) {
        ch.sig = sig; box.innerHTML = ms.length ? ms.map(chatMsg).join("") : `<p class="note">Hãy gửi lời chào đầu tiên.</p>`; box.scrollTop = box.scrollHeight;
        if (ms.some((m) => !m.mine)) { await Cloud.markRead(ch.id); refreshUnread(); }
      }
    } catch (e) { box.innerHTML = `<p class="note">${esc(Cloud.errText(e))}</p>`; }
  }
  function viewChat(id, nick) {
    Object.assign(ch, { id, nick, sig: "" });
    curTab = "social";
    show([["Trang chủ", "home"], ["Tin nhắn", "so-msg"], [nick]], `<div class="chat"><div id="chat-msgs" class="chatmsgs"><p class="note">Đang tải…</p></div>
      <div class="chatbar"><input id="chat-in" type="text" maxlength="500" placeholder="Nhắn tin cho ${esc(nick)}" autocomplete="off"><button class="primary" data-act="chat-send">Gửi</button></div>
      <div class="row" style="justify-content:flex-start"><button data-act="chat-nudge">${ic("flame")} Nhắc học</button><button data-act="chat-gift">${ic("gift")} Tặng quà</button></div><p class="note" id="chat-note"></p></div>`);
    chatLoad(true);
    clearInterval(ch.timer); ch.timer = setInterval(() => chatLoad(false), 5000);
    root._cleanup = () => { clearInterval(ch.timer); ch.timer = null; };
  }
  async function chatSend(body, kind) {
    const note = root.querySelector("#chat-note");
    try { await Cloud.send(ch.id, body, kind); if (note) note.textContent = ""; await chatLoad(true); }
    catch (e) { if (note) note.textContent = Cloud.errText(e); }
  }
  // Chia sẻ lên bảng tin từ màn chúc mừng
  async function shareOut(kind, body, data) { try { await Cloud.post(kind, body, data); return true; } catch (e) { return false; } }
  // ---------- Cửa hàng vàng ----------
  // Vàng kiếm khi học xong bài (4 đến 12), điểm danh ngày mới (+5), rương nhiệm vụ ngày (12, 18, 30), nhiệm vụ tuần (60, 80),
  // nhiệm vụ tháng (+100) và thành tựu. Giá: vật phẩm 50 đến 150, quả 90 đến 150, khung cảnh 150 đến 250, giao diện 350 đến 400, đồ hiếm đến 500.
  const shopState = () => (S.ui.shop = Object.assign({ own: {}, blade: "thep", btn: "mac-dinh", card: "mac-dinh", gbg: "khong", monsters: "tay", hammer: "wood", mascot: "gautruc", fruit: "mix", scene: "may", hscene: "auto", unit: "den", rate: "may", back: "mac-dinh", rain: "mac-dinh", seal: "mac-dinh", pcover: "auto", sound: "classic", fx: "spark", ...Avatar.DEF, emoWin: "cheer", emoLose: "bad", actWin: "chao", actLose: "cui" }, S.ui.shop || {}));
  const SHOP_TABS = [["item", "Vật phẩm"], ["game", "Trò chơi"], ["look", "Giao diện"], ["char", "Linh vật"], ["fash", "Thời trang"], ["ach", "Thành tựu"]];
  const shopUi = { tab: "item", sec: {} };
  const SCENE_BG = { may: "linear-gradient(#bcd9f2, #f4f9ff)", dao: "linear-gradient(#ffc0d4, #fff0f5)", truc: "linear-gradient(#a8d8a8, #f0fff0)", thuy: "linear-gradient(#78b8e8, #d8f0fc)", dem: "linear-gradient(#1c2352, #5560a8)", thien: "linear-gradient(#ffe8a0, #fffdf0)", bien: "linear-gradient(#4aaad8, #d4eefa)", tuyet: "linear-gradient(#bcd4ec, #fafdff)", lua: "linear-gradient(#3a1410, #ff8a3c)", samac: "linear-gradient(#f5be64, #fff0c8)", thu: "linear-gradient(#f0aa5a, #fff0d2)", cuc: "linear-gradient(#05141e, #2a9a8a)", sao: "linear-gradient(#0a0e28, #3a4f9a)", hoi: "linear-gradient(#28083c, #c0304a)" };
  Object.assign(SCENE_BG, window.SHOPX_SCENE_BG || {});
  const mkSet = (tab, sec, kind, arr) => arr.map(([skin, name, desc, price]) => ({ id: `${kind}-${skin}`, tab, sec, kind, skin, name, desc, price, vip: typeof Avatar !== "undefined" && Avatar.isVipItem(kind, skin), vt: typeof Avatar !== "undefined" ? Avatar.vipTier(kind, skin) : 0 }));
  const SHOP = [
    { id: "chest", tab: "item", sec: "Vật phẩm (mua xong cất vào Kho đồ, dùng khi bạn muốn)", name: "Rương bí ẩn", desc: "Mở ra phần thưởng ngẫu nhiên: XP, vàng, thẻ Siêu XP, bùa giữ lửa hoặc một món đồ trang trí.", price: 50, art: "gift", repeat: true },
    { id: "boost", tab: "item", sec: "Vật phẩm (mua xong cất vào Kho đồ, dùng khi bạn muốn)", name: "Thẻ Siêu XP x2 · 30 phút", desc: "Dùng thẻ thì mọi điểm XP kiếm được trong 30 phút sẽ nhân đôi.", price: 90, art: "zap", repeat: true },
    { id: "gold30", tab: "item", sec: "Vật phẩm (mua xong cất vào Kho đồ, dùng khi bạn muốn)", name: "Thẻ Vàng x2 · 30 phút", desc: "Dùng thẻ thì vàng nhận khi học xong bài trong 30 phút sẽ nhân đôi.", price: 100, art: "coins", repeat: true },
    { id: "freeze", tab: "item", sec: "Vật phẩm (mua xong cất vào Kho đồ, dùng khi bạn muốn)", name: "Bùa giữ lửa", desc: "Lá bùa che chở ngọn lửa học khi bạn lỡ nghỉ một ngày. Giữ tối đa 2 bùa.", price: 150, art: "charm", repeat: true, block: () => (S.freezes || 0) >= 2 && "Đã đủ 2 bùa" },
    ...Object.entries(FRUITS).filter(([, f]) => f.price > 0).map(([k, f]) => ({ id: "fruit-" + k, tab: "game", sec: "Quả cho Chém Hoa Quả (đào, cam, táo, chuối có sẵn)", kind: "fruit", skin: k, name: f.name, desc: "Thêm " + f.name.toLowerCase() + " vào các vòng chém. Chọn trộn tất cả hoặc chỉ một loại.", price: f.price })),
    ...mkSet("game", "Vết chém (Chém Hoa Quả)", "blade", [["thep", "Lưỡi thép", "Vệt trắng xanh sắc bén, có sẵn.", 0], ["lua", "Lưỡi lửa", "Vệt lửa cam đỏ bắn tia lửa.", 150], ["bang", "Lưỡi băng", "Vệt băng xanh lấp lánh, tiếng chém như thủy tinh.", 150], ["set", "Tia sét", "Vệt sét vàng giật gân, tiếng điện xẹt.", 200], ["cau", "Cầu vồng", "Vệt bảy sắc đổi màu liên tục.", 220], ["vang", "Vệt vàng", "Vệt vàng kim rắc đốm sáng, tiếng chuông ngân.", 250]]),
    ...mkSet("game", "Khung cảnh sau trò chơi", "scene", [["may", "Mây lành", "Mây trôi nhẹ, có sẵn.", 0], ["dao", "Vườn đào tiên", "Cánh hoa đào rơi.", 150], ["truc", "Rừng trúc", "Thân trúc và lá rơi.", 150], ["thuy", "Hang thác nước", "Bọt nước nổi lên từ thác.", 200], ["dem", "Đêm trăng", "Trăng sáng và sao nhấp nháy.", 200], ["thien", "Thiên cung", "Mây vàng nơi cung trời.", 250], ["bien", "Biển xanh", "Sóng lượn nhẹ trên nền biển.", 150], ["tuyet", "Tuyết rơi", "Bông tuyết rơi trên nền xanh băng.", 150], ["lua", "Núi lửa", "Tàn lửa bay lên từ chân núi.", 180], ["samac", "Lưu Sa Hà", "Cát vàng bay ngang qua.", 150], ["thu", "Lá thu", "Lá vàng lá đỏ rơi.", 150], ["cuc", "Cực quang", "Dải sáng xanh lục chuyển động, sao lấp lánh.", 220], ["sao", "Mưa sao băng", "Sao băng vụt qua bầu trời đêm.", 220], ["hoi", "Đêm hội đèn lồng", "Đèn lồng đỏ bay lên.", 200]]),
    ...mkSet("game", "Mặt lưng quân bài (Lật Bài)", "back", [["mac-dinh", "Dấu hỏi", "Mặt lưng mặc định.", 0], ["sen", "Hoa sen", "Chữ 莲 trên nền hồng tím.", 150], ["phuc", "Chữ Phúc", "Chữ 福 nền đỏ may mắn.", 150], ["rong", "Rồng xanh", "Chữ 龙 nền xanh ngọc.", 200], ["tuyet", "Bông tuyết", "Chữ 雪 nền xanh băng.", 150], ["dao", "Hoa đào", "Chữ 樱 nền hồng.", 150], ["sao", "Đêm sao", "Chữ 星 nền xanh đêm.", 180], ["lua", "Ngọn lửa", "Chữ 火 nền cam đỏ.", 180], ["bien", "Biển xanh", "Chữ 海 nền xanh ngọc.", 150], ["mac", "Thủy mặc", "Chữ 墨 nền xám mực.", 150]]),
    ...mkSet("game", "Tốc Ấn", "seal", [["mac-dinh", "Ấn son", "Con dấu đỏ mặc định.", 0], ["vang", "Ấn vàng", "Con dấu vàng ròng.", 150], ["ngoc", "Ấn ngọc", "Con dấu ngọc bích xanh.", 150], ["may", "Ấn mây", "Con dấu xanh tròn như Mây bay.", 120], ["lua", "Ấn lửa", "Con dấu rực lửa.", 150], ["bang", "Ấn băng", "Con dấu băng lạnh.", 120], ["tim", "Ấn rồng", "Con dấu tím chữ Long.", 200], ["den", "Ấn thần", "Con dấu đen viền vàng.", 250]]),
      ...mkSet("game", "Kiểu mưa (Mưa Chữ)", "rain", [["mac-dinh", "Thẻ chữ", "Mặc định.", 0], ["la", "Mưa lá", "Chữ rơi trên chiếc lá.", 120], ["hoa", "Mưa hoa", "Chữ rơi trên cánh hoa.", 150], ["sao", "Mưa sao", "Chữ phát sáng như sao băng.", 150], ["tuyet", "Bông tuyết", "Chữ rơi trong bông tuyết tròn.", 120], ["lua", "Giọt lửa", "Chữ rơi trong giọt lửa.", 150], ["bong", "Bong bóng", "Chữ trong bong bóng trong suốt.", 120], ["den", "Đèn lồng", "Chữ rơi trong đèn lồng đỏ.", 150]]),
    ...mkSet("game", "Kiểu nút bấm (các trò trắc nghiệm)", "btn", [["mac-dinh", "Mặc định", "Nút bo tròn đơn giản.", 0], ["go", "Gỗ", "Tấm gỗ có vân, nổi khối.", 120], ["truc", "Thẻ tre", "Thẻ tre cổ có mấu hai bên.", 120], ["keo", "Kẹo ngọt", "Nút kẹo hồng nhấn xuống như bấm thật.", 150], ["ngoc", "Ngọc bích", "Viên ngọc xanh bóng loáng.", 180], ["neon", "Neon", "Viền sáng xanh trên nền tối.", 200], ["vang", "Vàng ròng", "Tấm vàng ánh kim.", 250], ["bang", "Băng giá", "Nút băng bóng, viền xanh nhạt.", 150], ["lua", "Lửa", "Nút cam đỏ rực.", 180], ["dao", "Hoa đào", "Nút hồng bo tròn.", 150], ["dem", "Đêm sao", "Nút xanh đêm viền sáng.", 180]]),
    ...mkSet("game", "Khung câu hỏi", "card", [["mac-dinh", "Mặc định", "Khung phẳng.", 0], ["giay", "Giấy cuộn", "Cuộn giấy cổ hai đầu.", 120], ["go", "Bảng gỗ", "Bảng gỗ viền nâu.", 150], ["lua", "Lụa đỏ", "Lụa đỏ viền vàng.", 180], ["ngoc", "Ngọc bích", "Khung ngọc xanh bóng.", 180], ["bang", "Băng giá", "Khung băng trong, viền sáng.", 150], ["dem", "Đêm sao", "Khung xanh đêm viền vàng.", 180], ["dao", "Hoa đào", "Khung hồng cánh hoa.", 150]]),
    ...mkSet("game", "Hình nền trò chơi", "gbg", [["khong", "Không dùng", "Chỉ có khung cảnh động.", 0], ["tay-du", "Núi mây", "Núi và mặt trời đỏ.", 0], ["sakura", "Hoa anh đào", "Cánh hoa hồng bay.", 100], ["bien", "Biển xanh", "Sóng và chân trời.", 100], ["rung", "Rừng xanh", "Rừng sâu mát mắt.", 100], ["hoang-hon", "Hoàng hôn", "Trời chiều rực rỡ.", 120], ["dem-sao", "Đêm sao", "Bầu trời đầy sao.", 120], ["thuy-mac", "Thủy mặc", "Núi mực nho nhã.", 120], ["tuyet-son", "Núi Tuyết", "Đỉnh núi phủ tuyết.", 150], ["thien-cung", "Thiên Cung", "Mây trời và cung vàng.", 150], ["hoa-diem", "Núi lửa", "Núi lửa đỏ rực.", 180]]),
    ...mkSet("game", "Bộ yêu quái (Đập, Đấu, Đua Mây, Boss, Vượt ải)", "monsters", [["tay", "Yêu quái nhỏ", "Bốn yêu quái nhỏ đủ màu, có sẵn.", 0], ["bang", "Yêu quái băng", "Đội quân yêu quái xanh băng giá.", 180], ["hoa", "Yêu quái lửa", "Đội quân yêu quái đỏ rực.", 220], ["dem", "Yêu quái bóng đêm", "Đội quân yêu quái tím đen bí ẩn.", 220]]),
    ...mkSet("game", "Búa Đập Yêu Quái", "hammer", [["wood", "Búa gỗ", "Cây búa mặc định.", 0], ["jade", "Búa Ngọc", "Đầu búa bằng ngọc xanh.", 200], ["ice", "Búa Băng", "Đầu búa băng giá.", 250], ["fire", "Búa Lửa", "Đầu búa đỏ rực.", 300], ["gold", "Gậy vàng", "Búa vàng đỏ rực.", 500]]),
    ...mkSet("look", "Ký hiệu đánh giá (thay cho sao ở mỗi bài)", "rate", RateStyles.LIST),
    ...mkSet("look", "Cảnh nền động ở trang đầu (tab Trang chủ)", "hscene", [["auto", "Tây Thiên theo giờ", "Cảnh mặc định: bình minh, ban ngày, hoàng hôn và ban đêm đổi theo giờ trên máy.", 0], ["hoaqua", "Núi hoa đào", "Núi xanh tươi, cánh hoa đào bay trong gió.", 150], ["thiencung", "Thiên Cung", "Mây vàng, ánh hào quang và đèn trời bay lên.", 250], ["hoadiem", "Ngọn lửa Hỏa Diệm", "Núi đỏ rực, tàn lửa bốc lên giữa trời.", 250], ["tuyetson", "Tuyết Sơn", "Đỉnh núi phủ tuyết, bông tuyết rơi nhẹ.", 200], ["samac", "Lưu Sa Hà", "Đồi cát vàng, cát bay theo gió.", 200], ["dem", "Đêm trăng", "Trăng sáng, sao nhấp nháy và đom đóm bay.", 150], ["anhdao", "Hoa anh đào", "Núi hồng phấn, cánh hoa anh đào rơi liên tục.", 200], ["saobang", "Đêm sao băng", "Bầu trời đầy sao, thỉnh thoảng có sao băng vụt qua.", 220], ["muadem", "Đêm mưa", "Mưa rơi trên núi đêm, thỉnh thoảng có chớp sáng.", 220], ["muathu", "Lá thu vàng", "Núi nhuộm sắc thu, lá vàng lá đỏ rơi.", 180], ["dahoi", "Đêm hội đèn lồng", "Đèn trời bay lên, pháo hoa nở trên núi.", 280], ["cucquang", "Cực quang Bắc Cực", "Đêm sao với dải cực quang xanh lục lượn sóng.", 250]]),
    ...mkSet("look", "Nền trang cá nhân", "pcover", [["auto", "Màu theo tên", "Dải màu tự chọn theo biệt danh.", 0], ["hoa-dao", "Hoa đào", "Cánh đào hồng rơi trên nền kem.", 90], ["truc-xanh", "Trúc xanh", "Thân trúc và đốt trúc xanh mát.", 90], ["song-nuoc", "Sóng nước", "Những làn sóng xanh dịu.", 110], ["tuyet-trang", "Tuyết trắng", "Bông tuyết rơi trên nền xanh băng.", 120], ["may-vang", "Mây vàng", "Đám mây vàng óng.", 130], ["den-long", "Đèn lồng đỏ", "Đèn lồng đỏ treo khắp nền.", 130], ["dem-sao", "Đêm sao", "Bầu trời đêm tím với sao vàng.", 150], ["cau-vong", "Cầu vồng", "Dải cầu vồng và nền phấn nhẹ.", 160], ["cung-dinh", "Cung điện chữ Phúc", "Dải đỏ vàng, chữ 福 chìm trên nền kem.", 170], ["ngan-ha", "Ngân hà tím", "Dải ngân hà tím hồng đầy sao.", 200]]),     ...mkSet("look", "Kiểu trang Unit (đèn lồng và các mẫu khác)", "unit", UnitStyles.LIST),
    ...mkSet("look", "Giao diện mới", "skin", [["thuy-mac", "Thủy mặc", "Màu mực nho nhã.", 0], ["tra-xanh", "Trà xanh", "Xanh trà dịu mắt.", 0], ["hoa-diem", "Núi lửa", "Đỏ lửa, bo góc tròn, nền núi lửa có tàn lửa bay.", 350], ["tuyet-son", "Núi Tuyết", "Xanh băng, nền núi tuyết, tuyết rơi nhẹ.", 350], ["thien-cung", "Thiên Cung", "Xanh lam, vàng kim, nền mây trời, ánh sáng bay lên.", 400], ["tuyet-roi", "Tuyết rơi", "Xanh băng, nền rừng thông phủ tuyết, bông tuyết rơi liên tục.", 300], ["sao-bang", "Mưa sao băng", "Nền đêm đầy sao, sao băng vụt qua bầu trời.", 350], ["cuc-quang", "Cực quang", "Nền đêm Bắc Cực, dải cực quang xanh lục lung linh.", 400], ["mua-thu", "Mùa thu", "Cam vàng ấm áp, nền đồi thu, lá rơi nhẹ.", 250], ["sa-mac", "Lưu Sa Hà", "Màu cát vàng, nền đồi cát, cát bay theo gió.", 250], ["mua-dem", "Đêm mưa", "Xám xanh dịu, nền núi đêm, mưa rơi liên tục.", 300], ["da-hoi", "Đêm hội đèn lồng", "Tím sẫm, đỏ vàng, nền đèn lồng treo, đèn trời bay lên.", 350]]),
    ...(typeof window.SHOPX_MASCOT === "function" ? window.SHOPX_MASCOT(mkSet) : []),   // mười hai con giáp và các linh vật khác (js/shopx3.js)
    ...mkSet("char", "Nhân vật nam", "mascot", [["vosi", "Võ sĩ", "Tóc nhọn nâu, băng trán trắng.", 220], ["hiepkhach", "Hiệp khách", "Tóc đen búi đuôi, khăn đỏ.", 240], ["bacdau", "Tóc bạc", "Chàng trai tóc bạc phong trần.", 240], ["hoangtu", "Hoàng tử", "Tóc vàng, vương miện nhỏ.", 300]]),
    ...mkSet("char", "Nhân vật nữ", "mascot", [["congchua", "Công chúa", "Tóc vàng dài, vương miện nhỏ.", 300], ["nuhiep", "Nữ hiệp", "Đuôi ngựa cao, dải lụa đỏ.", 240], ["bobnau", "Tóc nâu ngắn", "Cô gái tóc bob, cài nơ hồng.", 220], ["tocxanh", "Tóc xanh dài", "Mái tóc xanh ngọc, nơ vàng.", 260]]),
    ...mkSet("char", "Gói âm thanh", "sound", [["classic", "Cổ điển", "Chuông đơn giản, có sẵn.", 0], ["chuong", "Chuông ngọc", "Tiếng chuông ngân dài.", 180], ["trong", "Trống chiến", "Tiếng trống thình thịch.", 220], ["8bit", "Trò chơi cổ", "Âm thanh điện tử 8-bit.", 220]]),
    ...mkSet("char", "Gói hiệu ứng khi trả lời đúng", "fx", [["spark", "Lấp lánh", "Có sẵn.", 0], ["canh", "Cánh hoa", "Cánh hoa hồng tung bay.", 200], ["phao", "Pháo giấy", "Pháo giấy nhiều màu.", 250], ["vang", "Vàng rơi", "Đồng vàng bắn tung tóe.", 300]]),
    ...mkSet("fash", "Mũ và phụ kiện đầu", "hat", Avatar.items("hat")),
    ...mkSet("fash", "Kính và mặt nạ", "glass", Avatar.items("glass")),
    ...Avatar.secs("robe").flatMap((sc) => mkSet("fash", "Trang phục: " + sc, "robe", Avatar.items("robe", sc))),
    ...mkSet("fash", "Cánh", "wing", Avatar.items("wing")),
    ...mkSet("fash", "Thú cưng đi theo", "pet", Avatar.items("pet")),
    ...mkSet("fash", "Vật cầm tay", "hand", Avatar.items("hand")),
    ...mkSet("fash", "Bóng bay", "balloon", Avatar.items("balloon")),
    ...mkSet("fash", "Hiệu ứng quanh người", "aura", Avatar.items("aura")),
    ...mkSet("fash", "Nền ảnh đại diện", "pbg", Avatar.items("pbg")),
    ...mkSet("fash", "Bảng tên (trang cá nhân)", "plate", Avatar.items("plate")),
    ...mkSet("fash", "Huy hiệu hạng (trang cá nhân)", "badge", Avatar.items("badge")),
    ...mkSet("fash", "Lời chào (trang cá nhân)", "intro", Avatar.items("intro")),
    ...mkSet("fash", "Đạo cụ trang trí nền", "prop", Avatar.items("prop")),
    ...mkSet("fash", "Cờ hiệu (trang cá nhân)", "flag", Avatar.items("flag")),
    ...mkSet("fash", "Khung ảnh đại diện", "frame", Avatar.items("frame")),
    ...(typeof window.SHOPX === "function" ? window.SHOPX(mkSet) : []),   // đồ mới ở js/shopx.js
  ];
  if (typeof window.SHOPX_PRICE === "function") window.SHOPX_PRICE(SHOP);   // chia đều 5 bậc độ hiếm cho từng loại (js/shopx4.js)
  window.__SHOP = SHOP;
  const STATE_KEY = { rate: "rate", unit: "unit", blade: "blade", btn: "btn", card: "card", gbg: "gbg", monsters: "monsters", fruit: "fruit", scene: "scene", hscene: "hscene", back: "back", rain: "rain", pcover: "pcover", seal: "seal", hammer: "hammer", mascot: "mascot", sound: "sound", fx: "fx", hat: "hat", glass: "glass", robe: "robe", pbg: "pbg", frame: "frame", wing: "wing", pet: "pet", hand: "hand", balloon: "balloon", aura: "aura", plate: "plate", flag: "flag", prop: "prop", intro: "intro", badge: "badge" };
  // Đồ độc quyền mở theo bậc gói; đồ còn lại vẫn phải mua bằng vàng (gói không tặng sẵn), nên vàng vẫn có giá trị với mọi người
  const owned = (it) => Cloud.perk === "owner" || (it.vip ? (Cloud.tier || 0) >= (it.vt || 1) : it.price === 0 || !!shopState().own[it.id]);
  const equipped = (it) => it.kind === "skin" ? Skins.id() === it.skin : it.kind === "fruit" ? shopState().fruit === it.skin : it.kind && shopState()[STATE_KEY[it.kind]] === it.skin;
  // Giao diện chưa mua: áp thử 15 giây (có nút Mua và Quay lại) thay vì đẩy sang cửa hàng ngay
  let tryBar = null, tryTimer = 0;
  let tryUse = null;
  function endTry(act) {
    clearInterval(tryTimer); if (tryBar) { tryBar.remove(); tryBar = null; }
    const use = tryUse; tryUse = null; Skins.endPreview();
    if (act === "buy") { shopUi.tab = "look"; shopUi.sec.look = "Giao diện mới"; actions.tab("shop"); }
    else if (act === "use" && use) use();
    else if (root.querySelector(".invtabs")) viewInv();
    else if (curTab === "me" && root.querySelector(".pfme")) viewMe();
  }
  // Xem thử tạm 15 giây (giao diện hoặc hình nền), không lưu; có nút Dùng luôn hoặc Mua
  function tryTemp(label, apply, locked, price, use) {
    endTry(false); apply(); tryUse = use;
    let left = 15; tryBar = document.createElement("div"); tryBar.className = "tryskin";
    tryBar.innerHTML = `<span>Đang xem thử <b>${esc(label)}</b> · còn <b id="ts-left">${left}</b> giây</span><div class="row">${locked ? `<button class="primary" data-ts="buy">${ic("coins")} Mua ${price}</button>` : `<button class="primary" data-ts="use">${ic("check")} Dùng luôn</button>`}<button data-ts="end">Quay lại</button></div>`;
    tryBar.addEventListener("click", (e) => { const b = e.target.closest("[data-ts]"); if (b) endTry(b.dataset.ts === "end" ? false : b.dataset.ts); });
    document.body.appendChild(tryBar);
    tryTimer = setInterval(() => { left--; const el = document.getElementById("ts-left"); if (el) el.textContent = left; if (left <= 0) endTry(false); }, 1000);
  }
  function trySkin(id) { const it = SHOP.find((x) => x.kind === "skin" && x.skin === id); tryTemp(Skins.SKINS[id].name, () => Skins.preview(id, Skins.SKINS[id].hero), skinLocked(id), it ? it.price : "", () => invEquip("skin:" + id)); }
  function tryArt(id) { tryTemp(Skins.ARTS[id] ? Skins.ARTS[id].name : "hình nền", () => Skins.preview(null, null, id), false, "", () => invEquip("art:" + id)); } function skinLocked(id) { const it = SHOP.find((x) => x.kind === "skin" && x.skin === id); return !!it && !owned(it); }
  const useSkin = (id) => { const h = Skins.SKINS[id].hero, sc = h && h !== "auto" ? SHOP.find((x) => x.kind === "hscene" && x.skin === h) : null; Skins.setSkin(id, h === "auto" || (sc && owned(sc)) ? h : null); };
  // Giao diện (màu + nền + hiệu ứng) và cảnh trang đầu ăn khớp nhau: mua lẻ, mua combo, hoặc mua nốt món còn lại với giá ưu đãi
  const partnerOf = (it) => {
    if (it.kind === "skin") { const h = Skins.SKINS[it.skin].hero; return h && h !== "auto" ? SHOP.find((x) => x.kind === "hscene" && x.skin === h) || null : null; }
    if (it.kind === "hscene") return SHOP.find((x) => x.kind === "skin" && x.price > 0 && Skins.SKINS[x.skin].hero === it.skin) || null;
    return null;
  };
  const r10 = (n) => Math.round(n / 10) * 10;
  const cost = (it) => { const pt = partnerOf(it); return pt && pt.price > 0 && it.price > 0 && owned(pt) ? r10(it.price * 0.8) : it.price; };
  const comboCost = (it, pt) => r10((it.price + pt.price) * 0.8);
  const FASH = ["hat", "glass", "robe", "pbg", "frame", "wing", "pet", "hand", "balloon", "aura", "plate", "flag", "prop", "intro", "badge"], FULLK = ["robe", "wing", "pet", "hand", "balloon", "aura", "prop"];
  const shopArt = (it) => {
    if (it.kind === "hammer") return `<div class="sart">${window.HammerSkin(it.skin)}</div>`;
    if (it.kind === "intro") return `<div class="sart ic ${it.skin === "khong" ? "none" : ""}">${ic(it.skin === "khong" ? "x" : "messages-square")}</div>`;
    if (it.kind === "badge") return `<div class="sart ic ${it.skin === "khong" ? "none" : ""}">${Avatar.badgeSvg({ badge: it.skin }) || ic("x")}</div>`;
    if (it.kind === "plate") return `<div class="sart av">${Avatar.plateHtml({ plate: it.skin }, Core.nick() || "Bạn")}</div>`;
    if (it.kind === "flag") return `<div class="sart ic ${it.skin === "khong" ? "none" : ""}">${Avatar.flagSvg({ flag: it.skin }) || ic("x")}</div>`;
    if (FULLK.includes(it.kind)) return `<div class="sart av">${Avatar.fullHtml({ ...Avatar.mine(), [it.kind]: it.skin }, Core.nick() || "Bạn", "mini")}</div>`;
    if (FASH.includes(it.kind)) return `<div class="sart av">${Avatar.html({ ...Avatar.mine(), [it.kind]: it.skin }, Core.nick() || "Bạn", "sm")}</div>`;
    if (it.kind === "mascot") return `<div class="sart">${Fx.face(it.skin).replace("<svg ", `<svg class="sface" `)}</div>`;
    if (it.kind === "fruit") return `<div class="sart">${FRUITS[it.skin].svg}</div>`;
    if (it.kind === "monsters") { const c = { tay: ["#c8553d", "#3f8f7b"], bang: ["#6aa9d8", "#7fcfd8"], hoa: ["#e8602c", "#c8381a"], dem: ["#5a4a7a", "#334466"] }[it.skin] || (Art.COL[it.skin] || Art.COL.tay).slice(0, 2); return `<div class="sart mons"><span class="amon sm" style="color:${c[0]}">${Art.monSvg(0)}</span><span class="amon sm" style="color:${c[1]}">${Art.monSvg(1)}</span></div>`; }
    if (it.kind === "blade") { const C = { thep: ["#8fd3ff", "#fff"], lua: ["#ff5a00", "#fff1a8"], bang: ["#5cc4ff", "#fff"], set: ["#ffe94a", "#fff"], cau: ["#ff4d6d", "#4dd2ff"], vang: ["#f2b134", "#fffbe0"] }[it.skin] || (() => { const bl = Fx.BLADES[it.skin] || Fx.BLADES.thep; return [bl.glow, (bl.c && bl.c[2]) || "#fff"]; })(); return `<div class="sart"><svg viewBox="0 0 64 40" class="bladeprev"><defs><linearGradient id="bg-${it.skin}"><stop offset="0" stop-color="${C[0]}" stop-opacity="0"/><stop offset=".6" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient></defs><path d="M4 34 Q26 6 60 8" fill="none" stroke="url(#bg-${it.skin})" stroke-width="6" stroke-linecap="round"/></svg></div>`; }
    if (it.kind === "btn") return `<div class="sart"><span class="btnprev" data-b="${it.skin}">Đáp án</span></div>`;
    if (it.kind === "rate") return `<div class="sart ratep"><span class="starrow">${[1, 1, 0].map((o) => RateStyles.svg(it.skin, o)).join("")}</span></div>`;
    if (it.kind === "unit") return `<div class="sart unitp"><span class="lan2 k-v lit"><span class="lbody" style="animation:none">${UnitStyles.svg(it.skin, "p" + it.skin)}<span class="lz">学</span></span></span></div>`;
    if (it.kind === "card") return `<div class="sart"><span class="cardprev" data-c="${it.skin}">字</span></div>`;
    if (it.kind === "gbg") return `<div class="sart sw" style="${it.skin === "khong" ? "background:var(--card)" : `background-image:${esc(Skins.artUrl(it.skin))};background-size:cover;background-position:center`}"></div>`;
    if (it.kind === "hscene") return `<div class="sart hspv hs-${it.skin}"></div>`;
    if (it.kind === "scene") return `<div class="sart sw" style="background:${SCENE_BG[it.skin]}"></div>`;
    if (it.kind === "back") return `<div class="sart bkp bk-${it.skin}">${BACK_CH[it.skin] || "？"}</div>`;
    if (it.kind === "rain") return `<div class="sart rainp r-${it.skin}">字</div>`;
    if (it.kind === "pcover") return `<div class="sart pcp" ${it.skin === "auto" ? "" : `data-pc="${it.skin}"`}><div class="pfban"></div></div>`;
    if (it.kind === "seal") return `<div class="sart sealp tocan sl-${it.skin}"><span class="ts-seal on">${(SEAL_GLYPH[it.skin] || "印")}</span></div>`;
    if (it.kind === "skin") { const d = Skins.SKINS[it.skin].dots || []; return `<div class="sart dots">${d.map((c) => `<i style="background:${c}"></i>`).join("")}</div>`; }
    if (it.kind === "sound") return `<div class="sart ic pc">${picOr("volume-2")}</div>`;
    if (it.kind === "fx") return `<div class="sart ic pc">${picOr("star")}</div>`;
    return `<div class="sart ic ${window.PIC && PIC.get(it.art) ? "pc" : ""}">${picOr(it.art)}</div>`;
  };
  window.__shopArt = shopArt;   // trang "Quyền lợi các gói" dùng lại hình xem trước này
  // Độ hiếm theo giá: Thường, Ít gặp, Hiếm, Cực hiếm, Huyền thoại (đồ VIP có nhãn gói riêng)
  const RARS = [["thuong", "Thường", 0], ["itgap", "Ít gặp", 120], ["hiem", "Hiếm", 200], ["cuchiem", "Cực hiếm", 300], ["huyenthoai", "Huyền thoại", 450]];
  const rarOf = (it) => { let r = RARS[0]; RARS.forEach((x) => { if ((it.price || 0) >= x[2]) r = x; }); return r; };
  const rarOk = (it) => !shopUi.rar || rarOf(it)[0] === shopUi.rar;
  // Thanh độ hiếm kéo thả: 6 nấc (Tất cả + 5 độ hiếm); kéo xong mới lọc, bấm nhãn cũng được
  const RAR_KEYS = ["", ...RARS.map((x) => x[0])], RAR_NAMES = ["Tất cả", ...RARS.map((x) => x[1])];
  const rarBar = () => { const i = Math.max(0, RAR_KEYS.indexOf(shopUi.rar || "")); return `<div class="rarsl" style="--i:${i}"><span class="rarlab">Độ hiếm</span><div class="rsw"><input type="range" class="rsr" min="0" max="${RAR_KEYS.length - 1}" step="1" value="${i}" aria-label="Lọc theo độ hiếm"><div class="rsl">${RAR_NAMES.map((n, k) => `<button type="button" class="${k === i ? "on" : ""}" data-act="shop-rar" data-v="${RAR_KEYS[k]}">${n}</button>`).join("")}</div></div></div>`; };
  root.addEventListener("input", (e) => { const r = e.target.closest && e.target.closest(".rsr"); if (!r) return; const w = r.closest(".rarsl"); w.style.setProperty("--i", r.value); w.querySelectorAll(".rsl button").forEach((x, k) => x.classList.toggle("on", k === +r.value)); });
  root.addEventListener("change", (e) => { const r = e.target.closest && e.target.closest(".rsr"); if (!r) return; shopUi.rar = RAR_KEYS[+r.value] || ""; viewShop(); });
  function shopCard(it, bal) {
    const own = owned(it), eq = equipped(it), blk = it.block && it.block();
    let btn;
    if (it.kind && own) btn = eq ? `<button class="rtool on" disabled>Đang dùng</button>` : `<button class="primary" data-act="shop-equip" data-v="${it.id}">Dùng</button>`;
    else if (it.vip) btn = `<button disabled>${ic("lock")} Chỉ gói ${esc(Gate.nameOf(it.vt || 1))}</button>`;
    else btn = `<button class="${bal >= cost(it) && !blk ? "primary" : ""}" data-act="shop-buy" data-v="${it.id}" ${bal < cost(it) || blk ? "disabled" : ""}>${blk ? esc(blk) : `${ic("coins")} ${cost(it)}`}</button>`;
    const tag = it.vip ? "" : own && it.price > 0 ? `<span class="rib own">Đã có</span>` : "";
    const fitK = FASH.includes(it.kind) || it.kind === "mascot", trying = fitK && fitUi.try[it.kind] === it.skin;
    return `<div class="shopcard ${eq ? "eq" : ""} ${trying ? "trying" : ""}" data-rar="${rarOf(it)[0]}" data-act="${fitK ? "fit-try" : "shop-info"}" data-v="${it.id}" title="${fitK ? "Chạm để mặc thử" : "Chạm để xem trước"}">${shopArt(it)}<div class="sbadges">${eq ? "" : tag}${trying ? `<span class="rib try">Đang thử</span>` : ""}</div><div class="sinfo"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></div><div class="sfoot">${it.vip ? "<span></span>" : `<span class="rar rar-${rarOf(it)[0]}">${rarOf(it)[1]}</span>`}${btn}</div></div>`;
  }
  function achHtml() {
    const wq = Core.weekQuests(), wprog = { days: Object.keys(wq.days).length, games: wq.games };
    const bar = (cur, goal, ok) => `<div class="qbar ${ok ? "okb" : ""}"><i style="width:${Math.min(100, Math.round((cur / goal) * 100))}%"></i><span>${Math.min(cur, goal)} / ${goal}</span></div>`;
    const weekly = Core.WQ.map((w, i) => `<div class="goal wk ${wq.done[i] ? "ok" : ""}"><b>${esc(w.label)}</b>${bar(wprog[w.m], w.goal, wq.done[i])}<span class="gg">${ic("coins")} ${w.gold}</span></div>`).join("");
    const IT = { chest: "rương bí ẩn", boost15: "thẻ Siêu XP 15 phút", boost30: "thẻ Siêu XP 30 phút", gold30: "thẻ Vàng x2" };
    const reward = (a) => `${ic("coins")} ${a.gold}${a.item ? ` + ${a.item[1]} ${IT[a.item[0]] || "quà"}` : ""}`;
    const cats = [...new Set(Core.achievements().map((a) => a.cat))];
    const ach = cats.map((c) => { const L = Core.achievements().filter((a) => a.cat === c), n = L.filter((a) => a.done).length; return `<h4 class="achcat">${esc(c)} <small>${n}/${L.length}</small></h4><div class="goals">${L.map((a) => `<div class="goal ach ${a.done ? "ok" : ""}"><div class="at"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>${bar(a.cur, a.goal, a.done)}<span class="gg">${a.done ? ic("circle-check") + (signed() ? `<button class="rtool" data-act="ach-share" data-v="${a.id}">${ic("share-2")}</button>` : "") : reward(a)}</span></div>`).join("")}</div>`; }).join("");
    return `<h3 class="h3">Nhiệm vụ tuần</h3><div class="goals">${weekly}</div><h3 class="h3">Thành tựu (nhận quà một lần)</h3>${ach}`;  }
  // ---------- Tab Thời trang: phòng thử đồ + các mục con (nhân vật, biểu cảm, động tác, mũ, kính, trang phục...) ----------
  const FASH_CATS = [["char", "Nhân vật"], ["emo", "Biểu cảm"], ["act", "Động tác"], ["hat", "Mũ"], ["glass", "Kính"], ["robe", "Trang phục"], ["color", "Đổi màu"], ["wing", "Cánh"], ["hand", "Cầm tay"], ["pet", "Thú cưng"], ["bal", "Bóng bay"], ["aura", "Hiệu ứng"], ["bg", "Nền, đạo cụ"], ["frame", "Khung"], ["tag", "Bảng tên"], ["flag", "Cờ, lời chào"]];
  const FASH_KINDS = { char: ["mascot"], hat: ["hat"], glass: ["glass"], robe: ["robe"], wing: ["wing"], hand: ["hand"], pet: ["pet"], bal: ["balloon"], aura: ["aura"], bg: ["pbg", "prop"], frame: ["frame"], tag: ["plate", "badge"], flag: ["flag", "intro"] };
  const ACT_LIST = [["dung", "Đứng thở", 0], ["chao", "Vẫy tay chào", 0], ["gat", "Gật đầu", 0], ["cui", "Cúi chào", 0], ["vo-tay", "Vỗ tay", 60], ["lac", "Lắc đầu", 60], ["mung", "Giơ tay mừng", 80], ["nhay", "Nhảy lên", 80], ["xoay", "Xoay người", 100], ["mua", "Nhảy múa", 150]];
  const fashUi = { cat: "char" };
  const ownedX = (key, price) => Cloud.perk === "owner" || price === 0 || !!shopState().own[key];
  const EMO_SLOTS = [["emo", "Bình thường (ảnh đại diện)"], ["emoWin", "Khi thắng, trả lời đúng"], ["emoLose", "Khi thua, trả lời sai"]];
  const ACT_SLOTS = [["act", "Khi đứng chờ"], ["actWin", "Khi thắng"], ["actLose", "Khi thua"]];
  function emoBody(bal) {
    const st = shopState(), m = st.mascot, E = Fx.EMOTES;
    const row = ([k, lab]) => `<div class="slotrow"><b>${lab}</b><div class="emochips">${E.filter((e) => ownedX("emote-" + e[0], e[2])).map((e) => `<button class="emochip ${st[k] === e[0] ? "on" : ""}" data-act="emo-set" data-v="${k}:${e[0]}"><span class="emoface">${Fx.faceEmo(m, e[0])}</span><small>${esc(e[1])}</small></button>`).join("")}</div></div>`;
    const shop = E.filter((e) => !ownedX("emote-" + e[0], e[2]));
    return `<h3 class="shsec"><i></i><span>Chọn biểu cảm của bạn</span><i></i></h3>${EMO_SLOTS.map(row).join("")}
      <h3 class="shsec"><i></i><span>Biểu cảm có thể mua</span><i></i></h3>${shop.length ? `<div class="emoshop">${shop.map((e) => `<div class="emocard"><span class="emoface big">${Fx.faceEmo(m, e[0])}</span><b>${esc(e[1])}</b><button class="${bal >= e[2] ? "primary" : ""}" data-act="emo-buy" data-v="${e[0]}" ${bal < e[2] ? "disabled" : ""}>${ic("coins")} ${e[2]}</button></div>`).join("")}</div>` : `<p class="note">Bạn đã có đủ biểu cảm.</p>`}`;
  }
  function colorBody() {
    const st = shopState(), m = st.mascot, look = Avatar.mine(), T = window.Tint;
    if (!T) return `<p class="note">Chưa dùng được tính năng đổi màu.</p>`;
    const mi = SHOP.find((i) => i.kind === "mascot" && i.skin === m), rbIt = look.robe ? Avatar.find("robe", look.robe) : null, rbOk = rbIt && Array.isArray(rbIt[4]) && rbIt[4][0];
    return `
      <h3 class="shsec"><i></i><span>Màu tóc</span><i></i></h3>${T.hasHair(m) ? `<p class="note">Đang đổi tóc của: <b>${esc(mi ? mi.name : m)}</b></p>${T.swatches("hair:" + m)}` : `<p class="note">Nhân vật hiện tại${mi ? " (" + esc(mi.name) + ")" : ""} không có tóc để đổi. Vào mục Nhân vật, chọn một nhân vật người như "Cô gái tóc vàng" rồi quay lại đây.</p>`}
      <h3 class="shsec"><i></i><span>Màu áo</span><i></i></h3>${rbOk ? `<p class="note">Đang đổi màu của: <b>${esc(rbIt[1])}</b></p>${T.swatches("robe:" + look.robe)}` : `<p class="note">Bạn chưa mặc trang phục nào. Chọn một bộ ở mục Trang phục rồi quay lại đây.</p>`}`;
  }
  function actBody(bal) {
    const st = shopState(), look = Avatar.mine(), nick = Core.nick() || "Bạn";
    const row = ([k, lab]) => `<div class="slotrow"><b>${lab}</b><div class="emochips">${ACT_LIST.filter((e) => ownedX("act-" + e[0], e[2])).map((e) => `<button class="emochip act ${st[k] === e[0] ? "on" : ""}" data-act="act-set" data-v="${k}:${e[0]}">${Avatar.fullHtml({ ...look, act: e[0] }, nick, "mini")}<small>${esc(e[1])}</small></button>`).join("")}</div></div>`;
    const shop = ACT_LIST.filter((e) => !ownedX("act-" + e[0], e[2]));
    return `<p class="note">Động tác lặp lại mỗi vài giây khi nhân vật đứng chờ. Chạm vào nhân vật ở trang cá nhân để xem lại động tác.</p>${ACT_SLOTS.map(row).join("")}
      <h3 class="shsec"><i></i><span>Động tác có thể mua</span><i></i></h3>${shop.length ? `<div class="emoshop">${shop.map((e) => `<div class="emocard">${Avatar.fullHtml({ ...look, act: e[0] }, nick, "mini")}<b>${esc(e[1])}</b><button class="${bal >= e[2] ? "primary" : ""}" data-act="act-buy" data-v="${e[0]}" ${bal < e[2] ? "disabled" : ""}>${ic("coins")} ${e[2]}</button></div>`).join("")}</div>` : `<p class="note">Bạn đã có đủ động tác.</p>`}`;
  }
  const viewBack = (m) => (root.querySelector(".invtabs") ? viewInv(m) : viewShop(m));
  const fitUi = { try: {}, hover: null, mini: (() => { try { const v = localStorage.getItem("tdgame.fitmini"); return v == null ? window.innerWidth <= 480 : v === "1"; } catch (e) { return false; } })() };
  const fitItems = () => Object.entries(fitUi.try).map(([k, s]) => SHOP.find((i) => i.kind === k && i.skin === s)).filter(Boolean);
  // Phòng thử đồ: mặc thử nhiều món cùng lúc, thấy ngay thay đổi, rồi mới mua và mặc
  function fitPanel() {
    const nick = Core.nick() || "Bạn", look = { ...Avatar.mine() }; fitItems().forEach((i) => { look[i.kind] = i.skin; }); if (fitUi.hover) look[fitUi.hover.kind] = fitUi.hover.skin;
    const list = fitItems(), cost = list.filter((i) => !owned(i)).reduce((t, i) => t + i.price, 0), n = list.length;
    const flag = Avatar.flagSvg(look), intro = Avatar.introHtml(look);
    return `<div class="fit ${innerWidth <= 640 ? "mini" : ""}"><div class="fitfig">${Avatar.fullHtml(look, nick, "fit")}<div class="fitplate">${look.vip ? Avatar.vipMark(look.vip) : ""}${Avatar.badgeSvg(look)}${Avatar.plateHtml(look, nick, "fill")}</div></div><div class="fitinfo"><div class="fithead"><b>Gương Thần</b></div>${flag || intro ? `<div class="fitextra">${flag ? `<span class="fitflag">${flag}</span>` : ""}${intro}</div>` : ""}
      ${n ? `<div class="fittry">${list.map((i) => `<span class="fchip ${owned(i) ? "own" : ""}"><em>${esc(i.name)}</em>${owned(i) ? "" : `<small>${i.price}</small>`}<button type="button" data-act="fit-untry" data-v="${i.kind}" aria-label="Bỏ món này">${ic("x")}</button></span>`).join("")}</div>` : `<small>Lia chuột hoặc chạm vào món bên dưới để xem thử. Bạn có thể thử nhiều món cùng lúc, thấy ngay thay đổi trước khi mua.</small>`}
      <div class="fitbtns"><button type="button" class="${n ? "primary" : ""}" data-act="fit-apply" ${n ? "" : "disabled"}>${cost ? `${ic("coins")} Mua ${cost} và mặc` : "Mặc đồ đã chọn"}</button><button type="button" data-act="fit-reset" ${n ? "" : "disabled"}>Đặt lại</button><button type="button" data-act="fit-hide">Cởi hết</button></div></div></div>`;
  }  // Cập nhật phòng thử đồ và nhãn "Đang thử" ngay tại chỗ, không vẽ lại cả trang nên không bị chớp
  function fitRefresh() {
    const fit = root.querySelector(".fit"); if (!fit) return viewShop();
    const tmp = document.createElement("div"); tmp.innerHTML = fitPanel(); fit.innerHTML = tmp.firstElementChild.innerHTML;
    root.querySelectorAll('.shopcard[data-act="fit-try"], .itile[data-act="fit-try"]').forEach((c) => {
      const it = SHOP.find((x) => x.id === c.dataset.v), on = !!it && fitUi.try[it.kind] === it.skin, r = c.querySelector(".rib.try");
      c.classList.toggle("trying", on);
      if (on && !r) c.insertAdjacentHTML("afterbegin", `<span class="rib try">Đang thử</span>`); else if (!on && r) r.remove();
    });
    stackSticky(); requestAnimationFrame(stackSticky);
  }
  function fashBody(bal) {
    const cat = fashUi.cat, nick = Core.nick() || "Bạn";
    const fit = fitPanel();
    const chips = `<div class="fashcats">${FASH_CATS.map(([k, n]) => `<button class="${cat === k ? "on" : ""}" data-act="fash-cat" data-v="${k}">${n}</button>`).join("")}</div>`;
    let body;
    if (cat === "emo") body = emoBody(bal);
    else if (cat === "color") body = colorBody();
    else if (cat === "act") body = actBody(bal);
    else {
      const kinds = FASH_KINDS[cat] || [], secs = {};
      SHOP.filter((i) => kinds.includes(i.kind)).forEach((it) => { (secs[it.sec] = secs[it.sec] || []).push(it); });
      body = rarBar() + (Object.entries(secs).map(([s, list]) => [s, list.filter(rarOk)]).filter(([s, list]) => list.length).map(([s, list]) => `<h3 class="shsec"><i></i><span>${esc(s)}</span><i></i></h3><div class="shoplist">${list.map((it) => shopCard(it, bal)).join("")}</div>`).join("") || `<p class="note">Không có món nào ở độ hiếm này.</p>`);
    }
    return fit + chips + "<!--FASHSPLIT-->" + body;
  }
  // Đo chiều cao thanh tab và khung Gương Thần để các thanh cố định xếp chồng đúng, không đè lên nhau
  function shopStickyInit() {
    const k = root.querySelector(".shopkho"); if (!k) return;
    const tabs = root.querySelector(".shopstick"), stg = k.querySelector(".kstage");
    const upd = () => { k.style.setProperty("--shoptabh", (tabs ? tabs.offsetHeight : 56) + "px"); k.style.setProperty("--stageh", (stg ? stg.offsetHeight : 185) + "px"); };
    upd(); if (window.ResizeObserver) { const ro = new ResizeObserver(upd); if (stg) ro.observe(stg); if (tabs) ro.observe(tabs); }
  }
  function viewShop(msg) {
    if (msg && /chưa đủ vàng/i.test(msg)) Fx.play("bad");
    if (document.querySelector(".shopfront") && shopUi._t === shopUi.tab) keepScroll = true;
    if (shopUi._t !== shopUi.tab) { invUi.shopLock = ""; invUi.hover = ""; }
    shopUi._t = shopUi.tab;
    curTab = "shop";
    const bal = Core.coins(), tab = shopUi.tab, st = shopState();
    const tabs = `<div class="tabs shoptabs">${SHOP_TABS.map(([k, n]) => `<button class="${tab === k ? "on" : ""}" data-act="shop-tab" data-v="${k}">${n}</button>`).join("")}</div>`;
    let body;
    if (tab === "ach") body = achHtml();
    else if (tab === "fash") body = fashBody(bal);
    else {
      const secs = {}; SHOP.filter((i) => i.tab === tab && i.kind !== "hscene").forEach((it) => { (secs[it.sec] = secs[it.sec] || []).push(it); });
      // Mỗi mục là một nút xếp hàng ngang (như hàng tab phía trên), bấm vào mới hiện các món của mục đó nên không phải kéo xuống dài
      const keys = Object.keys(secs), cur = keys.includes(shopUi.sec[tab]) ? shopUi.sec[tab] : keys[0], short = (s) => String(s).replace(/\s*\(.*$/, "");
      const secBar = `<div class="shoptabs shopsecs" role="tablist">${keys.map((s) => `<button class="${s === cur ? "on" : ""}" data-act="shop-sec" data-v="${esc(s)}" title="${esc(s)}">${esc(short(s))}</button>`).join("")}</div>`;
      const fruitPick = tab === "game" && /^Quả cho/.test(cur) ? `<h3 class="shsec"><i></i><span>Quả đang chém</span><i></i></h3><div class="qchips"><button class="rtool ${st.fruit === "mix" ? "on" : ""}" data-act="shop-fruit" data-v="mix">Trộn tất cả</button>${Object.keys(FRUITS).filter(fruitOwned).map((k) => `<button class="rtool ${st.fruit === k ? "on" : ""}" data-act="shop-fruit" data-v="${k}">${esc(FRUITS[k].name)}</button>`).join("")}</div>` : "";
      body = (tab === "char" ? fitPanel() : "") + (keys.length > 1 ? secBar : "") + "<!--FASHSPLIT-->" + fruitPick + `${keys.length > 1 ? "" : `<h3 class="shsec shsecnote"><i></i><span>${esc(cur)}</span><i></i></h3>`}${rarBar()}<div class="shoplist">${(secs[cur] || []).filter(rarOk).map((it) => shopCard(it, bal)).join("") || `<p class="note">Không có món nào ở độ hiếm này.</p>`}</div>`;
    }    show([], `
      <header class="gphead shopfront"><div class="gpline"><span class="gpico">${picOr("store")}</span><h1>Cửa hàng</h1><span class="gpgrow"></span><button type="button" class="gpnext invbtn" data-act="inv">${ic("backpack")} Kho đồ${invBadge()}</button></div>
        <div class="gpline"><div class="shbal"><span class="ch-ic">${ic("coins")}</span><b>${bal}</b><em>vàng</em></div><p class="gpsub">Học xong mỗi bài được 4 đến 12 vàng, sang ngày mới +5. Nhiệm vụ và thành tựu cũng thưởng vàng.</p></div></header>
      ${msg ? `<div class="fbk good">${esc(msg)}</div>` : ""}${(() => { const parts = String(body).split("<!--FASHSPLIT-->"); if (tab === "look" || tab === "game") return `<div class="shopstick">${tabs}</div><div class="kho shopkho${tab === "look" ? " shoplook" : ""}"><aside class="kstage">${stageShell(false)}</aside><section class="kmain shopmain">${parts.length > 1 ? parts[0] + parts[1] : body}</section></div>`; return `<div class="shopstick">${tabs}${parts.length > 1 ? parts[0] : ""}</div>${parts.length > 1 ? parts[1] : body}`; })()}`);
    if (tab === "look" || tab === "game") { updateStage(); shopStickyInit(); }   // Gương Thần xem trước như trong Kho đồ
  }
  // Màn hiện một phần thưởng (dùng lại kiểu màn chúc mừng)
  function celOne(html, btn) {
    document.getElementById("cel")?.remove();
    const el = document.createElement("div"); el.id = "cel"; el.className = "cel purple";
    el.innerHTML = `<div class="cel-in">${html}</div><div class="cel-foot"><button class="cel-btn">${btn || "Tuyệt vời"}</button></div>`;
    el.addEventListener("click", (e) => { if (e.target.closest(".cel-btn")) { el.remove(); if (document.querySelector(".invhero")) viewInv(); else if (document.querySelector(".coinhero")) viewShop(); } });
    document.body.appendChild(el);
  }
  const giveBoost = (min) => { S.ui.boost = { until: Math.max(Date.now(), (S.ui.boost && S.ui.boost.until) || 0) + min * 60000 }; };
  function openChest() {
    if (!Core.useItem("chest")) return viewInv("Bạn không còn rương nào.");
    const st = shopState(), pick = (max) => { const l = SHOP.filter((i) => i.kind && i.price > 0 && i.price <= max && !owned(i)); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
    const gold = (a, b) => { const c = a + Math.floor(Math.random() * (b - a + 1)); Core.addCoins(c); return c; };
    const deco = (max) => { const it = pick(max); if (!it) return null; st.own[it.id] = 1; return it; };
    const r = Math.random();
    let tier = "Thường", seal = "宝", line;
    if (r < 0.18) { const x = 3 + Math.floor(Math.random() * 8); S.xp += x; Core.weekInfo().xp += x; line = `<b>+${x} XP</b>`; }
    else if (r < 0.38) line = `<b>+${gold(25, 75)} vàng</b>`;
    else if (r < 0.48) { Core.addItem("boost15", 1); line = `<b>Thẻ Siêu XP 15 phút</b> (đã cất vào Kho đồ)`; seal = "券"; }
    else if (r < 0.55) line = `một ít <b>+${gold(15, 15)} vàng</b> rơi ra, tiếc quá, lần sau may hơn`;
    else if (r < 0.63) { tier = "Hiếm"; Core.addItem("gold30", 1); line = `<b>Thẻ Vàng x2 30 phút</b> (đã cất vào Kho đồ)`; seal = "券"; }
    else if (r < 0.69) {
      tier = "Hiếm";
      if ((S.freezes || 0) < 2) { S.freezes = (S.freezes || 0) + 1; line = `<b>1 bùa giữ lửa</b> (tự dùng khi bạn lỡ nghỉ một ngày)`; } else line = `bùa giữ lửa đã đầy nên đổi thành <b>+${gold(60, 60)} vàng</b>`;
    }
    else if (r < 0.79) { tier = "Hiếm"; const it = deco(250); if (it) { seal = "珍"; line = `đồ trang trí <b>${esc(it.name)}</b>! Vào cửa hàng để dùng`; } else line = `<b>+${gold(60, 90)} vàng</b>`; }
    else if (r < 0.85) { tier = "Hiếm"; Core.addItem("boost30", 1); line = `<b>Thẻ Siêu XP 30 phút</b> (đã cất vào Kho đồ)`; seal = "券"; }
    else if (r < 0.89) { tier = "Cực hiếm"; seal = "双"; Core.addItem("boost30", 1); Core.addItem("gold30", 1); line = `<b>Song bảo</b>: thẻ Siêu XP 30 phút và thẻ Vàng x2 30 phút (đã cất vào Kho đồ)`; }
    else if (r < 0.93) { tier = "Cực hiếm"; seal = "金"; line = `<b>Mưa vàng +${gold(120, 250)} vàng</b>`; }
    else if (r < 0.95) { tier = "Cực hiếm"; seal = "套"; Core.addItem("chest", 1); line = `<b>một rương bí ẩn nữa</b> nằm sẵn trong rương! Đã cất vào Kho đồ`; }
    else if (r < 0.97) { tier = "Cực hiếm"; const it = deco(500); if (it) { seal = "宝"; line = `món đồ quý <b>${esc(it.name)}</b>! Vào cửa hàng để dùng`; } else line = `<b>Mưa vàng +${gold(150, 250)} vàng</b>`; }
    else {
      tier = "Huyền thoại"; seal = "龙"; Core.addItem("boost30", 1); Core.addItem("gold30", 1);
      const g = gold(400, 600), it = deco(1000);
      line = `<b>Kho báu rồng</b>: <b>+${g} vàng</b>, thẻ Siêu XP 30 phút, thẻ Vàng x2 30 phút${it ? ` và món đồ hiếm <b>${esc(it.name)}</b>` : ""}`;
    }
    Core.addCoins(0); Core.save();
    Fx.play("fanfare");
    celOne(`<div class="cel-seal">${seal}</div><div class="cel-badge">${tier}</div><h2 class="cel-t">Rương bí ẩn mở ra!</h2><p class="cel-s">Bạn nhận được ${line}.</p>`, "Nhận");
  }  // ---------- Kho đồ: phần thưởng và đồ mua được, tự bấm dùng ----------
  const ITEMS = [
    { id: "chest", name: "Rương bí ẩn", desc: "Mở ra phần thưởng ngẫu nhiên theo bậc Thường, Hiếm, Cực hiếm, Huyền thoại: XP, vàng, thẻ, bùa, đồ trang trí, Song bảo, Mưa vàng, rương lồng và Kho báu rồng.", art: "gift", btn: "Mở rương" },
    { id: "boost15", name: "Thẻ Siêu XP · 15 phút", desc: "Dùng thẻ thì mọi điểm XP kiếm được trong 15 phút sẽ nhân đôi.", art: "zap", btn: "Dùng thẻ" },
    { id: "boost30", name: "Thẻ Siêu XP · 30 phút", desc: "Dùng thẻ thì mọi điểm XP kiếm được trong 30 phút sẽ nhân đôi.", art: "zap", btn: "Dùng thẻ" },
    { id: "gold30", name: "Thẻ Vàng x2 · 30 phút", desc: "Dùng thẻ thì vàng nhận khi học xong bài trong 30 phút sẽ nhân đôi.", art: "coins", btn: "Dùng thẻ" },
  ];
  const invTotal = () => ITEMS.reduce((a, i) => a + Core.itemCount(i.id), 0);
  const invBadge = () => (invTotal() ? `<i class="invbadge">${invTotal() > 9 ? "9+" : invTotal()}</i>` : "");
  const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  function activateItem(id) {
    const it = ITEMS.find((x) => x.id === id); if (!it || Core.itemCount(id) < 1) return viewInv("Bạn không còn vật phẩm này.");
    if (id === "chest") return openChest();
    Core.useItem(id);
    const min = id === "boost15" ? 15 : 30;
    if (id === "gold30") S.ui.gboost = { until: Math.max(Date.now(), (S.ui.gboost && S.ui.gboost.until) || 0) + min * 60000 }; else giveBoost(min);
    Core.save(); Fx.play("fanfare");
    viewInv(`Đã dùng ${it.name}. Hiệu lực bắt đầu từ bây giờ.`);
  }
  // ---------- Kho đồ: Gương Thần (xem trước mọi thứ cùng lúc) + tủ đồ chia mục ----------
  // Lia chuột vào món là thấy ngay trong gương, bấm để dùng, bấm lần nữa để bỏ về mặc định. Cập nhật tại chỗ nên trang không nhảy lên đầu.
  const invUi = { tab: "item", sub: {}, page: {}, hover: "", sel: {}, mirror: (() => { try { return localStorage.getItem("tdgame.mirror") || ""; } catch (e) { return ""; } })(), mini: (() => { try { const v = localStorage.getItem("tdgame.invmini"); return v == null ? window.innerWidth < 900 : v === "1"; } catch (e) { return false; } })() };
  const MULTI = { emote: [["emo", "Bình thường"], ["emoWin", "Khi thắng"], ["emoLose", "Khi thua"]], act: [["act", "Khi chờ"], ["actWin", "Khi thắng"], ["actLose", "Khi thua"]] };
  const INV_TABS = [["item", "Vật phẩm", "gift"], ["look", "Giao diện", "castle"], ["game", "Trò chơi", "gamepad-2"], ["char", "Nhân vật", "user-round"], ["fash", "Thời trang", "shirt"]];
  const SUB_NAMES = { skin: "Màu giao diện", art: "Hình nền", hs: "Cảnh trang đầu", rate: "Ký hiệu đánh giá", unit: "Trang Unit", fruit: "Quả", blade: "Vết chém", scene: "Cảnh sau game", back: "Mặt lưng bài", rain: "Kiểu mưa", pcover: "Nền trang cá nhân", seal: "Tốc Ấn", btn: "Nút bấm", card: "Khung câu hỏi", gbg: "Nền trò chơi", monsters: "Yêu quái", hammer: "Búa", mascot: "Linh vật", emote: "Biểu cảm", act: "Động tác", sound: "Âm thanh", fx: "Hiệu ứng đúng", hat: "Mũ", glass: "Kính", robe: "Trang phục", wing: "Cánh", pet: "Thú cưng", hand: "Cầm tay", balloon: "Bóng bay", aura: "Hào quang", pbg: "Nền ảnh", plate: "Bảng tên", badge: "Huy hiệu", intro: "Lời chào", prop: "Đạo cụ", flag: "Cờ", frame: "Khung ảnh" };
  const SHOP_DEF = () => ({ blade: "thep", btn: "mac-dinh", card: "mac-dinh", gbg: "khong", monsters: "tay", hammer: "wood", mascot: "gautruc", fruit: "mix", scene: "may", hscene: "auto", unit: "den", rate: "may", back: "mac-dinh", rain: "mac-dinh", seal: "mac-dinh", pcover: "auto", sound: "classic", fx: "spark", ...Avatar.DEF, emo: Avatar.DEF.emo || "ok", emoWin: "cheer", emoLose: "bad", act: Avatar.DEF.act || "dung", actWin: "chao", actLose: "cui" });
  const FX_ICON = { sakura: "wind", "tuyet-roi": "snowflake", "tuyet-son": "snowflake", "dem-sao": "star", "sao-bang": "star", "cuc-quang": "zap", "hoa-diem": "flame", "thien-cung": "cloud", "tay-du": "cloud", "mua-thu": "wind", "mua-dem": "cloud-rain", "sa-mac": "wind", "da-hoi": "flame", bien: "wind", rung: "wind", "hoang-hon": "sun", "thuy-mac": "cloud" };
  const slotName = (sec) => sec.split(/[(:]/)[0].trim();
  const PAGE = 18;
  function invTiles(tab) {
    const tiles = [], add = (tok, slot, group, name, art, on, sid, rar) => tiles.push({ tok, slot, group, name, art, on, sid, rar: rar || "" });
    if (tab === "look") {
      const pr = Skins.pref(), cc = Skins.getCustomCfg();
      Object.entries(Skins.SKINS).filter(([id]) => !skinLocked(id) || Skins.id() === id).forEach(([id, k]) => add("skin:" + id, "skin", "Màu giao diện", k.name, `<div class="sart dots">${(k.dots || [cc.accent, cc.gold, cc.bg]).map((c) => `<i style="background:${c}"></i>`).join("")}</div>`, Skins.id() === id));
      add("art:none", "art", "Hình nền", "Không dùng", `<div class="sart ic">${ic("x")}</div>`, pr.art === "none");
      Object.keys(Skins.ARTS).filter((id) => !skinLocked(id)).forEach((id) => add("art:" + id, "art", "Hình nền", Skins.ARTS[id].name, `<div class="sart sw" style="background-image:${esc(Skins.artUrl(id))};background-size:cover;background-position:center"></div>${Skins.FX[id] ? `<i class="itfx" title="Có hiệu ứng động">${ic(FX_ICON[id] || "wind")}</i>` : ""}`, pr.art === id || (pr.art === "auto" && Skins.SKINS[Skins.id()].art === id)));
      if (Skins.hasCustom()) add("art:custom", "art", "Hình nền", "Ảnh của tôi", `<div class="sart sw" style="background-image:url('${esc(localStorage.getItem("tdgame.bg") || "")}');background-size:cover;background-position:center"></div>`, pr.art === "custom");
      // "Cảnh trang đầu" đã bỏ: trang Học kiểu mới không còn cảnh nền nên không cần chọn nữa
    }
    if (tab === "char") {
      const st = shopState(), m = st.mascot, look = Avatar.mine(), nick = Core.nick() || "Bạn", ek = invUi.sel.emote || "emo", ak = invUi.sel.act || "act";
      Fx.EMOTES.filter((e) => ownedX("emote-" + e[0], e[2])).forEach((e) => add("emo:" + e[0], "emote", "Biểu cảm", e[1], `<div class="sart"><span class="emoface">${Fx.faceEmo(m, e[0])}</span></div>`, st[ek] === e[0]));
      ACT_LIST.filter((e) => ownedX("act-" + e[0], e[2])).forEach((e) => add("act:" + e[0], "act", "Động tác", e[1], `<div class="sart">${Avatar.fullHtml({ ...look, act: e[0] }, nick, "mini")}</div>`, st[ak] === e[0]));
    }
    SHOP.filter((x) => x.tab === tab && x.kind && !(tab === "look" && (x.kind === "skin" || x.kind === "hscene")) && owned(x)).forEach((x) => add("shop:" + x.id, x.kind, x.sec, x.name, shopArt(x), equipped(x), x.id, x.price > 0 ? rarOf(x)[0] : ""));
    return tiles;
  }
  // Thẻ món trong Kho đồ: cùng kiểu thẻ ở Cửa hàng (hình lớn, tên, độ hiếm), nút bên dưới cho biết đang dùng hay chưa
  const RAR_N = Object.fromEntries(RARS.map((r) => [r[0], r[1]]));
  const invTile = (t) => `<div class="shopcard icard ${t.on ? "eq" : ""}" role="button" tabindex="0" data-act="inv-pick" data-v="${esc(t.tok)}" data-tok="${esc(t.tok)}" data-slot="${esc(t.slot)}" data-rar="${t.rar || "thuong"}" title="${t.on ? "Bấm để bỏ ra" : "Bấm để dùng"}"><div class="icart">${t.art}</div><div class="sbadges">${t.on ? `<span class="rib">${ic("check")} Đang dùng</span>` : ""}</div><div class="sinfo"><b>${esc(t.name)}</b></div><div class="sfoot">${t.rar ? `<span class="rar">${RAR_N[t.rar] || ""}</span>` : "<span></span>"}<span class="ibtn ${t.on ? "on" : ""}">${t.on ? "Bỏ ra" : "Dùng"}</span></div></div>`;
  function invEquip(tok, key) {
    const k = tok.indexOf(":"), ty = tok.slice(0, k), v = tok.slice(k + 1);
    if (ty === "emo" || ty === "act") { const type = ty === "emo" ? "emote" : "act"; shopState()[key || invUi.sel[type] || MULTI[type][0][0]] = v; Core.save(); return invRefresh(); }
    if (ty === "skin") useSkin(v);
    else if (ty === "art") Skins.setArt(v);
    else if (ty === "hs") { shopState().hscene = v; Core.save(); }
    else { const it = SHOP.find((x) => x.id === v); if (!it || !owned(it)) return; equipItem(it); Core.save(); }
    invRefresh();
  }
  // Bấm lần nữa vào món đang dùng thì bỏ ra, về mặc định
  function invUnequip(tok) {
    const k = tok.indexOf(":"), ty = tok.slice(0, k), v = tok.slice(k + 1), D = SHOP_DEF();
    if (ty === "emo" || ty === "act") { const key = invUi.sel[ty === "emo" ? "emote" : "act"] || (ty === "emo" ? "emo" : "act"); shopState()[key] = D[key]; Core.save(); return; }
    if (ty === "skin") useSkin("tay-du");
    else if (ty === "art") Skins.setArt("auto");
    else if (ty === "hs") { shopState().hscene = "auto"; Core.save(); }
    else { const it = SHOP.find((x) => x.id === v); if (!it) return; const key = STATE_KEY[it.kind]; shopState()[key] = D[key]; if (it.kind === "mascot" || it.kind === "fruit" || it.kind === "scene") equipItem(SHOP.find((x) => x.kind === it.kind && x.skin === D[key]) || it); Core.save(); }
  }
  function invToggle(tok) {
    const t = invTiles(invUi.tab).find((x) => x.tok === tok); if (!t) return;
    const D = SHOP_DEF(), k = tok.indexOf(":"), ty = tok.slice(0, k), v = tok.slice(k + 1);
    const isDef = ty === "skin" ? v === "tay-du" : ty === "art" ? false : ty === "hs" ? v === "auto" : ty === "shop" ? (() => { const it = SHOP.find((x) => x.id === v); return !!it && D[STATE_KEY[it.kind]] === it.skin; })() : false;
    if (t.on && !isDef) invUnequip(tok); else if (!t.on) { invEquip(tok); return; }
    invRefresh();
  }
  // ----- Gương Thần: dựng bản xem trước từ trạng thái hiện tại, cộng thêm món đang lia chuột vào -----
  function invEff() {
    const st = shopState(), pr = Skins.pref(), eff = { skin: Skins.id(), art: pr.art, fx: pr.fx, hs: st.hscene, sh: { ...st }, look: { ...Avatar.mine() } };
    const h = invUi.hover; if (!h) return eff;
    const k = h.indexOf(":"), ty = h.slice(0, k), v = h.slice(k + 1);
    if (ty === "skin") { eff.skin = v; eff.art = "auto"; eff.fx = "auto"; const hero = Skins.SKINS[v] && Skins.SKINS[v].hero, sc = hero && hero !== "auto" ? SHOP.find((x) => x.kind === "hscene" && x.skin === hero) : null; if (hero === "auto" || (sc && owned(sc))) eff.hs = hero; }
    else if (ty === "art") { eff.art = v; eff.fx = "auto"; }
    else if (ty === "hs") eff.hs = v;
    else if (ty === "emo") eff.sh[invUi.sel.emote || "emo"] = v;
    else if (ty === "act") eff.look.act = v;
    else if (ty === "shop") { const it = SHOP.find((x) => x.id === v); if (it) { if (FASH.includes(it.kind)) eff.look[it.kind] = it.skin; else eff.sh[STATE_KEY[it.kind]] = it.skin; } }
    return eff;
  }
  const BACK_CH = Object.assign({ sen: "莲", phuc: "福", rong: "龙", tuyet: "雪", dao: "樱", sao: "星", lua: "火", bien: "海", mac: "墨" }, window.SHOPX_BACK || {});
  function stageShell(mini) {
    return `<div class="kst ${mini ? "mini" : ""}" data-slot="*"><div class="kbg"></div><div class="kfx" aria-hidden="true"></div><div class="khead"><b>${ic("eye")} Gương Thần</b><button type="button" class="kmini-b" data-act="kmini">${mini ? "Phóng to" : "Thu nhỏ"}</button></div><div class="khero"></div><div class="kmid"><div class="kfig"></div><div class="kside"><div class="kmasc"></div><div class="kicons"></div></div></div><div class="kgm" id="gm" data-sc="demo"></div></div>
      <p class="knote">Lia chuột vào món để xem thử trong gương. Bấm để dùng, bấm lần nữa để bỏ.</p>`;
  }
  function updateStage() {
    const st = root.querySelector(".kst"); if (!st) return;
    const tabNow = root.querySelector(".shopkho") ? shopUi.tab : invUi.tab, mir = invUi.mirror || (tabNow === "char" || tabNow === "fash" || tabNow === "item" ? "1" : "2"); st.dataset.mir = mir;
    st.querySelectorAll(".kmir button").forEach((b) => b.classList.toggle("on", b.dataset.v === mir));
    const eff = invEff(), nick = Core.nick() || "Bạn", sh = eff.sh;
    st.style.cssText = Object.entries(Skins.varsOf(eff.skin)).map(([k, x]) => `${k}:${x}`).join(";");
    const art = Skins.artOf(eff.skin, eff.art); let img = "none";
    if (art === "custom") { try { const c = localStorage.getItem("tdgame.bg"); if (c) img = `url("${c}")`; } catch (e) {} } else if (art !== "none" && Skins.ARTS[art]) img = Skins.artUrl(art);
    st.querySelector(".kbg").style.backgroundImage = img;
    const fx = st.querySelector(".kfx"), fxKey = eff.fx === "none" ? "" : eff.fx !== "auto" && Skins.FX[eff.fx] ? eff.fx : (img === "none" || art === "custom" ? "" : art);
    if (fx.dataset.k !== fxKey) { fx.dataset.k = fxKey; fx.innerHTML = Skins.fxHtml(fxKey); }
    const r = st.getBoundingClientRect(), k = Math.max(r.width / innerWidth, r.height / innerHeight) || 0.3;
    fx.style.cssText = `width:${innerWidth}px;height:${innerHeight}px;transform:scale(${k})`;
    const hero = st.querySelector(".khero"); if (hero.dataset.k !== eff.hs) { hero.dataset.k = eff.hs; hero.innerHTML = Hero.sceneHtml(eff.hs); }
    const look = eff.look, flag = Avatar.flagSvg(look), intro = Avatar.introHtml(look);
    st.querySelector(".kfig").innerHTML = `<div class="fitfig">${Avatar.fullHtml(look, nick, "fit")}<div class="fitplate">${look.vip ? Avatar.vipMark(look.vip) : ""}${Avatar.badgeSvg(look)}${Avatar.plateHtml(look, nick, "fill")}</div></div>${flag || intro ? `<div class="fitextra">${flag ? `<span class="fitflag">${flag}</span>` : ""}${intro}</div>` : ""}`;
    st.querySelector(".kmasc").innerHTML = `<span class="emoface">${Fx.faceEmo(sh.mascot, sh.emo || "ok")}</span>`;
    st.querySelector(".kicons").innerHTML = [["fruit", "Quả"], ["blade", "Vết chém"], ["hammer", "Búa"], ["monsters", "Yêu quái"]].map(([kd, nm]) => `<span class="keq"><i>${shopArt({ kind: kd, skin: kd === "fruit" && sh.fruit === "mix" ? "peach" : sh[kd] })}</i><small>${nm}</small></span>`).join("");
    fitSoon();
    const gm = st.querySelector(".kgm");
    if (sh.btn && sh.btn !== "mac-dinh") gm.dataset.btn = sh.btn; else delete gm.dataset.btn;
    if (sh.card && sh.card !== "mac-dinh") gm.dataset.card = sh.card; else delete gm.dataset.card;
    if (sh.gbg && sh.gbg !== "khong" && Skins.ARTS[sh.gbg]) { gm.dataset.gbg = "1"; gm.style.setProperty("--gbg", Skins.artUrl(sh.gbg)); } else { delete gm.dataset.gbg; gm.style.removeProperty("--gbg"); }
    if (gm.dataset.scn !== sh.scene) { gm.dataset.scn = sh.scene; const old = gm.querySelector(".gdecor"); if (old) old.remove(); gm.prepend(Fx.sceneEl(sh.scene)); }
    let inner = gm.querySelector(".kgin"); if (!inner) { inner = document.createElement("div"); inner.className = "kgin"; gm.appendChild(inner); }
    inner.innerHTML = `<div class="qbox"><div class="big" style="font-size:1.7rem;font-family:var(--hanzi)">谢谢</div><div class="py">xièxie</div></div><div class="opts"><button type="button" class="opt">cảm ơn</button><button type="button" class="opt right">xin chào</button></div>
      <div class="kmini"><div class="dm-cards"><div class="mem"><button type="button" class="mcard bk-${sh.back}"><span class="front" style="display:grid">${BACK_CH[sh.back] || "？"}</span></button><button type="button" class="mcard bk-${sh.back} up"><span class="back" style="display:flex"><b>学</b><small>xué</small></span></button></div></div><div class="field rain-${sh.rain}"><div class="drop"><b>学</b><small>học</small></div><div class="drop"><b>水</b><small>nước</small></div></div></div>`;
  }
  // Khung Gương Thần không bao giờ dài hơn phần màn hình còn trống phía trên thanh tab dưới (kể cả khi trang chưa cuộn)
  function fitStage() {
    const e = root.querySelector(".kstage"); if (!e) return;
    const top = Math.max(e.getBoundingClientRect().top, (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hbar")) || 61) + 4), tb = document.querySelector(".tabbar"), nav = tb && tb.getBoundingClientRect().top > window.innerHeight / 2 ? tb.offsetHeight + 10 : 10;
    e.style.maxHeight = Math.max(170, window.innerHeight - top - nav) + "px";
  }
  let fitRaf = 0; const fitSoon = () => { if (fitRaf) return; fitRaf = requestAnimationFrame(() => { fitRaf = 0; fitStage(); }); };
  window.addEventListener("scroll", fitSoon, { passive: true }); window.addEventListener("resize", fitSoon);
  let stageTm = 0;
  const stageSoon = () => { clearTimeout(stageTm); stageTm = setTimeout(updateStage, 16); };
  root.addEventListener("mouseover", (e) => { const c = e.target.closest && e.target.closest(".shopcard[data-act=\"fit-try\"]"); if (c && root.querySelector(".fit")) { const it = SHOP.find((x) => x.id === c.dataset.v); if (it && !(fitUi.hover && fitUi.hover.kind === it.kind && fitUi.hover.skin === it.skin)) { fitUi.hover = { kind: it.kind, skin: it.skin }; fitRefresh(); } return; } const t = e.target.closest && e.target.closest("[data-tok]"); if (!t || !root.querySelector(".kst") || invUi.hover === t.dataset.tok) return; invUi.hover = t.dataset.tok; stageSoon(); });
  root.addEventListener("mouseout", (e) => { const c = e.target.closest && e.target.closest(".shopcard[data-act=\"fit-try\"]"); if (c && fitUi.hover) { const to = e.relatedTarget; if (!(to && to.closest && to.closest(".shopcard[data-act=\"fit-try\"]") === c)) { fitUi.hover = null; if (root.querySelector(".fit")) fitRefresh(); } return; } const t = e.target.closest && e.target.closest("[data-tok]"); if (!t || !invUi.hover) return; const to = e.relatedTarget; if (to && to.closest && to.closest("[data-tok]")) return; invUi.hover = ""; stageSoon(); });
  // ----- Khu chọn đồ: mục con + lưới có phân trang -----
  const fxCtrl = () => {
    const pr = Skins.pref(), on = pr.fx !== "none";
    return `<div class="kctl"><button type="button" class="mebtn swrow" data-act="fx-toggle" role="switch" aria-checked="${on}"><span>${picOr("snowflake")}</span><b>Hiệu ứng động của hình nền</b><span class="sw ${on ? "on" : ""}"><i></i></span></button>${on ? `<label class="fxsel"><span>Kiểu hiệu ứng</span><select id="fx-sel"><option value="auto" ${pr.fx === "auto" ? "selected" : ""}>Theo hình nền đang dùng</option>${Object.keys(Skins.FX_NAMES).filter((id) => !skinLocked(id)).map((id) => `<option value="${id}" ${pr.fx === id ? "selected" : ""}>${esc(Skins.FX_NAMES[id])}</option>`).join("")}</select></label>` : ""}</div>`;
  };
  const bgCtrl = () => {
    const pr = Skins.pref();
    return `<div class="kctl">
      <label class="kslide"><span>Làm mờ lớp phủ (kéo xuống để thấy nền rõ hơn)</span><input type="range" id="bg-dim" min="10" max="90" value="${Math.round(pr.dim * 100)}" aria-label="Độ mờ lớp phủ"></label>
      <label class="kslide"><span>Làm mờ giao diện (kéo xuống để các khung trong suốt, thấy nền rõ hơn)</span><input type="range" id="bg-glass" min="25" max="100" value="${pr.glass != null ? pr.glass : 100}" aria-label="Độ mờ của các khung giao diện"></label>
      <input type="file" accept="image/*" id="bg-file" hidden><div class="row" style="justify-content:flex-start"><button class="primary" data-act="bg-pick">${ic("cloud-upload")} Chọn ảnh nền từ máy</button>${Skins.hasCustom() ? `<button data-act="bg" data-v="custom">Dùng ảnh đã chọn</button>` : ""}</div><p class="note" id="bg-msg">Ảnh chỉ lưu trên thiết bị này.</p></div>${fxCtrl()}`;
  };
  const colorCtrl = () => {
    const c = Skins.getCustomCfg(), cur = Skins.id() === "tuy-chinh";
    return `<div class="kctl"><b>Tự chỉnh màu giao diện</b><div class="cprow"><label>Chủ đạo<input type="color" id="cc-accent" value="${c.accent}"></label><label>Nền<input type="color" id="cc-bg" value="${c.bg}"></label><label>Nhấn<input type="color" id="cc-gold" value="${c.gold}"></label></div>
      <div class="presets">${Skins.PRESETS.map((p, i) => `<button class="preset" data-act="preset" data-v="${i}" aria-label="${esc(p.n)}"><span><i style="background:${p.bg}"></i><i style="background:${p.accent}"></i><i style="background:${p.gold}"></i></span><small>${esc(p.n)}</small></button>`).join("")}</div>
      <div class="cprow"><span class="note">Bo góc:</span>${["Vuông", "Vừa", "Tròn"].map((n, i) => `<button class="rtool ${cur && c.round === i ? "on" : ""}" data-act="round" data-v="${i}">${n}</button>`).join("")}<button class="rtool" data-act="cc-reset">Đặt lại</button></div><p class="note">Chỉnh màu là tự chuyển sang giao diện "Tự chọn màu".</p></div>`;
  };
  // Bảng màu trong Kho đồ: màu tóc, màu áo, và sắc màu cho các món đang mặc
  const HUE_NAMES = { hat: "Mũ", glass: "Kính", wing: "Cánh", pet: "Thú cưng", hand: "Đồ cầm tay", balloon: "Bóng bay" };
  function invColor() {
    const T = window.Tint; if (!T) return `<p class="note">Chưa dùng được tính năng đổi màu.</p>`;
    const st = shopState(), m = st.mascot, look = Avatar.mine(), mi = SHOP.find((i) => i.kind === "mascot" && i.skin === m);
    const rbIt = look.robe ? Avatar.find("robe", look.robe) : null, rbOk = rbIt && Array.isArray(rbIt[4]) && rbIt[4][0];
    const box = (title, sub, inner) => `<div class="tintbox"><div class="tbh"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div>${inner}</div>`;
    const hair = T.hasHair(m) ? box("Màu tóc", esc(mi ? mi.name : m), T.swatches("hair:" + m)) : box("Màu tóc", "", `<p class="note">Nhân vật đang dùng${mi ? " (" + esc(mi.name) + ")" : ""} không có tóc để đổi. Chọn một nhân vật người ở thẻ Nhân vật rồi quay lại.</p>`);
    const robe = rbOk ? box("Màu áo", esc(rbIt[1]), T.swatches("robe:" + look.robe)) : box("Màu áo", "", `<p class="note">Bạn chưa mặc trang phục nào. Chọn một bộ ở mục Trang phục rồi quay lại.</p>`);
    const cur = Core.S.ui.tint || {};
    const hues = T.HUEK.filter((k) => look[k] && look[k] !== Avatar.DEF[k] && Avatar.find(k, look[k])[4]).map((k) => {
      const it = SHOP.find((x) => x.kind === k && x.skin === look[k]), slot = "hue:" + k + ":" + look[k], now = +cur[slot] || 0;
      // Mỗi ô là chính tạo hình của bạn, chỉ món này đổi sắc, để thấy đúng màu sẽ ra sao
      const head = k === "hat" || k === "glass", nick = Core.nick() || "Bạn";
      const pv = (d) => { const lk = { ...look, tint: { ...(look.tint || {}), [slot]: d } }; return head ? Avatar.svg(lk, nick) : Avatar.full(lk, nick); };
      return box(`Sắc màu ${HUE_NAMES[k].toLowerCase()}`, esc(it ? it.name : look[k]), `<div class="huesw ${head ? "hd" : "fb"}">${T.HUES.map((d) => `<button type="button" class="hsw ${now === d ? "on" : ""}" data-act="tint-hue" data-v="${slot}|${d}" aria-label="${d ? "Sắc " + d : "Màu gốc"}"><span>${pv(d)}</span>${d ? "" : "<small>Gốc</small>"}</button>`).join("")}</div>`);
    }).join("");
    return `<p class="note">Màu bạn chọn hiện trong Gương Thần ngay, và bạn bè cũng thấy đúng màu đó trên tạo hình của bạn.</p><div class="tintgrid">${hair}${robe}${hues || box("Sắc màu đồ đang mặc", "", `<p class="note">Mặc thêm mũ, kính, cánh, thú cưng, đồ cầm tay hoặc bóng bay là đổi được sắc màu cho món đó.</p>`)}</div>`;
  }
  function renderMain() {
    const el = root.querySelector(".kmain"); if (!el) return;
    const tab = invUi.tab, tiles = invTiles(tab), subs = [];
    tiles.forEach((t) => { let s = subs.find((x) => x.slot === t.slot); if (!s) subs.push(s = { slot: t.slot, tiles: [] }); s.tiles.push(t); });
    if (tab === "fash") subs.splice(Math.min(3, subs.length), 0, { slot: "color", tiles: [], color: true });
    let cur = invUi.sub[tab]; if (!subs.find((s) => s.slot === cur)) cur = subs[0] && subs[0].slot; invUi.sub[tab] = cur;
    const sub = subs.find((s) => s.slot === cur);
    const bar = `<div class="fashcats ksubs" role="tablist">${subs.map((s) => `<button type="button" role="tab" class="${s.slot === cur ? "on" : ""}${s.color ? " kcolor" : ""}" data-act="inv-sub" data-v="${s.slot}">${s.color ? ic("palette") + " Đổi màu" : esc(SUB_NAMES[s.slot] || s.slot)}${s.color ? "" : `<small>${s.tiles.length}</small>`}</button>`).join("")}</div>`;
    if (!sub) { el.innerHTML = `<div class="invempty">${ic("gift")}<p>Chưa có món nào ở mục này. Ghé cửa hàng hoặc mở rương để nhận.</p></div>`; return; }
    if (sub.color) { el.innerHTML = bar + invColor(); subScroll(el); return; }
    const pages = Math.max(1, Math.ceil(sub.tiles.length / PAGE)), key = tab + "|" + cur, pg = Math.min(invUi.page[key] || 0, pages - 1);
    const ps = Math.ceil(sub.tiles.length / pages);   // chia đều các trang, không để một trang chỉ có 1 món
    const slice = sub.tiles.slice(pg * ps, pg * ps + ps);
    const mixed = sub.tiles.some((x) => x.group !== sub.tiles[0].group);
    let grid = "", lastG = null, open = false;
    slice.forEach((t) => { if (mixed && t.group !== lastG) { if (open) grid += `</div>`; grid += `<h3 class="shsec"><i></i><span>${esc(slotName(t.group))}</span><i></i></h3><div class="shoplist invlist">`; open = true; } else if (!open) { grid += `<div class="shoplist invlist">`; open = true; } lastG = t.group; grid += invTile(t); });
    if (open) grid += `</div>`;
    const pager = pages > 1 ? `<div class="kpager">${Array.from({ length: pages }, (_, i) => `<button type="button" class="${i === pg ? "on" : ""}" data-act="inv-page" data-v="${i}" aria-label="Trang ${i + 1}">${i + 1}</button>`).join("")}</div>` : "";
    const multi = MULTI[cur] ? `<div class="ksel"><span>Áp dụng cho:</span>${MULTI[cur].map(([k2, lab]) => `<button type="button" class="${(invUi.sel[cur] || MULTI[cur][0][0]) === k2 ? "on" : ""}" data-act="inv-sel" data-v="${cur}:${k2}">${lab}</button>`).join("")}</div>` : "";
    const extra = cur === "art" ? bgCtrl() : cur === "skin" ? colorCtrl() : "";
    el.innerHTML = `${bar}${multi}<div class="kgrid2">${grid}</div>${pager}${extra}`;
    subScroll(el);
  }
  // Giữ thanh mục con ở đầu, chỉ cuộn ngang khi mục đang chọn bị khuất bên phải
  function subScroll(el) {
    const b = el.querySelector(".ksubs"), on = b && b.querySelector(".on"); if (!b) return;
    requestAnimationFrame(() => { b.scrollLeft = 0; if (!on) return; const br = b.getBoundingClientRect(), r = on.getBoundingClientRect(); if (r.right > br.right) b.scrollLeft = r.right - br.right + 24; });
  }
  function invRefresh() { renderMain(); updateStage(); }
  function viewInv(msg) {
    if (root.querySelector(".invtabs")) keepScroll = true;
    const tab = invUi.tab, mini = invUi.mini;
    curTab = "shop";
    const head = `<header class="gphead shopfront invhead"><div class="gpline"><span class="gpico">${picOr("backpack")}</span><h1>Kho đồ</h1><span class="gpgrow"></span><button type="button" class="gpnext" data-act="shop">${ic("store")} Cửa hàng</button></div><div class="gpline"><div class="shbal"><span class="ch-ic">${ic("coins")}</span><b>${Core.coins()}</b><em>vàng</em></div><p class="gpsub">${invTotal() ? `${invTotal()} vật phẩm chưa dùng. ` : ""}Lia chuột hoặc chạm vào món để xem trong Gương Thần, bấm để dùng, bấm lần nữa để bỏ.</p></div></header>`;
    const tabs = `<div class="shopstick"><div class="tabs shoptabs invtabs" role="tablist">${INV_TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-act="inv-tab" data-v="${k}">${n}</button>`).join("")}</div></div>`;
    let content;
    if (tab === "item") {
      const bx = Core.boostLeft(), gx = Core.goldBoostLeft(), active = [];
      if (bx > 0) active.push(`<div class="invact"><span class="ia">${ic("zap")}</span><div><b>Siêu XP x2 đang bật</b><small>Còn lại <em data-until="${Date.now() + bx}">${mmss(bx)}</em></small></div></div>`);
      if (gx > 0) active.push(`<div class="invact"><span class="ia">${ic("coins")}</span><div><b>Vàng x2 đang bật</b><small>Còn lại <em data-until="${Date.now() + gx}">${mmss(gx)}</em></small></div></div>`);
      active.push(`<div class="invact pass"><span class="ia">${ic("charm")}</span><div><b>Bùa giữ lửa: ${S.freezes || 0}/2</b><small>Tự dùng khi bạn lỡ nghỉ một ngày, không cần bấm.</small></div></div>`);
      const cards = ITEMS.filter((i) => Core.itemCount(i.id) > 0).map((it) => `<div class="shopcard invcard"><div class="sart ic">${ic(it.art)}<i class="cnt">x${Core.itemCount(it.id)}</i></div><div class="sinfo"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></div><button class="primary" data-act="inv-use" data-v="${it.id}">${it.btn}</button></div>`).join("");
      content = `<h3 class="shsec"><i></i><span>Đang có hiệu lực</span><i></i></h3><div class="invacts">${active.join("")}</div><h3 class="shsec"><i></i><span>Vật phẩm chưa dùng</span><i></i></h3>${cards ? `<div class="shoplist">${cards}</div>` : `<div class="invempty">${ic("gift")}<p>Kho đang trống. Hoàn thành nhiệm vụ, mở rương hoặc ghé cửa hàng để có vật phẩm mới.</p></div>`}`;
    } else content = `<div class="kho invkho"><aside class="kstage">${stageShell(mini)}</aside><section class="kmain"></section></div>`;
    show([], `${head}${msg ? `<div class="fbk good">${esc(msg)}</div>` : ""}${tabs}${content}`);
    if (tab !== "item") { renderMain(); updateStage(); setTimeout(updateStage, 80); }
    const el = root.querySelectorAll("[data-until]");
    if (el.length) { const iv = setInterval(() => { el.forEach((e) => { const left = +e.dataset.until - Date.now(); if (left <= 0) { clearInterval(iv); viewInv(); } else e.textContent = mmss(left); }); }, 1000); root._cleanup = () => clearInterval(iv); }
  }  // ---------- Xem trước món hàng: hiện đúng cách nó trông và hoạt động trước khi mua ----------
  const KIND_NOTE = {
    blade: "Vết sáng kéo dài theo ngón tay hoặc con trỏ khi bạn chém trong Chém Hoa Quả, kèm tiếng dao và tiếng chém riêng. Quả bị cắt vẫn có vệt trắng và vết nước ép như bình thường.",
    fruit: "Quả này sẽ bay lên trong trò Chém Hoa Quả. Bạn chọn chém lẫn tất cả quả đã có hoặc chỉ một loại. Quả bị chém sẽ tách đôi và văng nước ép đúng màu.",
    scene: "Nền động phía sau mọi trò chơi. Chỉ là trang trí, không ảnh hưởng điểm số hay chữ trên màn hình.",
    back: "Mặt lưng của các quân bài khi úp trong trò Lật Bài.",
    rain: "Kiểu của các chữ rơi trong trò Mưa Chữ.",
    seal: "Hình con dấu Tốc Ấn hiện ở cuối bài khi bạn trả lời đúng nhanh.",
    pcover: "Nền cho trang cá nhân của bạn: dải đầu trang và họa tiết nền. Mọi người vào xem trang của bạn đều thấy.",
    hammer: "Hình cây búa trong Đập Yêu Quái. Búa lên cấp sắt rồi vàng khi bạn đập đúng liên tiếp, màu sắc sẽ đổi theo.",
    monsters: "Màu của đội yêu quái trong Đập Yêu Quái, Đấu Yêu Quái, Đua Mây, boss cuối bài và Vượt Ải.",
    mascot: "Nhân vật nhỏ hiện ở góc màn hình và đổi nét mặt khi bạn trả lời đúng hoặc sai.",
    sound: "Bộ âm thanh khi bạn trả lời đúng, sai và chạm vào đáp án. Bạn có thể tắt âm thanh trong tab Cá nhân.",
    fx: "Hạt hiệu ứng bay ra khi bạn trả lời đúng.",
    btn: "Hình dạng các nút đáp án, ô chữ và quân xếp trong những trò trắc nghiệm. Màu đúng và sai vẫn giữ nguyên để dễ nhận ra.",
    rate: "Ký hiệu hiện khi chấm kết quả mỗi trò chơi, mỗi bài và ở màn kết quả. Chỉ đổi hình, cách tính điểm không đổi.",
    unit: "Hình dạng các mục (từ vựng, ngữ pháp, bài khóa, hội thoại) treo trong trang Unit. Màu vẫn đổi theo loại bài và sáng lên khi bạn đã ôn.",
    card: "Khung chứa chữ Hán và câu hỏi trong những trò trắc nghiệm.",
    gbg: "Hình nền phía sau khu vực chơi, được phủ một lớp mờ để chữ luôn dễ đọc.",
    skin: "Đổi toàn bộ màu sắc, bo góc và hình nền của ứng dụng. Giao diện cũ vẫn dùng được, bạn đổi lại bất cứ lúc nào.",
  };
  const ITEM_NOTE = {
    chest: "Mua xong rương được cất vào Kho đồ, bạn tự bấm mở khi muốn. Phần thưởng có thể là: XP (khoảng 1/4), vàng 25–75 (khoảng 1/5), Thẻ Siêu XP 15 phút, Thẻ Vàng x2, băng giữ chuỗi hoặc một món đồ trang trí giá đến 250 vàng. Trung bình giá trị gần bằng giá mua, cộng thêm cơ hội trúng đồ hiếm.",
    boost: "Thẻ cất trong Kho đồ. Khi bạn bấm dùng, mọi XP kiếm được trong 30 phút sẽ nhân đôi. Các thẻ cộng dồn thời gian nếu dùng liên tiếp.",
    gold30: "Thẻ cất trong Kho đồ. Khi bạn bấm dùng, số vàng nhận khi học xong mỗi bài trong 30 phút sẽ nhân đôi (không nhân phần thưởng nhiệm vụ).",
    freeze: "Cộng vào số băng của bạn (tối đa 2). Băng tự động dùng khi bạn lỡ nghỉ một ngày để giữ chuỗi, bạn không cần bấm.",
  };
  function shopDemo(it) {
    const k = it.kind, s = it.skin;
    if (k === "intro" || k === "badge") return `<div class="dm-stage av">${Avatar.badgeSvg({ badge: k === "badge" ? s : "khong" })}${Avatar.plateHtml(Avatar.mine(), Core.nick() || "Bạn")}${Avatar.introHtml({ intro: k === "intro" ? s : "khong" })}</div><p class="dm-hint">Hiện ở trang cá nhân của bạn.</p>`;
    if (k === "plate" || k === "flag") return `<div class="dm-stage av">${Avatar.fullHtml({ ...Avatar.mine(), [k]: s }, Core.nick() || "Bạn", "demo")}${Avatar.plateHtml({ ...Avatar.mine(), [k]: s }, Core.nick() || "Bạn")}</div><p class="dm-hint">Hiện ở trang cá nhân của bạn.</p>`;
    if (FULLK.includes(k)) return `<div class="dm-stage av">${Avatar.fullHtml({ ...Avatar.mine(), [k]: s }, Core.nick() || "Bạn", "demo")}</div><p class="dm-hint">Đây là nhân vật của bạn khi mặc món này.</p>`;
    if (FASH.includes(k)) return `<div class="dm-stage av">${Avatar.html({ ...Avatar.mine(), [k]: s }, Core.nick() || "Bạn", "big")}</div><p class="dm-hint">Đây là ảnh đại diện của bạn khi mặc món này. Bạn bè thấy ở trang cá nhân.</p>`;
    if (k === "fruit") return `<div class="dm-stage"><div class="peach demo" data-f="${s}" data-fc="${FRUITS[s].juice}"><div class="fr">${FRUITS[s].svg}</div><span>字</span></div></div><button class="primary" data-a="demo" data-d="slice" data-s="${s}">Chém thử</button>`;
    if (k === "blade") return `<div class="dm-stage bladedemo"><div class="peach demo" style="position:absolute;right:18%;top:26px;width:84px;height:84px" data-f="peach" data-fc="#ff9ab0"><div class="fr">${FRUITS.peach.svg}</div><span>字</span></div></div><button class="primary" data-a="demo" data-d="blade" data-s="${s}">Chém thử</button>`;
    if (k === "scene") return `<div class="dm-stage scenedemo" data-scene="${s}"><span class="dm-hint">Khung cảnh ${esc(it.name)}</span></div>`;
    if (k === "back") { const ch = BACK_CH[s] || "？"; return `<div class="dm-stage dm-cards"><div class="mem"><button class="mcard bk-${s}"><span class="front" style="display:grid">${ch}</span></button><button class="mcard bk-${s} up"><span class="back" style="display:flex"><b>学</b><small>xué</small></span></button></div></div><p class="dm-hint">Trái: úp lại. Phải: sau khi lật.</p>`; }
    if (k === "pcover") return `<div class="dm-stage pcdemo"><div class="pf" ${s === "auto" ? "" : `data-pc="${s}"`} style="--h:30"><div class="pfban"></div><div class="pcface">${Avatar.fullHtml({ ...Avatar.mine() }, Core.nick() || "Bạn", "mini")}</div><p><b>${esc(Core.nick() || "Bạn")}</b></p><p class="note">Trang cá nhân của bạn</p></div></div>`;
    if (k === "seal") return `<div class="dm-stage"><div class="tocan sl-${s}">${[1, 2, 3, 4, 5].map((n) => `<span class="ts-seal ${n <= 4 ? "on" : ""}">${SEAL_GLYPH[s] || "印"}</span>`).join("")}</div></div>`;
    if (k === "rain") return `<div class="dm-stage field rain-${s} raindemo"><div class="drop" style="left:12%;top:14%"><b>学</b><small>học</small></div><div class="drop" style="left:42%;top:46%"><b>水</b><small>nước</small></div><div class="drop" style="left:72%;top:22%"><b>爱</b><small>yêu</small></div></div>`;
    if (k === "hammer") return `<div class="dm-stage hamdemo">${Art.monster(0, "big")}</div><button class="primary" data-a="demo" data-d="swing" data-s="${s}">Đập thử</button>`;
    if (k === "monsters") { const c = { tay: 0, bang: 1, hoa: 2, dem: 3 }[s]; const cols = { tay: ["#c8553d", "#3f8f7b", "#7a5aa6", "#b58a2a"], bang: ["#6aa9d8", "#7fcfd8", "#5a7fc0", "#9db8e8"], hoa: ["#e8602c", "#c8381a", "#f08a1c", "#a8240e"], dem: ["#5a4a7a", "#334466", "#6a3a6a", "#4a4a62"] }[s] || Art.COL[s] || Art.COL.tay; return `<div class="dm-stage monsdemo">${[0, 1, 2, 3].map((i) => `<span class="amon" style="color:${cols[i]}" data-a="demo" data-d="mon">${Art.monSvg(i)}</span>`).join("")}</div><p class="dm-hint">Chạm vào từng yêu quái để xem mặt bị đập.</p>`; }
    if (k === "mascot") return `<div class="dm-stage"><div class="mdemo happy">${Fx.face(s)}</div></div><div class="row" style="justify-content:center"><button data-a="demo" data-d="face" data-s="happy">Đúng</button><button data-a="demo" data-d="face" data-s="cheer">Liên hoàn</button><button data-a="demo" data-d="face" data-s="sad">Sai</button></div>`;
    if (k === "sound") return `<div class="dm-stage dm-sound">${ic("volume-2")}</div><div class="row" style="justify-content:center"><button class="primary" data-a="demo" data-d="snd" data-s="${s}" data-n="ok">Đúng</button><button data-a="demo" data-d="snd" data-s="${s}" data-n="bad">Sai</button><button data-a="demo" data-d="snd" data-s="${s}" data-n="tick">Chạm</button></div>${Fx.muted ? `<p class="dm-hint">Âm thanh đang tắt ở tab Cá nhân.</p>` : ""}`;
    if (k === "fx") return `<div class="dm-stage dm-fx" data-s="${s}"><span class="dm-hint">Chạm nút để xem hiệu ứng</span></div><button class="primary" data-a="demo" data-d="fx" data-s="${s}">Thử hiệu ứng</button>`;
    if (k === "btn") return `<div class="dm-stage"><div id="gm" class="gmdemo" data-sc="demo" data-btn="${s}"><div class="opts" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="opt">cảm ơn</button><button class="opt right">xin chào</button><button class="opt wrong">tạm biệt</button><button class="opt">xin lỗi</button></div></div></div><p class="dm-hint">Xanh là đáp án đúng, đỏ là chọn sai, vẫn giữ nguyên màu.</p>`;
    if (k === "rate") return `<div class="dm-stage ratedemo"><span class="starrow big">${[1, 1, 1, 0, 0].map((o) => RateStyles.svg(s, o)).join("")}</span></div><p class="dm-hint">Đạt thì sáng màu, chưa đạt thì chỉ còn viền mờ.</p>`;
    if (k === "unit") return `<div class="dm-stage unitdemo"><div class="lanterns us-${s}">${[["v", "学", 1], ["g", "", 1], ["r", "", 1], ["t", "", 1]].map(([kd, z, lit], i) => `<span class="lan2 k-${kd} ${lit ? "lit" : ""}" style="--i:${i}"><span class="lbody">${UnitStyles.svg(s, "d" + i)}<span class="lz ${z ? "" : "ic"}">${z || lanIcon(kd === "g" ? "grammar" : kd === "t" ? "talk" : "reading")}</span></span></span>`).join("")}</div></div><p class="dm-hint">Mỗi loại bài một màu.</p>`;
    if (k === "card") return `<div class="dm-stage"><div id="gm" class="gmdemo" data-sc="demo" data-card="${s}"><div class="qbox" style="text-align:center"><div class="big" style="font-size:2.6rem;font-family:var(--hanzi)">谢谢</div><div class="py">xièxie</div></div></div></div>`;
    if (k === "gbg") return `<div class="dm-stage"><div id="gm" class="gmdemo" data-sc="demo" ${s === "khong" ? "" : `data-gbg="1" style="--gbg:${esc(Skins.artUrl(s))};min-height:150px"`}><div class="qbox" style="text-align:center"><div class="big" style="font-size:2rem;font-family:var(--hanzi)">谢谢</div></div><div class="opts" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="opt">cảm ơn</button><button class="opt">xin lỗi</button></div></div></div>`;
    if (k === "skin") { const sk = Skins.SKINS[s], dark = document.documentElement.dataset.theme === "dark", v = typeof sk.vars === "function" ? sk.vars(dark) : sk.vars ? sk.vars[dark ? "d" : "l"] : {}; const art = sk.art && sk.art !== "none" && Skins.ARTS[sk.art] ? Skins.artUrl(sk.art) : "none"; return `<div class="dm-stage skindemo" style="${Object.entries(v).map(([a, b]) => `${a}:${b}`).join(";")};background:linear-gradient(color-mix(in srgb, var(--bg) 55%, transparent), color-mix(in srgb, var(--bg) 55%, transparent)), ${esc(art)} center / cover;color:var(--fg)"><div class="sk-top"><b>Hán Ngữ</b><span class="sk-chip">7 · 1234</span></div><div class="sk-card"><b>谢谢</b><small>cảm ơn</small></div><div class="sk-row"><span class="sk-btn">Học tiếp</span><span class="sk-btn ghost">Luyện tập</span></div></div>`; }
    if (k === "hscene") return `<div class="dm-stage hsdemo">${Hero.sceneHtml(s)}</div>${Hero.NIGHT.includes(s) ? `<p class="dm-hint">Cảnh này luôn là ban đêm.</p>` : `<div class="row todrow"><span class="dm-hint">Xem theo giờ:</span><button data-a="demo" data-d="tod" data-s="dawn">Bình minh</button><button data-a="demo" data-d="tod" data-s="day">Ban ngày</button><button data-a="demo" data-d="tod" data-s="dusk">Hoàng hôn</button><button data-a="demo" data-d="tod" data-s="night">Ban đêm</button></div>`}`;
    return `<div class="dm-stage dm-icon">${ic(it.art || "gift")}</div>`;
  }
  function shopInfo(id, sug) {
    const it = SHOP.find((x) => x.id === id); if (!it) return;
    document.querySelector(".shop-bg")?.remove();
    const bal = Core.coins(), own = owned(it), blk = it.block && it.block(), eq = equipped(it);
    const note = ITEM_NOTE[id] || KIND_NOTE[it.kind] || it.desc;
    let act;
    if (it.kind && own) act = eq ? `<button disabled>Đang dùng</button>` : `<button class="primary" data-a="equip" data-v="${it.id}">Dùng ngay</button>`;
    else { const c = cost(it), pt = partnerOf(it), cb = pt && !owned(pt) && it.price > 0 ? comboCost(it, pt) : 0;
      act = (cb ? `<button class="${bal >= cb ? "primary" : ""}" data-a="combo" data-v="${it.id}" ${bal < cb ? "disabled" : ""}>${ic("coins")} Combo ${cb} vàng (kèm ${esc(pt.name)})</button>` : "") + `<button class="${!cb && bal >= c && !blk ? "primary" : ""}" data-a="buy" data-v="${it.id}" ${bal < c || blk ? "disabled" : ""}>${blk ? esc(blk) : `${ic("coins")} Mua lẻ ${c} vàng`}</button>` + (it.kind === "skin" ? `<button data-a="try" data-v="${it.skin}">${ic("eye")} Xem thử 15 giây</button>` : ""); }
    const el = document.createElement("div"); el.className = "sheet-bg shop-bg";
    el.innerHTML = `<div class="sheet shopinfo"><div class="sheet-h"><b>${esc(it.name)}</b><button class="x" data-a="close">${ic("x")}</button></div>
      ${shopDemo(it)}
      <p class="si-note">${esc(note)}</p>
      <div class="si-meta"><span>${it.price ? `${ic("coins")} ${cost(it)} vàng${cost(it) < it.price ? ` <s>${it.price}</s>` : ""}` : "Miễn phí"}</span><span>Bạn đang có ${bal} vàng</span></div>
      ${(() => { const pt = partnerOf(it); if (own || !pt || it.price <= 0) return ""; const cb = comboCost(it, pt); return owned(pt) ? `<p class="si-sug">Bạn đã có <b>${esc(pt.name)}</b> nên món này được giảm 20% để ăn khớp trọn bộ.</p>` : `<p class="si-sug">${sug ? "Gợi ý: " : ""}Món này ăn khớp với <b>${esc(pt.name)}</b> (${pt.kind === "hscene" ? "cảnh trang đầu" : "giao diện, nền và hiệu ứng"}). Mua cả hai theo combo ${cb} vàng thay vì ${it.price + pt.price} vàng, hoặc mua lẻ từng món.</p>`; })()}
      ${it.kind && it.price > 0 && !own ? `<p class="si-warn">Món đồ trang trí đã mua không đổi lại được, nên bạn hãy xem thử kỹ trước khi mua.</p>` : ""}
      <div class="row">${act}<button data-a="close">Đóng</button></div></div>`;
    document.body.appendChild(el);
    const sc = el.querySelector(".scenedemo"); if (sc) sc.appendChild(Fx.sceneEl(sc.dataset.scene));
    el.addEventListener("click", (e) => {
      if (e.target === el) return el.remove();
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "close") return el.remove();
      if (a === "buy") { el.remove(); return shopBuy(b.dataset.v); }
      if (a === "combo") { el.remove(); return shopCombo(b.dataset.v); }
      if (a === "try") { el.remove(); return trySkin(b.dataset.v); }
      if (a === "equip") { el.remove(); const x = SHOP.find((y) => y.id === b.dataset.v); if (x) { equipItem(x); Core.save(); Fx.play("pop"); viewBack(`Đang dùng ${x.name}.`); } return; }
      if (a !== "demo") return;
      const d = b.dataset.d, r = b.getBoundingClientRect(), stage = el.querySelector(".dm-stage");
      const sr = stage ? stage.getBoundingClientRect() : r, cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2;
      if (d === "slice") {
        const f = el.querySelector(".peach.demo"); f.classList.remove("cut"); f.innerHTML = `<div class="fr">${FRUITS[b.dataset.s].svg}</div><span>字</span>`; void f.offsetWidth;
        splitFruit(f); f.classList.add("cut"); Fx.play("slash"); Fx.burst(cx, cy, "juice", 14, FRUITS[b.dataset.s].juice);
        setTimeout(() => { f.classList.remove("cut"); f.innerHTML = `<div class="fr">${FRUITS[b.dataset.s].svg}</div><span>字</span>`; }, 1100);
      } else if (d === "blade") {
        const f = el.querySelector(".peach.demo"); f.classList.remove("cut"); f.innerHTML = `<div class="fr">${FRUITS.peach.svg}</div><span>字</span>`; void f.offsetWidth;
        Fx.bladeDemo(stage, b.dataset.s, () => { splitFruit(f); f.classList.add("cut"); const fr = f.getBoundingClientRect(); Fx.burst(fr.left + fr.width / 2, fr.top + fr.height / 2, "juice", 12, "#ff9ab0"); });
        setTimeout(() => { f.classList.remove("cut"); f.innerHTML = `<div class="fr">${FRUITS.peach.svg}</div><span>字</span>`; }, 1500);
      } else if (d === "swing") {
        stage.querySelectorAll(".hammer").forEach((h) => h.remove());
        const h = document.createElement("div"); h.className = "hammer l0"; h.innerHTML = window.HammerSkin(b.dataset.s); h.style.cssText = "left:50%;top:6px"; stage.appendChild(h); setTimeout(() => h.remove(), 700);
        const m = stage.querySelector(".amon"); setTimeout(() => { m.classList.add("hurt"); Fx.play("bop"); Fx.burst(cx, cy, "spark", 9); setTimeout(() => m.classList.remove("hurt"), 800); }, 190);
      } else if (d === "mon") { b.classList.toggle("hurt"); Fx.play("bop"); }
      else if (d === "tod") { const h = el.querySelector(".hero3"); if (h) h.dataset.tod = b.dataset.s; }
      else if (d === "face") { const m = el.querySelector(".mdemo"); m.className = "mdemo " + b.dataset.s; Fx.play(b.dataset.s === "sad" ? "bad" : "ok", 3); }
      else if (d === "snd") Fx.demoSound(b.dataset.s, b.dataset.n, 3);
      else if (d === "fx") { const kind = Fx.FXK[b.dataset.s] || "spark"; Fx.burst(cx, cy, kind, 16); Fx.demoSound(shopState().sound || "classic", "ok", 3); }
    });
  }
  function equipItem(it) {
    if (it.vip && (Cloud.tier || 0) < (it.vt || 1)) return;
    const st = shopState();
    if (it.kind === "skin") return useSkin(it.skin);
    st[STATE_KEY[it.kind]] = it.skin;
  }
  function shopBuy(id) {
    const it = SHOP.find((x) => x.id === id); if (!it || (it.block && it.block())) return;
    if (!Core.spendCoins(cost(it))) return viewShop("Bạn chưa đủ vàng.");
    if (id === "chest" || id === "boost" || id === "gold30") { Core.addItem(id === "boost" ? "boost30" : id, 1); Core.save(); Fx.play("fanfare"); return viewShop("Đã cất vào Kho đồ. Bấm nút Kho đồ để dùng khi bạn muốn."); }
    if (id === "freeze") { S.freezes = (S.freezes || 0) + 1; Core.save(); Fx.play("fanfare"); return viewShop("Đã thêm 1 bùa giữ lửa vào Kho đồ (tự dùng khi bạn lỡ nghỉ)."); }
    shopState().own[id] = 1; equipItem(it); Core.save(); Fx.play("fanfare");
    viewShop(`Đã mua ${it.name}${it.kind === "fruit" ? " và chọn chém loại quả này (bấm Trộn tất cả để chém lẫn)" : " và đang dùng"}.`);
    const pt = partnerOf(it); if (pt && it.price > 0 && !owned(pt)) setTimeout(() => shopInfo(pt.id, true), 350);
  }
  function shopCombo(id) {
    const it = SHOP.find((x) => x.id === id), pt = it && partnerOf(it); if (!it || !pt) return;
    if (!Core.spendCoins(comboCost(it, pt))) return viewShop("Bạn chưa đủ vàng.");
    const st = shopState(); st.own[it.id] = 1; st.own[pt.id] = 1;
    const sk = it.kind === "skin" ? it : pt, sc = it.kind === "skin" ? pt : it;
    equipItem(sc); equipItem(sk); Core.save(); Fx.play("fanfare");
    viewShop(`Đã mua combo ${sk.name} và ${sc.name}, đang dùng cả hai.`);
  }

  // ---------- Màn chúc mừng sau mỗi bài: kết quả, nhiệm vụ, rương, streak ----------
  const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const fmtLeft = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const MONTHS_ROW = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  function weekRow() {
    const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const today = Core.dayStr();
    return `<div class="wkrow">${MONTHS_ROW.map((n, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = Core.dayStr(d); return `<div class="${S.days[k] ? "on" : ""} ${k === today ? "now" : ""}"><span>${S.days[k] ? ic("check") : ""}</span><small>${n}</small></div>`; }).join("")}</div>`;
  }
  const questRows = (q) => q.list.map((it, i) => `<div class="qrow ${q.done[i] ? "ok" : ""}"><b>${esc(Core.qLabel(it))}</b><div class="qbar"><i style="width:${Math.min(100, Math.round((q.prog[it.m] / it.goal) * 100))}%"></i><span>${Math.min(q.prog[it.m], it.goal)} / ${it.goal}</span></div><span class="qch">${ic("gift")}<small>+${Core.QREWARD[i]}</small></span></div>`).join("");
  const monthBar = () => { const mi = Core.monthInfo(); return `<div class="qmonth"><b>Nhiệm vụ tháng ${esc(mi.name)}</b><div class="qbar"><i style="width:${Math.min(100, Math.round((mi.pts / mi.goal) * 100))}%"></i><span>${mi.pts} / ${mi.goal}</span></div><small>Đủ ${mi.goal} điểm nhiệm vụ để nhận thêm 20 XP.</small></div>`; };
  const weekBar = () => { const wq = Core.weekQuests(), p = { days: Object.keys(wq.days).length, games: wq.games }; return `<div class="qpanel wkq">${Core.WQ.map((w, i) => `<div class="qrow ${wq.done[i] ? "ok" : ""}"><b>${esc(w.label)}</b><div class="qbar"><i style="width:${Math.min(100, Math.round((p[w.m] / w.goal) * 100))}%"></i><span>${Math.min(p[w.m], w.goal)} / ${w.goal}</span></div><span class="qch">${ic("coins")}<small>+${w.gold}</small></span></div>`).join("")}</div>`; };
  let celT0 = Date.now(), celBar = false;
  new MutationObserver(() => { const has = !!root.querySelector(".gamebar"); if (has && !celBar) celT0 = Date.now(); celBar = has; }).observe(root, { childList: true });
  // Tốc Ấn: trả lời đúng nhiều trong thời gian ngắn thì đóng được nhiều ấn đỏ (tối đa 5), ấn càng nhiều thưởng vàng càng lớn.
  const SEAL_GLYPH = { "mac-dinh": "印", vang: "金", ngoc: "玉", may: "云", lua: "火", bang: "冰", tim: "龙", den: "神" };
  const SEAL_AT = [6, 9, 12, 15, 19], SEAL_GOLD = [0, 6, 12, 20, 30, 45], SEAL_NAME = ["", "Bước chân hành giả", "Ngựa phi nước đại", "Gió cuốn mây bay", "Nhanh như chớp", "Mây bay vạn dặm"];
  function speedSeals(correct, sec) {
    const rate = Math.round((correct / (sec / 60)) * 10) / 10;
    const n = correct < 8 ? 0 : SEAL_AT.filter((t) => rate >= t).length;
    return { n, rate, gold: Math.round(SEAL_GOLD[n] * Math.min(1, correct / 12)), title: SEAL_NAME[n] };
  }
  function celebrate(out, res) {
    if (!out || document.getElementById("cel")) return;
    const pages = [], total = res.total || 0, wrong = Math.max(0, total - res.correct), acc = Math.round((out.acc || 0) * 100);
    const sec = Math.max(1, Math.round((Date.now() - celT0) / 1000));
    if (total > 0) {
      const head = wrong === 0 ? "Không sai câu nào!" : acc >= 80 ? "Làm tốt lắm!" : acc >= 50 ? "Khá ổn, luyện thêm nhé!" : "Cố lên, bạn sẽ làm được!";
      const sub = wrong === 0 ? "Bộ não của bạn đang rất nhạy." : `Bạn đúng ${res.correct}/${total} câu.`;
      pages.push({ cls: "", html: `<div class="cel-seal">${wrong === 0 ? "全" : acc >= 80 ? "优" : "勉"}</div><h2 class="cel-t gold">${head}</h2><p class="cel-s">${sub}</p>
        <div class="cstats"><div class="cs p"><em>经验</em><b>Tổng XP</b><span>${out.xp}</span></div><div class="cs g"><em>准确</em><b>Chính xác</b><span>${acc}%</span></div><div class="cs b"><em>速度</em><b>Tốc độ</b><span>${fmtSec(sec)}</span></div></div>
        ${out.coins ? `<p class="cel-s coinline">${ic("coins")} +${out.coins} vàng${out.goldBoosted ? " (đang x2)" : ""}</p>` : ""}${out.boosted ? `<p class="cel-s">${ic("zap")} Siêu XP x2 đang bật (gốc ${out.base} XP)</p>` : ""}`, btn: "Nhận XP", tag: "stats" });
      const sp = speedSeals(res.correct, sec);
      if (sp.n) { Core.addCoins(sp.gold); S.ui.sealTotal = (S.ui.sealTotal || 0) + sp.n; if (sp.n >= 5) S.ui.seal5 = (S.ui.seal5 || 0) + 1; Core.save(); pages.push({ cls: "", html: `<div class="tocan sl-${(S.ui.shop || {}).seal || "mac-dinh"}">${[1, 2, 3, 4, 5].map((k) => `<span class="ts-seal ${k <= sp.n ? "on" : ""}" style="--d:${(k * 0.22).toFixed(2)}s">${SEAL_GLYPH[(S.ui.shop || {}).seal] || "印"}</span>`).join("")}</div><div class="cel-badge">Tốc Ấn</div><h2 class="cel-t orange">${sp.title}</h2><p class="cel-s">${res.correct} câu đúng trong ${fmtSec(sec)}, tức khoảng ${sp.rate} câu mỗi phút.</p><p class="cel-s coinline">${ic("coins")} +${sp.gold} vàng thưởng tốc độ</p>`, btn: "Nhận thưởng", tag: "seal", sealN: sp.n, sealT: sp.title }); }
    }
    if (out.chests && out.chests.length) {
      pages.push({ cls: "", html: `<h2 class="cel-t orange">+${out.chests.length} điểm nhiệm vụ</h2><div class="qpanel">${questRows(out.q)}</div>${monthBar()}`, btn: "Tiếp tục" });
      out.chests.forEach((c) => pages.push({ cls: "purple", html: `<div class="cel-seal">宝</div><h2 class="cel-t">Rương báu ${c.i + 1}!</h2><p class="cel-s">Bạn nhận được <b>+${c.bonus} XP</b> và <b>+${c.coins} vàng</b>${c.boost ? `<br>và <b>1 Thẻ Siêu XP 15 phút</b>, đã cất vào Kho đồ. Bạn tự bấm dùng khi nào muốn.` : ""}</p>`, btn: c.boost ? "Cất vào Kho đồ" : "Nhận thưởng" }));
    }
    (out.weekly || []).forEach((w) => pages.push({ cls: "purple", html: `<div class="cel-seal">周</div><h2 class="cel-t">Nhiệm vụ tuần hoàn thành!</h2><p class="cel-s">${esc(w.label)}: nhận <b>+${w.gold} vàng</b> và <b>1 Rương bí ẩn</b> (đã cất vào Kho đồ).</p>`, btn: "Nhận thưởng" }));
    (out.ach || []).forEach((a) => pages.push({ cls: "purple", html: `<div class="cel-seal">功</div><h2 class="cel-t">Thành tựu mới: ${esc(a.name)}</h2><p class="cel-s">${esc(a.desc)}. Bạn nhận <b>+${a.gold} vàng</b>${a.item ? ` và <b>${a.item[1]} ${({ chest: "rương bí ẩn", boost15: "thẻ Siêu XP 15 phút", boost30: "thẻ Siêu XP 30 phút", gold30: "thẻ Vàng x2" })[a.item[0]] || "quà"}</b> (đã cất vào Kho đồ)` : ""}.</p>`, btn: "Tuyệt vời", tag: "ach:" + a.id }));
    if (out.monthBonus) pages.push({ cls: "purple", html: `<div class="cel-seal">冠</div><h2 class="cel-t">Hoàn thành nhiệm vụ tháng!</h2><p class="cel-s">Bạn nhận thêm <b>+${out.monthBonus} XP</b>. Tháng sau lại có nhiệm vụ mới.</p>`, btn: "Tuyệt vời", tag: "month" });
    if (out.lost >= 2) pages.push({ cls: "", html: `${Scenes.stage("broken", null, "cel")}<h2 class="cel-t">Chuỗi ${out.lost} ngày đã tắt</h2><p class="cel-s">Lần sau nhớ giữ một lá bùa để che chở. Hôm nay mình nhóm lửa lại từ đầu nhé!</p>`, btn: "Nhóm lửa lại" });
    if (out.pledgeLost) pages.push({ cls: "", html: `${Scenes.stage("broken", null, "cel")}<h2 class="cel-t">Lời thề đã tan</h2><p class="cel-s">Chuỗi bị đứt nên lời thề không hoàn thành. Vào trang Chuỗi ngày học để lập lời thề mới.</p>`, btn: "Tiếp tục" });
    if (out.guarded) pages.push({ cls: "", html: `${Scenes.stage("guard", null, "cel")}<div class="cel-badge">Bùa giữ lửa</div><h2 class="cel-t">Bùa đã che chở ${out.guarded} ngày nghỉ!</h2><p class="cel-s">Ngọn lửa ${out.streak - 1} ngày vẫn cháy. Bạn còn ${S.freezes || 0}/2 bùa.</p>`, btn: "Cảm ơn bùa" });
    if (out.streakUp) { const ms = SK_GOALS.includes(out.streak) && out.streak > 1; pages.push({ cls: "", html: `${Scenes.stage(ms ? "milestone" : out.streak === 1 ? "first" : "up", out.streak, "cel")}<h2 class="cel-t orange">${ms ? "Cột mốc " : ""}${out.streak} ngày liên tiếp!</h2><p class="cel-s">${out.streak === 1 ? "Bắt đầu chuỗi mới. Học mỗi ngày để giữ lửa nhé." : "Bạn đã giữ lửa học hôm nay."}</p>${weekRow()}`, btn: "Tiếp tục", tag: "streak" }); }
    if (out.pledgeWin) { const w = out.pledgeWin; pages.push({ cls: "purple", html: `${Scenes.stage("milestone", null, "cel")}<div class="cel-badge">Lời thề giữ lửa</div><h2 class="cel-t">Giữ đủ ${w.d} ngày, lời thề thành!</h2><p class="cel-s">Bạn nhận <b>+${w.gold} vàng</b>${w.chest ? `, <b>${w.chest} rương bí ẩn</b> (đã cất vào Kho đồ)` : ""}${w.charm ? ", <b>1 bùa giữ lửa</b>" : ""}${w.extra ? `, và <b>+${w.extra} vàng</b> thay cho bùa vì bạn đã đủ 2 bùa` : ""}.<br>Vào trang Chuỗi ngày học để lập lời thề tiếp theo.</p>`, btn: "Nhận thưởng", tag: "pledge" }); }
    if (out.freeze) pages.push({ cls: "", html: `${Scenes.stage("earn", null, "cel")}<div class="cel-badge">Hội Streak</div><h2 class="cel-t">Đủ ${out.streak} ngày, trời ban 1 <span class="blue">bùa giữ lửa</span>!</h2><p class="cel-s">Bùa tự che chở khi bạn lỡ nghỉ một ngày. Bạn đang có ${S.freezes || 0}/2 bùa.</p>`, btn: "Nhận bùa" });
    else if (out.freezeFull) pages.push({ cls: "", html: `${Scenes.stage("full", null, "cel")}<h2 class="cel-t">${out.streak} ngày streak!</h2><p class="cel-s">Bạn đã có đủ 2 bùa giữ lửa, nên lá bùa mới được quy đổi thành <b>+${out.fullGold || 100} vàng</b>.</p>`, btn: "Tiếp tục" });    if (!pages.length) return;
    if (signed()) pages.forEach((p) => {
      if (p.tag === "streak" && SK_GOALS.includes(out.streak)) p.share = ["streak", `Đã cán mốc ${out.streak} ngày streak!`, { n: out.streak }];
      else if (p.tag === "stats" && wrong === 0 && total >= 5) p.share = ["perfect", `Làm đúng ${total}/${total} câu, không sai câu nào!`, {}];
      else if (String(p.tag || "").startsWith("ach:")) { const a = Core.achievements().find((x) => x.id === p.tag.slice(4)); if (a) p.share = ["ach", `Vừa đạt thành tựu "${a.name}"!`, { id: a.id, n: a.name }]; }
      else if (p.tag === "pledge") p.share = ["pledge", `Đã giữ lửa đủ ${out.pledgeWin.d} ngày, hoàn thành lời thề!`, { n: out.pledgeWin.d }];
      else if (p.tag === "seal") p.share = ["seal", `Đạt ${p.sealN} mây Tốc Ấn: ${p.sealT}!`, { n: p.sealN }];
      else if (p.tag === "month") p.share = ["month", `Đã hoàn thành nhiệm vụ tháng ${Core.monthInfo().name}!`, {}];
    });
    const el = document.createElement("div"); el.id = "cel";
    let i = 0;
    const draw = () => { const p = pages[i]; el.className = "cel " + p.cls; el.innerHTML = `<div class="cel-in">${p.html}</div><div class="cel-foot"><div class="cel-dots">${pages.length > 1 ? pages.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("") : ""}</div>${p.share ? `<button class="cel-sec" data-share="1">${ic("share-2")} Chia sẻ với bạn bè</button>` : ""}<button class="cel-btn">${p.btn}</button></div>`; };
    el.addEventListener("click", async (e) => {
      const sh = e.target.closest(".cel-sec");
      if (sh && !sh.disabled) { sh.disabled = true; sh.textContent = "Đang đăng…"; const ok = await shareOut(...pages[i].share); sh.textContent = ok ? "Đã chia sẻ lên bảng tin" : "Chưa đăng được (thiếu biệt danh hoặc chưa bật bảng tin)"; return; }
      if (!e.target.closest(".cel-btn")) return; if (++i >= pages.length) el.remove(); else draw(); });
    draw(); document.body.appendChild(el);
  }
  // Từ ghép từ thành ngữ/tục ngữ (k bắt đầu bằng "cy:"): không ghi vào sổ ôn từ và lấy đáp án nhiễu trong chính danh sách đó
  const recordCore = Core.record, poolCore = Core.poolFor;
  Core.record = (w, ok) => { if (w && String(w.k).startsWith("cy:")) return; return recordCore(w, ok); };
  Core.poolFor = (ws) => (ws && ws[0] && String(ws[0].k).startsWith("cy:") ? ws : poolCore(ws));
  const finishCore = Core.finish;
  // Không còn các trang chúc mừng nối nhau sau khi chơi xong: phần thưởng gộp thành dòng thẻ nhỏ ngay trên trang kết quả của từng trò
  const rewardsInline = (out) => {
    const c = [];
    if (out.xp) c.push(`${ic("zap")} +${out.xp} XP${out.boosted ? " (x2)" : ""}`);
    if (out.coins) c.push(`${ic("coins")} +${out.coins} vàng`);
    if (out.streakUp && out.streak) c.push(`${ic("flame")} Chuỗi ${out.streak} ngày`);
    if (out.ach && out.ach.length) c.push(`${ic("trophy")} ${out.ach.length} thành tựu mới`);
    if (out.chests && out.chests.length) c.push(`${ic("gift")} ${out.chests.length} rương`);
    if (!c.length) return;
    const put = () => { const t = document.querySelector(".rs-info") || document.querySelector(".result"); if (!t || t.querySelector(".rs-rw")) return !!(t && t.querySelector(".rs-rw")); const d = document.createElement("div"); d.className = "rs-rw"; d.innerHTML = c.map((x) => `<span>${x}</span>`).join(""); t.appendChild(d); return true; };
    [300, 900, 1800].forEach((ms) => setTimeout(put, ms));
  };
  Core.finish = (key, gid, res) => { const out = finishCore(key, gid, res); if (!(res && res.quiet)) rewardsInline(out); try { if (window.Cloud && Cloud.logActivity) Cloud.logActivity("lesson"); } catch (e) {} return out; };
  // Người mới: tự tặng một nhân vật ngẫu nhiên làm hình đại diện (đổi lại được trong Cửa hàng như mọi linh vật)
  (() => {
    try {
      const S = Core.S; S.ui = S.ui || {};
      const cur = S.ui.shop || {};
      if (S.ui.avaAuto || (cur.mascot && cur.mascot !== "gautruc") || Object.keys(cur.own || {}).length || (S.xp || 0) >= 200) return;
      const pool = ["gautruc", "bajie", "tangseng", "gautruc", "tho", "cao", "thusinh", "hoathuong", "ngua", "rong"];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const sh = S.ui.shop = S.ui.shop || { own: {} }; sh.own = sh.own || {};
      sh.mascot = pick; sh.own["mascot-" + pick] = true; S.ui.avaAuto = pick; Core.save();
    } catch (e) {}
  })();
  // ---------- Luyện thi HSK và HSKK ----------
  const th = { lv: 0, sk: "", kind: "" };
  const ex = { mode: "mock", level: 0, qs: [], i: 0, ans: {}, chk: {}, end: 0, timer: null, cfg: null, key: "", gid: "", title: "", again: null, res: [] };
  const exFmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const exClear = () => { clearInterval(ex.timer); ex.timer = null; clearTimeout(ex.readTick); };
  const exBest = (key) => ((S.ui.exam || {})[key] || null);
  const exSaveBest = (key, score, pass) => { S.ui.exam = S.ui.exam || {}; if (!S.ui.exam[key] || score > S.ui.exam[key].score) S.ui.exam[key] = { score, pass, date: Core.dayStr() }; };
  const setChips = (act, prefix, key, n) => `<div class="setgrid">${Array.from({ length: n }, (_, i) => { const st = Core.starsOf(key, "s" + (i + 1)); return `<button class="setchip ${st ? "done" : ""}" data-act="${act}" data-v="${prefix}:${i + 1}" aria-label="Bộ ${i + 1}">${i + 1}${st ? `<span class="starrow">${[0, 1, 2].map((k) => sealSvg(k < st)).join("")}</span>` : ""}</button>`; }).join("")}</div>`;
  const doneSets = (keys, n) => keys.reduce((a, k) => a + Array.from({ length: n }, (_, i) => Core.starsOf(k, "s" + (i + 1))).filter(Boolean).length, 0);
  // Đề thi thử chia 3 mức: dễ, trung bình, khó
  const TIER_HINT = ["Câu và từ ngắn, đáp án nhiễu khác xa. Hợp để làm quen.", "Độ khó như giáo trình.", "Câu và từ dài hơn, đáp án nhiễu rất giống nhau. Hợp để thử sức."];
  const mockTiers = (total, act, val, best) => ExamData.TIERS.map((nm, t) => {
    const per = total / 3, chips = Array.from({ length: per }, (_, k) => { const i = t * per + k + 1, b = best(i); return `<button class="setchip mock ${b ? (b.pass ? "pass" : "done") : ""}" data-act="${act}" data-v="${val(i)}" aria-label="Đề ${i}, mức ${nm}">${i}${b ? `<small>${b.score}</small>` : ""}</button>`; }).join("");
    return `<div class="tiername"><b class="tier t${t}">${nm}</b><small>${TIER_HINT[t]}</small></div><div class="setgrid">${chips}</div>`;
  }).join("");
  const typeKey = (lv, id) => `thi#hsk${lv}-${id}`;
  const hkKey = (kind, part) => `thi#hskk-${kind}-${part}`;

  function viewThi() {
    const E = ExamData;
    th.lv = 0; th.sk = ""; th.kind = "";
    const lvCard = (n) => {
      const keys = Object.keys(E.SKILLS).flatMap((s) => { const t = E.typesFor(n, s); return [...t.types, ...t.gram].map((id) => typeKey(n, id)); });
      const total = keys.length * E.SETS, done = doneSets(keys, E.SETS), b = exBest("hsk" + n);
      return `<button class="unit" data-act="thi-lv" data-v="${n}"><span class="ub">${n}</span><span class="ut"><b>HSK ${n}</b><small>${E.MOCKS} đề thi thử · ${total} bộ luyện kỹ năng${done ? ` · đã làm ${done}` : ""}${b ? ` · thi thử tốt nhất ${b.score}` : ""}</small></span><i>${ic("chevron-right")}</i></button>`;
    };
    const hkCard = (k) => {
      const h = E.HSKK[k], keys = E.HSKK_PRACTICE[k].map((p) => hkKey(k, p)), done = doneSets(keys, E.SETS), b = exBest("hskk-" + k);
      return `<button class="unit" data-act="thi-hk" data-v="${k}"><span class="ub">${ic("mic")}</span><span class="ut"><b>HSKK ${esc(h.name)}</b><small>${esc(h.sub)} · ${E.HKMOCKS} đề thi thử · ${keys.length * E.SETS} bộ luyện${done ? ` · đã làm ${done}` : ""}${b ? ` · tốt nhất ${b.score}/100` : ""}</small></span><i>${ic("chevron-right")}</i></button>`;
    };
    show([["Trang chủ", "home"], ["Luyện thi"]], `
      <h2 class="h2">Luyện thi HSK và HSKK</h2>
      <p class="note">Chọn cấp. Mỗi cấp có <b>luyện từng kỹ năng</b> (nghe, đọc, viết, nói, từ vựng, kèm ngữ pháp riêng cho từng phần) và <b>đề thi thử trọn bộ</b> có bấm giờ, chấm điểm. Câu hỏi soạn từ từ vựng, câu và ngữ pháp của giáo trình trong web, không phải đề thi chính thức.</p>
      <h3 class="h3">HSK (thi viết)</h3>
      <div class="unit-list">${[1, 2, 3, 4, 5, 6].map(lvCard).join("")}</div>
      <h3 class="h3">HSKK (thi nói)</h3>
      <div class="unit-list">${Object.keys(E.HSKK).map(hkCard).join("")}</div>
      <p class="note">Mẹo: luyện từng kỹ năng trước, khi quen rồi mới làm đề thi thử trọn bộ trong yên tĩnh và bấm giờ thật.</p>`);
  }
  function viewThiLv(n) {
    const E = ExamData;
    if (n) th.lv = +n;
    n = th.lv; th.sk = "";
    const cfg = E.HSK[n];
    const cnt = (s) => E.partsOf(cfg, s).reduce((x, p) => x + p.n, 0);
    const q = Object.keys(cfg.sec).reduce((a, s) => a + cnt(s), 0);
    const secs = Object.keys(cfg.sec).map((s) => `${E.SEC_NAME[s]} ${cnt(s)}${cnt(s) === 1 ? " bài" : ""}`).join(" · ");
    const mocks = mockTiers(E.MOCKS, "exam-start", (i) => `${n}:${i}`, (i) => exBest(`hsk${n}-m${i}`));
    const sk = Object.entries(E.SKILLS).map(([id, s]) => {
      const t = E.typesFor(n, id), keys = [...t.types, ...t.gram].map((x) => typeKey(n, x)), total = keys.length * E.SETS, done = doneSets(keys, E.SETS);
      return `<button class="unit" data-act="thi-sk" data-v="${id}"><span class="ub">${ic(s.ic)}</span><span class="ut"><b>${esc(s.name)}</b><small>${esc(s.sub)} · ${t.types.length} dạng${t.gram.length ? ` + ${t.gram.length} dạng ngữ pháp` : ""} · ${done}/${total} bộ</small></span><i>${ic("chevron-right")}</i></button>`;
    }).join("");
    show([["Trang chủ", "home"], ["Luyện thi", "thi"], [`HSK ${n}`]], `
      <h2 class="h2">HSK ${n}</h2>
      <h3 class="h3">Đề thi thử trọn bộ</h3>
      <p class="note">${q} câu (${secs}) · ${cfg.min} phút · tối đa ${cfg.total} điểm, đạt từ ${cfg.pass}. Đề chia 3 mức: dễ, trung bình, khó. Con số nhỏ là điểm cao nhất của đề đó.</p>
      ${mocks}
      ${window.Real ? Real.list(n) : ""}
      <h3 class="h3">Luyện từng kỹ năng</h3>
      <p class="note">Mỗi kỹ năng có nhiều dạng bài, mỗi dạng ${E.SETS} bộ ${E.SETN} câu có phản hồi ngay, kèm phần ngữ pháp riêng.</p>
      <div class="unit-list">${sk}</div>
      <h3 class="h3">Ngữ pháp HSK ${n}</h3>
      <div class="unit-list">
        <button class="unit" data-act="thi-gram"><span class="ub">${ic("pen-line")}</span><span class="ut"><b>Tổng hợp ngữ pháp</b><small>Lý thuyết và ví dụ của tất cả điểm ngữ pháp HSK ${n}</small></span><i>${ic("chevron-right")}</i></button>
        <button class="unit" data-act="thi-game" data-v="grammar"><span class="ub">${ic("puzzle")}</span><span class="ut"><b>Trò chơi ngữ pháp</b><small>Xếp câu, bắt lỗi trật tự, điền ngữ pháp</small></span><i>${ic("chevron-right")}</i></button>
      </div>
      <h3 class="h3">Trò chơi HSK ${n}</h3>
      <p class="note">Mỗi lần chơi lấy ngẫu nhiên từ vài bài của HSK ${n}, nên lần nào cũng khác. Có chém hoa quả, đập yêu quái, nổ bóng, ghép chữ, lật bài và nhiều trò khác.</p>
      <div class="unit-list">
        <button class="unit" data-act="thi-game" data-v="vocab"><span class="ub">${ic("gamepad-2")}</span><span class="ut"><b>Trò chơi từ vựng</b><small>Chém Hoa Quả, Đập Yêu Quái, Săn Chữ, Đoán Pinyin, Nổ Bóng, Mưa Chữ, Lật Bài…</small></span><i>${ic("chevron-right")}</i></button>
        <button class="unit" data-act="thi-game" data-v="reading"><span class="ub">${ic("book-open")}</span><span class="ut"><b>Trò chơi bài đọc</b><small>Điền từ, nối câu, ghép hai nửa, nghe và xếp hội thoại, thu âm</small></span><i>${ic("chevron-right")}</i></button>
        <button class="unit" data-act="thi-game" data-v="all"><span class="ub">${ic("swords")}</span><span class="ut"><b>Thử thách tổng hợp</b><small>Vượt ải, đấu boss, ôn đến khi thuộc</small></span><i>${ic("chevron-right")}</i></button>
      </div>`);
  }
  // Trò chơi cho cả cấp: trộn từ vựng, ngữ pháp và bài đọc của vài Unit ngẫu nhiên trong cấp
  function thiGames(n, cat) {
    // Chọn vài Unit ngẫu nhiên; thử lại vài lần để bài đọc có đủ câu ngắn cho các trò đọc theo
    const shortLines = (us) => us.reduce((a, u) => a + ((u.reading && u.reading.texts) || []).reduce((b, t) => b + (t.lines || []).filter((l) => l.zh && l.zh.length >= 3 && l.zh.length <= 30).length, 0), 0);
    const all = Core.units("std", n), rich = all.filter((u) => shortLines([u]) >= 4);
    const us = Core.shuffle(cat === "vocab" || cat === "grammar" || rich.length < 2 ? all : rich).slice(0, n <= 2 ? 3 : 2);
    const seen = new Set(), words = [];
    us.forEach((u) => u.words.forEach((w) => { if (w && w.z && !seen.has(w.z)) { seen.add(w.z); words.push(w); } }));
    nav.track = ""; nav.scope = null; nav.gp = null; nav.thiCat = cat;
    nav.unit = { key: "thi-hsk" + n, label: `HSK ${n} · ${CAT_TITLE[cat]}`, title: "", words, grammar: us.flatMap((u) => u.grammar || []), reading: { texts: us.flatMap((u) => (u.reading && u.reading.texts) || []) } };
    reviewSheet(null, cat);
  }
  function viewThiGram() {
    const n = th.lv, us = Core.units("std", n);
    const pts = us.reduce((a, u) => a + (u.grammar || []).filter((g) => g.d).length, 0);
    const body = us.map((u) => {
      const gs = (u.grammar || []).filter((g) => g.d);
      if (!gs.length) return "";
      return `<h4 class="h4">${esc(u.label)}${u.title ? " · " + esc(u.title) : ""}</h4>` + gs.map((g) => {
        const rule = g.d.r ? g.d.r.split("\n").map((p) => `<p>${esc(p)}</p>`).join("") : `<p class="note">Đang cập nhật phần lý thuyết.</p>`;
        const ex = (g.d.ex || []).map((e) => `<div class="ex" data-act="speak" data-v="${esc(e[0])}"><div class="exz nopy">${esc(e[0])}</div><small>${esc((e[2] || []).join(" "))}</small><small>${esc(e[1])}</small></div>`).join("");
        return `<details class="gdet"><summary><b class="gzh">${esc(g.zh)}</b><small>${esc(g.vi || "")}</small></summary><div class="theory">${rule}</div><div class="exs">${ex}</div></details>`;
      }).join("");
    }).join("");
    show([["Trang chủ", "home"], ["Luyện thi", "thi"], [`HSK ${n}`, "thi-lvx"], ["Ngữ pháp"]], `
      <h2 class="h2">Ngữ pháp HSK ${n}</h2>
      <p class="note">${pts} điểm ngữ pháp, chia theo Unit. Bấm vào từng điểm để xem lý thuyết, bấm câu ví dụ để nghe.</p>
      <div class="row" style="justify-content:flex-start;margin:0 0 8px"><button class="primary" data-act="thi-game" data-v="grammar">${ic("puzzle")} Chơi trò chơi ngữ pháp</button></div>
      ${body}`);
  }
  function viewThiSk(id) {
    const E = ExamData, n = th.lv, s = E.SKILLS[id];
    th.sk = id;
    const t = E.typesFor(n, id);
    const card = (tid) => {
      const ty = E.TYPES[tid], key = typeKey(n, tid);
      return `<div class="tcard2"><div class="tc-h"><b>${esc(ty.name)}</b><small>${esc(ty.how)}</small></div>${setChips("thi-set", `${n}:${tid}`, key, E.SETS)}</div>`;
    };
    show([["Trang chủ", "home"], ["Luyện thi", "thi"], [`HSK ${n}`, "thi-lvx"], [s.name]], `
      <h2 class="h2">HSK ${n} · ${esc(s.name)}</h2>
      <p class="note">Chọn một bộ để làm (${E.SETN} câu). Làm xong có mây và điểm XP. Bộ càng về sau càng ra câu khác.</p>
      <h3 class="h3">Dạng bài</h3>${t.types.map(card).join("")}
      ${t.gram.length ? `<h3 class="h3">Ngữ pháp cho phần ${esc(s.name.toLowerCase())}</h3><p class="note">Các câu lấy từ ví dụ của điểm ngữ pháp trong giáo trình HSK ${n}.</p>${t.gram.map(card).join("")}` : ""}`);
  }
  function viewThiHk(kind) {
    const E = ExamData;
    if (kind) th.kind = kind;
    kind = th.kind;
    const h = E.HSKK[kind], total = h.parts.reduce((a, p) => a + p.n, 0), NM = E.HKMOCKS;
    const mocks = mockTiers(NM, "hskk-mock", (i) => `${kind}:${i}`, (i) => exBest(`hskk-${kind}-m${i}`));
    const part = (p) => { const pt = E.HSKK_PART[p], gram = p === "gsay" || p === "gmake"; return { gram, html: `<div class="tcard2"><div class="tc-h"><b>${esc(pt.name)}</b><small>${esc(pt.how)}</small></div>${setChips("hskk-prac", `${kind}:${p}`, hkKey(kind, p), E.SETS)}</div>` }; };
    const ps = E.HSKK_PRACTICE[kind].map(part);
    show([["Trang chủ", "home"], ["Luyện thi", "thi"], [`HSKK ${h.name}`]], `
      <h2 class="h2">HSKK ${esc(h.name)}</h2>
      <p class="note">${esc(h.sub)}. Thi nói, ghi âm qua micro (cần Chrome hoặc Edge). Phần đọc lại được chấm tự động, các phần nói tự do bạn tự đánh giá.</p>
      <h3 class="h3">Đề thi thử trọn bộ</h3>
      <p class="note">${total} mục (${h.parts.map((p) => `${p.n} ${p.name.replace(/^Phần \d\. /, "").toLowerCase()}`).join(", ")}) · khoảng ${h.min} phút. Con số nhỏ là điểm cao nhất của đề.</p>
      ${mocks}
      <h3 class="h3">Luyện từng phần</h3>${ps.filter((x) => !x.gram).map((x) => x.html).join("")}
      <h3 class="h3">Ngữ pháp trong phần nói</h3><p class="note">Luyện nói theo các điểm ngữ pháp của giáo trình ở cấp tương ứng.</p>${ps.filter((x) => x.gram).map((x) => x.html).join("")}`);
  }

  // ---- Làm bài trắc nghiệm / sắp xếp / gõ chữ ----
  function exStart(v) {
    const [n, no] = String(v).split(":").map(Number), cfg = ExamData.HSK[n];
    exClear();
    Object.assign(ex, { mode: "mock", level: n, no, cfg, qs: ExamData.build(n, no), i: 0, ans: {}, chk: {}, end: Date.now() + cfg.min * 60000, title: `HSK ${n} · Đề ${no} (${ExamData.TIERS[ExamData.tierOf(no, ExamData.MOCKS)]})`, again: null });
    ex.timer = setInterval(() => { if (Core.teach()) ex.end += 1000; const t = document.getElementById("ex-time"); const left = ex.end - Date.now(); if (t) t.textContent = exFmt(left); if (left <= 0) { exClear(); exSubmit(true); } }, 1000);
    exRender();
  }
  function thiSet(v) {
    const [n, type, set] = String(v).split(":"), lv = +n, st = +set, E = ExamData, ty = E.TYPES[type];
    th.lv = lv;
    if (ty.sec === "speak") {
      return hkBegin({ items: E.hskSpeak(lv, type, st), title: `HSK ${lv} · ${ty.name} · Bộ ${st}`, fin: { key: typeKey(lv, type), gid: "s" + st }, again: ["thi-set", v], next: st < E.SETS ? ["thi-set", `${lv}:${type}:${st + 1}`] : null, back: "thi-skx" });
    }
    exClear();
    Object.assign(ex, { mode: "practice", level: lv, type, set: st, qs: E.practice(lv, type, st), i: 0, ans: {}, chk: {}, cfg: null, key: typeKey(lv, type), gid: "s" + st, title: `HSK ${lv} · ${ty.name} · Bộ ${st}`, again: v });
    exRender();
  }
  // Xác nhận 2 lần ngay trên nút (không dùng hộp thoại của trình duyệt, vì có nơi chặn hộp thoại)
  function askTwice(el, text) {
    if (!el) return true;
    if (el.dataset.sure) return true;
    const old = el.innerHTML; el.dataset.sure = "1"; el.textContent = text; el.classList.add("sure");
    setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.innerHTML = old; el.classList.remove("sure"); } }, 3500);
    return false;
  }
  const exAnswered = (q) => (q.type === "order" ? (ex.ans[q.id] || []).length > 0 : q.type === "type" ? !!ExamData.norm(ex.ans[q.id]) : ex.ans[q.id] != null);
  const exSave = () => { const q = ex.qs[ex.i]; if (q && q.type === "type") { const el = document.getElementById("ex-in"); if (el) ex.ans[q.id] = el.value; } };
  function exRender(keep) {
    const q = ex.qs[ex.i], E = ExamData, n = ex.qs.length, ans = ex.ans[q.id], prac = ex.mode === "practice", locked = prac && ex.chk[q.id];
    const ok = locked ? !!E.isOk(q, ans) : null;
    let body;
    if (q.type === "order") {
      const used = ans || [];
      body = `<div class="answer" id="ex-ans">${used.length ? used.map((ti, k) => `<button class="tk" data-act="ex-unpick" data-v="${k}" ${locked ? "disabled" : ""}>${esc(q.toks[ti])}</button>`).join("") : `<span class="ph">Chạm các từ bên dưới để ghép câu</span>`}</div>
        <div class="bank">${q.toks.map((t, ti) => `<button class="tk ${used.includes(ti) ? "used" : ""}" data-act="ex-pick" data-v="${ti}" ${used.includes(ti) || locked ? "disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
    } else if (q.type === "type") {
      body = q.multi
        ? `<textarea id="ex-in" class="exin exta" rows="${q.compose && q.compose.target > 200 ? 14 : 7}" lang="zh" autocomplete="off" autocapitalize="off" spellcheck="false" ${locked ? "disabled" : ""} placeholder="Viết bài bằng chữ Hán vào đây">${esc(ans || "")}</textarea><p class="note" id="ex-cnt"></p>`
        : `<input id="ex-in" class="exin" type="text" lang="zh" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(ans || "")}" ${locked ? "disabled" : ""} placeholder="Gõ chữ Hán vào đây">`;
    } else {
      body = `<div class="opts one">${q.opts.map((o, k) => {
        let cls = ans === k ? "sel" : "";
        if (locked) cls = o.ok ? "right" : ans === k ? "wrong" : "";
        return `<button class="opt ${q.zh ? "long" : ""} ${/[㐀-鿿]/.test(o.label) ? "" : "vi"} ${cls}" data-act="ex-opt" data-v="${k}" ${locked ? "disabled" : ""}>${"ABCDEF"[k]}. ${esc(o.label)}</button>`;
      }).join("")}</div>`;
    }
    const audio = q.say ? `<button class="spk" data-act="ex-play" aria-label="Nghe">${ic("volume-2")}</button>${prac ? "" : `<p class="note">Còn ${Math.max(0, 2 - q.plays)} lần nghe</p>`}` : "";
    const showHint = q.hint && !(q.type === "type" && q.say && !locked);
    const fb = locked ? `<div class="fbk ${ok ? "good" : "low"}"><b>${ok ? "Chính xác!" : "Chưa đúng."}</b>${q.type === "order" || q.type === "type" ? ` Đáp án: <b>${esc(q.ans)}</b><br>${esc((q.why || "").split(": ").slice(1).join(": "))}` : ` ${esc(q.why || "")}`}</div>` : "";
    const last = ex.i >= n - 1;
    let nav;
    if (prac) {
      const need = !locked && (q.type === "order" || q.type === "type");
      nav = `<div class="row">${need ? `<button class="primary" data-act="ex-check" ${exAnswered(q) ? "" : "disabled"}>Kiểm tra</button>` : `<button class="primary" data-act="${last ? "ex-submit" : "ex-nav"}" data-v="1" ${locked ? "" : "disabled"}>${last ? "Xem kết quả" : `Câu sau ${ic("chevron-right")}`}</button>`}</div>`;
    } else {
      nav = `<div class="row"><button data-act="ex-nav" data-v="-1" ${ex.i === 0 ? "disabled" : ""}>${ic("arrow-left")} Câu trước</button>${last ? `<button class="primary" data-act="ex-submit">Nộp bài</button>` : `<button class="primary" data-act="ex-nav" data-v="1">Câu sau ${ic("chevron-right")}</button>`}</div>
        <div class="exgrid">${ex.qs.map((x, k) => `<button class="exn ${k === ex.i ? "cur" : ""} ${exAnswered(x) ? "done" : ""}" data-act="ex-go" data-v="${k}" aria-label="Câu ${k + 1}">${k + 1}</button>`).join("")}</div>`;
    }
    // Bài tóm tắt HSK 6: đoạn văn chỉ hiện trong 10 phút kể từ lúc bấm "Bắt đầu đọc", rồi ẩn (như đề thật, thu lại đề đọc)
    const hide = !prac && q.compose && q.compose.readSec, rmin = hide ? Math.round(q.compose.readSec / 60) : 0;
    let showBlock = q.show ? `<div class="${q.passage ? "zhline passage" : q.zhShow ? "zhline" : "big-vi"}">${esc(q.show)}</div>` : "";
    if (hide) showBlock = !q.readEnd ? `<div class="readgate"><p>Bạn có <b>${rmin} phút</b> để đọc đoạn văn. Hết giờ đoạn văn sẽ ẩn, bạn phải viết lại từ trí nhớ và ghi chú. Thời gian làm bài vẫn chạy.</p><button class="primary" data-act="ex-read">Bắt đầu đọc</button></div>`
      : Date.now() < q.readEnd ? `<p class="note readleft" id="ex-read">Đoạn văn còn hiện: <b>${exFmt(q.readEnd - Date.now())}</b></p>${showBlock}`
      : `<div class="fbk low" id="ex-read">Đã hết ${rmin} phút đọc, đoạn văn đã ẩn. Hãy viết bài tóm tắt từ những gì bạn nhớ.</div>`;
    clearTimeout(ex.readTick);
    if (hide && q.readEnd && Date.now() < q.readEnd) {
      const tick = () => { const el = document.getElementById("ex-read"); if (!el || ex.qs[ex.i] !== q) return; const left = q.readEnd - Date.now(); if (left <= 0) { exSave(); exRender(true); return; } el.innerHTML = `Đoạn văn còn hiện: <b>${exFmt(left)}</b>`; ex.readTick = setTimeout(tick, 500); };
      ex.readTick = setTimeout(tick, 500);
    }
    const secName = q.sec && E.SEC_NAME[q.sec] ? E.SEC_NAME[q.sec] : "";
    root.innerHTML = `<div class="gamebar"><button data-act="exam-exit">${ic("arrow-left")} Thoát</button><span>${esc(prac ? ex.title : `${ex.title} · ${secName}`)}</span>${prac ? "" : `<b id="ex-time" class="extime">${exFmt(ex.end - Date.now())}</b>`}</div>
      <div class="hud"><span>Câu ${ex.i + 1}/${n}</span><span>${prac ? `Đúng: ${ex.qs.filter((x) => ex.chk[x.id] && E.isOk(x, ex.ans[x.id])).length}` : `Đã làm: ${ex.qs.filter(exAnswered).length}`}</span></div>
      ${q.part && !prac ? `<p class="expart"><b>Phần ${q.part.no}</b> · ${q.part.from === q.part.to ? `Câu ${q.part.from}` : `Câu ${q.part.from}–${q.part.to}`}<br>${esc(q.part.name)}</p>` : ""}
      <div class="qbox exq">${audio}${showBlock}${showHint ? `<div class="py">${esc(q.hint)}</div>` : ""}<p class="note">${esc(q.prompt)}</p></div>
      ${body}${fb}${nav}`;
    const ta = q.multi && document.getElementById("ex-in");
    if (ta) { const cnt = () => { const L = [...ta.value].filter((ch) => /[㐀-鿿]/.test(ch)).length, t = q.compose && q.compose.target; const el = document.getElementById("ex-cnt"); if (el) el.textContent = `Đã viết ${L} chữ Hán${t ? ` / khoảng ${t} chữ` : ""}`; }; ta.oninput = cnt; cnt(); }
    if (q.say && q.plays === 0 && !locked) setTimeout(() => exPlay(), 250);
    if (!keep) window.scrollTo(0, 0);
  }
  function exPlay() {
    const q = ex.qs[ex.i], prac = ex.mode === "practice";
    if (!q.say || (!prac && q.plays >= 2)) return;
    q.plays++; stopAudio(); if (q.lines && q.lines.length > 1) Core.speakQueue(q.lines); else Core.speak(q.say);
    if (!prac) { const p = root.querySelector(".qbox .note"); if (p) p.textContent = `Còn ${Math.max(0, 2 - q.plays)} lần nghe`; }
  }
  const exBackAct = () => (ex.mode === "practice" ? "thi-skx" : "thi-lvx");
  function exSubmit(auto) {
    exSave();
    const E = ExamData, prac = ex.mode === "practice";
    if (!prac) { const un = ex.qs.filter((q) => !exAnswered(q)).length; if (!auto && un && !askTwice(root.querySelector('[data-act="ex-submit"]'), `Còn ${un} câu chưa làm, bấm lại để nộp`)) return; }
    exClear(); stopAudio();
    const res = ex.qs.map((q) => ({ q, a: ex.ans[q.id], ok: !!E.isOk(q, ex.ans[q.id]) }));
    const correct = res.filter((r) => r.ok).length;
    ex.res = res;
    if (prac) {
      const r = correct / res.length, st = r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.5 ? 1 : 0;
      const out = Core.finish(ex.key, ex.gid, { correct, total: res.length, stars: st });
      const nxt = ex.set < E.SETS ? `${ex.level}:${ex.type}:${ex.set + 1}` : null;
      root.innerHTML = `<div class="result"><div class="trophy">${ic(st >= 2 ? "trophy" : "target")}</div><h2>${st === 3 ? "Xuất sắc" : st === 2 ? "Tốt lắm" : st === 1 ? "Khá ổn" : "Cần luyện thêm"}</h2>
        <div class="exscore"><b>${correct}</b><span>/ ${res.length} câu đúng</span></div><p>${stars(st)} · +${out.xp} XP</p>
        <div class="row"><button class="primary" data-act="exam-review">Xem lại bài làm</button><button data-act="thi-set" data-v="${ex.again}">Làm lại bộ này</button></div>
        <div class="row">${nxt ? `<button data-act="thi-set" data-v="${nxt}">Bộ tiếp theo</button>` : ""}<button data-act="thi-skx">Về danh sách</button></div></div>`;
      window.scrollTo(0, 0); return;
    }
    const sc = E.scoreOf(ex.cfg, res), g = E.gradeScore(ex.cfg, sc.score), bySec = sc.bySec;
    exSaveBest("hsk" + ex.level, g.score, g.pass); exSaveBest(`hsk${ex.level}-m${ex.no}`, g.score, g.pass);
    const out = Core.finish("exam#hsk" + ex.level, "m" + ex.no, { correct: Math.round(correct / 2), total: res.length, stars: Math.max(1, g.stars) });
    root.innerHTML = `<div class="result"><div class="trophy">${ic(g.pass ? "trophy" : "circle-x")}</div><h2>${g.label}</h2>
      <div class="exscore"><b>${g.score}</b><span>/ ${ex.cfg.total} điểm</span></div>
      <p>${g.pass ? "Bạn đạt mức qua bài thi (từ " + ex.cfg.pass + " điểm)." : "Mức qua bài thi là " + ex.cfg.pass + " điểm. Hãy ôn thêm và thử lại."} · +${out.xp} XP</p>
      <div class="exsec">${Object.entries(bySec).map(([s, v]) => `<div><span>${esc(E.SEC_NAME[s])}</span><div class="exbar"><i style="width:${v.pts}%"></i></div><b>${v.pts}/100</b></div>`).join("")}</div>
      ${res.some((r) => r.q.compose && r.q.compose.band) ? `<p class="note">Bài viết tự do được chấm ước lượng theo thang của Hán Ban (độ dài, độ khớp với đề, dùng đủ từ cho sẵn). Lỗi ngữ pháp và chữ sai cần thầy cô chấm, nên mức tối đa của bài này là 90%. Bấm Xem lại bài làm để xem chi tiết.</p>` : ""}
      <p class="note">Gợi ý: phần nào thấp nhất, hãy vào đúng kỹ năng đó để luyện thêm.</p>
      <div class="row"><button class="primary" data-act="exam-review">Xem lại bài làm</button><button data-act="exam-start" data-v="${ex.level}:${ex.no % E.MOCKS + 1}">Làm đề tiếp theo</button><button data-act="thi-lvx">Về danh sách</button></div></div>`;
    window.scrollTo(0, 0);
  }
  function exReview(onlyWrong) {
    const list = ex.res.map((r, i) => ({ ...r, i })).filter((r) => (onlyWrong ? !r.ok : true));
    // Bài viết tự do: hiện mức chấm ước lượng theo thang chính thống và lý do
    const band = (r) => { const bi = r.q.compose ? ExamData.bandInfo(r.q, r.a) : null; if (!bi) return ""; return `<div class="fbk ${bi.b >= 3 ? "good" : bi.b === 2 ? "mid" : "low"}"><b>Ước lượng theo thang chấm chính thống: ${esc(bi.label)}</b><br>${bi.why.map(esc).join("<br>")}</div><details class="rubric"><summary>Thang chấm của Hán Ban</summary><p>${bi.rubric.map(esc).join("<br>")}</p><p class="note">${esc(bi.caution)}</p></details>`; };
    const mine = (r) => (r.q.type === "order" ? (r.a || []).map((ti) => r.q.toks[ti]).join("") : r.q.type === "type" ? r.a || "" : r.a != null ? r.q.opts[r.a].label : "");
    root.innerHTML = `<div class="gamebar"><button data-act="${exBackAct()}">${ic("arrow-left")} Danh sách</button><span>Xem lại</span></div>
      <div class="row" style="margin-top:0"><button class="${onlyWrong ? "" : "on"}" data-act="exam-review">Tất cả</button><button class="${onlyWrong ? "on" : ""}" data-act="exam-review-wrong">Chỉ câu sai</button></div>
      <div class="exrev">${list.length ? list.map((r) => `<div class="exr ${r.ok ? "ok" : "no"}"><b>Câu ${r.i + 1} · ${r.ok ? "Đúng" : "Sai"}</b>${r.q.show ? `<p class="zhline">${esc(r.q.show)}</p>` : ""}${r.q.say ? `<p class="note">Âm nghe: ${esc(r.q.say)}</p>` : ""}
        <p>Bạn chọn: ${esc(mine(r) || "(chưa làm)")}</p>${r.ok ? "" : `<p>Đáp án: <b>${esc(r.q.type === "order" || r.q.type === "type" ? r.q.ans : r.q.opts.find((o) => o.ok).label)}</b></p>`}
        <small class="note">${esc(r.q.why || "")}</small>${band(r)}</div>`).join("") : `<p class="note">Không có câu sai. Rất tốt!</p>`}</div>`;
    window.scrollTo(0, 0);
  }

  // ---- Thi nói (HSKK và kỹ năng Nói của HSK) ----
  const hk = { items: [], i: 0, pts: [], busy: false, shown: false, last: null, title: "", bestKey: null, fin: null, again: null, next: null, back: "thi" };
  function hkBegin(o) {
    Object.assign(hk, { items: o.items, i: 0, pts: [], busy: false, shown: false, last: null, title: o.title, bestKey: o.bestKey || null, fin: o.fin || null, again: o.again, next: o.next || null, back: o.back || "thi" });
    hskkRender();
  }
  function hskkMockStart(v) {
    const [kind, no] = String(v).split(":"), E = ExamData;
    th.kind = kind;
    hkBegin({ items: E.hskkMock(kind, +no), title: `HSKK ${E.HSKK[kind].name} · Đề ${no} (${E.TIERS[E.tierOf(+no, E.HKMOCKS)]})`, bestKey: [`hskk-${kind}`, `hskk-${kind}-m${no}`], fin: { key: "exam#hskk-" + kind, gid: "m" + no }, again: ["hskk-mock", v], next: +no < E.HKMOCKS ? ["hskk-mock", `${kind}:${+no + 1}`] : null, back: "thi-hkx" });
  }
  function hskkPracStart(v) {
    const [kind, part, set] = String(v).split(":"), E = ExamData, st = +set;
    th.kind = kind;
    hkBegin({ items: E.hskkPractice(kind, part, st), title: `HSKK ${E.HSKK[kind].name} · ${E.HSKK_PART[part].name} · Bộ ${st}`, fin: { key: hkKey(kind, part), gid: "s" + st }, again: ["hskk-prac", v], next: st < E.SETS ? ["hskk-prac", `${kind}:${part}:${st + 1}`] : null, back: "thi-hkx" });
  }
  function hskkRender() {
    const it = hk.items[hk.i], n = hk.items.length;
    const hearOnly = it.part === "retell" || it.part === "answer";
    const textShown = it.part === "repeat" || it.part === "retell" ? hk.shown : true;
    root.innerHTML = `<div class="gamebar"><button data-act="hskk-exit">${ic("arrow-left")} Thoát</button><span>${esc(hk.title)}</span></div>
      <div class="hud"><span>${esc(it.name)}</span><span>${hk.i + 1}/${n}</span></div>
      <div class="qbox"><p class="note">${esc(it.how)}</p>
        ${hearOnly || it.part === "repeat" ? `<button class="spk" data-act="hskk-play" aria-label="Nghe">${ic("volume-2")}</button>` : ""}
        ${textShown && it.part !== "retell" ? `<div class="zhline">${esc(it.zh)}</div>` : ""}
        ${hk.shown && it.vi ? `<div class="py">${esc(it.vi)}</div>` : ""}
        ${it.hint ? `<div class="py">Gợi ý: ${esc(it.hint)}</div>` : ""}
        ${it.part === "retell" && hk.shown ? `<div class="zhline">${esc(it.zh)}</div>` : ""}
      </div>
      ${hk.shown && it.sample && it.part !== "repeat" && it.part !== "read" ? `<div class="fbk good">Câu mẫu: <b>${esc(it.sample)}</b></div>` : ""}
      <div id="hk-res"></div>
      <div class="row">${Speech.supported ? `<button class="primary" data-act="hskk-rec" id="hk-mic">${ic("mic")} Bấm để nói</button>` : ""}<button data-act="hskk-reveal">${it.part === "repeat" || it.part === "retell" ? "Hiện nội dung" : "Xem câu trả lời mẫu"}</button></div>
      <div class="row" id="hk-rate" style="margin-top:6px"><span class="note">Tự đánh giá:</span><button data-act="hskk-rate" data-v="1">Tốt</button><button data-act="hskk-rate" data-v="0.6">Tạm được</button><button data-act="hskk-rate" data-v="0.2">Chưa tốt</button></div>
      <p class="note">${Speech.supported ? "Bấm micro và nói bằng tiếng Trung." : "Trình duyệt này không hỗ trợ chấm giọng nói (cần Chrome hoặc Edge). Bạn hãy nói to và tự đánh giá."}</p>`;
    if (it.part === "repeat" || it.part === "retell" || it.part === "answer") setTimeout(hskkPlay, 300);
  }
  function hskkPlay() { const it = hk.items[hk.i]; stopAudio(); Core.speak(it.zh); }
  async function hskkRec() {
    if (hk.busy) return;
    const it = hk.items[hk.i], btn = document.getElementById("hk-mic"), out = document.getElementById("hk-res");
    hk.busy = true;
    try {
      if (it.part === "repeat" || it.part === "read") {
        const r = await Speech.session(btn, ic("mic") + " Nói lại", it.zh);
        out.innerHTML = `<div class="rres show"><div class="score ${r.score >= 80 ? "good" : r.score >= 60 ? "mid" : "low"}"><b>${r.score}</b><small>điểm</small></div><div class="chk">${r.chars.map((c) => `<span class="${c.ok ? "ok" : "no"}">${esc(c.ch)}</span>`).join("")}</div></div>`;
        hk.last = r.score / 100;
      } else {
        const r = await Speech.session(btn, ic("mic") + " Nói lại", null, 15000);
        out.innerHTML = `<div class="fbk mid">Bạn nói: ${esc(r.text || "(không nghe rõ)")}</div>`;
        hk.shown = true;
      }
    } catch (e) { out.innerHTML = `<div class="fbk low">${esc(Speech.errText(e))}</div>`; }
    hk.busy = false;
    if (it.part !== "repeat" && it.part !== "read") { const extra = document.createElement("div"); extra.className = "fbk good"; extra.innerHTML = it.sample ? `Câu mẫu: <b>${esc(it.sample)}</b>` : `Nội dung gốc: ${esc(it.zh)}`; out.appendChild(extra); }
  }
  function hskkNext(pt) {
    hk.pts[hk.i] = pt; hk.last = null; hk.shown = false;
    if (hk.i < hk.items.length - 1) { hk.i++; return hskkRender(); }
    const sum = hk.pts.reduce((a, b) => a + (b || 0), 0), score = Math.round((sum / hk.items.length) * 100);
    (Array.isArray(hk.bestKey) ? hk.bestKey : hk.bestKey ? [hk.bestKey] : []).forEach((k) => exSaveBest(k, score, score >= 60));
    const st = score >= 85 ? 3 : score >= 70 ? 2 : 1;
    const out = hk.fin ? Core.finish(hk.fin.key, hk.fin.gid, { correct: Math.round(sum), total: hk.items.length, stars: st }) : { xp: 0 };
    const parts = {}; hk.items.forEach((x, i) => { const p = (parts[x.name] = parts[x.name] || { s: 0, n: 0 }); p.n++; p.s += hk.pts[i] || 0; });
    root.innerHTML = `<div class="result"><div class="trophy">${ic(score >= 60 ? "trophy" : "circle-x")}</div><h2>${score >= 85 ? "Xuất sắc" : score >= 70 ? "Khá tốt" : score >= 60 ? "Đạt" : "Cần luyện thêm"}</h2>
      <div class="exscore"><b>${score}</b><span>/ 100 điểm</span></div><p>${stars(st)} · +${out.xp} XP</p>
      <div class="exsec">${Object.entries(parts).map(([nm, v]) => `<div><span>${esc(nm)}</span><div class="exbar"><i style="width:${Math.round((v.s / v.n) * 100)}%"></i></div><b>${Math.round((v.s / v.n) * 100)}%</b></div>`).join("")}</div>
      <p class="note">Điểm phần đọc lại được chấm tự động; các phần nói tự do là điểm bạn tự đánh giá, nên mang tính tham khảo.</p>
      <div class="row"><button class="primary" data-act="${hk.again[0]}" data-v="${hk.again[1]}">Làm lại</button>${hk.next ? `<button data-act="${hk.next[0]}" data-v="${hk.next[1]}">Bộ tiếp theo</button>` : ""}<button data-act="${hk.back}">Về danh sách</button></div></div>`;
  }

  // ---------- Thành ngữ, tục ngữ và truyện ngụ ngôn ----------
  const cy = { tab: "chengyu", py: true, vi: true, q: "", n: 40 };
  const cyq = { items: [], i: 0, ok: 0, key: "", title: "", back: "cy", locked: false };
  const cyPick = (a) => a[Math.floor(Math.random() * a.length)];
  const cyShort = (s) => s.split(/[:：]/)[0];
  const cyNorm = (s) => Core.norm(String(s || "")).toLowerCase();
  const cySearch = () => `<div class="fradd" style="margin:8px 0"><input id="cy-q" type="search" placeholder="Tìm theo chữ Hán, pinyin hoặc nghĩa" value="${esc(cy.q)}" autocomplete="off"></div>`;
  function cyMatch(c) {
    if (!cy.q.trim()) return true;
    const q = cy.q.trim(), nq = cyNorm(q);
    return c.zh.includes(q) || (c.vi || "").toLowerCase().includes(q.toLowerCase()) || (c.more || "").toLowerCase().includes(q.toLowerCase()) || (c.vn || "").toLowerCase().includes(q.toLowerCase()) || cyNorm(c.py).includes(nq);
  }
  // Danh sách thành ngữ / tục ngữ: lọc theo ô tìm kiếm, hiện từng đợt cho nhẹ máy
  function cyListHtml() {
    const D = window.CY;
    if (cy.tab === "tucngu") {
      const list = D.proverbs.filter(cyMatch);
      return `<p class="note">${list.length} câu</p><div class="cylist">${list.slice(0, cy.n).map((p) => `<details class="cyitem"><summary><span class="cyz sm">${esc(p.zh)}</span><small>${esc(p.py)}</small><em>${esc(p.vi)}</em></summary>
          <div class="cyd"><p><b>Tương đương:</b> ${esc(p.vn)}</p><div class="row" style="justify-content:flex-start;margin-top:8px"><button class="rtool" data-act="speak" data-v="${esc(p.zh)}">${ic("volume-2")} Nghe</button></div></div></details>`).join("")}</div>${list.length > cy.n ? `<div class="row"><button data-act="cy-more">Hiện thêm (${list.length - cy.n} câu nữa)</button></div>` : ""}`;
    }
    const list = D.chengyu.filter(cyMatch);
    return `<p class="note">${list.length} thành ngữ</p><div class="cylist">${list.slice(0, cy.n).map((c) => `<details class="cyitem"><summary><span class="cyz">${esc(c.zh)}</span><small>${esc(c.py)}</small><em>${esc(cyShort(c.vi))}</em></summary>
          <div class="cyd"><p><b>Nghĩa:</b> ${esc(c.vi)}</p>${c.more ? `<p><b>Nghĩa khác:</b> ${esc(c.more)}</p>` : ""}${c.lit ? `<p><b>Nghĩa đen:</b> ${esc(c.lit)}</p>` : ""}${c.note ? `<p><b>Ghi chú:</b> ${esc(c.note)}</p>` : ""}
          ${c.ex ? `<div class="cyex" data-act="speak" data-v="${esc(c.ex)}"><span class="zhline">${esc(c.ex)}</span><small>${esc(c.exp)}</small><small>${esc(c.exv)}</small></div>` : ""}
          <div class="row" style="justify-content:flex-start;margin-top:8px"><button class="rtool" data-act="speak" data-v="${esc(c.zh)}">${ic("volume-2")} Nghe</button>${c.story ? `<button class="rtool" data-act="cy-story" data-v="${c.story}">${ic("book-open")} Đọc truyện</button>` : ""}</div></div></details>`).join("")}</div>${list.length > cy.n ? `<div class="row"><button data-act="cy-more">Hiện thêm (${list.length - cy.n} câu nữa)</button></div>` : ""}`;
  }
  function viewCy(tab) {
    if (tab) { if (tab !== cy.tab) { cy.q = ""; cy.n = 40; } cy.tab = tab; }
    const D = window.CY, tabs = `<div class="tabs"><button class="${cy.tab === "chengyu" ? "on" : ""}" data-act="cy-tab" data-v="chengyu">Thành ngữ (${D.chengyu.length})</button><button class="${cy.tab === "tucngu" ? "on" : ""}" data-act="cy-tab" data-v="tucngu">Tục ngữ (${D.proverbs.length})</button><button class="${cy.tab === "truyen" ? "on" : ""}" data-act="cy-tab" data-v="truyen">Truyện (${D.stories.length})</button></div>`;
    let body = "";
    if (cy.tab === "chengyu") {
      body = `<p class="note">Thành ngữ gồm thường 4 chữ, mỗi câu có một ý nghĩa và thường có tích. Bấm vào từng mục để xem nghĩa, giải thích và ví dụ.</p>
        <div class="row stack" style="margin-top:0"><button class="primary" data-act="cy-sheet" data-v="chengyu">${ic("target")} Luyện tập thành ngữ</button><button data-act="cy-arc" data-v="chengyu">${ic("gamepad-2")} Trò chơi vui</button></div>
        ${cySearch()}<div id="cy-list">${cyListHtml()}</div>`;
    } else if (cy.tab === "tucngu") {
      body = `<p class="note">Tục ngữ và câu nói quen thuộc của người Trung Quốc, kèm câu tương đương trong tiếng Việt.</p>
        <div class="row stack" style="margin-top:0"><button class="primary" data-act="cy-sheet" data-v="tucngu">${ic("target")} Luyện tập tục ngữ</button><button data-act="cy-arc" data-v="tucngu">${ic("gamepad-2")} Trò chơi vui</button></div>
        ${cySearch()}<div id="cy-list">${cyListHtml()}</div>`;
    } else {
      body = `<p class="note">Truyện ngụ ngôn ngắn bằng tiếng Trung đơn giản, có pinyin, bản dịch, nghe đọc và bài kiểm tra nhỏ.</p>
        <div class="unit-list">${D.stories.map((s, i) => `<button class="unit" data-act="cy-story" data-v="${s.id}"><span class="ub">${i + 1}</span><span class="ut"><b>${esc(s.zh)} · ${esc(s.vi)}</b><small>${s.lines.length} câu · ${esc(s.py)}</small></span><span class="us">${stars(Core.starsOf("cy#story-" + s.id, "quiz"))}</span></button>`).join("")}</div>`;
    }
    show([["Trang chủ", "home"], ["Thành ngữ và truyện"]], `<h2 class="h2">Thành ngữ, tục ngữ và truyện</h2>${tabs}${body}`);
  }
  function viewStory(id) {
    const s = CY.stories.find((x) => x.id === id);
    const lines = s.lines.map((l, i) => `<div class="rline" data-act="speak" data-v="${esc(l.zh)}"><span class="rz">${rubyLine(l.zh, l.py, [])}</span></div>${cy.vi ? `<p class="stv">${esc(l.vi)}</p>` : ""}`).join("");
    show([["Trang chủ", "home"], ["Thành ngữ và truyện", "cy"], [s.zh]], `
      <div class="item-head"><span class="pic reading">${ic("book-open-text")}</span><div><b>${esc(s.zh)} · ${esc(s.vi)}</b><small>${esc(s.py)}</small></div></div>
      <div class="rtabs"><button class="rtool ${cy.py ? "on" : ""}" data-act="cy-py" data-v="${s.id}">Pinyin</button><button class="rtool ${cy.vi ? "on" : ""}" data-act="cy-vi" data-v="${s.id}">Dịch</button><span class="sp"></span><button class="rtool on" data-act="cy-play" data-v="${s.id}">${ic("volume-2")} Nghe cả truyện</button></div>
      <div class="rcard rd ${cy.py ? "" : "nopy"}">${lines}</div>
      <div class="rtrans"><b>Bài học</b><p class="zhline">${esc(s.moral)}</p><p>${esc(s.moralv)}</p></div>
      <div class="dock"><button class="primary big" data-act="cy-storyquiz" data-v="${s.id}">${ic("target")} Làm bài kiểm tra</button><button class="big" data-act="cy-sgame" data-v="${s.id}">${ic("gamepad-2")} Chơi với truyện này</button></div>`);
  }
  // ---- Luyện tập ----
  function cyQuestions(kind) {
    const D = CY, out = [], K = (arr, n) => Core.shuffle(arr).slice(0, n), CYQ = D.chengyu.filter((c) => c.vi.length <= 70);
    const mk = (prompt, right, wrongs, extra = {}) => { const opts = Core.shuffle([right, ...wrongs]).map((t) => ({ t, ok: t === right })); return { prompt, opts, ...extra }; };
    if (kind === "cy-mean") K(CYQ, 10).forEach((c) => out.push(mk(c.zh, c.vi, K(CYQ.filter((x) => x !== c), 3).map((x) => x.vi), { py: c.py, say: c.zh, why: `${c.zh}: ${c.vi}` })));
    else if (kind === "cy-rev") K(CYQ, 10).forEach((c) => out.push(mk(cyShort(c.vi), c.zh, K(CYQ.filter((x) => x !== c), 3).map((x) => x.zh), { why: `${c.zh} (${c.py}): ${c.vi}`, zhOpts: true })));
    else if (kind === "cy-fill") K(CYQ.filter((c) => c.zh.length === 4), 10).forEach((c) => { const k = Math.floor(Math.random() * 4), ch = c.zh[k], pool = [...new Set(D.chengyu.map((x) => x.zh).join("").split(""))].filter((x) => x !== ch && !c.zh.includes(x)); out.push(mk(c.zh.slice(0, k) + "＿" + c.zh.slice(k + 1), ch, K(pool, 3), { py: cyShort(c.vi), why: `${c.zh} (${c.py}): ${c.vi}`, zhOpts: true })); });
    else if (kind === "pv-half") { const ps = D.proverbs.filter((p) => /[，,]/.test(p.zh)); K(ps, 10).forEach((p) => { const [a, b] = p.zh.split(/[，,]/); out.push(mk(a + "，＿＿＿", b, K(ps.filter((x) => x !== p).map((x) => x.zh.split(/[，,]/)[1]), 3), { py: p.vi, why: `${p.zh}: ${p.vi}`, zhOpts: true })); }); }
    else if (kind === "pv-mean") K(D.proverbs, 10).forEach((p) => out.push(mk(p.zh, p.vi, K(D.proverbs.filter((x) => x !== p), 3).map((x) => x.vi), { py: p.py, say: p.zh, why: `${p.zh}: ${p.vi}` })));
    else if (kind === "cy-listen") K(CYQ, 10).forEach((c) => out.push(mk("Nghe thành ngữ, chọn nghĩa đúng", c.vi, K(CYQ.filter((x) => x !== c), 3).map((x) => x.vi), { say: c.zh, why: `${c.zh} (${c.py}): ${c.vi}` })));
    else if (kind === "cy-hear") K(CYQ, 10).forEach((c) => out.push(mk("Nghe và chọn chữ Hán đúng", c.zh, K(CYQ.filter((x) => x !== c), 3).map((x) => x.zh), { say: c.zh, why: `${c.zh} (${c.py}): ${c.vi}`, zhOpts: true })));
    else if (kind === "cy-pinyin") K(CYQ, 10).forEach((c) => out.push(mk(c.zh, c.py, K(CYQ.filter((x) => x !== c && x.py !== c.py), 3).map((x) => x.py), { say: c.zh, why: `${c.zh} (${c.py}): ${c.vi}` })));
    else if (kind === "cy-miss2") K(CYQ.filter((c) => c.zh.length === 4), 10).forEach((c) => {
      const [a, b] = Math.random() < 0.5 ? [0, 2] : [1, 3], pair = (z) => z[a] + z[b], right = pair(c.zh);
      const wrongs = [...new Set(K(CYQ.filter((x) => x.zh.length === 4 && pair(x.zh) !== right), 12).map((x) => pair(x.zh)))].slice(0, 3);
      const sh = c.zh.split("").map((ch, i) => (i === a || i === b ? "＿" : ch)).join("");
      out.push(mk(sh, right, wrongs, { py: cyShort(c.vi), why: `${c.zh} (${c.py}): ${c.vi}`, zhOpts: true }));
    });
    else if (kind === "cy-ctx") { const ws = D.chengyu.filter((c) => c.ex && c.ex.includes(c.zh)); K(ws, 10).forEach((c) => out.push(mk(c.ex.replace(c.zh, "＿＿＿＿"), c.zh, K(ws.filter((x) => x !== c), 3).map((x) => x.zh), { py: c.exv, why: `${c.ex}: ${c.exv}`, zhOpts: true }))); }
    else if (kind === "cy-tf") K(CYQ, 10).forEach((c) => { const same = Math.random() < 0.5, o = same ? c : K(CYQ.filter((x) => x !== c), 1)[0]; out.push({ prompt: `${c.zh}  =  ${o.vi}`, say: c.zh, opts: [{ t: "Đúng", ok: same }, { t: "Sai", ok: !same }], why: `${c.zh} (${c.py}): ${c.vi}` }); });
    else if (kind === "pv-listen") K(D.proverbs, 10).forEach((p) => out.push(mk("Nghe tục ngữ, chọn nghĩa đúng", p.vi, K(D.proverbs.filter((x) => x !== p), 3).map((x) => x.vi), { say: p.zh, why: `${p.zh}: ${p.vi}` })));
    else if (kind === "pv-vn") K(D.proverbs, 10).forEach((p) => out.push(mk(p.zh, p.vn, K(D.proverbs.filter((x) => x !== p && x.vn !== p.vn), 3).map((x) => x.vn), { py: p.py, say: p.zh, why: `${p.zh}: ${p.vn}` })));
    else if (kind === "pv-vn2") K(D.proverbs, 10).forEach((p) => out.push(mk(p.vn, p.zh, K(D.proverbs.filter((x) => x !== p), 3).map((x) => x.zh), { why: `${p.zh} (${p.py}): ${p.vi}`, zhOpts: true })));
    else if (kind === "pv-first") { const ps = D.proverbs.filter((p) => /[，,]/.test(p.zh)); K(ps, 10).forEach((p) => { const [a, b] = p.zh.split(/[，,]/); out.push(mk("＿＿＿，" + b, a, K(ps.filter((x) => x !== p).map((x) => x.zh.split(/[，,]/)[0]), 3), { py: p.vi, why: `${p.zh}: ${p.vi}`, zhOpts: true })); }); }
    else if (kind === "pv-tf") K(D.proverbs, 10).forEach((p) => { const same = Math.random() < 0.5, o = same ? p : K(D.proverbs.filter((x) => x !== p), 1)[0]; out.push({ prompt: p.zh, py: "Nghĩa: " + o.vi, say: p.zh, opts: [{ t: "Đúng", ok: same }, { t: "Sai", ok: !same }], why: `${p.zh}: ${p.vi}` }); });
    return out;
  }
  const CY_GAMES = {
    chengyu: [["cy-mean", "Chọn nghĩa", "Đọc thành ngữ, chọn nghĩa đúng.", "book-open-text"], ["cy-rev", "Nghĩa, chọn thành ngữ", "Cho nghĩa tiếng Việt, chọn thành ngữ.", "repeat"], ["cy-fill", "Điền chữ còn thiếu", "Thành ngữ bị mất một chữ, điền lại.", "text-cursor-input"], ["cy-miss2", "Điền hai chữ", "Thành ngữ bị mất hai chữ, chọn cặp chữ đúng.", "text-cursor-input"], ["cy-ctx", "Điền vào câu", "Chọn thành ngữ hợp với câu ví dụ.", "messages-square"], ["cy-listen", "Nghe, chọn nghĩa", "Nghe thành ngữ và chọn nghĩa.", "headphones"], ["cy-hear", "Nghe, chọn chữ Hán", "Nghe thành ngữ và chọn chữ Hán đúng.", "headphones"], ["cy-pinyin", "Chọn pinyin", "Nhìn chữ Hán, chọn pinyin đúng.", "languages"], ["cy-tf", "Đúng hay sai", "Thành ngữ và nghĩa có khớp nhau không?", "circle-check"]],
    tucngu: [["pv-half", "Ghép nửa câu", "Cho nửa đầu, chọn nửa sau.", "link"], ["pv-first", "Ghép nửa đầu", "Cho nửa sau, chọn nửa đầu.", "link"], ["pv-mean", "Chọn nghĩa", "Đọc tục ngữ, chọn nghĩa đúng.", "book-open-text"], ["pv-vn", "Tìm câu tương đương", "Chọn câu tục ngữ Việt tương đương.", "repeat"], ["pv-vn2", "Từ tiếng Việt chọn câu Trung", "Cho câu tiếng Việt, chọn tục ngữ Trung tương ứng.", "languages"], ["pv-listen", "Nghe, chọn nghĩa", "Nghe tục ngữ và chọn nghĩa.", "headphones"], ["pv-tf", "Đúng hay sai", "Tục ngữ và nghĩa có khớp nhau không?", "circle-check"]],
  };
  // Trò chơi vui cho thành ngữ, tục ngữ và truyện: dùng lại các trò của giáo trình với "từ" ghép từ thành ngữ/tục ngữ
  const cyWords = (group, n = 16) => {
    const D = window.CY, src = group === "chengyu" ? D.chengyu.filter((c) => c.vi.length <= 60 && c.zh.length <= 8) : D.proverbs.filter((p) => p.zh.length <= 16);
    return Core.shuffle(src).slice(0, n).map((c) => ({ z: c.zh, p: c.py, sv: (group === "chengyu" ? cyShort(c.vi) : c.vi).slice(0, 40), t: "", k: "cy:" + c.zh, lvl: 1, e: "", ev: "", ep: "" }));
  };
  function cyGames(group) {
    nav.track = ""; nav.scope = null; nav.gp = null; nav.thiCat = "vocab";
    nav.unit = { key: "cyg-" + group, label: group === "chengyu" ? "Trò chơi thành ngữ" : "Trò chơi tục ngữ", title: "", words: cyWords(group), grammar: [], reading: null, skip: group === "chengyu" ? ["thinhphong"] : ["thinhphong", "dapquai", "chem", "mua", "nhabothu", "loghep", "bong", "doanpy", "chepchinh"] };
    reviewSheet(null, "vocab");
  }
  function storyGames(id) {
    const s = CY.stories.find((x) => x.id === id);
    nav.track = ""; nav.scope = null; nav.gp = null; nav.thiCat = "reading";
    nav.unit = { key: "cyg-story-" + id, sid: id, label: "Trò chơi: " + s.zh, title: "", words: [], grammar: [], reading: { texts: [{ title: s.zh, lines: s.lines.map((l) => ({ who: "", zh: l.zh, vi: l.vi, py: l.py })) }] } };
    reviewSheet(null, "reading");
  }
  function cySheet(group) {
    document.querySelector(".cy-bg")?.remove();
    const el = document.createElement("div"); el.className = "sheet-bg cy-bg";
    el.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${ic("target")} Luyện tập</b><button class="x" data-a="close">${ic("x")}</button></div><div class="games">${CY_GAMES[group].map(([k, n, d, i]) => `<button class="gbtn" data-a="game" data-g="${k}"><span class="gi">${ic(i)}</span><span><b>${n}</b><small>${d}</small></span><span class="gs">${stars(Core.starsOf("cy#" + k, "quiz"))}</span></button>`).join("")}</div></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el) return el.remove(); const b = e.target.closest("[data-a]"); if (!b) return; if (b.dataset.a === "close") return el.remove(); if (b.dataset.a === "game") { el.remove(); cyStart(b.dataset.g); } });
  }
  function cyStart(kind, items, title, key, back) {
    Object.assign(cyq, { items: items || cyQuestions(kind), i: 0, ok: 0, key: key || "cy#" + kind, title: title || (CY_GAMES.chengyu.concat(CY_GAMES.tucngu).find((g) => g[0] === kind) || [0, "Luyện tập"])[1], back: back || "cy", kind, locked: false });
    cyAsk();
  }
  function cyAsk(fb) {
    const q = cyq.items[cyq.i];
    const crumbs = [["Trang chủ", "home"], ["Thành ngữ và truyện", "cy"], [cyq.title]];
    show(crumbs, `<div class="hud"><span>Câu ${cyq.i + 1}/${cyq.items.length}</span><span>Đúng: ${cyq.ok}</span></div>
      <div class="qbox">${q.say ? `<button class="spk" data-act="speak" data-v="${esc(q.say)}" aria-label="Nghe">${ic("volume-2")}</button>` : ""}<div class="${q.zhOpts || q.say ? "zhline" : "big-vi"}">${esc(q.prompt)}</div>${q.py ? `<div class="py">${esc(q.py)}</div>` : ""}</div>
      <div class="opts one">${q.opts.map((o, k) => `<button class="opt ${q.zhOpts ? "long" : ""} ${fb ? (o.ok ? "right" : fb.k === k ? "wrong" : "") : ""}" data-act="cy-pick" data-v="${k}" ${fb ? "disabled" : ""}>${esc(o.t)}</button>`).join("")}</div>
      ${fb ? `<div class="fbk ${fb.ok ? "good" : "low"}">${fb.ok ? ic("circle-check") + " Đúng rồi!" : ic("circle-x") + " Chưa đúng."} ${esc(q.why || "")}</div><div class="row"><button class="primary" data-act="cy-next">${cyq.i + 1 >= cyq.items.length ? "Xem kết quả" : "Câu tiếp"}</button></div>` : ""}`);
    if (!fb && q.say) setTimeout(() => { stopAudio(); Core.speak(q.say); }, 20);
  }
  function cyPickAns(k) {
    const q = cyq.items[cyq.i], ok = q.opts[k].ok;
    if (ok) cyq.ok++;
    Core.sfx(ok); cyAsk({ ok, k });
  }
  function cyNext() {
    cyq.i++;
    if (cyq.i < cyq.items.length) return cyAsk();
    const total = cyq.items.length, r = cyq.ok / total, st = r >= 0.9 ? 3 : r >= 0.7 ? 2 : 1;
    const out = Core.finish(cyq.key, "quiz", { correct: cyq.ok, total, stars: st });
    show([["Trang chủ", "home"], ["Thành ngữ và truyện", "cy"], ["Kết quả"]], `<div class="result"><div class="trophy">${ic("trophy")}</div><h2>${r >= 0.9 ? "Rất tốt!" : r >= 0.7 ? "Khá lắm!" : "Luyện thêm nhé!"}</h2><div class="big-stars">${stars(st)}</div><p>Đúng <b>${cyq.ok}/${total}</b> · +${out.xp} XP</p>
      <div class="row"><button class="primary" data-act="cy-again">Chơi lại</button><button data-act="cy">Về danh sách</button></div></div>`);
  }
  function storyQuiz(id) {
    const s = CY.stories.find((x) => x.id === id), D = CY, K = (arr, n) => Core.shuffle(arr).slice(0, n);
    const mk = (prompt, right, wrongs, why, zhOpts) => ({ prompt, opts: Core.shuffle([right, ...wrongs]).map((t) => ({ t, ok: t === right })), why, zhOpts });
    const items = [
      mk(`Truyện “${s.zh}” muốn nói điều gì?`, s.moralv, K(D.stories.filter((x) => x.id !== id).map((x) => x.moralv), 3), `${s.moral}: ${s.moralv}`),
      mk(`Thành ngữ của truyện này là gì?`, s.zh, K(D.stories.filter((x) => x.id !== id).map((x) => x.zh), 3), `${s.zh}: ${s.vi}`, true),
      mk(`Câu “${s.lines[0].zh}” có nghĩa là gì?`, s.lines[0].vi, K(D.stories.filter((x) => x.id !== id).map((x) => x.lines[0].vi), 3), `${s.lines[0].zh}: ${s.lines[0].vi}`),
    ];
    cyq.sid = id;
    cyStart("story", items, s.zh, "cy#story-" + id, "cy");
  }

  // ---------- Xử lý bấm ----------
  // Mở thẳng một Unit (ii rỗng) hoặc một mục học trong Unit; dùng cho tab Lộ trình (js/road.js), giữ nguyên tab đang đứng để nút quay lại về đúng chỗ
  async function openAt(track, level, ui, ii) {
    if (track === "new") await Core.ensureLevel(level);
    const us = Core.units(track, level); if (!us[ui]) return;
    if (!Gate.unitOk(level, ui, Core.levelLabel(level))) return;
    nav.track = track; nav.level = level; nav.units = us; nav.ui = ui; nav.unit = us[ui]; nav.items = Core.unitItems(nav.unit); nav.scope = null;
    if (ii == null || ii < 0) return viewUnit();
    nav.ii = Math.min(ii, nav.items.length - 1); viewItem();
  }
  const itemDone = (u, it) => { const L = (S.ui.lrn || {})[itemKey(u, it)]; return itemStars(u, it) > 0 || !!(L && L.n > 0); };
  const actions = {
    home: () => backRoot(),
    "tab-root": () => backRoot(),
    quests: () => viewQuests(),
    "full-menu": () => fullMenu(),
    "bar-full": () => { const d = document, de = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else (de.requestFullscreen || de.webkitRequestFullscreen).call(de); } catch (e) {} },
    "bar-menu": () => barMenu(),
    "bar-dict": () => barDict(),
    tab: (v) => { nav.fromRoad = false; curTab = v; forceTop = true; TAB_ROOT[v](); },
    continue: async () => {
      const l = S.ui.last; if (!l) return;
      nav.track = l.track; nav.level = l.level;
      if (nav.track === "new") await Core.ensureLevel(nav.level);
      nav.units = Core.units(nav.track, nav.level); nav.ui = l.ui; nav.unit = nav.units[l.ui];
      if (!nav.unit) return viewHome();
      nav.items = Core.unitItems(nav.unit); nav.ii = Math.min(l.ii, nav.items.length - 1); nav.scope = null; viewItem();
    },
    "nick-edit2": () => { const v = prompt("Biệt danh hiển thị trên bảng xếp hạng (2–16 ký tự, không trùng người khác):", Core.nick()); if (v && v.trim().length >= 2) (Cloud.user ? Cloud.renameNick(v) : Cloud.trySetNick(v)).then(() => viewMe()).catch((e) => alert(e.message)); },
    track: (v) => { nav.track = v; S.ui.track = v; Core.save(); viewLevels(); },
    levels: viewLevels,
    level: (v) => { nav.level = +v; viewUnits(); },
    units: viewUnits,
    unit: (v) => { if (nav.track && !Gate.unitOk(nav.level, +v, Core.levelLabel(nav.level))) return; nav.ui = +v; nav.unit = nav.units[nav.ui]; viewUnit(); },
    "unit-top": viewUnit,
    item: (v) => { nav.ii = +v; nav.scope = null; viewItem(); },
    "item-nav": (v) => { nav.ii = Math.max(0, Math.min(nav.items.length - 1, nav.ii + +v)); viewItem(); },
    "review-item": () => reviewSheet(nav.items[nav.ii]),
    "ontap-item": () => ontapSheet(),
    "vq-open": () => { const u = nav.unit, it = nav.items[nav.ii]; if (!window.GramLab || !GramLab.custom || !it || !it.words) return; GramLab.custom({ fixed: true, key: itemKey(u, it), title: it.title, words: it.words, lrnKey: itemKey(u, it), back: viewItem, head: nav.track ? [...baseCrumbs(), [u.label, "unit-top"], [it.title, "learn-back"]] : [["Trang chủ", "home"], ["Sổ sai", "unit-top"], [it.title, "learn-back"]] }); },
    "review-unit": () => reviewSheet(null),
    "fc-unit": () => { const u = nav.unit; if (typeof Flash !== "undefined" && u && u.words) Flash.start(Core.shuffle ? Core.shuffle(u.words.slice()) : u.words.slice(), u.label + (u.title ? " · " + u.title : ""), "fc-back-unit"); },
    "fc-back-unit": () => { if (nav.unit) viewUnit(); else actions.tab("learn"); },
    "doc-open": () => docSheet(),
    "gl-open": (v) => { const u = nav.unit, it = nav.items[nav.ii]; if (window.GramLab && it && it.type === "grammar") GramLab.open(u.grammar[it.gi].zh, u.level, v); },
    "rd-scroll": () => { const el = root.querySelector(".rd"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); },
    "rdl-start": (v) => { const u = nav.unit, it = nav.items[nav.ii]; if (!window.RdLab || !it) return; RdLab.open({ u, it, back: viewItem, crumbs: nav.track ? [...baseCrumbs(), [u.label, "unit-top"], [it.title, "rdl-back"]] : [["Trang chủ", "home"], ["Sổ sai", "unit-top"], [it.title, "rdl-back"]] }, v); },
    "rd-done": () => { const it = nav.items[nav.ii], LR = S.ui.lrn || (S.ui.lrn = {}), k = itemKey(nav.unit, it); LR[k] = { n: ((LR[k] && LR[k].n) || 0) + 1, best: (LR[k] && LR[k].best) || 0, t: Date.now() }; Core.save(); viewItem(); toast("Đã ghi nhận bạn đọc xong bài này."); },
    "learn-item": () => {
      const it = nav.items[nav.ii]; if (!window.Study || !it || !it.words) return;
      // Bấm Học: đọc lý thuyết từng từ trước (loại từ, Hán Việt, nghĩa, ví dụ), xong mới luyện
      if (window.VLesson && !nav.skipRead) {
        const u = nav.unit;
        return VLesson.open({ it, btLine, back: viewItem, go: () => { nav.skipRead = true; try { AppKit.actions["learn-item"](); } finally { nav.skipRead = false; } },
          crumbs: nav.track ? [...baseCrumbs(), [u.label, "unit-top"], [it.title, "learn-back"], ["Đọc từ mới"]] : [["Trang chủ", "home"], ["Sổ sai", "unit-top"], [it.title, "learn-back"], ["Đọc từ mới"]] });
      }
      // Phạm vi đã học: các cấp trước + các Unit trước + các mục từ vựng đến mục này của Unit hiện tại
      const known = new Set();
      try {
        if (nav.track) { for (let l = 1; l < nav.level; l++) Core.units(nav.track, l).forEach((x) => x.words.forEach((w) => known.add(w.z))); nav.units.slice(0, nav.ui).forEach((x) => x.words.forEach((w) => known.add(w.z))); nav.items.slice(0, nav.ii + 1).forEach((i) => (i.words || []).forEach((w) => known.add(w.z))); }
      } catch (e) { /* không có phạm vi thì chỉ dùng từ của mục này */ }
      Study.learn(it.words, { title: it.title, key: itemKey(nav.unit, it), known: [...known] });
    },
    "learn-back": () => viewItem(),
    "review-again": () => (cleanup(), String(nav.unit.key).startsWith("cyg-story-") ? storyGames(nav.unit.sid) : String(nav.unit.key).startsWith("cyg-") ? cyGames(nav.unit.key.slice(4)) : isThi() ? thiGames(th.lv, nav.thiCat) : String(nav.unit.key).startsWith("daily") ? backRoot() : reviewSheet(nav.scope)),
    "thi-game": (v) => thiGames(th.lv, v),
    "thi-gram": () => viewThiGram(),
    "game-back": goBack,
    "game-help": (v) => gameHelp(v),
    multi: openMulti,
    daily: startDaily,
    srs: startSrs,
    hz: (v, el) => hzOpen(v, el.dataset.p || "", el.dataset.m || ""),
    skin: (v) => { if (skinLocked(v)) return trySkin(v); useSkin(v); invRefresh(); },
    fx: (v) => { Skins.setFx(v); invRefresh(); },
    "inv-tab": (v) => { invUi.tab = v; invUi.hover = ""; Object.keys(invUi.page).forEach((k) => { if (k.indexOf(v + "|") === 0) delete invUi.page[k]; }); viewInv(); updateStage(); },
    // Chọn hoặc bỏ một món: giữ nguyên trang đang xem, nhóm đang mở và vị trí cuộn (chỉ về trang 1 khi đổi tab hoặc nhóm)
    "inv-pick": (v) => { const y = window.scrollY, tb = invUi.tab, sb = invUi.sub[tb], key = tb + "|" + sb, pg = invUi.page[key] || 0; invToggle(v); invUi.tab = tb; invUi.sub[tb] = sb; invUi.page[key] = pg; renderMain(); window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); },
    "inv-sub": (v) => { invUi.sub[invUi.tab] = v; invUi.page[invUi.tab + "|" + v] = 0; renderMain(); },
    "inv-page": (v) => { invUi.page[invUi.tab + "|" + invUi.sub[invUi.tab]] = +v; renderMain(); },
    "inv-sel": (v) => { const [ty, key] = v.split(":"); invUi.sel[ty] = key; renderMain(); },
    kmirror: (v) => { invUi.mirror = v; try { localStorage.setItem("tdgame.mirror", v); } catch (e) {} updateStage(); },
    kmini: () => { invUi.mini = !invUi.mini; try { localStorage.setItem("tdgame.invmini", invUi.mini ? "1" : "0"); } catch (e) {} const st = root.querySelector(".kst"); if (st) { st.classList.toggle("mini", invUi.mini); const b = st.querySelector(".kmini-b"); if (b) b.textContent = invUi.mini ? "Phóng to" : "Thu nhỏ"; } updateStage(); },
    "inv-char": () => { invUi.tab = "fash"; invUi.hover = ""; viewInv(); },
    "fx-toggle": () => { Skins.setFx(Skins.pref().fx === "none" ? "auto" : "none"); invRefresh(); },
    "inv-look": () => { invUi.tab = "look"; viewInv(); },
    preset: (v) => { Skins.setPreset(+v); invRefresh(); },
    round: (v) => { Skins.setRound(+v); invRefresh(); },
    "cc-reset": () => { Skins.resetCustom(); invRefresh(); },
    bg: (v) => { Skins.setArt(v); invRefresh(); },
    "bg-pick": () => document.getElementById("bg-file").click(),
    guide: (v) => Guide.choose(v),
    tour: () => { curTab = "learn"; viewHome(); setTimeout(() => tourStart(true), 250); },
    thi: () => { if (Gate.thiOk()) viewThi(); },
    "so-tab": (v) => viewSocial(v),
    "so-msg": () => viewSocial("msg"),
    "msg-new": async () => {
      const el = root.querySelector("#msg-nick"), n = el ? el.value.trim() : "", note = root.querySelector("#msg-note"); if (!n) { if (note) note.textContent = "Hãy nhập biệt danh."; return; }
      try {
        const f = await Cloud.friends(), hit = f.friends.find((x) => String(x.nick).toLowerCase() === n.toLowerCase());
        if (hit) return viewChat(hit.id, hit.nick);
        const r = await Cloud.addFriend(n);
        if (note) note.textContent = r.accepted ? `Hai bạn đã thành bạn bè với ${r.nick}. Bấm Nhắn tin lần nữa để trò chuyện.` : `Chưa là bạn bè nên mình đã gửi lời mời tới ${r.nick}. Khi bạn ấy chấp nhận là nhắn tin được.`;
      } catch (e) { if (note) note.textContent = Cloud.errText(e); }
    },
    "so-quick": (v) => { const el = root.querySelector("#so-text"); if (el) el.value = QUICK[+v]; },
    "so-post": () => { const el = root.querySelector("#so-text"), txt = el ? el.value.trim() : ""; if (!txt) { frMsg = "Hãy nhập nội dung."; return loadFeed(); } soDo(() => Cloud.post("text", txt), "Đã đăng lên bảng tin."); },
    "so-like": (v) => { const [id, on] = v.split(":"); soDo(() => Cloud.like(+id, on === "1"), ""); },
    "so-cm-toggle": (v) => { const id = +v; if (cmOpen.has(id)) cmOpen.delete(id); else cmOpen.add(id); loadFeed().then(() => root.querySelector(`#cm-${id}`)?.focus()); },
    "so-cm": (v) => { const el = root.querySelector(`#cm-${v}`), txt = el ? el.value.trim() : ""; if (!txt) return; cmOpen.add(+v); soDo(() => Cloud.comment(+v, txt), ""); },
    "so-cdel": (v, el) => { if (!askTwice(el, "Bấm lại để xóa")) return; soDo(() => Cloud.delComment(+v), ""); },
    "share-look": async () => {
      if (!signed()) return toast("Cần đăng nhập và đặt biệt danh để khoe tạo hình lên bảng tin.", { label: "Đăng nhập", fn: () => actions.account && actions.account() });
      try { await Cloud.post("look", "Khoe tạo hình mới của mình!", { look: Avatar.pack(Avatar.mine()) }); toast("Đã đăng tạo hình của bạn lên Blog để bạn bè xem, thả tim và bình luận.", { label: "Xem bảng tin", fn: () => { curTab = "social"; viewSocial("feed"); } }, 7000); }
      catch (e) { toast(Cloud.errText(e)); }
    },
    "ach-share": async (v, el) => { const a = Core.achievements().find((x) => x.id === v); if (!a) return; el.disabled = true; const ok = await shareOut("ach", `Vừa đạt thành tựu "${a.name}"!`, { id: a.id, n: a.name }); el.textContent = ok ? "Đã đăng" : "Chưa đăng được"; },
    "so-del": (v, el) => { if (!askTwice(el, "Bấm lại để xóa")) return; soDo(() => Cloud.deletePost(+v), "Đã xóa bài."); },
    "chat-open": (v) => { const i = v.indexOf(":"); viewChat(v.slice(0, i), v.slice(i + 1)); },
    "chat-send": () => { const el = root.querySelector("#chat-in"), txt = el ? el.value.trim() : ""; if (!txt) return; el.value = ""; chatSend(txt, "text"); },
    "chat-nudge": () => chatSend("Nhắc bạn học bài hôm nay nhé!", "nudge"),
    "chat-gift": async () => { const note = root.querySelector("#chat-note"); try { if (await Cloud.giftedToday(ch.id)) { if (note) note.textContent = "Hôm nay bạn đã tặng quà cho bạn ấy rồi, mai tặng tiếp nhé."; return; } } catch (e) {} chatSend("boost", "gift"); },
    "chat-claim": async (v) => { const note = root.querySelector("#chat-note"); try { if (await Cloud.claimGift(+v)) { Core.addItem("boost15", 1); Core.save(); if (note) note.textContent = "Đã nhận 1 Thẻ Siêu XP 15 phút, cất vào Kho đồ. Bạn tự bấm dùng khi muốn."; } } catch (e) { if (note) note.textContent = Cloud.errText(e); } chatLoad(true); },
    shop: () => viewShop(),
    inv: () => viewInv(),
    "inv-use": (v) => activateItem(v),
    "shop-buy": (v) => shopBuy(v),
    donate: () => donateSheet(),
    "shop-fash": () => { shopUi.tab = "fash"; fitUi.try = {}; viewShop(); },
    "fash-cat": (v) => { fashUi.cat = v; viewShop(); },
    "fit-try": (v) => { const it = SHOP.find((x) => x.id === v); if (!it) return; if (fitUi.try[it.kind] === it.skin) delete fitUi.try[it.kind]; else fitUi.try[it.kind] = it.skin; fitRefresh(); },
    "fit-untry": (v) => { delete fitUi.try[v]; fitRefresh(); },
    "fit-reset": () => { fitUi.try = {}; fitRefresh(); },
    "fit-mini": () => { fitUi.mini = !fitUi.mini; try { localStorage.setItem("tdgame.fitmini", fitUi.mini ? "1" : "0"); } catch (e) {} fitRefresh(); const f = root.querySelector(".fit"); if (f) f.classList.toggle("mini", fitUi.mini); },
    "fit-hide": () => {   // 2026-11-23: chỉ cởi những món đang mặc; món nào vốn không mặc thì không thêm chip "Tay không", "Không bóng bay"…
      const mine = Avatar.mine(); let n = 0;
      ["hat", "glass", "robe", "wing", "pet", "hand", "balloon", "aura", "prop", "plate", "flag", "badge", "intro"].forEach((k) => { if (mine[k] && mine[k] !== Avatar.DEF[k]) { fitUi.try[k] = Avatar.DEF[k]; n++; } else delete fitUi.try[k]; });
      if (!n) toast("Bạn đang không mặc món nào."); fitRefresh(); },
    "fit-apply": () => { const list = fitItems(), cost = list.filter((i) => !owned(i)).reduce((t, i) => t + i.price, 0); if (!list.length) return; if (list.some((i) => i.vip && (Cloud.tier || 0) < (i.vt || 1))) return viewBack("Món có nhãn gói chỉ dành cho người có gói tương ứng. Bạn bỏ món đó ra rồi mặc tiếp nhé."); if (cost > Core.coins()) return viewBack(`Chưa đủ vàng: cần ${cost} vàng cho các món chưa có.`); if (cost) Core.spendCoins(cost); list.forEach((i) => { if (!owned(i)) shopState().own[i.id] = 1; equipItem(i); }); Core.save(); fitUi.try = {}; Fx.play("fanfare"); viewBack(`Đã mặc ${list.length} món${cost ? `, tốn ${cost} vàng` : ""}.`); },
    "tint-set": (v) => { const [slot, c] = String(v).split("|"); if (window.Tint) Tint.set(slot, c || ""); if (root.querySelector(".invtabs")) invRefresh(); else viewShop(); },
    "tint-hue": (v) => { const [slot, d] = String(v).split("|"); if (window.Tint) Tint.setHue(slot, +d || 0); invRefresh(); },
    "emo-set": (v) => { const [k, id] = v.split(":"); shopState()[k] = id; Core.save(); viewShop(); },
    "act-set": (v) => { const [k, id] = v.split(":"); shopState()[k] = id; Core.save(); viewShop(); },
    "emo-buy": (v) => { const e = Fx.EMOTES.find((x) => x[0] === v); if (!e || !Core.spendCoins(e[2])) return viewShop("Bạn chưa đủ vàng."); shopState().own["emote-" + v] = 1; Core.save(); Fx.play("fanfare"); viewShop(`Đã mua biểu cảm ${e[1]}.`); },
    "act-buy": (v) => { const e = ACT_LIST.find((x) => x[0] === v); if (!e || !Core.spendCoins(e[2])) return viewShop("Bạn chưa đủ vàng."); shopState().own["act-" + v] = 1; Core.save(); Fx.play("fanfare"); viewShop(`Đã mua động tác ${e[1]}.`); },
    "shop-equip": (v) => { const it = SHOP.find((x) => x.id === v); if (it && owned(it)) { equipItem(it); Core.save(); viewShop(`Đang dùng ${it.name}.`); } },
    "shop-info": (v) => shopInfo(v),
    "shop-tab": (v) => { shopUi.tab = v; viewShop(); },
    "shop-sec": (v) => { shopUi.sec[shopUi.tab] = v; viewShop(); },
    "shop-rar": (v) => { shopUi.rar = v || ""; viewShop(); },
    "shop-fruit": (v) => { shopState().fruit = v; Core.save(); viewShop(v === "mix" ? "Sẽ chém lẫn tất cả các loại quả bạn có." : `Chỉ chém ${FRUITS[v].name}.`); },
    "shop-go": (v) => { shopUi.tab = v; viewShop(); },
    "sfx-toggle": () => { Fx.toggleMute(); viewMe(); },
    streak: () => { sk.ym = ""; viewStreak(); },
    "sk-tab": (v) => viewStreak(v),
    "sk-pledge": (v) => { if (Core.setPledge(+v)) { Fx.play("fanfare"); } viewStreak(); },
    "sk-pledge-x": () => { Core.clearPledge(); viewStreak(); },
    "sk-scene": (k) => {
      const T = { first: ["Nhóm lửa", "Ngày đầu tiên: hai tia lửa chạm nhau và nhóm thành ngọn lửa học."], up: ["Giữ lửa", "Hiện khi bạn học xong bài đầu tiên của ngày."], calm: ["Ngủ ngon", "Hôm nay bạn đã học xong, ngọn lửa ngủ yên tới mai."], risk: ["Gió thổi", "Hôm nay chưa học: lửa lung lay, nhắc bạn chơi 1 ải."], guard: ["Bùa che chở", "Bạn lỡ nghỉ, bùa giữ lửa tự bay xuống che cho chuỗi không đứt."], earn: ["Bùa từ trời", "Đủ 7 ngày liên tiếp, trời ban thêm 1 bùa."], milestone: ["Cột mốc", "Đạt mốc 3, 7, 14, 30... ngày thì có pháo hoa."], broken: ["Lửa tắt", "Nghỉ quá lâu mà không có bùa, chuỗi bị đứt."], restore: ["Thắp lại", "Bấm Phục hồi chuỗi: bùa cháy lên và thắp lại ngọn lửa."], full: ["Đủ bùa", "Đã có 2 bùa, bùa dư đổi thành vàng."] }[k] || ["", ""];
      const el = document.createElement("div"); el.id = "cel"; el.className = "cel";
      el.innerHTML = `<div class="cel-in">${Scenes.stage(k, k === "up" ? Core.streakInfo().streak : null, "cel")}<h2 class="cel-t orange">${T[0]}</h2><p class="cel-s">${T[1]}</p></div><div class="cel-foot"><button class="cel-btn">Đóng</button></div>`;
      el.addEventListener("click", (e) => { if (e.target.closest(".cel-btn")) el.remove(); }); document.body.appendChild(el);
    },
    "sk-restore": () => {
      const r = Core.restoreStreak(); if (!r.ok) { Fx.play("bad"); return viewStreak(); }
      Fx.play("fanfare"); viewStreak();
      const el = document.createElement("div"); el.id = "cel"; el.className = "cel";
      el.innerHTML = `<div class="cel-in">${Scenes.stage("restore", r.n, "cel")}<h2 class="cel-t orange">Lửa đã thắp lại!</h2><p class="cel-s">Chuỗi ${r.n} ngày được phục hồi${r.used ? `, dùng ${r.used} bùa giữ lửa` : ""}${r.cost ? `, tốn ${r.cost} vàng` : ""}. Chơi 1 ải hôm nay để giữ lửa nhé.</p></div><div class="cel-foot"><button class="cel-btn">Tuyệt vời</button></div>`;
      el.addEventListener("click", (e) => { if (e.target.closest(".cel-btn")) el.remove(); }); document.body.appendChild(el);
    },
    "sk-m": (v) => { const [y, m] = sk.ym.split("-").map(Number), d = new Date(y, m - 1 + +v, 1); const ym = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; if (ym <= Core.dayStr().slice(0, 7)) sk.ym = ym; viewStreak(); },
    "fr-add": () => { const el = root.querySelector("#fr-nick"), n = el ? el.value : ""; frDo(async () => { const r = await Cloud.addFriend(n); frMsg = r.accepted ? `Đã kết bạn với ${r.nick}.` : `Đã gửi lời mời tới ${r.nick}.`; }, ""); },
    "fr-ok": (v) => frDo(() => Cloud.acceptFriend(v), "Đã chấp nhận lời mời."),
    "fr-no": (v) => frDo(() => Cloud.removeFriend(v), "Đã từ chối."),
    "fr-rm": (v, el) => { if (!askTwice(el, "Bấm lại để xóa")) return; frDo(() => Cloud.removeFriend(v), "Đã xóa."); },
    "fr-share": async () => { const url = location.origin + location.pathname, txt = "Cùng học tiếng Trung với mình nhé: " + url; try { if (navigator.share) await navigator.share({ text: txt, url }); else { await navigator.clipboard.writeText(txt); frMsg = "Đã sao chép link, hãy gửi cho bạn bè."; loadFriends(); } } catch (e) {} },
    "thi-lv": (v) => { if (Gate.thiOk(+v)) viewThiLv(v); },
    "thi-lvx": () => viewThiLv(),
    "thi-sk": (v) => viewThiSk(v),
    "thi-skx": () => viewThiSk(th.sk),
    "thi-hk": (v) => { if (Gate.thiOk(v)) viewThiHk(v); },
    "thi-hkx": () => viewThiHk(),
    "thi-set": (v) => { if (Gate.quotaOk("set", +String(v).split(":")[2], ExamData.SETS)) thiSet(v); },
    "exam-start": (v) => { if (Gate.quotaOk("mock", +String(v).split(":")[1], ExamData.MOCKS)) exStart(v); },
    "exam-exit": (v, el) => { if (!askTwice(el, "Bấm lại để thoát")) return; exClear(); stopAudio(); actions[exBackAct()](); },
    "ex-opt": (v) => { const q = ex.qs[ex.i]; if (ex.mode === "practice") { if (ex.chk[q.id]) return; ex.chk[q.id] = true; } ex.ans[q.id] = +v; if (ex.mode === "practice") Core.sfx(!!ExamData.isOk(q, ex.ans[q.id])); exRender(true); },
    "ex-pick": (v) => { const q = ex.qs[ex.i]; if (ex.chk[q.id]) return; (ex.ans[q.id] = ex.ans[q.id] || []).push(+v); exRender(true); },
    "ex-unpick": (v) => { const q = ex.qs[ex.i]; if (ex.chk[q.id]) return; (ex.ans[q.id] || []).splice(+v, 1); exRender(true); },
    "ex-check": () => { exSave(); const q = ex.qs[ex.i]; if (!exAnswered(q)) return; ex.chk[q.id] = true; Core.sfx(!!ExamData.isOk(q, ex.ans[q.id])); exRender(true); },
    "ex-nav": (v) => { exSave(); stopAudio(); ex.i = Math.max(0, Math.min(ex.qs.length - 1, ex.i + +v)); exRender(); },
    "ex-go": (v) => { exSave(); stopAudio(); ex.i = +v; exRender(); },
    "ex-read": () => { exSave(); const q = ex.qs[ex.i]; if (q && q.compose && q.compose.readSec && !q.readEnd) { q.readEnd = Date.now() + q.compose.readSec * 1000; exRender(true); } },
    "ex-play": exPlay,
    "ex-submit": () => exSubmit(false),
    "exam-review": () => exReview(false),
    "exam-review-wrong": () => exReview(true),
    "hskk-mock": (v) => { if (Gate.quotaOk("hkmock", +String(v).split(":")[1], ExamData.HKMOCKS)) hskkMockStart(v); },
    "hskk-prac": (v) => { if (Gate.quotaOk("hkset", +String(v).split(":")[2], ExamData.SETS)) hskkPracStart(v); },
    "hskk-exit": (v, el) => { if (!askTwice(el, "Bấm lại để thoát")) return; stopAudio(); actions[hk.back](); },
    "hskk-play": hskkPlay,
    "hskk-rec": hskkRec,
    "hskk-reveal": () => { hk.shown = true; hskkRender(); },
    "hskk-rate": (v) => { const it = hk.items[hk.i]; hskkNext((it.part === "repeat" || it.part === "read") && hk.last != null ? hk.last : +v); },
    cy: () => viewCy(),
    "cy-tab": (v) => viewCy(v),
    "cy-arc": (v) => cyGames(v),
    "cy-sgame": (v) => storyGames(v),
    "cy-more": () => { cy.n += 60; const l = root.querySelector("#cy-list"); if (l) l.innerHTML = cyListHtml(); },
    "cy-sheet": (v) => cySheet(v),
    "cy-story": (v) => viewStory(v),
    "cy-py": (v) => { cy.py = !cy.py; viewStory(v); },
    "cy-vi": (v) => { cy.vi = !cy.vi; viewStory(v); },
    "cy-play": (v) => { stopAudio(); Core.speakQueue(CY.stories.find((x) => x.id === v).lines.map((l) => l.zh)); },
    "cy-storyquiz": (v) => storyQuiz(v),
    "cy-pick": (v) => cyPickAns(+v),
    "cy-next": cyNext,
    "cy-again": () => (cyq.kind === "story" ? storyQuiz(cyq.sid) : cyStart(cyq.kind)),
    py: viewPy,
    "py-lesson": (v) => viewPyLesson(+v),
    "py-back": () => viewPyLesson(pq.l),
    "py-nav": (v) => viewPyLesson(Math.max(0, Math.min(PinyinData.LESSONS.length - 1, pq.l + +v))),
    "py-say": (v) => { stopAudio(); Core.speak(v); },
    "py-sheet": pySheet,
    "py-total": () => { pq.game = "total"; pyStart("total"); },
    "py-again": () => pyStart(pq.game),
    "py-b": (v) => pyBuild(v),
    "py-bcheck": pyBuildCheck,
    "py-pick": (v) => pyPick(+v),
    "py-next": pyNext,
    "py-chart": viewPyChart,
    "py-tone": (v) => { pyc.tone = +v; viewPyChart(); },
    kich: () => viewKich(),
    "kich-lv": (v) => viewKich(+v),
    "kich-open": (v) => kichOpen(v),
    "kich-start": (v) => { const [k, m] = v.split("|"); kichStart(k, m); },
    rank: () => viewRank(),
    "rank-tab": (v) => { const e = document.getElementById("home-rank"); return e ? viewRank(v, e) : viewRank(v); },
    "nick-save": () => { const v = (document.getElementById("nick-in") || {}).value || ""; if (v.trim().length < 2) { alert("Biệt danh cần ít nhất 2 ký tự."); return; } (Cloud.user ? Cloud.renameNick(v) : Cloud.trySetNick(v)).then(() => viewRank()).catch((e) => alert(e.message)); },
    "nick-edit": () => { const v = prompt("Biệt danh mới (tối đa 16 ký tự, không trùng người khác):", Core.nick()); if (v && v.trim().length >= 2) (Cloud.user ? Cloud.renameNick(v) : Cloud.trySetNick(v)).then(() => viewRank()).catch((e) => alert(e.message)); },
    "kich-play": (v) => playKich(+v),
    "talk-start": (v) => playTalk(v),
    "kich-say": () => sayDone(document.getElementById("say-in").value),
    "kich-mic": (v, el) => sayMic(el),
    "kich-hint": () => { kst.hint = !kst.hint; const x = document.getElementById("say-in")?.value; kichStep(); if (x) document.getElementById("say-in").value = x; },
    "kich-again": () => (kst.unit ? playTalk(kst.mode) : kst.gkey ? kichStart(kst.gkey, kst.mode) : playKich(window.KICH.indexOf(kst.s))),
    "kich-exit": () => (kst.unit ? viewItem() : viewKich()),
    "kich-pick": (v) => kichPick(+v),
    "kich-next": kichNext,
    "kich-py": () => { kst.py = !kst.py; kichStep(); },
    play: (v) => play(v),
  checkin: () => checkinNow(),
  diff: (v) => { const [g, n] = String(v).split(":"); S.ui.diff = S.ui.diff || {}; S.ui.diff[g] = +n; Core.save(); playNow(g); },
    speak: (v) => { stopAudio(); Core.speak(v); },
    "play-url": (v) => { stopAudio(); Speech.play(v); },
    rec: (v, el) => recordLine(+v, el.closest(".rline") ? el.closest(".rline").querySelector(".mic") : el),
    review: () => {
      nav.track = "";
      nav.unit = { key: "review", label: "Sổ sai", title: "Những từ hay nhầm", words: Core.mistakeWords(10), grammar: [], reading: null };
      viewUnit();
    },
    "rd-py": () => { rd.py = !rd.py; viewItem(); },
    "rd-vi": () => { rd.vi = !rd.vi; viewItem(); },
    "rd-play": () => { const t = nav.unit.reading.texts[nav.items[nav.ii].ri]; stopAudio(); Core.speakQueue(t.lines.map((l) => l.zh)); },
    "rd-orig": (v, el) => {
      stopAudio();
      audio = Core.newAudio(v);   // thử kho âm thanh ngoài (AUDIO_BASE) trước, lỗi thì tự quay về đường dẫn cũ
      const a0 = audio;
      audio.onerror = () => { el.textContent = "Không phát được, dùng Máy đọc"; };
      audio.play().catch(() => { setTimeout(() => { if (!a0._fb || a0.error) el.textContent = "Không phát được, dùng Máy đọc"; }, 80); });
    },
    account: accountSheet,
    "wide-toggle": () => { Core.S.ui.wide = Core.S.ui.wide === false; Core.save(); applyWide(); if (curTab === "me" && root.querySelector(".pfme")) viewMe(); },
    theme: () => { Core.toggleTheme(); const dk = Core.theme() === "dark"; document.querySelectorAll(".themechip").forEach((b) => { b.innerHTML = ic(dk ? "moon" : "sun"); }); if (curTab === "me" && root.querySelector(".pfme")) viewMe(); },
    reset: () => { if (confirm("Xóa toàn bộ tiến độ học?")) Core.reset(); },
  };
  // Cầu nối cho các mô-đun tải sau (phòng chơi nhiều người)
  const applyWide = () => { document.documentElement.dataset.wide = Core.S.ui.wide === false ? "0" : "1"; };
  applyWide();
  // Cửa hàng: lia chuột (hoặc chạm một lần) vào món để xem trong Gương Thần; chạm lần hai mới mở bảng chi tiết và mua
  const shopTok = (id) => { const it = SHOP.find((x) => x.id === id); if (!it || !it.kind) return ""; return it.kind === "skin" ? "skin:" + it.skin : it.kind === "hscene" ? "hs:" + it.skin : "shop:" + it.id; };
  root.addEventListener("mouseover", (e) => { const c = e.target.closest && e.target.closest(".shopmain .shopcard[data-v]"); if (!c || !root.querySelector(".kst")) return; const tk = shopTok(c.dataset.v); if (tk && invUi.hover !== tk) { invUi.hover = tk; stageSoon(); } });
  root.addEventListener("mouseout", (e) => { const c = e.target.closest && e.target.closest(".shopmain .shopcard[data-v]"); if (!c) return; const to = e.relatedTarget; if (to && to.closest && to.closest(".shopmain .shopcard[data-v]") === c) return; if (invUi.hover !== (invUi.shopLock || "")) { invUi.hover = invUi.shopLock || ""; stageSoon(); } });
  const shopInfoOrig = actions["shop-info"];
  actions["shop-info"] = (v, el) => { if (root.querySelector(".shopkho")) { const tk = shopTok(v); if (tk && invUi.shopLock !== tk) { invUi.shopLock = tk; invUi.hover = tk; updateStage(); return; } } return shopInfoOrig && shopInfoOrig(v, el); };
  window.AppKit = { weekResult, softRefresh: () => { try { if (root.querySelector("#fr-body")) loadFriends(); else if (root.querySelector("#chat-msgs")) chatLoad(false); else if (root.querySelector("#so-body") && so.tab === "msg") loadThreads(); refreshUnread(); } catch (e) {} }, refresh: () => { keepScroll = true; forceTop = false; TAB_ROOT[curTab](); }, openVoiceSettings: () => { meOpen.voice = true; actions.tab("me"); setTimeout(() => { const d = document.querySelector('#pset-voice, .mesec[data-sec="voice"]'); if (d) d.scrollIntoView({ block: "start" }); }, 250); }, startTour: tourStart, toast, backCrumbs: (last) => [["Trang chủ", "home"], [tabLabel(), "home"], [last]], hudHtml, keep: () => { keepScroll = true; }, setTab: (t) => { if (TAB_ROOT[t]) curTab = t; }, get tab() { return curTab; }, rootLabel: () => { const t = TABS.find((x) => x[0] === (prevRoot || !rootMemo ? curTab : rootMemo.tab)); return t ? t[2] : "Quay lại"; }, fullMenu: () => fullMenu(), profileCard, show, get root() { return root; }, esc, ic, stars, actions, askTwice, socialHead, LEAGUES, viewChat, frAvatar, ago };
  // Ô gõ chữ Hán trong bài luyện: lưu đáp án khi gõ, bật nút Kiểm tra, Enter để kiểm tra
  root.addEventListener("input", (e) => {
    if (e.target.id === "cy-q") { cy.q = e.target.value; cy.n = 40; const l = root.querySelector("#cy-list"); if (l) l.innerHTML = cyListHtml(); return; }
    if (e.target.id !== "ex-in") return;
    exSave();
    const b = root.querySelector('[data-act="ex-check"]'); if (b) b.disabled = !exAnswered(ex.qs[ex.i]);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    if (e.target.id === "chat-in") { const sb = root.querySelector('[data-act="chat-send"]'); if (sb) sb.click(); return; }
    if (e.target.id !== "ex-in") return;
    const b = root.querySelector('[data-act="ex-check"]'); if (b && !b.disabled) b.click();
  });
  // Enter = nút tiếp tục: phần thưởng, kết quả và các màn chưa có phím riêng. Màn đã tự xử lý Enter (preventDefault) thì bỏ qua.
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const t = e.target; if (t && t !== document.body && /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(t.tagName || "") || (t && t.isContentEditable)) return;
    const vis = (el) => !el.disabled && (el.offsetParent !== null || el.getClientRects().length > 0);
    const hit = (sel) => [...document.querySelectorAll(sel)].reverse().find(vis);
    let b = hit(".cel .cel-btn");
    if (!b && !document.querySelector(".sheet-bg, .modal, .gh-bg, .cel")) {
      const re = /^(Tiếp tục|Câu tiếp|Câu sau|Tiếp theo|Tiếp|Xem kết quả|Nhận quà|Hoàn thành|Chơi tiếp|Làm tiếp)(?![\p{L}])/u;
      b = [...root.querySelectorAll("button")].find((x) => vis(x) && re.test((x.textContent || "").trim()));
    }
    if (b) { e.preventDefault(); b.click(); }
  });
  const openRoad = (...a) => { nav.fromRoad = true; return openAt(...a); };   // mở bài từ Lộ trình: nút quay lại về thẳng Lộ trình
  window.AppHook = { openAt, openRoad, itemDone, show, actions, esc, exBest, exSaveBest, askTwice };   // cho js/real.js (đề thi thật)
  // Nút bị lún xuống khi nhấn (:active) hoặc thẻ nhô lên khi rê chuột làm con trỏ lệch khỏi nút lúc thả chuột,
  // trình duyệt khi đó gửi "click" cho phần tử cha nên bấm "không ăn". Nhớ nút lúc nhấn xuống và dùng lại nếu thả chuột vẫn ở sát nút.
  let press = null;
  root.addEventListener("pointerdown", (e) => { const b = e.button === 0 && e.target.closest("[data-act]"); press = b ? { el: b, act: b.dataset.act, v: b.dataset.v, x: e.clientX, y: e.clientY, t: Date.now() } : null; }, true);
  const pressNear = (e) => press && Date.now() - press.t < 1500 && Math.abs(e.clientX - press.x) < 12 && Math.abs(e.clientY - press.y) < 12;
  root.addEventListener("pointerup", (e) => {
    // Trang vẽ lại đúng lúc đang nhấn (nút cũ bị thay bằng nút mới y hệt): bấm vào nút mới
    if (!press || press.el.isConnected || !pressNear(e)) return;
    const q = `[data-act="${CSS.escape(press.act)}"]` + (press.v != null ? `[data-v="${CSS.escape(press.v)}"]` : "");
    const nb = root.querySelector(q); press = null;
    if (nb && !nb.disabled) setTimeout(() => nb.click(), 0);
  }, true);
  root.addEventListener("click", (e) => {
    let el = e.target.closest("[data-act]");
    if (press && press.el.isConnected && press.el !== el && (!el || el.contains(press.el)) && pressNear(e)) el = press.el;
    press = null;
    if (!el || el.disabled) return;
    const f = actions[el.dataset.act];
    keepScroll = KEEP_SCROLL.has(el.dataset.act);
    if (f) f(el.dataset.v, el);
    keepScroll = false;
  });

  // Kéo ngang các hàng nút dài bằng chuột, lăn chuột để trượt ngang
  let dragRow = null;
  const ROWS = ".fashcats, .shoptabs, .hscroll";
  document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; const el = e.target.closest(ROWS); if (!el || el.scrollWidth <= el.clientWidth + 2) return; dragRow = { el, x: e.clientX, l: el.scrollLeft, moved: false }; });
  document.addEventListener("pointermove", (e) => { if (!dragRow) return; const dx = e.clientX - dragRow.x; if (Math.abs(dx) > 10) { dragRow.moved = true; dragRow.el.scrollLeft = dragRow.l - dx; } });
  const endDrag = () => { if (dragRow && dragRow.moved) dragRow.el.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); dragRow = null; };
  document.addEventListener("pointerup", endDrag); document.addEventListener("pointercancel", endDrag);
  document.addEventListener("wheel", (e) => { const el = e.target.closest && e.target.closest(ROWS); if (!el || el.scrollWidth <= el.clientWidth + 2 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; const max = el.scrollWidth - el.clientWidth; if ((e.deltaY > 0 && el.scrollLeft < max) || (e.deltaY < 0 && el.scrollLeft > 0)) { el.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  // Sau khi vẽ lại, đưa nút đang chọn về giữa hàng để không bị mất chỗ
  const centerOn = () => { root.querySelectorAll(ROWS).forEach((row) => { const on = row.querySelector(".on"); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2; }); };
  // Các thanh tab, phòng thử đồ và hàng mục cố định xếp chồng dưới thanh tiêu đề khi cuộn
  const stackSticky = () => { const bar = document.querySelector(".bar") || document.querySelector("header.top"); document.documentElement.style.setProperty("--hbar", (bar ? bar.offsetHeight + (parseFloat(getComputedStyle(bar).top) || 0) + 8 : 61) + "px"); };
  new MutationObserver(() => { centerOn(); stackSticky(); }).observe(root, { childList: true });
  window.addEventListener("resize", stackSticky);
  root.addEventListener("change", (e) => {
    if (e.target.id === "fx-sel") { Skins.setFx(e.target.value); invRefresh(); return; }
    if (e.target.id !== "bg-file") return;
    const m = document.getElementById("bg-msg");
    Skins.setCustom(e.target.files[0]).then(() => invRefresh()).catch((err) => { if (m) m.textContent = err.message; });
  });
  // Kéo thả trong Kho đồ: kéo một món vào ô cùng loại ở phía trên để dùng (chuột kéo cả thẻ, cảm ứng kéo ở tay nắm bên trái)
  (() => {
    let d = null, ghost = null, hover = null, block = false;
    const slotAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest(".islot, .fit[data-slot], .kst[data-slot]"); };
    root.addEventListener("pointerdown", (e) => {
      const t = e.target.closest(".itile"); if (!t || t.classList.contains("add") || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.pointerType !== "mouse" && !e.target.closest(".igrip")) return;
      d = { t, x: e.clientX, y: e.clientY, on: false };
    });
    window.addEventListener("pointermove", (e) => {
      if (!d) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
        d.on = true; ghost = document.createElement("div"); ghost.className = "idrag-ghost"; ghost.innerHTML = d.t.querySelector(".itart").innerHTML; document.body.appendChild(ghost);
        d.t.classList.add("dragging"); document.body.classList.add("idragging");
        root.querySelectorAll(".islot, .fit[data-slot], .kst[data-slot]").forEach((s) => s.classList.toggle("can", s.dataset.slot === "*" || s.dataset.slot === d.t.dataset.slot));
      }
      e.preventDefault();
      ghost.style.transform = `translate(${e.clientX - 32}px, ${e.clientY - 32}px)`;
      const s = slotAt(e.clientX, e.clientY);
      if (hover !== s) { if (hover) hover.classList.remove("over"); hover = s; if (hover) hover.classList.add("over"); }
    }, { passive: false });
    const end = (e, cancel) => {
      if (!d) return; const was = d; d = null; if (!was.on) return;
      if (ghost) ghost.remove(); ghost = null; hover = null; document.body.classList.remove("idragging"); was.t.classList.remove("dragging");
      root.querySelectorAll(".islot, .fit[data-slot], .kst[data-slot]").forEach((s) => s.classList.remove("can", "over"));
      const s = cancel ? null : slotAt(e.clientX, e.clientY);
      block = true; setTimeout(() => { block = false; }, 0);
      if (s && (s.dataset.slot === "*" || s.dataset.slot === was.t.dataset.slot)) invEquip(was.t.dataset.tok, s.dataset.key);
      else if (s) { s.classList.add("no"); setTimeout(() => s.classList.remove("no"), 500); }
    };
    window.addEventListener("pointerup", (e) => end(e, false));
    window.addEventListener("pointercancel", (e) => end(e, true));
    root.addEventListener("click", (e) => { if (block) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();  root.addEventListener("input", (e) => {
    if (e.target.id === "bg-dim") Skins.setDim(+e.target.value / 100);
    else if (e.target.id === "bg-glass") { Skins.setGlass(+e.target.value >= 100 ? null : +e.target.value); }
    else if (/^cc-(accent|bg|gold)$/.test(e.target.id)) Skins.setColor(e.target.id.slice(3), e.target.value);
  });
  Core.voiceReady();
  // Nhớ tab và vị trí cuộn: mở lại web (hoặc điện thoại tự tải lại trang) vẫn ở đúng chỗ đang xem, không bị kéo về đầu trang
  const POS_KEY = "tdgame.pos";
  const savePos = () => { try { if (!prevRoot || document.querySelector(".gamebar")) return; localStorage.setItem(POS_KEY, JSON.stringify({ tab: curTab, y: Math.round(Math.max(window.scrollY, 0)), t: Date.now() })); } catch (e) {} };
  let posT = 0; window.addEventListener("scroll", () => { clearTimeout(posT); posT = setTimeout(savePos, 400); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) savePos(); }); window.addEventListener("pagehide", savePos);
  let startPos = null; try { const sp = JSON.parse(localStorage.getItem(POS_KEY) || "null"); if (sp && Date.now() - sp.t < 6 * 3600e3 && TAB_ROOT[sp.tab]) startPos = sp; } catch (e) {}
  if (startPos) {
    // Chờ các tệp script còn lại (guide.js, i18n.js…) nạp xong rồi mới vẽ tab đã lưu, nếu không một số tab gọi module chưa có và trang trống
    const restore = () => {
      try { curTab = startPos.tab; TAB_ROOT[curTab](); } catch (e) { curTab = "learn"; viewHome(); return; }
      let n = 0; const fix = () => { if (document.documentElement.scrollHeight >= startPos.y + innerHeight * 0.9 || ++n > 40) { window.scrollTo(0, startPos.y); ySaved = startPos.y; return; } setTimeout(fix, 60); }; setTimeout(fix, 30);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", restore); else restore();
  } else viewHome();
  // Người đã đăng nhập sẵn mà chưa xem phần giới thiệu: linh vật tự hiện ra (có nút Bỏ qua)
  // Tài khoản mới (từ 23/11/2026): màn chào mừng hỏi trình độ, mục tiêu… trước, xong mới tới phần Hướng dẫn
  Cloud.onChange(() => {
    if (window.__wlCheck || !Cloud.user || !window.Welcome) return;
    Welcome.retry(); window.__wlCheck = Welcome.need();
    window.__wlCheck.then((yes) => { if (!yes) return; const go = () => { if (document.documentElement.classList.contains("auth-locked")) return setTimeout(go, 800); Welcome.open(() => { S.ui.tourDone = false; Core.save(); curTab = "learn"; viewHome(); setTimeout(() => tourStart(true), 500); }); }; setTimeout(go, 900); });
  });
  Cloud.onChange(() => { if (!window.__tourAsked && Cloud.user && !S.ui.tourDone && !document.documentElement.classList.contains("auth-locked")) { window.__tourAsked = true; setTimeout(async () => { try { if (window.__wlCheck && (await window.__wlCheck)) return; } catch (e) {} tourStart(false); }, 2500); } });
  Cloud.onChange(() => { if (Cloud.recovering && !document.querySelector(".acct-bg")) accountSheet(); });
  Cloud.onChange(() => { if (Cloud.user && S.ui.lnote && S.ui.lnote.top && !S.ui.lnote.pop) setTimeout(async () => { try { if (window.__wlCheck && (await window.__wlCheck)) return; } catch (e) {} weekResult(); }, 4000); });
  // 2026-11-23: quyền chủ tải xong SAU lúc vẽ menu nên nút Bảng điều khiển có lúc không hiện: tải xong thì chèn ngay, không cần đổi trang
  Cloud.onChange(() => {
    if (Cloud.realPerk !== "owner") return;
    const m = document.querySelector(".tabbar .sb-menu");
    if (m && !m.querySelector(".sb-owner")) m.insertAdjacentHTML("beforeend", `<button class="sb-extra sb-owner" data-act="owner-open" style="--ti:var(--t-lemon)"><span>${(window.PIC && PIC.get("panel")) || ic("panel")}</span><small>Bảng điều khiển</small></button>`);
    document.querySelectorAll(".chips").forEach((c) => { if (!c.querySelector(".ownchip")) c.insertAdjacentHTML("beforeend", `<button class="chip ownchip" data-act="owner-open" title="Bảng điều khiển (chỉ bạn thấy)">${ic("panel")}</button>`); });
  });
  Cloud.init().then(() => { window.__cloudReady = true; if (typeof AuthGate !== "undefined") AuthGate.start(); if (Cloud.user && root.querySelector("header.top")) TAB_ROOT[curTab](); });
})();

/* ph20 (2026-11-28): dòng hạng Giải đấu tuần (.lgrow) kéo chuột / lăn chuột để lướt ngang; mỗi lần vẽ lại thì cuộn tới hạng hiện tại */
(function lgDrag() {
  let el = null, x0 = 0, s0 = 0, moved = false;
  document.addEventListener("mousedown", (e) => { const r = e.target.closest && e.target.closest(".lgrow"); if (!r || e.button !== 0 || r.scrollWidth <= r.clientWidth) return; el = r; x0 = e.clientX; s0 = r.scrollLeft; moved = false; e.preventDefault(); });
  document.addEventListener("mousemove", (e) => { if (!el) return; const dx = e.clientX - x0; if (Math.abs(dx) > 3) { moved = true; el.classList.add("drag"); } el.scrollLeft = s0 - dx; });
  document.addEventListener("mouseup", () => { if (!el) return; el.classList.remove("drag"); el = null; });
  document.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  document.addEventListener("wheel", (e) => { const r = e.target.closest && e.target.closest(".lgrow"); if (!r || r.scrollWidth <= r.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const max = r.scrollWidth - r.clientWidth; if ((e.deltaY < 0 && r.scrollLeft <= 0) || (e.deltaY > 0 && r.scrollLeft >= max - 1)) return; e.preventDefault(); r.scrollLeft += e.deltaY; }, { passive: false });
  const fit = () => document.querySelectorAll(".lgrow:not([data-sc])").forEach((r) => { r.setAttribute("data-sc", "1"); const c = r.querySelector(".lgt.cur"); if (c && r.scrollWidth > r.clientWidth) { r.style.scrollBehavior = "auto"; r.scrollLeft = Math.max(0, c.offsetLeft - r.offsetLeft - (r.clientWidth - c.offsetWidth) / 2); r.style.scrollBehavior = ""; } });
  let t = 0; new MutationObserver(() => { if (!t) t = requestAnimationFrame(() => { t = 0; fit(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
