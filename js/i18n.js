// ph20 (2026-11-28): bỏ chức năng đổi ngôn ngữ theo yêu cầu của Duy. Web luôn hiện tiếng Việt.
// Giữ nguyên tên hàm (I18n.add, set, pickerHtml, init, tr, apply) để mã cũ và các tệp lang-*.js gọi vào không bị lỗi.
// Ai lỡ chọn English/中文 trước đây: xoá lựa chọn cũ để lần sau vào là tiếng Việt.
const I18n = (() => {
  const LANGS = [["vi", "Tiếng Việt"]];
  const KEY = "tdgame.lang";
  try { localStorage.removeItem(KEY); } catch (e) {}
  const noop = () => {};
  function apply() { document.documentElement.lang = "vi"; }
  function init() {
    try { if (typeof Core !== "undefined" && Core.S && Core.S.ui && Core.S.ui.lang && Core.S.ui.lang !== "vi") { delete Core.S.ui.lang; Core.save(); } } catch (e) {}
    apply();
    if (window.AppKit && AppKit.actions) AppKit.actions["lang-set"] = noop;
  }
  return { LANGS, add: noop, set: noop, get lang() { return "vi"; }, pickerHtml: () => "", init, tr: (s) => s, apply };
})();
