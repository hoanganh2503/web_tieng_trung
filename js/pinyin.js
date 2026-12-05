// Nhập môn Pinyin: bài học (có IPA, vị trí phát âm) và bộ tạo câu hỏi ôn tập. Hiển thị nằm trong app.js.
const PinyinData = (() => {
  const SYL = window.PYSYL || {};
  const TONES = { ā: 1, á: 2, ǎ: 3, à: 4, ē: 1, é: 2, ě: 3, è: 4, ī: 1, í: 2, ǐ: 3, ì: 4, ō: 1, ó: 2, ǒ: 3, ò: 4, ū: 1, ú: 2, ǔ: 3, ù: 4, ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4 };
  const plain = (s) => s.replace(/[ǖǘǚǜü]/g, "v").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const toneOf = (s) => { for (const c of s) if (TONES[c]) return TONES[c]; return 5; };
  const INITS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];
  const parse = (s) => {
    const k = plain(s), i = INITS.find((x) => k.startsWith(x)) || "";
    return { s, k, i, f: k.slice(i.length), t: toneOf(s) };
  };
  const ALL = Object.keys(SYL).map(parse).filter((x) => x.f);
  const byKey = {};
  ALL.forEach((x) => { (byKey[x.k] = byKey[x.k] || []).push(x); });
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const say = (s) => SYL[s];
  const disp = (s) => s.replace(/v/g, "ü");
  const dedup = (arr, key) => { const seen = new Set(); return arr.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

  // ---- Bài học ----
  const V = (p, ch, py, ipa, vi) => ({ p, ch, py, ipa, vi });
  const LESSONS = [
    {
      id: "p1", title: "Thanh điệu", sub: "4 thanh điệu và thanh nhẹ", games: ["hear", "same", "mark"], quiz: { kind: "tone" },
      intro: `<p>Tiếng Trung phổ thông có <b>4 thanh điệu</b> và <b>thanh nhẹ</b>. Cùng một âm tiết nhưng khác thanh điệu là <b>khác nghĩa</b> (mā 妈 = mẹ, mǎ 马 = ngựa). Bấm từng ô để nghe, rồi đọc theo.</p>
        <p class="note">Số trong ngoặc là <b>thang 5 độ</b> do nhà ngôn ngữ Triệu Nguyên Nhiệm đề xuất: 1 là thấp nhất, 5 là cao nhất. Ví dụ 55 nghĩa là bắt đầu ở mức 5 và giữ nguyên ở mức 5.</p>`,
      groups: [{
        title: "Âm “ma” với 4 thanh điệu", tones: true, items: [
          V("mā", "妈", "mā", "55", "<b>Thanh 1</b> (55): cao và bằng. Giữ giọng ở mức cao, kéo đều, không lên xuống. Nghĩa: mẹ."),
          V("má", "麻", "má", "35", "<b>Thanh 2</b> (35): đi lên từ mức giữa lên mức cao, như khi hỏi lại “hả?”. Nghĩa: gai, tê."),
          V("mǎ", "马", "mǎ", "214", "<b>Thanh 3</b> (214): hạ xuống thấp rồi nhích lên. Khi nói nhanh thường chỉ đọc <b>nửa thanh 3</b> (21): xuống thấp, không lên lại. Nghĩa: ngựa."),
          V("mà", "骂", "mà", "51", "<b>Thanh 4</b> (51): rơi nhanh từ cao xuống thấp, dứt khoát như ra lệnh “Đi!”. Nghĩa: mắng."),
          V("ma", "吗", "ma", "·", "<b>Thanh nhẹ</b>: đọc ngắn và nhẹ, không có dấu, độ cao phụ thuộc thanh đứng trước. Ví dụ trợ từ nghi vấn 吗."),
        ],
      }, {
        title: "Cặp dễ nhầm: chỉ khác thanh điệu", items: [
          V("mǎi", "买", "mǎi", "", "mǎi = <b>mua</b>"), V("mài", "卖", "mài", "", "mài = <b>bán</b>"),
          V("wèn", "问", "wèn", "", "wèn = <b>hỏi</b>"), V("wén", "文", "wén", "", "wén = <b>văn</b>"),
          V("shì", "是", "shì", "", "shì = <b>là</b>"), V("shí", "十", "shí", "", "shí = <b>mười</b>"),
          V("qǐ", "起", "qǐ", "", "qǐ = <b>dậy, lên</b>"), V("qì", "气", "qì", "", "qì = <b>khí</b>"),
        ],
      }],
      tips: `<h4 class="h4">So với tiếng Việt</h4>
        <p>Tiếng Việt có 6 thanh nên rất dễ đọc nhầm thanh Trung theo thói quen. Chỉ nên hiểu so sánh dưới đây là <b>gần đúng</b>: thanh 1 giống giọng ngang nhưng cao hơn và đều hơn; thanh 2 gần thanh sắc; thanh 3 gần thanh hỏi nhưng trầm và dài hơn; thanh 4 rơi dứt khoát, không kéo dài như thanh huyền. <b>Hãy ưu tiên nghe mẫu và bắt chước.</b></p>
        <h4 class="h4">Quy tắc đặt dấu thanh</h4>
        <p>Dấu thanh đặt trên nguyên âm. Thứ tự ưu tiên: <b>a</b> trước, rồi <b>o</b> hoặc <b>e</b>. Nếu chỉ có <b>i</b> và <b>u</b> đứng cạnh nhau (iu, ui) thì đặt dấu lên chữ đứng <b>sau</b>: jiǔ, duì. Chữ <b>i</b> mang dấu thì bỏ chấm: yī, nǐ.</p>`,
    },
    {
      id: "p2", title: "Vận mẫu đơn", sub: "a o e i u ü và er", games: ["hear", "same", "see"], quiz: { kind: "vowel" },
      intro: `<p><b>Vận mẫu đơn</b> là các nguyên âm cơ bản. Điều quan trọng là <b>khẩu hình</b>: độ mở của miệng, vị trí lưỡi, môi tròn hay dẹt. Soi gương khi tập.</p>`,
      groups: [{
        title: "Nguyên âm", items: [
          V("a", "阿", "ā", "[a]", "Miệng mở to, lưỡi thấp, môi tự nhiên. Giống “a” của tiếng Việt."),
          V("o", "哦", "ō", "[o]", "Môi tròn vừa, lưỡi hơi lùi. Gần “ô” của tiếng Việt, đừng đọc thành “o” mở."),
          V("e", "鹅", "é", "[ɤ]", "Miệng mở vừa, <b>môi dẹt</b>, lưỡi lùi về sau. Gần “ơ” nhưng phát ra từ phía sau miệng. <b>Không đọc là “ê”.</b>"),
          V("i", "一", "yī", "[i]", "Môi dẹt, lưỡi cao, đầu lưỡi chạm răng dưới. Giống “i” tiếng Việt."),
          V("u", "五", "wǔ", "[u]", "Môi chụm tròn nhỏ, lưỡi lùi và cao. Giống “u” tiếng Việt."),
          V("ü", "鱼", "yú", "[y]", "Giữ lưỡi như khi đọc “i”, rồi <b>chụm tròn môi</b> như đọc “u”. Tiếng Việt không có âm này; gần “uy” nhưng ngắn và không trượt."),
          V("er", "儿", "ér", "[ɚ]", "Đọc “ơ” rồi <b>cuốn đầu lưỡi lên</b> về phía vòm miệng, như âm “r” cuối của tiếng Anh “her”."),
        ],
      }],
      tips: `<h4 class="h4">Chú ý</h4>
        <p><b>e</b> đọc khác nhau tùy vị trí: đứng một mình là [ɤ] (é); trong <b>ie, üe</b> đọc gần “ê” [ɛ]; trong <b>ei</b> đọc [e]; trong <b>en, eng</b> đọc gần “ơ” [ə].</p>
        <p><b>i</b> sau z, c, s, zh, ch, sh, r không đọc như “i” mà gần “ư” (zì, cì, sì, zhī, chī, shī, rì). Đây là chữ “i” đặc biệt chỉ để ghi âm kéo dài của phụ âm.</p>`,
    },
    {
      id: "p3", title: "Thanh mẫu: môi và đầu lưỡi", sub: "b p m f · d t n l", games: ["hear", "same", "see", "build"], quiz: { kind: "init", set: ["b", "p", "m", "f", "d", "t", "n", "l"] },
      intro: `<p><b>Thanh mẫu</b> là phụ âm đầu. Với người Việt, khó nhất là phân biệt <b>âm không bật hơi</b> (b, d, g, j, zh, z) và <b>âm bật hơi</b> (p, t, k, q, ch, c). Đặt một tờ giấy mỏng trước miệng: âm bật hơi làm giấy bay, âm không bật hơi thì không.</p>
        <p class="note">Lưu ý quan trọng: <b>b, d, g không phải là “b, đ, g” của tiếng Việt</b>. Đây là các âm vô thanh (dây thanh không rung) nên nghe gần “p, t, k” hơn.</p>`,
      groups: [
        { title: "Âm hai môi và môi răng", items: [
          V("b", "八", "bā", "[p]", "Hai môi khép rồi bật ra, <b>không bật hơi</b>. Gần “p” trong “pa” của tiếng Việt, nhẹ và dứt khoát."),
          V("p", "怕", "pà", "[pʰ]", "Giống b nhưng <b>bật hơi mạnh</b>: sau khi môi bật ra có một luồng gió thổi mạnh."),
          V("m", "妈", "mā", "[m]", "Hai môi khép, hơi thoát ra mũi. Giống “m” tiếng Việt."),
          V("f", "发", "fā", "[f]", "Răng trên chạm nhẹ môi dưới, hơi thoát ra ma sát. Giống “ph” tiếng Việt."),
        ] },
        { title: "Âm đầu lưỡi", items: [
          V("d", "大", "dà", "[t]", "Đầu lưỡi chạm lợi trên rồi bật ra, <b>không bật hơi</b>. Gần “t” của tiếng Việt, <b>không đọc là “đ”</b>."),
          V("t", "他", "tā", "[tʰ]", "Giống d nhưng <b>bật hơi mạnh</b>. Gần “th” tiếng Việt."),
          V("n", "你", "nǐ", "[n]", "Đầu lưỡi chạm lợi trên, hơi thoát ra mũi. Giống “n” tiếng Việt."),
          V("l", "来", "lái", "[l]", "Đầu lưỡi chạm lợi trên, hơi thoát ra hai bên lưỡi. Giống “l” tiếng Việt."),
        ] },
      ],
      tips: `<h4 class="h4">Lỗi người Việt hay mắc</h4>
        <p>Đọc <b>d</b> thành “đ” hoặc “d/z”, đọc <b>b</b> thành “b” Việt. Hãy nhớ: b ≈ p nhẹ, d ≈ t nhẹ. Cặp <b>b/p</b> và <b>d/t</b> khác nhau ở <b>bật hơi</b>, không phải ở độ trầm bổng.</p>`,
    },
    {
      id: "p4", title: "Thanh mẫu: gốc lưỡi và mặt lưỡi", sub: "g k h · j q x", games: ["hear", "same", "see", "build"], quiz: { kind: "init", set: ["g", "k", "h", "j", "q", "x"] },
      intro: `<p>Nhóm <b>g, k, h</b> phát âm bằng gốc lưỡi (chạm ngạc mềm). Nhóm <b>j, q, x</b> phát âm bằng mặt lưỡi (áp lên vòm cứng), <b>chỉ đi với i hoặc ü</b>.</p>`,
      groups: [
        { title: "Âm gốc lưỡi", items: [
          V("g", "哥", "gē", "[k]", "Gốc lưỡi chạm ngạc mềm rồi bật ra, <b>không bật hơi</b>. Gần “c/k” tiếng Việt, nhẹ."),
          V("k", "可", "kě", "[kʰ]", "Giống g nhưng <b>bật hơi mạnh</b>. Gần “k” bật hơi, <b>không phải “kh”</b> của tiếng Việt."),
          V("h", "好", "hǎo", "[x]", "Gốc lưỡi gần ngạc mềm, hơi ma sát <b>mạnh ở cổ họng</b>. Nằm giữa “h” và “kh” của tiếng Việt."),
        ] },
        { title: "Âm mặt lưỡi (chỉ đi với i, ü)", items: [
          V("j", "家", "jiā", "[tɕ]", "Đầu lưỡi chạm răng dưới, mặt lưỡi áp vòm cứng rồi bật ra, <b>không bật hơi</b>, môi dẹt. Gần “ch” nhẹ của tiếng Việt."),
          V("q", "七", "qī", "[tɕʰ]", "Giống j nhưng <b>bật hơi mạnh</b>. Gần “ch” bật hơi."),
          V("x", "西", "xī", "[ɕ]", "Đầu lưỡi chạm răng dưới, mặt lưỡi gần vòm cứng, hơi xát nhẹ, môi dẹt. Gần “x/xi” nhưng lưỡi áp vòm hơn."),
        ] },
      ],
      tips: `<h4 class="h4">Quy tắc quan trọng</h4>
        <p>j, q, x đi với <b>ü</b> thì viết <b>u</b> (bỏ hai chấm): <b>jū 居, qù 去, xué 学</b>. Chúng vẫn đọc là ü. Nhưng sau <b>n, l</b> phải giữ hai chấm: <b>nǚ 女, lǜ 绿</b>.</p>
        <p class="note">Lỗi hay gặp: đọc j, q, x như “gi/ch/x” miền Nam hoặc như “z, c, s”. Hãy giữ đầu lưỡi chạm <b>răng dưới</b>, không cuốn lưỡi.</p>`,
    },
    {
      id: "p5", title: "Thanh mẫu: cuốn lưỡi và lưỡi thẳng", sub: "zh ch sh r · z c s · y w", games: ["hear", "same", "see", "build"], quiz: { kind: "init", set: ["zh", "ch", "sh", "r", "z", "c", "s"] },
      intro: `<p>Đây là nhóm khó nhất. <b>zh, ch, sh, r</b> là âm <b>cuốn lưỡi</b> (đầu lưỡi cong lên chạm vòm miệng phía trước). <b>z, c, s</b> là âm <b>đầu lưỡi thẳng</b> (đầu lưỡi sát mặt sau răng trên).</p>
        <p class="note">Mẹo kiểm tra: soi gương. Khi đọc zh, ch, sh, r bạn thấy đầu lưỡi cong lên; khi đọc z, c, s thì đầu lưỡi nằm phẳng sau răng.</p>`,
      groups: [
        { title: "Âm cuốn lưỡi", items: [
          V("zh", "中", "zhōng", "[ʈʂ]", "Đầu lưỡi cong chạm vòm trước, bật ra, <b>không bật hơi</b>. Gần “tr” cuốn lưỡi."),
          V("ch", "吃", "chī", "[ʈʂʰ]", "Giống zh nhưng <b>bật hơi mạnh</b>."),
          V("sh", "书", "shū", "[ʂ]", "Đầu lưỡi cong gần vòm trước, hơi xát ra. Gần “s” cuốn lưỡi (kiểu “s” miền Nam)."),
          V("r", "人", "rén", "[ʐ]", "Vị trí như sh nhưng dây thanh rung. Gần “r” cuốn lưỡi nhẹ, không rung lưỡi như “r” tiếng Việt."),
        ] },
        { title: "Âm đầu lưỡi thẳng", items: [
          V("z", "字", "zì", "[ts]", "Đầu lưỡi chạm mặt sau răng trên rồi tách ra, <b>không bật hơi</b>. Giống “ts” trong “tsunami”."),
          V("c", "菜", "cài", "[tsʰ]", "Giống z nhưng <b>bật hơi mạnh</b>."),
          V("s", "三", "sān", "[s]", "Đầu lưỡi sát mặt sau răng, hơi xát ra. Giống “x” của tiếng Việt, lưỡi thẳng."),
        ] },
        { title: "Bán nguyên âm y, w", items: [
          V("y", "一", "yī", "[j]", "Đứng đầu âm tiết thay cho i hoặc ü: yī, yǒu, yuè. Đọc như “i” ngắn rồi chuyển sang vần sau."),
          V("w", "我", "wǒ", "[w]", "Đứng đầu âm tiết thay cho u: wǒ, wán, wèn. Đọc như “u” ngắn rồi chuyển sang vần sau."),
        ] },
      ],
      tips: `<h4 class="h4">Cặp dễ nhầm</h4>
        <p><b>zh/z, ch/c, sh/s</b> khác nhau ở vị trí lưỡi (cuốn hay thẳng). Ví dụ: zhī 知 / zī 资, chī 吃 / cī 刺, shì 是 / sì 四. Người Việt hay nhầm vì tiếng Việt không phân biệt rõ.</p>`,
    },
    {
      id: "p6", title: "Vận mẫu ghép", sub: "ai ei ao ou", games: ["hear", "same", "see", "build", "mark"], quiz: { kind: "final", set: ["ai", "ei", "ao", "ou"] },
      intro: `<p>Vận mẫu ghép gồm hai nguyên âm đọc liền nhau, <b>trượt</b> từ âm đầu (đọc rõ, dài hơn) sang âm sau (đọc nhẹ, ngắn hơn).</p>`,
      groups: [{
        title: "4 vận mẫu ghép", items: [
          V("ai", "爱", "ài", "[ai]", "Bắt đầu bằng “a” mở rộng, trượt nhanh lên “i”. Giống “ai” tiếng Việt."),
          V("ei", "黑", "hēi", "[ei]", "Bắt đầu bằng “ê”, trượt lên “i”. Gần “ây” nhưng mở hơn, như “ê-i”."),
          V("ao", "好", "hǎo", "[au]", "Bắt đầu bằng “a”, trượt đến “u”. Giống “ao” tiếng Việt (chữ cuối đọc như “u”, không phải “o”)."),
          V("ou", "都", "dōu", "[ou]", "Bắt đầu bằng “ô”, trượt đến “u”. Gần “âu” nhưng môi tròn hơn."),
        ],
      }],
      tips: `<h4 class="h4">Quy tắc đặt dấu</h4>
        <p>Đặt dấu lên nguyên âm đầu: <b>ài, hēi, hǎo, dōu</b>. (Quy tắc: a, rồi o/e.)</p>`,
    },
    {
      id: "p7", title: "Vận mẫu mũi", sub: "an en ang eng ong", games: ["hear", "same", "see", "build", "mark"], quiz: { kind: "final", set: ["an", "en", "ang", "eng", "ong"] },
      intro: `<p>Vận mẫu mũi kết thúc bằng <b>-n</b> (đầu lưỡi chạm lợi trên) hoặc <b>-ng</b> (gốc lưỡi chạm ngạc mềm). Phân biệt -n và -ng là điểm quan trọng khi nghe.</p>`,
      groups: [
        { title: "Kết thúc bằng -n", items: [
          V("an", "三", "sān", "[an]", "“a” rồi đầu lưỡi chạm lợi trên. Gần “an” tiếng Việt."),
          V("en", "门", "mén", "[ən]", "“ơ” ngắn rồi đầu lưỡi chạm lợi trên. Gần “ơn / ân”."),
        ] },
        { title: "Kết thúc bằng -ng", items: [
          V("ang", "忙", "máng", "[aŋ]", "“a” mở rồi gốc lưỡi chạm ngạc mềm. Giống “ang” tiếng Việt."),
          V("eng", "冷", "lěng", "[əŋ]", "“ơ” ngắn rồi gốc lưỡi chạm ngạc mềm. Gần “ơng”."),
          V("ong", "中", "zhōng", "[ʊŋ]", "Môi tròn, âm gần “u” ngắn rồi gốc lưỡi chạm ngạc mềm. Gần “ung”."),
        ] },
      ],
      tips: `<h4 class="h4">Mẹo nghe</h4>
        <p>Cặp <b>-n / -ng</b>: bān 班 (lớp) / bāng 帮 (giúp); mén 门 (cửa) / méng 萌. Khi đọc -ng, miệng mở và hơi vang ở mũi sau, <b>lưỡi không chạm lợi</b>.</p>`,
    },
    {
      id: "p8", title: "Vần bắt đầu bằng i, u, ü", sub: "ia ie iao iu ian in iang ing iong · ua uo uai ui uan un uang · üe üan ün", games: ["hear", "same", "see", "build", "mark"],
      quiz: { kind: "final", set: ["ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong", "ua", "uo", "uai", "ui", "uan", "un", "uang", "ue", "ve", "van", "vn"] },
      intro: `<p>Các vần này mở đầu bằng <b>i</b>, <b>u</b> hoặc <b>ü</b> (gọi là <b>giới âm</b>) rồi nối với vận mẫu khác. Đọc liền mạch, giới âm đọc nhẹ và ngắn.</p>`,
      groups: [
        { title: "Bắt đầu bằng i", items: [
          V("ia", "家", "jiā", "[ia]", "“i” ngắn rồi mở thành “a”. Gần “ia / da”."),
          V("ie", "谢", "xiè", "[iɛ]", "“i” rồi trượt sang “ê”. Gần “iê”. (chữ e ở đây đọc “ê”)"),
          V("iao", "小", "xiǎo", "[iau]", "“i” + “ao”. Gần “iêu” nhưng a mở rõ, như “i-ao”."),
          V("iu", "九", "jiǔ", "[iou]", "Viết gọn của <b>iou</b>: “i” + “ôu”. Gần “iêu” ngắn; “o” ở giữa đọc rất nhẹ."),
          V("ian", "见", "jiàn", "[iɛn]", "“i” + “ên” (chữ a ở đây đọc gần “ê”). Gần “iên”."),
          V("in", "今", "jīn", "[in]", "Giống “in” tiếng Việt."),
          V("iang", "想", "xiǎng", "[iaŋ]", "“i” + “ang”. Gần “iang”."),
          V("ing", "听", "tīng", "[iŋ]", "“i” rồi gốc lưỡi chạm ngạc mềm. Gần “inh / iêng” (kết thúc bằng -ng, không phải -nh mở)."),
          V("iong", "用", "yòng", "[yʊŋ]", "Môi tròn ngay từ đầu rồi vào “ung”. Gần “yung”."),
        ] },
        { title: "Bắt đầu bằng u", items: [
          V("ua", "花", "huā", "[ua]", "“u” ngắn rồi mở thành “a”. Gần “oa”."),
          V("uo", "我", "wǒ", "[uo]", "“u” ngắn rồi sang “o” (môi tròn giữ nguyên). Gần “ua / uô”."),
          V("uai", "快", "kuài", "[uai]", "“u” + “ai”. Gần “oai”."),
          V("ui", "对", "duì", "[uei]", "Viết gọn của <b>uei</b>: “u” + “ây”. Gần “uây”."),
          V("uan", "完", "wán", "[uan]", "“u” + “an”. Gần “oan”."),
          V("un", "春", "chūn", "[uən]", "Viết gọn của <b>uen</b>: “u” + “ơn”. Gần “uân”."),
          V("uang", "床", "chuáng", "[uaŋ]", "“u” + “ang”. Gần “oang”."),
        ] },
        { title: "Bắt đầu bằng ü", items: [
          V("üe", "学", "xué", "[yɛ]", "Môi tròn như ü rồi mở sang “ê”. Gần “uê” với môi chụm."),
          V("üan", "远", "yuǎn", "[yɛn]", "ü + “ên” (a đọc gần “ê”). Gần “uyên”."),
          V("ün", "云", "yún", "[yn]", "ü + n. Gần “uyn” với môi chụm."),
        ] },
      ],
      tips: `<h4 class="h4">Quy tắc đặt dấu</h4>
        <p>Có a thì dấu lên a: <b>jiāo, xiǎng, guāng</b>. Không có a thì lên o hoặc e: <b>wǒ, xiè</b>. Với <b>iu</b> và <b>ui</b>, dấu lên chữ đứng sau: <b>jiǔ, duì</b>.</p>`,
    },
    {
      id: "p9", title: "Quy tắc viết và biến điệu", sub: "y, w, ü, 不, 一, hai thanh 3 liền nhau", games: ["sandhi", "spell", "mark"], quiz: { kind: "sandhi" },
      intro: `<p>Một vài quy tắc giúp bạn <b>đọc đúng điều nhìn thấy</b>. Bấm các ô mẫu để nghe.</p>`,
      groups: [],
      rules: [
        { t: "Chữ y và w", d: "Khi vần bắt đầu bằng i, u, ü mà <b>không có phụ âm đầu</b> thì đổi: <b>i → yi, ia → ya, ie → ye, iao → yao, iu → you, ian → yan, in → yin, iang → yang, ing → ying, iong → yong; u → wu, ua → wa, uo → wo, uai → wai, ui → wei, uan → wan, un → wen, uang → wang; ü → yu, üe → yue, üan → yuan, ün → yun</b>.", ex: [["yī", "一"], ["wǒ", "我"], ["yuè", "月"]] },
        { t: "iu, ui, un là viết gọn", d: "<b>iu = iou</b>, <b>ui = uei</b>, <b>un = uen</b>. Chúng được viết gọn khi đứng sau phụ âm đầu (jiu, dui, chun) nhưng vẫn đọc đủ ba âm.", ex: [["jiǔ", "九"], ["duì", "对"], ["chūn", "春"]] },
        { t: "ü sau j, q, x, y", d: "Viết <b>u</b> thay cho ü (bỏ hai chấm): <b>ju, qu, xu, yu</b>. Sau <b>n, l</b> thì phải giữ ü: <b>nǚ (女), lǜ (绿)</b>.", ex: [["qù", "去"], ["nǚ", "女"], ["lǜ", "绿"]] },
        { t: "Hai thanh 3 liền nhau", d: "Thanh 3 đứng trước thanh 3 thì đọc thành <b>thanh 2</b>. Viết <b>nǐ hǎo</b> nhưng đọc là <b>ní hǎo</b>.", ex: [["nǐ", "你"], ["hǎo", "好"]] },
        { t: "不 (bù)", d: "不 vốn là thanh 4. Đứng trước thanh 4 thì đọc <b>bú</b>: <b>bú shì</b> (不是), <b>bú yào</b> (不要). Trước thanh 1, 2, 3 vẫn đọc <b>bù</b>: bù hē, bù lái, bù hǎo.", ex: [["bù", "不"], ["shì", "是"]] },
        { t: "一 (yī)", d: "Đứng một mình hoặc khi đếm số: <b>yī</b>. Trước thanh 4: <b>yí</b> (yí gè). Trước thanh 1, 2, 3: <b>yì</b> (yì tiān, yì nián, yì qǐ).", ex: [["yī", "一"], ["gè", "个"]] },
        { t: "Dấu cách âm ( ' )", d: "Khi hai âm tiết dính nhau dễ đọc nhầm thì thêm dấu ': <b>Xī'ān</b> (西安) khác <b>xiān</b> (先).", ex: [["xī", "西"], ["xiān", "先"]] },
      ],
      tips: "",
    },
  ];

  // ---- Các trò ôn tập ----
  const GAMES = {
    hear: { name: "Nghe, chọn đáp án", desc: "Nghe một âm rồi chọn đúng âm tiết. 10 câu.", ic: "headphones" },
    same: { name: "Giống hay khác?", desc: "Nghe hai âm liên tiếp, quyết định giống nhau hay khác nhau.", ic: "audio-waveform" },
    see: { name: "Nhìn pinyin, chọn âm", desc: "Đọc một âm tiết, rồi nghe 4 âm và chọn âm đúng.", ic: "eye" },
    build: { name: "Nghe, ghép âm tiết", desc: "Nghe và ghép phụ âm, vần, thanh điệu thành âm tiết.", ic: "blocks" },
    mark: { name: "Đặt dấu thanh", desc: "Dấu thanh phải đặt lên nguyên âm nào?", ic: "pencil-line" },
    sandhi: { name: "Biến điệu", desc: "Chữ này thực tế đọc là gì? (不, 一, hai thanh 3)", ic: "refresh-cw" },
    spell: { name: "Quy tắc viết", desc: "y, w, ü, iu, ui, un: viết thế nào cho đúng?", ic: "scroll-text" },
    total: { name: "Ôn tổng hợp", desc: "20 câu trộn đủ loại từ mọi bài.", ic: "crown" },
  };

  const toneBases = () => Object.values(byKey).filter((a) => [1, 2, 3, 4].every((t) => a.some((x) => x.t === t)));
  const toneLabel = (t) => `Thanh ${t}`;
  const poolOf = (lesson) => {
    const q = lesson.quiz;
    if (q.kind === "init") return ALL.filter((x) => q.set.includes(x.i) && x.i !== "y" && x.i !== "w" && !x.f.startsWith("v"));
    if (q.kind === "final") return ALL.filter((x) => q.set.includes(x.f) && x.i !== "y" && x.i !== "w");
    return ALL.filter((x) => x.i && x.i !== "y" && x.i !== "w");
  };
  // Âm gây nhầm với âm t: cùng vần khác phụ âm đầu (init), cùng phụ âm đầu khác vần (final).
  const confusers = (t, kind, set) => {
    let d = kind === "init"
      ? ALL.filter((x) => x.f === t.f && x.i !== t.i && x.i !== "y" && x.i !== "w")
      : ALL.filter((x) => x.i === t.i && x.f !== t.f && x.i !== "y" && x.i !== "w");
    d = d.sort((a, b) => ((set || []).includes(kind === "init" ? b.i : b.f) - (set || []).includes(kind === "init" ? a.i : a.f)) || (b.t === t.t) - (a.t === t.t));
    return dedup(d, (x) => (kind === "init" ? x.i : x.f));
  };

  function qTone() {
    const base = pick(toneBases()), t = pick([1, 2, 3, 4]), x = base.find((y) => y.t === t);
    return { say: say(x.s), prompt: "Nghe và chọn thanh điệu", opts: [1, 2, 3, 4].map((n) => ({ label: toneLabel(n), tone: n, ok: n === t })), why: `Âm này là ${x.s}, thanh ${t}.` };
  }
  function vowelItems() { return LESSONS[1].groups[0].items.filter((i) => i.p !== "er"); }
  function qVowel() {
    const items = vowelItems(), it = pick(items), opts = shuffle(items).slice(0, 4);
    if (!opts.includes(it)) opts[0] = it;
    return { say: it.ch, prompt: "Nghe và chọn nguyên âm", opts: shuffle(opts).map((o) => ({ label: o.p, ok: o === it })), why: `Đáp án: ${it.p}` };
  }
  function qHear(lesson) {
    const q = lesson.quiz;
    if (q.kind === "tone") return qTone();
    if (q.kind === "vowel") return qVowel();
    if (q.kind === "sandhi") return qSandhi();
    for (let n = 0; n < 80; n++) {
      const t = pick(poolOf(lesson)), d = confusers(t, q.kind, q.set);
      if (!t || d.length < 2) continue;
      return { say: say(t.s), prompt: "Nghe và chọn âm tiết đúng", opts: shuffle([t, ...d.slice(0, 3)]).map((o) => ({ label: disp(o.s), ok: o === t })), why: `Đáp án: ${disp(t.s)}` };
    }
    return qTone();
  }
  function qSame(lesson) {
    const q = lesson.quiz, same = Math.random() < 0.5;
    let a, b;
    if (q.kind === "tone") {
      const base = pick(toneBases()), ts = shuffle([1, 2, 3, 4]);
      a = base.find((y) => y.t === ts[0]); b = same ? a : base.find((y) => y.t === ts[1]);
    } else if (q.kind === "vowel") {
      const items = shuffle(vowelItems()); a = { s: items[0].p, ch: items[0].ch }; b = same ? a : { s: items[1].p, ch: items[1].ch };
    } else {
      for (let n = 0; n < 80; n++) {
        const t = pick(poolOf(lesson)), d = confusers(t, q.kind === "sandhi" ? "init" : q.kind, q.set);
        if (!t || !d.length) continue;
        a = t; b = same ? t : d[0]; break;
      }
      if (!a) return qTone();
    }
    const A = a.ch || say(a.s), B = b.ch || say(b.s);
    return { says: [A, B], prompt: "Hai âm vừa nghe giống nhau hay khác nhau?", opts: [{ label: "Giống nhau", ok: same }, { label: "Khác nhau", ok: !same }], why: same ? `Hai âm giống nhau: ${disp(a.s)}.` : `Hai âm khác nhau: ${disp(a.s)} và ${disp(b.s)}.` };
  }
  function qSee(lesson) {
    const q = lesson.quiz;
    if (q.kind === "vowel") {
      const items = vowelItems(), it = pick(items), others = shuffle(items.filter((x) => x !== it)).slice(0, 3);
      return { show: it.p, prompt: "Nhìn nguyên âm này. Âm nào đọc đúng?", opts: shuffle([it, ...others]).map((o) => ({ audio: o.ch, ok: o === it })), why: `Đáp án: ${it.p}` };
    }
    if (q.kind === "tone" || q.kind === "sandhi") return qHear(lesson);
    for (let n = 0; n < 80; n++) {
      const t = pick(poolOf(lesson)), d = confusers(t, q.kind, q.set);
      if (!t || d.length < 3) continue;
      return { show: disp(t.s), prompt: "Nhìn âm tiết này. Âm nào đọc đúng?", opts: shuffle([t, ...d.slice(0, 3)]).map((o) => ({ audio: say(o.s), ok: o === t, hint: disp(o.s) })), why: `Đáp án: ${disp(t.s)}` };
    }
    return qHear(lesson);
  }
  function qBuild(lesson) {
    const q = lesson.quiz;
    if (q.kind !== "init" && q.kind !== "final") return qHear(lesson);
    for (let n = 0; n < 80; n++) {
      const t = pick(poolOf(lesson).filter((x) => x.i)), d = confusers(t, q.kind, q.set);
      if (!t || d.length < 2) continue;
      const inits = [t.i, ...(q.kind === "init" ? d.map((x) => x.i) : shuffle(INITS.filter((i) => i !== "y" && i !== "w" && i !== t.i)))].slice(0, 5);
      const fins = [t.f, ...(q.kind === "final" ? d.map((x) => x.f) : shuffle(ALL.filter((x) => x.i === t.i && x.f !== t.f).map((x) => x.f))).concat(shuffle(ALL.map((x) => x.f))).filter((f) => f !== t.f)].slice(0, 5);
      return { say: say(t.s), build: true, target: { i: t.i, f: t.f, t: t.t }, tilesI: shuffle([...new Set(inits)]), tilesF: shuffle([...new Set(fins)]), prompt: "Nghe và ghép âm tiết: chọn phụ âm, vần và thanh điệu", why: `Đáp án: ${disp(t.s)}` };
    }
    return qHear(lesson);
  }
  // Đặt dấu: a > o,e > (iu: u, ui: i) > i,u,ü
  const markIdx = (f) => {
    const L = [...f];
    for (const v of ["a", "o", "e"]) { const i = L.indexOf(v); if (i >= 0) return i; }
    for (let i = L.length - 1; i >= 0; i--) if ("iuv".includes(L[i])) return i;
    return 0;
  };
  function qMark() {
    const pool = ALL.filter((x) => [...x.f].filter((c) => "aeiouv".includes(c)).length >= 2 && x.f.length <= 4);
    const t = pick(pool), L = [...t.f], mi = markIdx(t.f);
    const vowelIdx = L.map((c, i) => ("aeiouv".includes(c) ? i : -1)).filter((i) => i >= 0);
    const opts = vowelIdx.map((i) => ({ label: disp(L[i]), ok: i === mi, pos: i }));
    const toned = disp(t.s);
    return { prompt: `Đặt dấu thanh ${t.t} lên chữ nào của “${disp(t.i + t.f)}”?`, big: disp(t.i + t.f), opts, say: "", why: `Đúng là ${toned} (a trước, rồi o/e; iu, ui thì chữ sau).`, speakAfter: say(t.s) };
  }
  const SANDHI = [
    { zh: "你好", r: "ní hǎo", w: ["nǐ hǎo", "nī hǎo", "nì hǎo"], why: "Hai thanh 3 liền nhau: chữ đầu đọc thanh 2." },
    { zh: "不是", r: "bú shì", w: ["bù shì", "bǔ shì", "bū shì"], why: "不 đứng trước thanh 4 đọc là bú." },
    { zh: "不好", r: "bù hǎo", w: ["bú hǎo", "bǔ hǎo", "bū hǎo"], why: "不 đứng trước thanh 3 vẫn đọc bù." },
    { zh: "一个", r: "yí gè", w: ["yī gè", "yì gè", "yǐ gè"], why: "一 đứng trước thanh 4 đọc là yí." },
    { zh: "一天", r: "yì tiān", w: ["yī tiān", "yí tiān", "yǐ tiān"], why: "一 đứng trước thanh 1 đọc là yì." },
    { zh: "一起", r: "yì qǐ", w: ["yī qǐ", "yí qǐ", "yǐ qǐ"], why: "一 đứng trước thanh 3 đọc là yì." },
    { zh: "很好", r: "hén hǎo", w: ["hěn hǎo", "hēn hǎo", "hèn hǎo"], why: "Hai thanh 3 liền nhau: chữ đầu đọc thanh 2." },
    { zh: "水果", r: "shuí guǒ", w: ["shuǐ guǒ", "shuī guǒ", "shuì guǒ"], why: "Hai thanh 3 liền nhau: chữ đầu đọc thanh 2." },
    { zh: "不要", r: "bú yào", w: ["bù yào", "bǔ yào", "bū yào"], why: "不 đứng trước thanh 4 đọc là bú." },
    { zh: "不对", r: "bú duì", w: ["bù duì", "bǔ duì", "bū duì"], why: "不 đứng trước thanh 4 đọc là bú." },
    { zh: "不来", r: "bù lái", w: ["bú lái", "bǔ lái", "bū lái"], why: "不 đứng trước thanh 2 vẫn đọc bù." },
    { zh: "一年", r: "yì nián", w: ["yī nián", "yí nián", "yǐ nián"], why: "一 đứng trước thanh 2 đọc là yì." },
  ];
  function qSandhi() {
    const q = pick(SANDHI);
    return { say: "", prompt: `Chữ “${q.zh}” thực tế đọc là gì?`, big: q.zh, opts: shuffle([q.r, ...shuffle(q.w).slice(0, 3)]).map((o) => ({ label: o, ok: o === q.r })), why: q.why, speakAfter: q.zh };
  }
  const SPELL = [
    ["ü sau j, q, x được viết thế nào?", "ju", ["jü", "jv", "jiu"], "Sau j, q, x bỏ hai chấm: ju, qu, xu (vẫn đọc ü)."],
    ["Chữ “nǚ” (女): sau n thì viết ü hay u?", "nü", ["nu", "niu", "nuü"], "Sau n, l phải giữ hai chấm: nǚ, lǜ."],
    ["Vần “iu” thực ra là viết gọn của?", "iou", ["iuo", "ieu", "iau"], "iu = iou, chỉ viết gọn khi có phụ âm đầu."],
    ["Vần “ui” thực ra là viết gọn của?", "uei", ["uie", "uai", "uoi"], "ui = uei."],
    ["Vần “un” thực ra là viết gọn của?", "uen", ["uan", "uon", "ueng"], "un = uen."],
    ["Vần “i” đứng đầu (không phụ âm) viết là?", "yi", ["ji", "wi", "i"], "i → yi."],
    ["Vần “u” đứng đầu viết là?", "wu", ["yu", "u", "vu"], "u → wu."],
    ["Vần “ü” đứng đầu viết là?", "yu", ["wu", "ü", "yü"], "ü → yu."],
    ["Vần “üe” đứng đầu viết là?", "yue", ["yüe", "wue", "ue"], "üe → yue."],
    ["Vần “uo” đứng đầu viết là?", "wo", ["uo", "yo", "wuo"], "uo → wo."],
    ["Vần “ian” đứng đầu viết là?", "yan", ["ian", "yian", "jan"], "ian → yan."],
    ["Vần “in” đứng đầu viết là?", "yin", ["in", "yn", "win"], "in → yin."],
    ["Vần “ing” đứng đầu viết là?", "ying", ["ing", "yng", "wing"], "ing → ying."],
    ["Vần “ui” đứng đầu viết là?", "wei", ["ui", "wui", "yui"], "ui (uei) → wei."],
    ["Vần “uan” đứng đầu viết là?", "wan", ["uan", "yuan", "wuan"], "uan → wan."],
    ["Vần “üan” đứng đầu viết là?", "yuan", ["wan", "üan", "yan"], "üan → yuan."],
  ];
  function qSpell() {
    const [p, r, w, why] = pick(SPELL);
    return { say: "", prompt: p, opts: shuffle([r, ...w]).map((o) => ({ label: o, ok: o === r })), why };
  }
  const MAKERS = { hear: qHear, same: qSame, see: qSee, build: qBuild, mark: () => qMark(), sandhi: () => qSandhi(), spell: () => qSpell() };
  function makeQuestions(lesson, game, n = 10) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(MAKERS[game](lesson));
    return out;
  }
  function makeTotal(n = 20) {
    const out = [], ls = LESSONS.filter((l) => l.id !== "p9");
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      if (r < 0.1) out.push(qSandhi());
      else if (r < 0.2) out.push(qSpell());
      else if (r < 0.32) out.push(qMark());
      else { const l = pick(ls), g = pick(l.games.filter((x) => x !== "mark")); out.push(MAKERS[g](l)); }
    }
    return out;
  }

  // ---- Bảng âm tiết ----
  const CHART_INITS = ["", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s"];
  const CHART_FINALS = ["a", "o", "e", "i", "u", "v", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong", "ua", "uo", "uai", "ui", "uan", "un", "uang", "ve", "van", "vn", "er"];
  const ZERO = { i: "yi", ia: "ya", ie: "ye", iao: "yao", iu: "you", ian: "yan", in: "yin", iang: "yang", ing: "ying", iong: "yong", u: "wu", ua: "wa", uo: "wo", uai: "wai", ui: "wei", uan: "wan", un: "wen", uang: "wang", v: "yu", ve: "yue", van: "yuan", vn: "yun" };
  function cell(ini, fin, tone) {
    let key = ini + fin;
    if (ini === "") { if (ZERO[fin]) key = ZERO[fin]; }
    else if ("jqx".includes(ini) && fin.startsWith("v")) key = ini + "u" + fin.slice(1);
    const a = byKey[key];
    if (!a) return null;
    const x = a.find((y) => y.t === tone) || a[0];
    return { key, label: x.s, ch: SYL[x.s], alt: x.t !== tone };
  }

  return { LESSONS, GAMES, makeQuestions, makeTotal, CHART_INITS, CHART_FINALS, cell, display: disp, ready: Object.keys(SYL).length > 0 };
})();
