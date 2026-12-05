// Giọng đọc tiếng Trung: chọn chất giọng và tốc độ ngay trong tab Cá nhân (giọng có sẵn trên thiết bị của mỗi người).
const VoiceUI = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SAMPLE = "你好！我是你的汉语老师，我们一起学习吧。";
  const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
  const render = () => { try { AppKit.refresh(); } catch (e) {} };
  const nice = (n) => String(n).replace(/^Microsoft /, "").replace(/Online \(Natural\) - /, "").replace(/ - Chinese.*$/, "").replace(/\s*\(.*?\)\s*$/, "").trim() || n;
  function rowHtml(bare) {
    const vi = Core.voiceInfo();
    const natural = vi.list.some((x) => x.q !== "Thường");
    return `<div class="${bare ? "voicebox bare" : "remind voicebox"}"><div class="rm-h">${bare ? "<span></span>" : `<b>${AppKit.ic("volume-2")} Giọng đọc tiếng Trung</b>`}<button type="button" class="rtool" data-act="tts-test">Nghe thử</button></div>
      ${vi.has && vi.list.length ? `<div class="vlab">Kiểu giọng</div><small class="note">Máy bạn có <b>${vi.list.length}</b> giọng tiếng Trung thật${vi.list.length < 4 ? ". Các kiểu cùng giới tính dùng chung giọng sẽ nghe gần giống nhau, vì nhiều trình duyệt bỏ qua phần chỉnh cao độ" : ""}. Muốn nghe thật sự khác nhau, hãy cài thêm giọng cho thiết bị hoặc dùng Microsoft Edge.</small><div class="vstyles">${vi.styles.map((x) => `<button type="button" class="vst ${vi.style === x.id ? "on" : ""}" data-act="tts-style" data-v="${x.id}"><b>${esc(x.name)}</b><small>${esc(x.note)}${x.real ? "" : " · giả lập"}<br><i>Giọng: ${esc(nice(x.voice))}</i></small></button>`).join("")}</div>
        <label class="vsel">Hoặc chọn thẳng một giọng của máy<select id="tts-voice">${vi.list.map((x) => `<option value="${esc(x.name)}" ${x.name === vi.cur ? "selected" : ""}>${esc(nice(x.name))} · ${x.q}</option>`).join("")}</select></label>
        <div class="vlab">Tốc độ đọc</div><div class="qchips">${RATES.map((r) => `<button type="button" class="rtool ${Math.abs(vi.rate - r) < .01 ? "on" : ""}" data-act="tts-rate" data-v="${r}">${r}x</button>`).join("")}</div>
        ${natural ? "" : `<small class="note">Giọng hiện tại là giọng thường của máy. Muốn giọng tự nhiên hơn: trên máy tính hãy dùng <b>Microsoft Edge</b> (có giọng Xiaoxiao, Yunxi), trên điện thoại Android dùng Chrome, trên iPhone vào Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, tải giọng Trung (Trung Quốc) bản Nâng cao.</small>`}`
        : `<small class="note">Thiết bị của bạn chưa có giọng đọc tiếng Trung. Trên điện thoại hãy vào Cài đặt, mục Ngôn ngữ hoặc Trợ năng/Giọng nói, tải thêm giọng "Tiếng Trung (Trung Quốc)", rồi mở lại web. Dùng Chrome hoặc Edge trên máy tính cũng thường có giọng hay hơn.</small>`}</div>`;
  }
  function register() {
    const A = AppKit.actions;
    A["tts-test"] = () => Core.speak(SAMPLE);
    A["tts-style"] = (v) => { Core.setVStyle(v); Core.speak(SAMPLE); render(); };
    A["tts-rate"] = (v) => { Core.setTtsRate(+v); Core.speak(SAMPLE); render(); };
    document.addEventListener("change", (e) => { const s = e.target; if (s && s.id === "tts-voice") { Core.setVoice(s.value); Core.speak(SAMPLE); } });
    setInterval(pill, 800);
    if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", () => { try { Core.voiceReady(); } catch (e) {} });
  }
  // Nút tốc độ nổi: hiện ở mọi màn hình có nút nghe/đọc, bấm để đổi tốc độ nhanh hoặc đổi giọng
  function pill() {
    const need = !document.documentElement.classList.contains("auth-locked") && !!document.querySelector('#app [data-act="speak"], #app use[href="#i-volume-2"], #app use[href="#i-headphones"], #app .gamebar, #app [data-act*="listen"]') && !document.querySelector("#guide, #tour");
    let el = document.getElementById("spd");
    if (!need) { if (el) el.remove(); return; }
    const r = Core.voiceInfo().rate, label = `${r}x`;
    if (!el) {
      el = document.createElement("div"); el.id = "spd";
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-s]"); if (!b) return; const a = b.dataset.s;
        if (a === "toggle") return el.classList.toggle("open");
        if (a === "voice") { el.classList.remove("open"); try { AppKit.openVoiceSettings(); } catch (er) {} return; }
        Core.setTtsRate(+a); el.classList.remove("open"); const last = Core.lastSpoken(); if (last) Core.speak(last); paint(el);
      });
      document.body.appendChild(el); paint(el);
    } else if (el.dataset.r !== label) paint(el);
  }
  function paint(el) {
    const r = Core.voiceInfo().rate; el.dataset.r = `${r}x`;
    el.innerHTML = `<div class="spd-pop">${RATES.map((x) => `<button type="button" class="${Math.abs(r - x) < .01 ? "on" : ""}" data-s="${x}">${x}x</button>`).join("")}<button type="button" class="spd-v" data-s="voice">Chọn giọng khác</button></div><button type="button" class="spd-btn" data-s="toggle" aria-label="Tốc độ đọc">${AppKit.ic("volume-2")} ${r}x</button>`;
  }
  return { rowHtml, register, pill, innerHtml: () => rowHtml(true) };
})();