// Khung trò chuyện và đàm thoại bằng giọng nói trong phòng chơi.
// Chat và tín hiệu gọi đi qua kênh Realtime broadcast của Supabase (không lưu gì vào cơ sở dữ liệu, thoát phòng là mất).
// Giọng nói là WebRTC nối thẳng giữa các máy (mỗi cặp một kết nối), chỉ bật khi bấm "Vào đàm thoại".
const RoomComm = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const icn = (n, c) => window.AppKit.ic(n, c);
  const PHRASES = ["你好！", "加油！", "太棒了！", "再来一局！", "等一下"];
  const BOT_SAY = ["加油！", "我来了", "好难啊", "你真厉害！", "再来一局？"];
  const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

  function mount(host, id, api, botNick) {
    const me = api.uid(), nick = Core.nick() || "Bạn", local = !!api.local;
    const st = { msgs: [], voice: false, muted: false, peers: {}, stream: null, ch: null, pres: {}, err: "", last: 0 };
    // Khung chat là một thanh cố định ở cuối màn hình, trên thanh tab: luôn thấy ô nhập mà không phải kéo xuống.
    // Tin mới nổi lên phía trên thanh rồi mờ dần; bấm mũi tên để mở rộng xem lịch sử, câu nhanh và đàm thoại bằng giọng nói.
    host.innerHTML = "";
    const dock = document.createElement("div"); dock.className = "rcdock"; dock.dataset.open = "0";
    dock.innerHTML = `<div class="rcd-float" id="rc-float" aria-live="polite"></div>
      <div class="rcd-panel">
        <div class="rcH"><b>${icn("messages-square")} Trò chuyện</b><span class="rcV" id="rc-who"></span></div>
        <div class="rcM" id="rc-msgs"><p class="note">Chưa có tin nhắn. Hãy chào mọi người nhé.</p></div>
        <div class="rcQ">${PHRASES.map((p) => `<button type="button" class="rtool" data-q="${esc(p)}">${esc(p)}</button>`).join("")}</div>
        <div class="rcMic" id="rc-mic"></div>
      </div>
      <div class="rcd-bar"><button type="button" class="rcd-t" id="rc-toggle" aria-label="Mở rộng khung trò chuyện" aria-expanded="false"><span class="rcd-ic">${icn("messages-square")}</span><i class="badge" id="rc-badge" hidden>0</i></button>
        <input id="rc-in" type="text" maxlength="120" placeholder="Nhắn cho cả phòng…" autocomplete="off" enterkeyhint="send"><button type="button" class="primary" id="rc-send" aria-label="Gửi">${icn("send")}</button></div>`;
    document.body.appendChild(dock); document.body.classList.add("has-rcdock");
    const $ = (s) => dock.querySelector(s);
    let unread = 0;
    function setOpen(on) {
      dock.dataset.open = on ? "1" : "0"; const t = $("#rc-toggle"); if (t) t.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { unread = 0; const b = $("#rc-badge"); if (b) b.hidden = true; const f = $("#rc-float"); if (f) f.innerHTML = ""; const m = $("#rc-msgs"); if (m) m.scrollTop = m.scrollHeight; }
    }
    // Tin nổi phía trên thanh chat khi đang thu gọn: tối đa 3 tin, tự mờ sau vài giây
    function floatMsg(m) {
      const f = $("#rc-float"); if (!f || dock.dataset.open === "1") return;
      const d = document.createElement("div"); d.className = `rcm ${m.me ? "me" : ""}`; d.innerHTML = `<b>${esc(m.n)}</b><span>${esc(m.t)}</span>`;
      f.appendChild(d); while (f.children.length > 3) f.firstChild.remove();
      setTimeout(() => d.remove(), 11000);
    }

    function renderMsgs() {
      const box = $("#rc-msgs"); if (!box) return;
      box.innerHTML = st.msgs.length ? st.msgs.map((m) => `<div class="rcm ${m.me ? "me" : ""}"><b>${esc(m.n)}</b><span>${esc(m.t)}</span></div>`).join("") : `<p class="note">Chưa có tin nhắn. Hãy chào mọi người nhé.</p>`;
      box.scrollTop = box.scrollHeight;
    }
    function addMsg(n, t, isMe) {
      const m = { n, t: String(t).slice(0, 120), me: isMe }; st.msgs.push(m); if (st.msgs.length > 80) st.msgs.shift(); renderMsgs(); floatMsg(m);
      if (!isMe && dock.dataset.open !== "1") { unread++; const b = $("#rc-badge"); if (b) { b.textContent = unread > 9 ? "9+" : String(unread); b.hidden = false; } }
    }    function say(t) {
      t = String(t || "").trim(); if (!t || Date.now() - st.last < 500) return; st.last = Date.now();
      addMsg(nick, t, true);
      if (local) { setTimeout(() => addMsg(botNick || "Tiểu Long", BOT_SAY[Math.floor(Math.random() * BOT_SAY.length)], false), 1200); return; }
      if (st.ch) st.ch.send({ type: "broadcast", event: "chat", payload: { n: nick, t } });
    }
    function inVoice() { return Object.entries(st.pres).filter(([k, a]) => a.some((x) => x.v)).map(([k, a]) => ({ id: k, n: (a.find((x) => x.v) || a[0]).n })); }
    function renderVoice() {
      const who = $("#rc-who"), mic = $("#rc-mic"); if (!mic) return;
      const vs = inVoice();
      if (who) who.innerHTML = local ? "" : `${Object.keys(st.pres).length || 1} người trong phòng chat${vs.length ? " · " + icn("mic") + " " + vs.length : ""}`;
      if (local) { mic.innerHTML = `<p class="note">Chơi thử với máy chỉ có chat. Đàm thoại bằng giọng nói dùng được khi chơi với bạn bè thật.</p>`; return; }
      mic.innerHTML = `${vs.length ? `<div class="rcVoice">${vs.map((v) => `<span class="${v.id === me ? "me" : ""}">${icn("mic")} ${esc(v.n)}${v.id === me && st.muted ? " (tắt tiếng)" : ""}</span>`).join("")}</div>` : ""}
        <div class="row" style="justify-content:flex-start;margin:0">${st.voice
          ? `<button type="button" id="rc-mute" class="${st.muted ? "" : "primary"}">${icn(st.muted ? "mic-off" : "mic")} ${st.muted ? "Bật mic" : "Tắt tiếng"}</button><button type="button" id="rc-leave">Rời đàm thoại</button>`
          : `<button type="button" id="rc-join" class="primary">${icn("mic")} Vào đàm thoại</button>`}</div>
        ${st.err ? `<p class="note">${esc(st.err)}</p>` : `<p class="note">${st.voice ? "Mọi người đang ở đàm thoại sẽ nghe thấy nhau." : "Bấm để nói chuyện bằng giọng. Cần cho phép micro; nên đeo tai nghe để không bị vang."}</p>`}`;
    }

    // ---- Giọng nói ----
    const sig = (to, kind, data) => { if (st.ch) st.ch.send({ type: "broadcast", event: "sig", payload: { to, from: me, kind, data } }); };
    function closePeer(k) { const p = st.peers[k]; if (!p) return; try { p.pc.close(); } catch (e) {} if (p.audio) { p.audio.srcObject = null; } delete st.peers[k]; }
    function mkPeer(k) {
      const pc = new RTCPeerConnection(ICE), p = { pc, audio: null, q: [] }; st.peers[k] = p;
      st.stream.getTracks().forEach((t) => pc.addTrack(t, st.stream));
      pc.onicecandidate = (e) => { if (e.candidate) sig(k, "ice", e.candidate.toJSON()); };
      pc.ontrack = (e) => { if (!p.audio) { p.audio = new Audio(); p.audio.autoplay = true; } p.audio.srcObject = e.streams[0]; p.audio.play().catch(() => {}); };
      pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") { if (st.peers[k] === p) closePeer(k); } };
      return p;
    }
    const flush = (p) => { p.q.splice(0).forEach((c) => p.pc.addIceCandidate(c).catch(() => {})); };
    async function startPeer(k) { const p = mkPeer(k), o = await p.pc.createOffer(); await p.pc.setLocalDescription(o); sig(k, "offer", p.pc.localDescription); }
    async function onSig(m) {
      if (!m || m.to !== me || !st.voice) return;
      let p = st.peers[m.from];
      try {
        if (m.kind === "offer") { if (p) closePeer(m.from); p = mkPeer(m.from); await p.pc.setRemoteDescription(m.data); flush(p); const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); sig(m.from, "answer", p.pc.localDescription); }
        else if (m.kind === "answer" && p) { await p.pc.setRemoteDescription(m.data); flush(p); }
        else if (m.kind === "ice" && p) { if (p.pc.remoteDescription) p.pc.addIceCandidate(m.data).catch(() => {}); else p.q.push(m.data); }
      } catch (e) {}
    }
    // Hai máy trong đàm thoại: bên có mã nhỏ hơn gọi bên kia
    function syncPeers() {
      if (!st.voice) return;
      const ids = inVoice().map((v) => v.id).filter((k) => k !== me);
      Object.keys(st.peers).filter((k) => !ids.includes(k)).forEach(closePeer);
      ids.forEach((k) => { if (!st.peers[k] && me < k) startPeer(k).catch(() => closePeer(k)); });
    }
    async function joinVoice() {
      if (st.voice || !st.ch) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof RTCPeerConnection === "undefined") { st.err = "Trình duyệt này không hỗ trợ đàm thoại."; return renderVoice(); }
      try { st.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { st.err = "Không bật được micro. Hãy cho phép micro cho trang web này rồi thử lại."; return renderVoice(); }
      st.err = ""; st.voice = true; st.muted = false;
      try { await st.ch.track({ n: nick, v: true }); } catch (e) {}
      syncPeers(); renderVoice();
    }
    function leaveVoice() {
      if (!st.voice) return; st.voice = false;
      Object.keys(st.peers).forEach(closePeer);
      if (st.stream) { st.stream.getTracks().forEach((t) => t.stop()); st.stream = null; }
      try { if (st.ch) st.ch.track({ n: nick, v: false }); } catch (e) {}
      renderVoice();
    }
    function toggleMute() { if (!st.stream) return; st.muted = !st.muted; st.stream.getAudioTracks().forEach((t) => { t.enabled = !st.muted; }); renderVoice(); }

    dock.addEventListener("click", (e) => {
      const q = e.target.closest("[data-q]"); if (q) return say(q.dataset.q);
      if (e.target.closest("#rc-toggle")) return setOpen(dock.dataset.open !== "1");
      if (e.target.closest("#rc-send")) { const i = $("#rc-in"); say(i.value); i.value = ""; i.focus(); return; }
      if (e.target.closest("#rc-join")) return joinVoice();
      if (e.target.closest("#rc-leave")) return leaveVoice();
      if (e.target.closest("#rc-mute")) return toggleMute();
    });
    dock.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "rc-in") { e.preventDefault(); say(e.target.value); e.target.value = ""; } });    if (!local && typeof Cloud !== "undefined" && Cloud.channel) {
      try {
        st.ch = Cloud.channel("rmc-" + id, { config: { broadcast: { self: false }, presence: { key: me } } });
        st.ch.on("broadcast", { event: "chat" }, ({ payload }) => { if (payload && payload.t) addMsg(payload.n || "?", payload.t, false); })
          .on("broadcast", { event: "sig" }, ({ payload }) => onSig(payload))
          .on("presence", { event: "sync" }, () => { st.pres = st.ch.presenceState(); syncPeers(); renderVoice(); })
          .subscribe(async (s) => { if (s === "SUBSCRIBED") { try { await st.ch.track({ n: nick, v: false }); } catch (e) {} } });
      } catch (e) { st.err = "Chưa kết nối được kênh trò chuyện."; }
    }
    renderVoice();
    return () => { try { leaveVoice(); } catch (e) {} try { if (st.ch) Cloud.dropChannel(st.ch); } catch (e) {} dock.remove(); document.body.classList.remove("has-rcdock"); host.innerHTML = ""; };
  }
  return { mount };
})();
