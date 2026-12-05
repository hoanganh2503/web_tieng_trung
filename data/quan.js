// Dữ liệu game quán ăn ven đường (tên đổi ở đây). Dễ mở rộng: thêm món vào `foods`, khách vào `custs`, đồ trang trí vào `decor`.
// Món: id, z (chữ Hán), p (pinyin), v (nghĩa Việt), m (lượng từ), price (vàng quán), lvl (cấp quán được mua), cost (giá mở món; free = có sẵn),
//      art (kiểu hình vẽ trong js/quan.js), c1/c2 (màu), spice/temp/sweet/size (cho phép tùy chỉnh), veg (món chay).
window.QUAN_DATA = {
  name: "Thủ Kinh Tiểu Quán",
  sign: "取经小馆",
  // Cấp quán suy ra từ tổng XP học tập (Core.S.xp). Mốc XP để đạt cấp 1, 2, 3...
  // XP cần để đạt cấp n (n = 1..100): 40 x (n-1)^1.6, làm tròn 10 (tính trong js/quan.js)
  maxLevel: 100, xpA: 40, xpP: 1.6,
  xpPerServe: 2, xpDayCap: 24,       // XP tối đa game cộng cho bảng xếp hạng mỗi ngày
  goldDayCap: 400,                   // vàng chung tối đa kiếm từ quán mỗi ngày (vàng cửa hàng web)
  offlineCapHours: 8,                // thu nhập treo tối đa
  measures: {
    wan: { z: "碗", p: "wǎn", v: "bát" }, ge: { z: "个", p: "gè", v: "cái" }, bei: { z: "杯", p: "bēi", v: "cốc" },
    pan: { z: "盘", p: "pán", v: "đĩa" }, chuan: { z: "串", p: "chuàn", v: "xiên" }, long: { z: "笼", p: "lóng", v: "lồng" },
    gen: { z: "根", p: "gēn", v: "cái" }, kuai: { z: "块", p: "kuài", v: "miếng" }
  },
  nums: [null, { z: "一", p: "yī" }, { z: "两", p: "liǎng" }, { z: "三", p: "sān" }, { z: "四", p: "sì" }, { z: "五", p: "wǔ" }],
  mods: {
    spice: { no: { z: "不要辣", p: "bú yào là", v: "không cay", tz: "不辣", tp: "bú là" }, yes: { z: "辣一点", p: "là yìdiǎn", v: "cay một chút", tz: "辣", tp: "là" } },
    temp: { hot: { z: "热", p: "rè", v: "nóng" }, ice: { z: "冰", p: "bīng", v: "đá" } },
    sweet: { less: { z: "少糖", p: "shǎo táng", v: "ít đường", tz: "少糖", tp: "shǎo táng" }, more: { z: "多糖", p: "duō táng", v: "nhiều đường", tz: "多糖", tp: "duō táng" } },
    size: { s: { z: "小", p: "xiǎo", v: "nhỏ" }, l: { z: "大", p: "dà", v: "lớn" } }
  },
  modNames: { spice: "Độ cay", temp: "Nóng / đá", sweet: "Độ ngọt", size: "Cỡ" },
  modUnlock: { spice: 2, temp: 3, sweet: 4, size: 5 },
  cats: [["main", "Món chính"], ["snack", "Ăn vặt"], ["drink", "Đồ uống"], ["sweet", "Tráng miệng"]],
  foods: [
    { id: "mifan", cat: "main", z: "米饭", p: "mǐfàn", v: "cơm", m: "wan", price: 6, lvl: 1, free: 1, art: "rice", c1: "#fffaf0", c2: "#fffaf0", veg: 1, size: 1 },
    { id: "cha", cat: "drink", z: "茶", p: "chá", v: "trà", m: "bei", price: 5, lvl: 1, free: 1, art: "cup", c1: "#c98a3b", c2: "#e3b26a", veg: 1, temp: 1, size: 1 },
    { id: "shui", cat: "drink", z: "水", p: "shuǐ", v: "nước", m: "bei", price: 3, lvl: 1, free: 1, art: "cup", c1: "#8fd0e8", c2: "#cdeefa", veg: 1, temp: 1, size: 1 },
    { id: "baozi", cat: "main", z: "包子", p: "bāozi", v: "bánh bao", m: "ge", price: 7, lvl: 1, free: 1, art: "bun", c1: "#fff6e4", c2: "#e8c99b", veg: 1 },
    { id: "niurou", cat: "main", z: "牛肉面", p: "niúròu miàn", v: "mì bò", m: "wan", price: 16, lvl: 2, cost: 80, art: "noodle", c1: "#e5a652", c2: "#9b4a2a", spice: 1, size: 1 },
    { id: "jiaozi", cat: "main", z: "饺子", p: "jiǎozi", v: "sủi cảo", m: "pan", price: 12, lvl: 3, cost: 70, art: "dumpling", c1: "#fff8ea", c2: "#e0c08f", veg: 1, spice: 1 },
    { id: "pingguo", cat: "sweet", z: "苹果", p: "píngguǒ", v: "táo tây", m: "ge", price: 4, lvl: 4, cost: 40, art: "apple", c1: "#d9453b", c2: "#4a8b3c", veg: 1 },
    { id: "chaofan", cat: "main", z: "炒饭", p: "chǎofàn", v: "cơm rang", m: "pan", price: 14, lvl: 6, cost: 120, art: "friedrice", c1: "#f2c96b", c2: "#d9453b", spice: 1, size: 1 },
    { id: "doujiang", cat: "drink", z: "豆浆", p: "dòujiāng", v: "sữa đậu nành", m: "bei", price: 6, lvl: 5, cost: 90, art: "cup", c1: "#f6ecd2", c2: "#fffaf0", veg: 1, temp: 1, sweet: 1, size: 1 },
    { id: "xiantao", cat: "sweet", z: "仙桃", p: "xiāntáo", v: "đào tiên", m: "ge", price: 18, lvl: 7, cost: 150, art: "peach", c1: "#f7b6b0", c2: "#6aa84f", veg: 1 },
    { id: "huntun", cat: "main", z: "馄饨", p: "húntun", v: "hoành thánh", m: "wan", price: 13, lvl: 9, cost: 200, art: "wonton", c1: "#fff3dc", c2: "#e9a45a", spice: 1, size: 1 },
    { id: "youtiao", cat: "snack", z: "油条", p: "yóutiáo", v: "quẩy", m: "gen", price: 5, lvl: 8, cost: 160, art: "youtiao", c1: "#e8a93f", c2: "#c07a1e", veg: 1 },
    { id: "naicha", cat: "drink", z: "奶茶", p: "nǎichá", v: "trà sữa", m: "bei", price: 10, lvl: 10, cost: 260, art: "boba", c1: "#d9b38c", c2: "#5a3b26", veg: 1, temp: 1, sweet: 1, size: 1 },
    { id: "xigua", cat: "sweet", z: "西瓜", p: "xīguā", v: "dưa hấu", m: "kuai", price: 6, lvl: 11, cost: 140, art: "melon", c1: "#e8514a", c2: "#4a8b3c", veg: 1 },
    { id: "zhou", cat: "main", z: "粥", p: "zhōu", v: "cháo", m: "wan", price: 8, lvl: 12, cost: 220, art: "porridge", c1: "#fff3dc", c2: "#e9c88a", veg: 1, size: 1 },
    { id: "kaochuan", cat: "snack", z: "烤串", p: "kǎochuàn", v: "thịt xiên nướng", m: "chuan", price: 9, lvl: 13, cost: 300, art: "skewer", c1: "#a8552d", c2: "#e8a93f", spice: 1 },
    { id: "guozhi", cat: "drink", z: "果汁", p: "guǒzhī", v: "nước ép", m: "bei", price: 9, lvl: 14, cost: 240, art: "cup", c1: "#f29b38", c2: "#ffc977", veg: 1, temp: 1, sweet: 1, size: 1 },
    { id: "yuebing", cat: "sweet", z: "月饼", p: "yuèbǐng", v: "bánh trung thu", m: "ge", price: 15, lvl: 15, cost: 320, art: "mooncake", c1: "#d79a4a", c2: "#8b5a2b", veg: 1 },
    { id: "shengjian", cat: "snack", z: "生煎", p: "shēngjiān", v: "bánh bao chiên", m: "pan", price: 13, lvl: 18, cost: 420, art: "bun", c1: "#fff0cf", c2: "#c98a3b", spice: 1 },
    { id: "chadan", cat: "snack", z: "茶叶蛋", p: "cháyèdàn", v: "trứng trà", m: "ge", price: 5, lvl: 16, cost: 280, art: "egg", c1: "#a8703a", c2: "#6b4423" },
    { id: "doufuhua", cat: "sweet", z: "豆腐花", p: "dòufuhuā", v: "tào phớ", m: "wan", price: 8, lvl: 20, cost: 360, art: "tofu", c1: "#fffaf0", c2: "#c98a3b", veg: 1, temp: 1, sweet: 1, size: 1 },
    { id: "lamian", cat: "main", z: "辣面", p: "là miàn", v: "mì cay", m: "wan", price: 17, lvl: 22, cost: 520, art: "noodle", c1: "#e9b45a", c2: "#c4301c", spice: 1, size: 1, veg: 1 },
    { id: "tanghulu", cat: "snack", z: "糖葫芦", p: "tánghúlu", v: "kẹo hồ lô", m: "chuan", price: 8, lvl: 24, cost: 480, art: "tanghulu", c1: "#c4301c", c2: "#f6c453", veg: 1 }
  ],
  // Khách: pre = câu mở đầu (thay cho "我要"), re = "还要" cho món thêm. veg: chỉ gọi món chay. hungry: cộng số lượng.
  custs: [
    { id: "wukong", lvl: 1, name: "Ngộ Không", zh: "悟空", pre: { z: "俺老孙要", p: "Ǎn Lǎo Sūn yào", v: "Lão Tôn muốn" }, likes: ["xiantao", "pingguo"], spicy: 0.7, tip: 1.1 },
    { id: "bajie", lvl: 1, name: "Bát Giới", zh: "八戒", pre: { z: "我饿死了，我要", p: "Wǒ è sǐ le, wǒ yào", v: "Đói chết mất, cho tôi" }, hungry: 1, spicy: 0.4 },
    { id: "tangseng", lvl: 1, name: "Đường Tăng", zh: "唐僧", pre: { z: "阿弥陀佛，请给我", p: "Āmítuófó, qǐng gěi wǒ", v: "A Di Đà Phật, xin cho con" }, veg: 1, spicy: 0.1 },
    { id: "shaseng", lvl: 1, name: "Sa Tăng", zh: "沙僧", pre: { z: "老板，我要", p: "Lǎobǎn, wǒ yào", v: "Ông chủ, cho tôi" }, spicy: 0.3, simple: 1 },
    { id: "shusheng", lvl: 2, name: "Thầy đồ", zh: "书生", pre: { z: "晚生想要", p: "Wǎnshēng xiǎng yào", v: "Học trò muốn" }, veg: 1, spicy: 0.15, tip: 1.1 },
    { id: "dashen", lvl: 2, name: "Thím hàng xóm", zh: "大婶", pre: { z: "老板，给我来", p: "Lǎobǎn, gěi wǒ lái", v: "Ông chủ, cho tôi" }, spicy: 0.3, tip: 1 },
    { id: "chanu", lvl: 3, name: "Cô hái trà", zh: "茶女", pre: { z: "麻烦您来", p: "Máfan nín lái", v: "Phiền ông chủ cho" }, veg: 1, spicy: 0.2, tip: 1.1 },
    { id: "xiaohai", lvl: 3, name: "Cậu bé", zh: "小朋友", pre: { z: "我想吃", p: "Wǒ xiǎng chī", v: "Cháu muốn ăn" }, hungry: 1, spicy: 0.05, simple: 1 },
    { id: "xiaoyao", lvl: 4, name: "Tiểu yêu", zh: "小妖", pre: { z: "小的要", p: "Xiǎode yào", v: "Tiểu nhân muốn" }, hungry: 1, spicy: 0.8, tip: 1.05 },
    { id: "yufu", lvl: 5, name: "Lão ngư ông", zh: "渔夫", pre: { z: "来一份", p: "Lái yí fèn", v: "Cho một phần" }, spicy: 0.5, tip: 1.1 },
    { id: "xiake", lvl: 6, name: "Hiệp khách", zh: "侠客", pre: { z: "在下要", p: "Zàixià yào", v: "Tại hạ muốn" }, hungry: 1, spicy: 0.7, tip: 1.2 },
    { id: "shangren", lvl: 8, name: "Thương nhân", zh: "商人", pre: { z: "掌柜的，来", p: "Zhǎngguì de, lái", v: "Chưởng quầy, cho" }, picky: 1, tip: 1.5, spicy: 0.4 },
    { id: "guanyuan", lvl: 10, name: "Quan huyện", zh: "县官", pre: { z: "本官要", p: "Běnguān yào", v: "Bản quan muốn" }, picky: 1, tip: 1.9, spicy: 0.3 },    { id: "qiaofu", lvl: 1, name: "Tiều phu", zh: "樵夫", pre: { z: "干了一天活，我要", p: "Gān le yì tiān huó, wǒ yào", v: "Làm cả ngày rồi, tôi muốn" }, hungry: 1, spicy: 0.4, fig: { robe: "#8a6a3a", skin: "#e2b98a", hair: "#3a2a1d", hat: "straw", sash: "#5a3a22", pants: "#5a4a3a" } },
    { id: "caifeng", lvl: 4, name: "Thợ may", zh: "裁缝", pre: { z: "麻烦给我", p: "Máfan gěi wǒ", v: "Phiền cho tôi" }, simple: 1, spicy: 0.2, tip: 1.1, fig: { robe: "#6a4a8a", skin: "#f2cfa8", hair: "#2a2020", hat: "bun", pin: "#f2b705", trim: "#f4f0e4" } },
    { id: "xuetong", lvl: 6, name: "Học trò nhỏ", zh: "学童", pre: { z: "先生，我想吃", p: "Xiānsheng, wǒ xiǎng chī", v: "Thưa ông, cháu muốn ăn" }, simple: 1, spicy: 0.05, fig: { robe: "#e8e0c8", skin: "#f6d8b4", hair: "#23232d", hat: "none", sash: "#4a8a5a" } },
    { id: "laopo", lvl: 9, name: "Bà cụ", zh: "老婆婆", pre: { z: "孩子，给我来", p: "Háizi, gěi wǒ lái", v: "Con ơi, cho bà" }, veg: 1, spicy: 0.1, tip: 1.15, fig: { robe: "#7a5a4a", skin: "#ecc8a0", hair: "#d8d8d8", hat: "bun", trim: "#e8d8b8" } },
    { id: "daoshi", lvl: 12, name: "Đạo sĩ", zh: "道士", pre: { z: "贫道要", p: "Pín dào yào", v: "Bần đạo muốn" }, veg: 1, spicy: 0.1, tip: 1.2, chal: "silent", fig: { robe: "#3a5a8a", skin: "#f0cba2", hair: "#23232d", hat: "bun", pin: "#f2b705", beard: "#e8e8e8", trim: "#f4f0e4", sash: "#f2b705" } },
    { id: "xiaoheshang", lvl: 15, name: "Tiểu hòa thượng", zh: "小和尚", pre: { z: "师父，我要", p: "Shīfu, wǒ yào", v: "Sư phụ, con muốn" }, veg: 1, spicy: 0.05, tip: 1.15, chal: "rush", fig: { robe: "#e8a23a", skin: "#f4d6b0", hair: "#f4d6b0", hat: "none", sash: "#8a4a2a" } },
    { id: "langzhong", lvl: 18, name: "Thầy lang", zh: "郎中", pre: { z: "来点", p: "Lái diǎn", v: "Cho chút" }, spicy: 0.2, tip: 1.2, chal: "fickle", fig: { robe: "#4a7a5a", skin: "#e8c398", hair: "#23232d", hat: "scholar", hat1: "#4a7a5a", beard: "#5a5a5a", trim: "#f4f0e4" } },
    { id: "wushi", lvl: 22, name: "Võ sư", zh: "武师", pre: { z: "练完功，来", p: "Liàn wán gōng, lái", v: "Tập xong rồi, cho" }, hungry: 1, spicy: 0.6, tip: 1.2, chal: "feast", fig: { robe: "#f4f0e4", skin: "#e2b98a", hair: "#23232d", hat: "none", sash: "#c4301c", pants: "#23232d" } },
    { id: "xiannv", lvl: 26, name: "Tiên nữ", zh: "仙女", pre: { z: "有劳您，来", p: "Yǒuláo nín, lái", v: "Làm phiền ông, cho" }, veg: 1, spicy: 0.1, tip: 1.8, chal: "blind", fig: { robe: "#bfe3f2", skin: "#f8e0c8", hair: "#2a2030", hat: "halo", trim: "#ffffff", sash: "#f2a6bc" } },
    { id: "haidao", lvl: 30, name: "Hải tặc", zh: "海盗", pre: { z: "快点，我要", p: "Kuài diǎn, wǒ yào", v: "Nhanh lên, tôi muốn" }, hungry: 1, spicy: 0.8, tip: 1.3, chal: "rush", fig: { robe: "#8a2a2a", skin: "#d9a878", hair: "#23232d", hat: "scholar", hat1: "#23232d", sash: "#f2b705", mark: `<path d="M30 52 H46" stroke="#23232d" stroke-width="5"/>` } },
    { id: "jiangjun", lvl: 35, name: "Tướng quân", zh: "将军", pre: { z: "本将军要", p: "Běn jiāngjūn yào", v: "Bản tướng muốn" }, picky: 1, spicy: 0.5, tip: 1.6, chal: "feast", fig: { robe: "#7a2a22", skin: "#e2b98a", hair: "#23232d", hat: "helm", beard: "#23232d", sash: "#f2b705" } },
    { id: "huxian", lvl: 40, name: "Hồ tiên", zh: "狐仙", pre: { z: "公子，奴家要", p: "Gōngzǐ, nújiā yào", v: "Công tử, tiểu nữ muốn" }, picky: 1, spicy: 0.3, tip: 1.7, chal: "fickle", fig: { robe: "#f4f0e4", skin: "#f8e0c8", hair: "#e8883a", hat: "fox", trim: "#e8883a", sash: "#e8883a" } },
    { id: "tiejiang", lvl: 45, name: "Thợ rèn", zh: "铁匠", pre: { z: "打铁饿了，来", p: "Dǎtiě è le, lái", v: "Rèn sắt đói rồi, cho" }, hungry: 1, spicy: 0.7, tip: 1.3, chal: "feast", fig: { robe: "#4a4a52", skin: "#c9966a", hair: "#23232d", hat: "none", sash: "#8a4a2a", pants: "#2a2a30" } },
    { id: "longwang", lvl: 50, name: "Long vương", zh: "龙王", pre: { z: "本龙王要", p: "Běn lóngwáng yào", v: "Bản long vương muốn" }, picky: 1, spicy: 0.4, tip: 2, chal: "blind", fig: { robe: "#1f6a8a", skin: "#bfe0d8", hair: "#1f4a6a", hat: "horn", hat1: "#f2b705", sash: "#f2b705", trim: "#8fd0e8" } },
    { id: "caishen", lvl: 55, name: "Thần tài", zh: "财神", pre: { z: "来来来，给我", p: "Lái lái lái, gěi wǒ", v: "Nào nào, cho ta" }, tip: 2.5, spicy: 0.3, chal: "vip", fig: { robe: "#c4301c", skin: "#f4d6b0", hair: "#23232d", hat: "emperor", beard: "#23232d", sash: "#f2b705", trim: "#f2b705" } },
    { id: "taiyi", lvl: 60, name: "Thái y", zh: "太医", pre: { z: "老夫要", p: "Lǎofū yào", v: "Lão phu muốn" }, picky: 1, veg: 1, spicy: 0.1, tip: 1.8, chal: "silent", fig: { robe: "#2f5a4a", skin: "#ecc8a0", hair: "#d8d8d8", hat: "scholar", hat1: "#2f5a4a", beard: "#eeeeee", trim: "#f4f0e4" } },
    { id: "nvwang", lvl: 65, name: "Nữ vương", zh: "女王", pre: { z: "寡人要", p: "Guǎrén yào", v: "Quả nhân muốn" }, picky: 1, tip: 2.6, spicy: 0.3, chal: "vip", fig: { robe: "#6a2a8a", skin: "#f8e0c8", hair: "#2a2030", hat: "crown", trim: "#f2d27a", sash: "#f2b705" } },
    { id: "zaoshen", lvl: 70, name: "Táo quân", zh: "灶神", pre: { z: "老灶要", p: "Lǎo zào yào", v: "Lão táo muốn" }, hungry: 1, tip: 1.9, spicy: 0.5, chal: "blind", fig: { robe: "#d9532e", skin: "#e8b88a", hair: "#3a2a1d", hat: "scholar", hat1: "#d9532e", beard: "#3a2a1d", sash: "#f2b705" } },
    { id: "fenghuang", lvl: 80, name: "Phượng hoàng", zh: "凤凰", pre: { z: "本凤要", p: "Běn fèng yào", v: "Bản phượng muốn" }, picky: 1, tip: 2.8, spicy: 0.5, chal: "rush", fig: { robe: "#e8402a", skin: "#f8d2b0", hair: "#e8402a", hat: "plume", trim: "#f2b705", sash: "#f2b705" } },
    { id: "tianjiang", lvl: 85, name: "Thiên tướng", zh: "天将", pre: { z: "奉命来取", p: "Fèngmìng lái qǔ", v: "Phụng mệnh đến lấy" }, picky: 1, tip: 2.4, spicy: 0.4, chal: "feast", fig: { robe: "#c9a43a", skin: "#e2b98a", hair: "#23232d", hat: "helm", hat1: "#f2d27a", beard: "#3a2a1d", sash: "#c4301c" } },
    { id: "huangdi", lvl: 90, name: "Hoàng đế", zh: "皇帝", pre: { z: "朕要", p: "Zhèn yào", v: "Trẫm muốn" }, picky: 1, tip: 3.2, spicy: 0.3, chal: "vip", fig: { robe: "#f2b705", skin: "#f4d6b0", hair: "#23232d", hat: "emperor", beard: "#23232d", trim: "#c4301c", sash: "#c4301c" } },
    { id: "baxian", lvl: 95, name: "Bát tiên", zh: "八仙", pre: { z: "闲来无事，要", p: "Xián lái wú shì, yào", v: "Rảnh rỗi, ta muốn" }, tip: 2.6, spicy: 0.4, chal: "fickle", fig: { robe: "#8fb8d8", skin: "#f0cba2", hair: "#d8d8d8", hat: "bun", pin: "#f2b705", beard: "#eeeeee", trim: "#ffffff", sash: "#4f9a45" } },
    { id: "yuhuang", lvl: 100, name: "Ngọc Hoàng", zh: "玉皇", pre: { z: "朕今日要", p: "Zhèn jīnrì yào", v: "Trẫm hôm nay muốn" }, picky: 1, tip: 4, spicy: 0.3, chal: "vip", fig: { robe: "#ffe08a", skin: "#f8e0c8", hair: "#23232d", hat: "emperor", beard: "#d8d8d8", trim: "#ffffff", sash: "#f2b705" } },
    { id: "honghaier", lvl: 5, name: "Hồng Hài Nhi", zh: "红孩儿", pre: { z: "本大王要", p: "Běn dàwáng yào", v: "Bản đại vương muốn" }, spicy: 0.95, tip: 1.15 },
    { id: "baigujing", lvl: 7, name: "Bạch Cốt Tinh", zh: "白骨精", pre: { z: "小女子想要", p: "Xiǎo nǚzǐ xiǎng yào", v: "Tiểu nữ muốn" }, picky: 1, tip: 1.6, spicy: 0.2 },
    { id: "niumowang", lvl: 9, name: "Ngưu Ma Vương", zh: "牛魔王", pre: { z: "本王要", p: "Běn wáng yào", v: "Bản vương muốn" }, hungry: 1, picky: 1, tip: 1.8, spicy: 0.8 }
  ],
  decor: [
    { id: "cat", lvl: 3, name: "Mèo thần tài", zh: "招财猫", cost: 120 },
    { id: "bonsai", lvl: 5, name: "Chậu tùng", zh: "盆景", cost: 200 },
    { id: "scroll", lvl: 14, name: "Tranh thư pháp", zh: "字画", cost: 260 },
    { id: "chime", lvl: 9, name: "Chuông gió", zh: "风铃", cost: 320 },
    { id: "flags", lvl: 15, name: "Cờ hiệu", zh: "旗子", cost: 420 },
    { id: "blossom", lvl: 11, name: "Cành đào", zh: "桃花", cost: 600 },
    { id: "gourd", lvl: 17, name: "Hồ lô rượu", zh: "葫芦", cost: 800 }
  ],
  tableLvl: [1, 3, 7, 11, 15], tableCost: [0, 150, 400, 900, 1800],   // mua bàn thứ 2..5
  lanternLvl: [5, 9, 21], lanternCost: [100, 300, 700]           // đèn lồng bổ sung 1..3
};



// ---------- Nguyên liệu, công thức, thời tiết (chế độ ngày) ----------
// Ngày game: mở cửa 8h-22h, 1 phút thật = 3 giờ game. Nguyên liệu mua theo gói (pack phần, giá cost), có hạn dùng (shelf, tính theo ngày).
Object.assign(window.QUAN_DATA, {
  openMin: 480, closeMin: 1320, nextOpenMin: 1920, minPerSec: 3,
  goldDayCap: 800,
  ingCats: [["gao", "Gạo và bột"], ["thit", "Thịt và trứng"], ["rau", "Rau, gia vị"], ["qua", "Trái cây"], ["uong", "Đồ uống"], ["dc", "Dụng cụ"]],
  ing: [
    { id: "mi", z: "米", p: "mǐ", v: "gạo", cat: "gao", pack: 5, cost: 6, shelf: 30 },
    { id: "mianfen", lead: 1, z: "面粉", p: "miànfěn", v: "bột mì", cat: "gao", pack: 5, cost: 6, shelf: 14 },
    { id: "miantiao", z: "面条", p: "miàntiáo", v: "sợi mì", cat: "gao", pack: 5, cost: 8, shelf: 3 },
    { id: "niurou", lead: 1, z: "牛肉", p: "niúròu", v: "thịt bò", cat: "thit", pack: 5, cost: 25, shelf: 2 },
    { id: "zhurou", z: "猪肉", p: "zhūròu", v: "thịt heo", cat: "thit", pack: 5, cost: 18, shelf: 2 },
    { id: "jidan", z: "鸡蛋", p: "jīdàn", v: "trứng gà", cat: "thit", pack: 5, cost: 8, shelf: 5 },
    { id: "cong", z: "葱", p: "cōng", v: "hành", cat: "rau", pack: 5, cost: 3, shelf: 3 },
    { id: "lajiao", z: "辣椒", p: "làjiāo", v: "ớt", cat: "rau", pack: 5, cost: 3, shelf: 7 },
    { id: "baicai", z: "白菜", p: "báicài", v: "cải trắng", cat: "rau", pack: 5, cost: 4, shelf: 3 },
    { id: "jiangyou", lead: 1, z: "酱油", p: "jiàngyóu", v: "xì dầu", cat: "rau", pack: 5, cost: 4, shelf: 30 },
    { id: "you", z: "油", p: "yóu", v: "dầu ăn", cat: "rau", pack: 5, cost: 4, shelf: 30 },
    { id: "doufu", z: "豆腐", p: "dòufu", v: "đậu phụ", cat: "rau", pack: 5, cost: 6, shelf: 2 },
    { id: "pingguo", z: "苹果", p: "píngguǒ", v: "táo tây", cat: "qua", pack: 5, cost: 10, shelf: 5 },
    { id: "taozi", lead: 2, z: "桃子", p: "táozi", v: "đào", cat: "qua", pack: 5, cost: 30, shelf: 3 },
    { id: "xigua", z: "西瓜", p: "xīguā", v: "dưa hấu", cat: "qua", pack: 5, cost: 12, shelf: 2 },
    { id: "chengzi", lead: 1, z: "橙子", p: "chéngzi", v: "cam", cat: "qua", pack: 5, cost: 14, shelf: 3 },
    { id: "shanzha", lead: 2, z: "山楂", p: "shānzhā", v: "táo gai", cat: "qua", pack: 5, cost: 12, shelf: 4 },
    { id: "chaye", lead: 2, z: "茶叶", p: "cháyè", v: "lá trà", cat: "uong", pack: 5, cost: 6, shelf: 30 },
    { id: "niunai", lead: 1, z: "牛奶", p: "niúnǎi", v: "sữa", cat: "uong", pack: 5, cost: 10, shelf: 2 },
    { id: "huangdou", lead: 2, z: "黄豆", p: "huángdòu", v: "đậu nành", cat: "uong", pack: 5, cost: 6, shelf: 7 },
    { id: "tang", z: "糖", p: "táng", v: "đường", cat: "uong", pack: 5, cost: 4, shelf: 30 },
    { id: "zhenzhu", lead: 2, z: "珍珠", p: "zhēnzhū", v: "trân châu", cat: "uong", pack: 5, cost: 8, shelf: 7 },
    { id: "dousha", lead: 2, z: "豆沙", p: "dòushā", v: "nhân đậu", cat: "uong", pack: 5, cost: 10, shelf: 7 },
    { id: "bei", lead: 2, z: "杯子", p: "bēizi", v: "cốc", cat: "dc", pack: 10, cost: 4, shelf: 999 },
    { id: "qianzi", lead: 2, z: "竹签", p: "zhúqiān", v: "xiên tre", cat: "dc", pack: 10, cost: 3, shelf: 999 }
  ],
  rec: {
    mifan: [["mi", 1]], cha: [["chaye", 1], ["bei", 1]], shui: [["bei", 1]], baozi: [["mianfen", 1], ["zhurou", 1]],
    niurou: [["miantiao", 1], ["niurou", 1], ["cong", 1]], jiaozi: [["mianfen", 1], ["zhurou", 1], ["baicai", 1]], pingguo: [["pingguo", 1]],
    chaofan: [["mi", 1], ["jidan", 1], ["cong", 1]], doujiang: [["huangdou", 1], ["bei", 1]], xiantao: [["taozi", 1]],
    huntun: [["mianfen", 1], ["zhurou", 1], ["cong", 1]], youtiao: [["mianfen", 1], ["you", 1]], naicha: [["chaye", 1], ["niunai", 1], ["tang", 1], ["zhenzhu", 1], ["bei", 1]],
    xigua: [["xigua", 1]], zhou: [["mi", 1], ["cong", 1]], kaochuan: [["niurou", 1], ["qianzi", 1], ["lajiao", 1]], guozhi: [["chengzi", 1], ["bei", 1]],
    yuebing: [["mianfen", 1], ["dousha", 1], ["tang", 1]], shengjian: [["mianfen", 1], ["zhurou", 1], ["you", 1]], chadan: [["jidan", 1], ["jiangyou", 1]],
    doufuhua: [["doufu", 1], ["tang", 1], ["bei", 1]], lamian: [["miantiao", 1], ["lajiao", 1], ["cong", 1]], tanghulu: [["shanzha", 1], ["tang", 1], ["qianzi", 1]]
  },
  // m: hệ số lượng khách; txt: mô tả ảnh hưởng
  weather: [
    { id: "nang", zh: "晴天", py: "qíngtiān", ez: "客人多一点。", ep: "kèrén duō yìdiǎn.", wt: 14, name: "Nắng đẹp", temp: 28, m: 1.1, pat: 1, out: 0, txt: "Trời đẹp, khách đông hơn (+10%). Ngồi sân rất dễ chịu." },
    { id: "may", zh: "多云", py: "duōyún", ez: "客人一般。", ep: "kèrén yībān.", wt: 12, name: "Nhiều mây", temp: 25, m: 1, pat: 1, out: 0, txt: "Thời tiết dễ chịu, khách bình thường." },
    { id: "mua", zh: "下雨", py: "xiàyǔ", ez: "客人少，院子要有雨棚。", ep: "kèrén shǎo, yuànzi yào yǒu yǔpéng.", wt: 11, name: "Mưa", temp: 21, m: 0.75, pat: 1, out: 1, txt: "Mưa: khách giảm 25%. Không có mái hiên thì không ai ngồi sân ngoài." },
    { id: "nong", zh: "酷热", py: "kùrè", ez: "客人少，食材容易坏，冷饮好卖。", ep: "kèrén shǎo, shícái róngyì huài, lěngyǐn hǎo mài.", wt: 7, name: "Nóng gay gắt", temp: 36, m: 0.9, pat: 0.85, out: 1, sp: 1, txt: "Nóng 36°C: khách ít hơn (-10%) và dễ cáu (kiên nhẫn -15%). Nguyên liệu nhanh hỏng (hạn dùng -1 ngày). Đồ uống đá bán chạy (+20% tiền). Sân ngoài cần mái hiên che nắng." },
    { id: "lanh", zh: "寒风", py: "hánfēng", ez: "客人少，热汤好卖。", ep: "kèrén shǎo, rè tāng hǎo mài.", wt: 6, name: "Gió lạnh", temp: 12, m: 0.9, pat: 1.1, out: 1, txt: "Gió lạnh 12°C: khách ít hơn (-10%) nhưng kiên nhẫn hơn (+10%). Món nước và súp nóng bán chạy (+20% tiền). Sân ngoài cần mái hiên chắn gió." },
    { id: "suong", zh: "大雾", py: "dàwù", ez: "客人少，灯笼很美。", ep: "kèrén shǎo, dēnglong hěn měi.", wt: 5, name: "Sương mù", temp: 17, m: 0.85, pat: 1, out: 0, lamp: 1.15, txt: "Sương mù dày: khách đến thưa (-15%). Quán có đèn lồng thì rất đẹp, khách boa thêm 15%." },
    { id: "sam", zh: "雷雨", py: "léiyǔ", ez: "客人很少，院子要有挡风板。", ep: "kèrén hěn shǎo, yuànzi yào yǒu dǎngfēngbǎn.", wt: 4, name: "Giông sấm sét", temp: 22, m: 0.6, pat: 0.9, out: 2, txt: "Mưa giông sấm sét: khách giảm 40%, họ giật mình dễ bỏ đi (kiên nhẫn -10%). Sân ngoài cần vách chắn." },
    { id: "bao", zh: "暴风雨", py: "bàofēngyǔ", ez: "客人很少，送货会晚。", ep: "kèrén hěn shǎo, sònghuò huì wǎn.", wt: 4, name: "Bão lớn", temp: 19, m: 0.5, pat: 0.85, out: 2, txt: "Mưa gió bão bùng! Khách giảm một nửa (-50%), kiên nhẫn -15%. Sân ngoài cần vách che gió." },
    { id: "tuyet", zh: "下雪", py: "xiàxuě", ez: "客人少，热汤好卖。", ep: "kèrén shǎo, rè tāng hǎo mài.", wt: 5, name: "Tuyết rơi", temp: -2, m: 0.7, pat: 1.05, out: 1, txt: "Tuyết rơi trắng xóa: khách giảm 30% nhưng ai đến cũng ngồi lâu, kiên nhẫn +5%. Món nước và súp nóng bán chạy (+20% tiền). Sân ngoài cần mái hiên." },
    { id: "tuyetlon", zh: "暴风雪", py: "bàofēngxuě", ez: "客人很少，送货会晚。", ep: "kèrén hěn shǎo, sònghuò huì wǎn.", wt: 2, name: "Bão tuyết", temp: -8, m: 0.4, pat: 0.85, out: 2, txt: "Bão tuyết! Khách giảm 60%, kiên nhẫn -15%. Súp nóng bán rất chạy (+20% tiền). Sân ngoài cần vách che gió." },
    { id: "muada", zh: "冰雹", py: "bīngbáo", ez: "客人很少，送货会晚。", ep: "kèrén hěn shǎo, sònghuò huì wǎn.", wt: 2, name: "Mưa đá", temp: 15, m: 0.5, pat: 0.9, out: 2, txt: "Mưa đá rơi lộp độp: khách giảm một nửa, dễ bỏ đi (kiên nhẫn -10%). Sân ngoài cần vách chắn." },
    { id: "cauvong", zh: "彩虹", py: "cǎihóng", ez: "客人很多，小费也多。", ep: "kèrén hěn duō, xiǎofèi yě duō.", wt: 4, name: "Cầu vồng sau mưa", temp: 24, m: 1.25, pat: 1, out: 0, tip: 1.1, txt: "Cầu vồng đẹp lắm! Khách đông hơn (+25%) và boa thêm 10%." },
    { id: "bui", zh: "风沙", py: "fēngshā", ez: "客人少，院子要有雨棚。", ep: "kèrén shǎo, yuànzi yào yǒu yǔpéng.", wt: 4, name: "Gió bụi cát bay", temp: 30, m: 0.8, pat: 0.9, out: 1, txt: "Gió bụi mù mịt: khách giảm 20%, dễ cáu (kiên nhẫn -10%). Sân ngoài cần mái hiên." },
    { id: "thu", zh: "落叶", py: "luòyè", ez: "客人多一点，大家不着急。", ep: "kèrén duō yìdiǎn, dàjiā bù zháojí.", wt: 5, name: "Lá vàng rơi", temp: 20, m: 1.05, pat: 1.1, out: 0, txt: "Mùa thu lá vàng rơi, khách thong thả (kiên nhẫn +10%), đông hơn chút (+5%)." },
    { id: "cuc", zh: "极光", py: "jíguāng", ez: "客人很多，小费也多，院子要有雨棚。", ep: "kèrén hěn duō, xiǎofèi yě duō, yuànzi yào yǒu yǔpéng.", wt: 2, name: "Cực quang", temp: -5, m: 1.35, pat: 1.1, out: 1, tip: 1.15, txt: "Cực quang hiếm gặp! Khách kéo đến ngắm (+35%), boa +15%. Trời rất lạnh, sân ngoài cần mái hiên." },
    { id: "xuan", zh: "桃花盛开", py: "táohuā shèngkāi", ez: "客人很多，小费多一点。", ep: "kèrén hěn duō, xiǎofèi duō yìdiǎn.", wt: 5, name: "Hoa đào nở", temp: 23, m: 1.2, pat: 1.05, out: 0, tip: 1.05, txt: "Hoa đào nở rộ, khách đến ngắm hoa (+20%), boa thêm 5%." }
  ],
  // Sự kiện, ngày lễ: lặp lại theo chu kỳ 40 ngày. m = hệ số khách, tip = hệ số tiền boa, xp = hệ số XP
  eventCycle: 40,
  events: [
    { d: 5, id: "denlong", pz: "Yuánxiāo Jié", zh: "元宵节", name: "Lễ hội đèn lồng", m: 1.4, tip: 1.1, xp: 1, col: "#B23A2E", txt: "Phố treo đèn lồng, khách đông hơn (+40%) và boa thêm 10%." },
    { d: 8, id: "dulich", pz: "lǚxíngtuán", zh: "旅行团", name: "Đoàn khách du lịch ghé ngang", m: 1.5, tip: 1.15, xp: 1, col: "#2f7f9c", txt: "Một đoàn khách du lịch dừng chân nghỉ ngơi, khách đông (+50%), boa +15%." },
    { d: 11, id: "thatich", pz: "Qīxī", zh: "七夕", name: "Lễ Thất Tịch", m: 1.3, tip: 1.25, xp: 1, col: "#c2527a", txt: "Các cặp đôi đến ăn, khách đông (+30%) và boa hậu hĩnh (+25%)." },
    { d: 14, id: "chophien", pz: "gǎnjí", zh: "赶集", name: "Hội chợ phiên", m: 1.35, tip: 1.05, xp: 1, col: "#7a5a2a", txt: "Chợ phiên họp ngay đầu phố, người đông như hội (+35%)." },
    { d: 18, id: "doanngo", pz: "Duānwǔ Jié", ship: 1, zh: "端午节", name: "Tết Đoan Ngọ", m: 1.3, tip: 1.1, xp: 1, col: "#3f8f5a", txt: "Hội đua thuyền rồng, khách đông (+30%), boa +10%." },
    { d: 21, id: "thuongnhan", pz: "shāngduì", zh: "商队", name: "Đoàn thương nhân tơ lụa", m: 1.15, tip: 1.35, xp: 1, col: "#8a4a8f", txt: "Đoàn buôn giàu có ghé ăn, khách đông hơn (+15%) và boa rất hậu (+35%)." },
    { d: 24, id: "nhagiao", pz: "Jiàoshī Jié", zh: "教师节", name: "Ngày Nhà giáo", m: 1.1, tip: 1, xp: 1.5, col: "#3b6ea8", txt: "Thầy cô ghé quán. Hôm nay XP phục vụ được nhân 1,5." },
    { d: 28, id: "trungthu", pz: "Zhōngqiū Jié", ship: 1, zh: "中秋节", name: "Tết Trung Thu", m: 1.6, tip: 1.2, xp: 1, col: "#d08a1e", txt: "Rước đèn ngắm trăng, khách rất đông (+60%), boa +20%." },
    { d: 31, id: "ganhhat", pz: "xìbān", zh: "戏班", name: "Gánh hát rong", m: 1.3, tip: 1.2, xp: 1, col: "#a8322b", txt: "Gánh hát biểu diễn trước quán, khách đông (+30%), boa +20%." },
    { d: 33, id: "quockhanh", pz: "Guóqìng Jié", ship: 1, zh: "国庆节", name: "Tuần lễ vàng", m: 1.5, tip: 1.1, xp: 1.2, col: "#b8352b", txt: "Khách du lịch đổ về (+50%), XP nhân 1,2." },
    { d: 35, id: "hanhhuong", pz: "cháoshèngtuán", zh: "朝圣团", name: "Đoàn hành hương", m: 1.4, tip: 1.1, xp: 1.2, col: "#5a7a3a", txt: "Đoàn hành hương lên chùa ghé nghỉ chân (+40%), XP nhân 1,2." },
    { d: 38, id: "tet", pz: "Chūn Jié", ship: 1, zh: "春节", name: "Tết Nguyên Đán", m: 2, tip: 1.3, xp: 1.5, col: "#c8102e", txt: "Tết đến! Khách đông gấp đôi, lì xì boa +30%, XP nhân 1,5. Nhớ nhập thật nhiều hàng." }
  ]
});
// ---------- Dụng cụ bếp, cách nấu, nhân viên ----------
Object.assign(window.QUAN_DATA, {
  tools: [
    { id: "zao", z: "灶", p: "zào", v: "bếp lò", free: 1 }, { id: "zheng", z: "蒸笼", p: "zhēnglóng", v: "xửng hấp", free: 1 }, { id: "ban", z: "菜板", p: "càibǎn", v: "thớt", free: 1 },
    { id: "tang", z: "汤锅", p: "tāngguō", v: "nồi nước dùng", lvl: 2, cost: 50 }, { id: "chao", z: "炒锅", p: "chǎoguō", v: "chảo xào", lvl: 5, cost: 80 },
    { id: "mo", z: "石磨", p: "shímò", v: "cối xay", lvl: 5, cost: 80 }, { id: "you", z: "油锅", p: "yóuguō", v: "nồi chiên dầu", lvl: 8, cost: 70 },
    { id: "kao", z: "烤架", p: "kǎojià", v: "vỉ nướng than", lvl: 9, cost: 120 }, { id: "sha", z: "砂锅", p: "shāguō", v: "nồi đất", lvl: 12, cost: 100 }
  ],
  vessels: { wan: { z: "碗", p: "wǎn", v: "bát" }, pan: { z: "盘", p: "pán", v: "đĩa" }, bei: { z: "杯", p: "bēi", v: "cốc" } },
  // cách nấu mỗi món: tool + động từ
  cook: {
    mifan: ["zao", "煮", "zhǔ", "nấu"], cha: ["zao", "烧", "shāo", "đun"], shui: ["zao", "烧", "shāo", "đun"], baozi: ["zheng", "蒸", "zhēng", "hấp"],
    niurou: ["tang", "煮", "zhǔ", "nấu"], jiaozi: ["tang", "煮", "zhǔ", "luộc"], pingguo: ["ban", "切", "qiē", "cắt"], chaofan: ["chao", "炒", "chǎo", "xào"],
    doujiang: ["mo", "磨", "mó", "xay"], xiantao: ["ban", "切", "qiē", "cắt"], huntun: ["tang", "煮", "zhǔ", "nấu"], youtiao: ["you", "炸", "zhá", "chiên"],
    naicha: ["zao", "煮", "zhǔ", "nấu trà"], xigua: ["ban", "切", "qiē", "cắt"], zhou: ["sha", "煮", "zhǔ", "nấu"], kaochuan: ["kao", "烤", "kǎo", "nướng"],
    guozhi: ["mo", "磨", "mó", "ép"], yuebing: ["zheng", "蒸", "zhēng", "hấp"], shengjian: ["chao", "煎", "jiān", "chiên"], chadan: ["tang", "煮", "zhǔ", "luộc"],
    doufuhua: ["zheng", "蒸", "zhēng", "hấp"], lamian: ["tang", "煮", "zhǔ", "nấu"], tanghulu: ["zao", "熬", "áo", "nấu đường"]
  },
  ice: { id: "bing", z: "冰", p: "bīng", v: "đá", cat: "dc", free: 1 },
  // nhân viên: giúp bạn (bạn vẫn tự nấu). wage: lương mỗi ngày game
  staff: [
    { id: "phucvu", z: "服务员", p: "fúwùyuán", name: "Phục vụ", lvl: 20, fee: 300, wage: 40, max: 2, txt: "Khách kiên nhẫn hơn (+25% thời gian chờ mỗi người)." },
    { id: "quanly", z: "经理", p: "jīnglǐ", name: "Quản lý phụ", lvl: 30, fee: 500, wage: 80, max: 1, txt: "Khi bạn vắng mặt quán vẫn có thu nhập (tối đa 12 giờ, nhận lại khi mở quán), và khách bỏ chạy ít hơn." },
    { id: "phubep", z: "帮厨", p: "bāngchú", name: "Phụ bếp", lvl: 35, fee: 400, wage: 50, max: 3, txt: "Tự làm sẵn nguyên liệu đầu tiên của mỗi món (mỗi người bớt 1 bước)." },
    { id: "daubep", z: "厨师", p: "chúshī", name: "Đầu bếp", lvl: 45, fee: 1200, wage: 120, max: 5, txt: "Nấu tất cả các món thay bạn, kể cả khách quý và tiệc lớn. Bạn có thể bấm Phụ bếp để món ra nhanh hơn, hoặc bật Tự nấu để tự luyện từ." },
    { id: "shipper", z: "外卖员", p: "wàimàiyuán", name: "Shipper giao hàng", lvl: 15, fee: 500, wage: 70, max: 6, txt: "Giao đơn bán online. Mỗi người giúp nhận thêm 6 đơn mỗi ngày." },
    { id: "thungan", z: "收银员", p: "shōuyínyuán", name: "Thu ngân", lvl: 55, fee: 800, wage: 60, max: 2, txt: "Đứng quầy thu ngân, thu tiền khi khách ra tính tiền, mỗi người tăng 10% doanh thu mỗi khách." },
    { id: "vipbao", z: "迎宾", p: "yíngbīn", name: "Nhân viên phòng VIP", lvl: 20, fee: 700, wage: 90, max: 5, txt: "Đứng trước cửa quán đón khách VIP lái xe sang tới, dẫn khách vào phòng VIP (tối đa 5 người, mỗi phòng một người). Phòng VIP chỉ mở cửa đón khách khi có nhân viên này." },
    { id: "letan", z: "前台", p: "qiántái", name: "Lễ tân", lvl: 25, fee: 600, wage: 70, max: 1, txt: "Đứng cạnh quầy thu ngân, báo cho bạn khi có khách gọi điện đặt bàn VIP. Bật Tự động nhận thì anh ấy tự nhận đặt bàn giúp bạn và báo cáo cuối ngày. Nhớ nhập đủ hàng cho các đơn đã nhận." }
  ]
});
// ---------- Món mới mở dần từ cấp 25 đến 100: dùng lại nguyên liệu cũ nhưng công thức nhiều bước hơn ----------
// Quầy nhỏ nên không thể trữ đủ mọi thứ: phải xem thời tiết, báo ngày và sự kiện để chọn món nên chuẩn bị.
(function () {
  const D = window.QUAN_DATA, N = [];
  // [id, cat, z, p, v, m, price, lvl, cost, art, c1, c2, cờ, công thức, dụng cụ, động từ z, p, v]
  const L = [
    ["zongzi", "snack", "粽子", "zòngzi", "bánh ú", "ge", 14, 25, 650, "bun", "#8fb86a", "#4a7a2a", { veg: 1 }, [["mi", 1], ["tang", 1]], "zheng", ["蒸", "zhēng", "hấp"]],
    ["hongshaorou", "main", "红烧肉", "hóngshāo ròu", "thịt kho tàu", "wan", 28, 26, 700, "porridge", "#b5532a", "#6e2a12", { size: 1 }, [["zhurou", 1], ["jiangyou", 1], ["tang", 1]], "sha", ["炖", "dùn", "kho"]],
    ["mapo", "main", "麻婆豆腐", "mápó dòufu", "đậu phụ Tứ Xuyên", "wan", 24, 27, 760, "tofu", "#d9452a", "#7a1f10", { spice: 1 }, [["doufu", 1], ["lajiao", 1], ["zhurou", 1]], "chao", ["炒", "chǎo", "xào"]],
    ["yangzhi", "sweet", "杨枝甘露", "yángzhī gānlù", "chè xoài bưởi", "wan", 20, 28, 880, "cup", "#f7b73a", "#fff3c4", { veg: 1, temp: 1, sweet: 1, size: 1 }, [["chengzi", 1], ["niunai", 1], ["tang", 1], ["bei", 1]], "mo", ["磨", "mó", "xay"]],
    ["chaomian", "main", "炒面", "chǎomiàn", "mì xào", "pan", 26, 29, 820, "noodle", "#d9a24a", "#7a4a1a", { spice: 1, size: 1 }, [["miantiao", 1], ["jidan", 1], ["cong", 1], ["you", 1]], "chao", ["炒", "chǎo", "xào"]],
    ["suanmei", "drink", "酸梅汤", "suānméitāng", "nước ô mai", "bei", 12, 30, 700, "cup", "#8a2a3a", "#c4604a", { veg: 1, temp: 1, sweet: 1, size: 1 }, [["shanzha", 1], ["tang", 1], ["bei", 1]], "zao", ["熬", "áo", "nấu"]],
    ["danhua", "main", "蛋花汤", "dànhuā tāng", "canh trứng", "wan", 18, 32, 900, "porridge", "#f6d44a", "#c98a1e", { size: 1 }, [["jidan", 1], ["cong", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["qingtuan", "sweet", "青团", "qīngtuán", "bánh nếp xanh", "ge", 15, 33, 950, "mooncake", "#7fae6a", "#3f6a2a", { veg: 1 }, [["mianfen", 1], ["dousha", 1], ["tang", 1]], "zheng", ["蒸", "zhēng", "hấp"]],
    ["hongshaoniurou", "main", "红烧牛肉", "hóngshāo niúròu", "bò kho", "wan", 38, 34, 1100, "porridge", "#a0481f", "#5a2410", { spice: 1 }, [["niurou", 1], ["jiangyou", 1], ["tang", 1]], "sha", ["炖", "dùn", "kho"]],
    ["bingfen", "sweet", "冰粉", "bīngfěn", "thạch lạnh", "wan", 14, 35, 1000, "tofu", "#fdeab0", "#c9a24a", { veg: 1, sweet: 1, size: 1 }, [["huangdou", 1], ["tang", 1], ["bei", 1]], "mo", ["磨", "mó", "xay"]],
    ["guotie", "snack", "锅贴", "guōtiē", "sủi cảo áp chảo", "pan", 30, 37, 1250, "dumpling", "#f0c06a", "#a86a22", { spice: 1 }, [["mianfen", 1], ["zhurou", 1], ["baicai", 1], ["you", 1]], "chao", ["煎", "jiān", "chiên"]],
    ["hongdou", "sweet", "红豆汤", "hóngdòu tāng", "chè đậu đỏ", "wan", 14, 38, 1350, "porridge", "#8a2a2a", "#c4604a", { veg: 1, sweet: 1 }, [["dousha", 1], ["tang", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["chunjuan", "snack", "春卷", "chūnjuǎn", "chả giò", "pan", 28, 40, 1500, "youtiao", "#e8a93f", "#b8681e", { spice: 1 }, [["mianfen", 1], ["zhurou", 1], ["baicai", 1], ["you", 1]], "you", ["炸", "zhá", "chiên"]],
    ["jianbing", "snack", "煎饼", "jiānbing", "bánh tráng kẹp", "ge", 16, 42, 1550, "bun", "#e8c070", "#b8802a", { spice: 1 }, [["mianfen", 1], ["jidan", 1], ["cong", 1], ["you", 1]], "chao", ["煎", "jiān", "chiên"]],
    ["zhajiang", "main", "炸酱面", "zhájiàngmiàn", "mì tương đen", "wan", 34, 43, 1750, "noodle", "#7a4a2a", "#2a1810", { size: 1 }, [["miantiao", 1], ["zhurou", 1], ["jiangyou", 1], ["cong", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["liangmian", "main", "凉面", "liángmiàn", "mì lạnh", "pan", 26, 45, 2000, "noodle", "#e8d890", "#7a9a3a", { spice: 1, size: 1 }, [["miantiao", 1], ["cong", 1], ["lajiao", 1], ["jiangyou", 1]], "ban", ["拌", "bàn", "trộn"]],
    ["dandan", "main", "担担面", "dàndànmiàn", "mì cay Tứ Xuyên", "wan", 36, 46, 2100, "noodle", "#d9452a", "#7a1f10", { spice: 1, size: 1 }, [["miantiao", 1], ["lajiao", 1], ["zhurou", 1], ["cong", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["xiguabing", "sweet", "西瓜冰", "xīguā bīng", "dưa hấu đá bào", "wan", 18, 48, 2300, "melon", "#e8514a", "#4a8b3c", { veg: 1, size: 1 }, [["xigua", 1], ["tang", 1], ["bei", 1]], "mo", ["磨", "mó", "xay"]],
    ["rouzhou", "main", "肉粥", "ròuzhōu", "cháo thịt bằm", "wan", 22, 50, 2400, "porridge", "#f0e0b8", "#b8884a", { size: 1 }, [["mi", 1], ["zhurou", 1], ["cong", 1]], "sha", ["煮", "zhǔ", "nấu"]],
    ["tangyuan", "sweet", "汤圆", "tāngyuán", "chè trôi nước", "wan", 22, 52, 2600, "dumpling", "#fffaf0", "#e0c08f", { veg: 1, sweet: 1 }, [["mianfen", 1], ["dousha", 1], ["tang", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["xiaolongbao", "main", "小笼包", "xiǎolóngbāo", "bánh bao nước", "long", 40, 53, 2800, "bun", "#fff6e4", "#e3c08a", {}, [["mianfen", 1], ["zhurou", 1], ["cong", 1]], "zheng", ["蒸", "zhēng", "hấp"]],
    ["yuanyang", "drink", "鸳鸯奶茶", "yuānyāng nǎichá", "trà sữa uyên ương", "bei", 24, 55, 3000, "boba", "#c28a52", "#4a2a1a", { veg: 1, temp: 1, sweet: 1, size: 1 }, [["chaye", 1], ["niunai", 1], ["tang", 1], ["zhenzhu", 1], ["bei", 1]], "zao", ["煮", "zhǔ", "nấu trà"]],
    ["kaorou", "snack", "烤肉", "kǎoròu", "thịt nướng", "chuan", 42, 57, 3200, "skewer", "#a8552d", "#e8a93f", { spice: 1 }, [["zhurou", 1], ["qianzi", 1], ["lajiao", 1], ["jiangyou", 1]], "kao", ["烤", "kǎo", "nướng"]],
    ["shuizhu", "main", "水煮牛肉", "shuǐzhǔ niúròu", "bò luộc cay", "wan", 58, 60, 3800, "porridge", "#c4301c", "#7a1f10", { spice: 1 }, [["niurou", 1], ["lajiao", 1], ["baicai", 1], ["you", 1]], "sha", ["煮", "zhǔ", "nấu"]],
    ["chashao", "main", "叉烧", "chāshāo", "xá xíu", "pan", 64, 64, 4800, "skewer", "#b5382a", "#6e2010", { spice: 1 }, [["zhurou", 1], ["tang", 1], ["jiangyou", 1], ["qianzi", 1]], "kao", ["烤", "kǎo", "nướng"]],
    ["guihua", "sweet", "桂花糕", "guìhuā gāo", "bánh hoa quế", "kuai", 30, 68, 4200, "mooncake", "#f2d27a", "#c9a03a", { veg: 1 }, [["mianfen", 1], ["tang", 1], ["dousha", 1]], "zheng", ["蒸", "zhēng", "hấp"]],
    ["bazhen", "main", "八宝粥", "bābǎozhōu", "cháo bát bảo", "wan", 40, 70, 4600, "porridge", "#b5742a", "#6e3a1a", { veg: 1, size: 1 }, [["mi", 1], ["dousha", 1], ["tang", 1], ["huangdou", 1]], "sha", ["煮", "zhǔ", "nấu"]],
    ["fotiao", "main", "佛跳墙", "fó tiào qiáng", "Phật nhảy tường", "wan", 120, 72, 7200, "porridge", "#c98a2e", "#6e4a1a", {}, [["niurou", 1], ["zhurou", 1], ["jidan", 1], ["doufu", 1]], "sha", ["炖", "dùn", "hầm"]],
    ["pantao", "sweet", "蟠桃", "pántáo", "bàn đào", "ge", 90, 75, 6000, "peach", "#f9a8a0", "#5a9a3f", { veg: 1 }, [["taozi", 1], ["tang", 1], ["dousha", 1]], "zheng", ["蒸", "zhēng", "hấp"]],
    ["yuye", "drink", "玉液琼浆", "yùyè qióngjiāng", "ngọc dịch quỳnh tương", "bei", 70, 80, 8000, "cup", "#ffe8a0", "#fff7d8", { veg: 1, temp: 1, sweet: 1, size: 1 }, [["chengzi", 1], ["taozi", 1], ["tang", 1], ["bei", 1]], "mo", ["磨", "mó", "ép"]],
    ["renshenguo", "sweet", "人参果", "rénshēnguǒ", "quả nhân sâm", "ge", 110, 85, 9500, "peach", "#f8e7a0", "#6aa84f", { veg: 1 }, [["taozi", 1], ["pingguo", 1], ["tang", 1]], "ban", ["切", "qiē", "cắt"]],
    ["longfeng", "main", "龙凤呈祥", "lóng fèng chéng xiáng", "mâm long phượng", "pan", 180, 90, 12000, "friedrice", "#f2c24a", "#c4301c", {}, [["niurou", 1], ["zhurou", 1], ["jidan", 1], ["mi", 1], ["cong", 1]], "chao", ["炒", "chǎo", "xào"]],
    ["changshou", "main", "长寿面", "chángshòu miàn", "mì trường thọ", "wan", 140, 95, 13000, "noodle", "#f5e6b0", "#c98a1e", { size: 1 }, [["miantiao", 1], ["jidan", 1], ["cong", 1], ["zhurou", 1]], "tang", ["煮", "zhǔ", "nấu"]],
    ["yupan", "main", "玉盘珍馐", "yùpán zhēnxiū", "mâm ngọc trân tu", "pan", 220, 100, 20000, "friedrice", "#ffe08a", "#c4301c", {}, [["niurou", 1], ["zhurou", 1], ["jidan", 1], ["mi", 1], ["doufu", 1], ["cong", 1]], "chao", ["炒", "chǎo", "xào"]]
  ];
  L.forEach(([id, cat, z, p, v, m, price, lvl, cost, art, c1, c2, fl, rec, tool, vb]) => {
    D.foods.push(Object.assign({ id, cat, z, p, v, m, price, lvl, cost, art, c1, c2 }, fl));
    D.rec[id] = rec; D.cook[id] = [tool, vb[0], vb[1], vb[2]];
  });
  // Nhóm món theo thời tiết (ghép vào các danh sách trong js/quan.js)
  D.wxTag = {
    hot: ["zongzi", "hongshaorou", "mapo", "chaomian", "danhua", "qingtuan", "hongshaoniurou", "guotie", "hongdou", "chunjuan", "jianbing", "zhajiang", "dandan", "rouzhou", "tangyuan", "xiaolongbao", "kaorou", "shuizhu", "chashao", "bazhen", "fotiao", "longfeng", "changshou", "yupan"],
    cold: ["yangzhi", "suanmei", "bingfen", "liangmian", "xiguabing", "yuye", "renshenguo"],
    soup: ["danhua", "hongdou", "tangyuan", "rouzhou", "dandan", "shuizhu", "bazhen", "fotiao", "changshou", "hongshaoniurou", "zhajiang"],
    sweet: ["yangzhi", "qingtuan", "bingfen", "hongdou", "xiguabing", "tangyuan", "guihua", "pantao", "renshenguo", "yuye", "suanmei"],
    drink: ["yangzhi", "suanmei", "yuanyang", "yuye", "xiguabing"]
  };
  // Món được ưa chuộng theo sự kiện, ngày lễ
  D.evFav = {
    denlong: ["tangyuan", "hongdou", "guihua"], dulich: ["xiaolongbao", "zhajiang", "kaorou"], thatich: ["yangzhi", "qingtuan", "pantao"], chophien: ["jianbing", "guotie", "kaorou"],
    doanngo: ["zongzi", "suanmei"], thuongnhan: ["fotiao", "chashao", "yuye"], nhagiao: ["changshou", "yuanyang"], trungthu: ["yuebing", "guihua", "pantao"], ganhhat: ["kaorou", "chunjuan"],
    quockhanh: ["kaorou", "yupan", "xiaolongbao"], hanhhuong: ["bazhen", "rouzhou", "qingtuan"], tet: ["chunjuan", "tangyuan", "changshou", "longfeng"]
  };
})();