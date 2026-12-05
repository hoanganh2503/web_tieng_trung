// Nhận dạng giọng nói để chấm điểm phát âm (Chrome / Edge) và thu âm để nghe lại.
const Speech = (() => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const supported = !!SR;
  const strip = (s) => (s || "").replace(/[^一-鿿]/g, "");

  // So câu mẫu với câu nhận dạng được (LCS theo chữ Hán): điểm 0–100 và trạng thái đúng/sai từng chữ mẫu.
  function compare(target, heard) {
    const a = [...strip(target)], b = [...strip(heard)];
    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    const ok = new Array(n).fill(false);
    for (let i = n, j = m; i > 0 && j > 0;) {
      if (a[i - 1] === b[j - 1]) { ok[i - 1] = true; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
    }
    const matched = ok.filter(Boolean).length;
    const extra = Math.max(0, m - matched - (n - matched)); // chữ thừa
    const score = n ? Math.max(0, Math.round(((matched - extra * 0.3) / n) * 100)) : 0;
    return { score, chars: a.map((ch, k) => ({ ch, ok: ok[k] })), heard: b.join("") };
  }

  // Nghe một lần. Trả về { text, alts }. Từ chối với Error("unsupported" | "not-allowed" | ...).
  let active = null;
  function listen(ms = 8000) {
    return new Promise((resolve, reject) => {
      if (!SR) return reject(new Error("unsupported"));
      const r = new SR(); active = r;
      r.lang = "zh-CN"; r.interimResults = false; r.maxAlternatives = 3; r.continuous = false;
      let finished = false, t = null;
      const fin = (v, err) => {
        if (finished) return;
        finished = true; clearTimeout(t);
        try { r.stop(); } catch (e) {}
        err ? reject(err) : resolve(v);
      };
      r.onresult = (e) => { const alts = [...e.results[0]].map((x) => x.transcript); fin({ text: alts[0] || "", alts }); };
      r.onerror = (e) => fin(null, new Error(e.error || "error"));
      r.onend = () => fin({ text: "", alts: [] });
      t = setTimeout(() => fin({ text: "", alts: [] }), ms);
      try { r.start(); } catch (e) { fin(null, e); }
    });
  }

  // Thu âm để phát lại (không bắt buộc). Trả về { stop(): Promise<url> } hoặc null nếu không thu được.
  async function recorder() {
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) return null;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream), chunks = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.start();
      return {
        stop: () => new Promise((res) => {
          mr.onstop = () => { stream.getTracks().forEach((x) => x.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); };
          try { mr.stop(); } catch (e) { res(""); }
        }),
      };
    } catch (e) { return null; }
  }

  // Một lượt luyện: nghe + thu cùng lúc, chọn phương án nhận dạng khớp nhất.
  async function practice(target, ms, onProc) {
    const rec = await recorder();
    let res;
    try { res = await listen(ms); }
    catch (e) { if (rec) await rec.stop(); throw e; }
    if (onProc) onProc();
    const url = rec ? await rec.stop() : "";
    const cands = (res.alts.length ? res.alts : [res.text]).map((tx) => compare(target, tx));
    const best = cands.sort((x, y) => y.score - x.score)[0] || compare(target, "");
    return { ...best, url };
  }

  // Giao diện nút micro dùng chung cho mọi nơi: nghỉ, đang nghe (nút đỏ nhấp nháy), đang chấm
  function btnState(btn, st, idle) {
    if (!btn) return;
    btn.classList.toggle("rec", st === "listen"); btn.classList.toggle("proc", st === "proc");
    btn.disabled = st === "proc";
    btn.innerHTML = st === "listen" ? `<span class="recdot"></span> Đang nghe… (bấm để dừng)` : st === "proc" ? "Đang chấm…" : idle;
  }
  // Một lượt ghi âm hoàn chỉnh: khóa không cho hai lượt chạy chồng nhau, đổi trạng thái nút, bấm lần nữa để dừng. target = null thì chỉ nghe (không chấm).
  let busy = false;
  async function session(btn, idle, target, ms) {
    if (busy) { if (active) { try { active.stop(); } catch (e) {} } throw new Error("busy"); }
    if (window.Core && Core.stopSpeak) Core.stopSpeak();
    busy = true; btnState(btn, "listen", idle);
    try { return target ? await practice(target, ms, () => btnState(btn, "proc", idle)) : await listen(ms); }
    finally { busy = false; active = null; btnState(btn, "idle", idle); }
  }
  // Phát lại bản ghi của người học
  let player = null;
  function play(url) { try { if (player) player.pause(); if (window.Core && Core.stopSpeak) Core.stopSpeak(); player = new Audio(url); player.play().catch(() => {}); } catch (e) {} }
  const errText = (e) => {
    const m = (e && e.message) || "";
    if (m === "busy") return "";
    if (/aborted/i.test(m)) return "Đã dừng ghi âm.";
    if (/audio-capture/i.test(m)) return "Không tìm thấy micro. Hãy cắm hoặc bật micro rồi thử lại.";
    if (m === "unsupported") return "Trình duyệt này chưa hỗ trợ chấm giọng nói. Hãy dùng Chrome hoặc Edge.";
    if (/not-allowed|service-not-allowed|denied/i.test(m)) return "Bạn chưa cho phép dùng micro. Hãy bật quyền micro cho trang web rồi thử lại.";
    if (/no-speech/i.test(m)) return "Chưa nghe thấy giọng nói. Hãy thử lại gần micro hơn.";
    if (/network/i.test(m)) return "Chấm giọng nói cần có mạng. Hãy kiểm tra kết nối.";
    return "Không chấm được lần này, hãy thử lại.";
  };

  return { supported, compare, listen, recorder, practice, session, btnState, play, errText };
})();
