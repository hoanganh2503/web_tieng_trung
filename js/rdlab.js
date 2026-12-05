// Luyện bài khóa: ba chế độ học tương tác trên trang Bài khóa (Dịch bài khóa, Điền từ, Trả lời câu hỏi).
// Câu sai vào hàng đợi, lặp lại cuối lượt cho tới khi đúng hết. Không cần máy chủ; điểm tốt nhất lưu ở Core.S.ui.rdl.
// Câu hỏi hiểu bài viết sẵn cho giáo trình chuẩn HSK 1 (bài 3 trở đi) và HSK 2; các bài khác dùng câu hỏi đáp tự tạo từ hội thoại.
const RdLab = (() => {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ic = (n, c) => (window.ic ? window.ic(n, c) : "");
  const pic = (n) => (window.picOr ? window.picOr(n) : ic(n));
  const PUNCT = /[，。！？、；：,.!?;:"“”'‘’…（）()\-—《》\s]/g;
  const strip = (s) => String(s || "").replace(PUNCT, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
  const MODES = { tong: ["Tổng hợp mọi dạng", "repeat"], hoi: ["Trả lời câu hỏi", "messages-square"], dien: ["Điền từ", "pen-line"], xep: ["Sắp xếp hội thoại", "layers"], chep: ["Nghe và chép", "headphones"], nghe: ["Nghe chọn câu", "ear"], dich: ["Dịch bài khóa", "languages"] };
  const MSUB = { tong: "Trộn tất cả các cách bên dưới trong một lượt", hoi: "Câu hỏi hiểu bài, chọn câu trả lời đúng", dien: "Chọn từ còn thiếu trong câu của bài", xep: "Đặt các câu của bài về đúng thứ tự", chep: "Nghe từng câu rồi xếp từ hoặc gõ lại", nghe: "Nghe một câu trong bài, chọn câu vừa nghe", dich: "Đọc nghĩa tiếng Việt, xếp thành câu tiếng Trung" };
  const KIND = { nd: "Nội dung", vs: "Vì sao", bn: "Về bạn", hd: "Hỏi đáp", dc: "Chọn nghĩa", ds: "Đúng hay sai theo bài" };

  // ---------- Câu hỏi hiểu bài viết sẵn ----------
  // Khóa: cấp.bài.bài khóa. Dòng: khóa|nd/vs|câu hỏi|đáp án đúng|sai 1|sai 2|giải thích (tùy chọn)
  //                          hoặc: khóa|bn|câu hỏi|lựa chọn 1|lựa chọn 2|lựa chọn 3|gợi ý (câu mở, không có đáp án sai)
  const RAW = `
1.3.1|nd|B tên là gì?|Lý Nguyệt|Vương Phương|Trương Minh|我叫李月 nghĩa là Tôi tên là Lý Nguyệt.
1.3.2|nd|B có phải là giáo viên không?|Không, B là học sinh|Có, B là giáo viên|B là bác sĩ|我不是老师，我是学生。
1.3.3|nd|B là người nước nào?|Người Mỹ|Người Trung Quốc|Người Việt Nam|我是美国人。
1.3.3|bn|Bạn là người nước nào?|Tôi là người Việt Nam (我是越南人)|Tôi là người Trung Quốc (我是中国人)|Tôi là người nước khác (我是……人)|Hãy thử nói câu của bạn thành tiếng.
1.4.1|nd|Lý Nguyệt là ai của B?|Cô giáo dạy tiếng Hán|Bạn cùng lớp|Mẹ|她是我的汉语老师。
1.4.2|nd|A là người nước nào?|Người Trung Quốc|Người Mỹ|Người Nhật|我是中国人。B mới là người Mỹ.
1.4.3|nd|Cô gái trong ảnh là gì của B?|Bạn|Bạn cùng lớp|Em gái|她不是我同学，她是我朋友。
1.5.1|nd|Nhà B có mấy người?|Ba người|Bốn người|Năm người|我家有三口人。
1.5.1|bn|Nhà bạn có mấy người?|Ba người (三口人)|Bốn người (四口人)|Năm người trở lên (五口人)|Thử nói: 我家有……口人。
1.5.2|nd|Con gái của cô ấy mấy tuổi?|Bốn tuổi|Mười bốn tuổi|Bốn mươi tuổi|她今年四岁了。
1.5.3|nd|Con gái của cô Lý bao nhiêu tuổi?|20 tuổi|50 tuổi|4 tuổi|她女儿今年20岁。
1.6.1|nd|Mẹ của B có biết nói tiếng Hán không?|Không biết|Biết|Chỉ biết đọc|她不会说。
1.6.1|bn|Bạn có biết nói tiếng Hán không?|Tôi biết nói (我会说汉语)|Tôi biết nói một chút (我会说一点儿)|Tôi chưa biết nói (我不会说)|Thử nói to câu của bạn.
1.6.2|nd|Món ăn Trung Quốc thế nào, và B có biết nấu không?|Rất ngon, nhưng B không biết nấu|Không ngon, B biết nấu|Rất ngon, B biết nấu|中国菜很好吃。我不会做。
1.6.3|vs|Vì sao B nói 对不起?|Vì chữ này B biết đọc nhưng không biết viết|Vì B không biết đọc chữ này|Vì B quên mang sách|这个字我会读，不会写。
1.7.1|nd|Hôm nay là ngày mấy, thứ mấy?|Ngày 1 tháng 9, thứ tư|Ngày 1 tháng 9, thứ ba|Ngày 2 tháng 9, thứ tư|今天9月1号，星期三。
1.7.2|nd|Ngày mai là thứ mấy?|Thứ năm|Thứ tư|Thứ ba|明天是9月2号，星期四。
1.7.3|nd|Ngày mai B đến trường làm gì?|Đọc sách|Xem phim|Ăn cơm|我去学校看书。
1.8.1|nd|B muốn uống và ăn gì?|Uống trà, ăn cơm|Uống cà phê, ăn mì|Uống nước, ăn cơm|我想喝茶。我想吃米饭。
1.8.1|bn|Bạn muốn uống gì?|Tôi muốn uống trà (我想喝茶)|Tôi muốn uống nước (我想喝水)|Tôi muốn uống cà phê (我想喝咖啡)|Thử nói: 我想喝……
1.8.2|nd|Buổi chiều B muốn mua gì?|Một cái ly|Một quyển sách|Một cái ghế|我想买一个杯子。
1.8.3|nd|Cái ly kia giá bao nhiêu?|18 đồng|28 đồng|8 đồng|那个杯子18块钱。
1.9.1|nd|Con chó con ở đâu?|Dưới cái ghế|Trên cái bàn|Đằng kia|小狗在椅子下面。
1.9.2|nd|Con trai của B làm việc ở đâu, làm nghề gì?|Ở bệnh viện, là bác sĩ|Ở trường học, là giáo viên|Ở cửa hàng, là bác sĩ|我儿子在医院工作，他是医生。
1.9.2|bn|Bạn làm việc hoặc học ở đâu?|Ở trường học (我在学校)|Ở công ty (我在公司)|Ở nhà (我在家)|Thử nói: 我在……工作/学习。
1.9.3|nd|Bố của B có ở nhà không? Ông ở đâu?|Không ở nhà, ông ở bệnh viện|Có, ông ở nhà|Không, ông ở trường|不在家。他在医院。
1.10.1|nd|Trên bàn có gì?|Một cái máy tính và một quyển sách|Một cái ly|Một con mèo|桌子上有一个电脑和一本书。
1.10.1|nd|Cái ly ở đâu?|Trong ngăn bàn|Trên mặt bàn|Dưới ghế|杯子在桌子里。
1.10.2|nd|Vương Phương làm việc ở đâu?|Ở bệnh viện|Ở cửa hàng|Ở trường học|她叫王方，在医院工作。
1.10.3|nd|A hỏi gì và B đáp thế nào?|A xin ngồi ở đây, B mời ngồi|A xin ngồi, B từ chối|A hỏi giờ, B trả lời|我能坐这儿吗？请坐。
1.11.1|nd|Mấy giờ B ăn cơm trưa?|12 giờ|10 giờ 10|5 giờ|十二点吃饭。
1.11.1|bn|Mấy giờ bạn ăn trưa?|11 giờ (十一点)|12 giờ (十二点)|1 giờ (一点)|Thử nói: 我……点吃午饭。
1.11.2|nd|Bao giờ bố về nhà?|5 giờ chiều|6 giờ rưỡi|12 giờ trưa|下午五点。
1.11.3|nd|A định ở Bắc Kinh mấy ngày?|Ba ngày|Năm ngày|Một ngày|住三天。
1.12.1|nd|Thời tiết ngày mai thế nào?|Rất tốt, không lạnh không nóng|Rất nóng|Có mưa|明天，天气很好，不冷不热。
1.12.1|bn|Hôm nay thời tiết thế nào?|Trời nóng (天气很热)|Trời lạnh (天气很冷)|Trời đẹp (天气很好)|Thử nói: 今天天气……
1.12.2|vs|Vì sao hôm nay cô Vương không đến?|Vì trời lạnh quá|Vì trời mưa|Vì cô bị ốm|不会来，天气太冷了。
1.12.3|vs|Vì sao B không muốn ăn cơm?|Vì trời nóng quá|Vì không có tiền|Vì đang bận|天气太热了，不爱吃饭。
1.12.3|nd|Bác sĩ khuyên B làm gì?|Ăn nhiều trái cây, uống nhiều nước|Ngủ nhiều hơn|Uống thuốc|你多吃些水果，多喝水。
1.13.1|nd|B đang làm gì?|Đang đọc sách|Đang xem tivi|Đang ngủ|我在看书呢。
1.13.2|nd|Sáng hôm qua B làm gì?|Ngủ|Xem tivi|Nấu ăn|我在睡觉呢。
1.13.2|bn|Bạn thích xem gì?|Tôi thích xem phim (我喜欢看电影)|Tôi thích xem tivi (我喜欢看电视)|Tôi thích đọc sách (我喜欢看书)|Thử nói: 我喜欢看……
1.13.3|vs|Vì sao A nên gọi điện vào buổi chiều?|Vì cô Lý đang làm việc|Vì cô Lý đi vắng|Vì số điện thoại sai|她在工作呢，你下午打吧。
1.14.1|nd|B đến cửa hàng mua gì?|Một ít táo|Quần áo|Sách|我买了一点儿苹果。
1.14.1|bn|Hôm qua bạn đã đi đâu?|Tôi đến trường (我去学校了)|Tôi đến cửa hàng (我去商店了)|Tôi ở nhà (我在家)|Thử nói: 昨天我去……了。
1.14.2|nd|Ông Trương đi đâu, bao lâu nữa về?|Đi học lái xe, 40 phút nữa về|Đi mua đồ, 40 phút nữa về|Đi học lái xe, 4 phút nữa về|他去学开车了。40分钟后回来。
1.14.3|nd|Những đồ này là của ai?|Của Vương Phương|Của B|Của A|这些都是王方的东西。
1.15.1|nd|Hai người quen nhau ở đâu?|Ở trường|Ở công ty|Ở Bắc Kinh|我们是在学校认识的。
1.15.2|nd|Ông Lý đến khách sạn bằng cách nào?|Lái xe cùng bạn|Đi taxi|Đi máy bay|他是和朋友一起开车来的。
1.15.3|nd|Cô Lý đến Bắc Kinh bằng gì?|Máy bay|Tàu hỏa|Taxi|您是坐飞机来北京的？是的。
2.1.1|nd|Khi nào đi Bắc Kinh du lịch là tốt nhất?|Tháng chín|Tháng ba|Tháng mười hai|九月去北京旅游最好。
2.1.1|vs|Vì sao tháng chín đi Bắc Kinh là tốt nhất?|Vì thời tiết không lạnh cũng không nóng|Vì vé máy bay rẻ|Vì có nhiều lễ hội|九月的北京天气不冷也不热。
2.1.2|nd|B thích môn thể thao nào nhất?|Đá bóng|Bóng rổ|Bơi lội|我最喜欢踢足球。
2.1.3|nd|Hai người định mua gì?|Mấy chiếc ghế mới|Một cái bàn mới|Một cái giường|我们要不要买几个新的椅子？
2.1.4|nd|Con mèo tên là gì, bao nhiêu tuổi?|Hoa Hoa, hơn 6 tháng tuổi|Hoa Hoa, hơn 6 tuổi|Mi Mi, hơn 6 tháng tuổi|它叫花花。六个多月。
2.2.1|nd|Mỗi sáng B làm gì và dậy lúc mấy giờ?|Chạy bộ, dậy lúc 6 giờ|Bơi lội, dậy lúc 6 giờ|Chạy bộ, dậy lúc 7 giờ|我每天早上都要出去跑步。我每天六点起床。
2.2.1|bn|Bạn thường dậy lúc mấy giờ?|Khoảng 6 giờ (我六点起床)|Khoảng 7 giờ (我七点起床)|Sau 8 giờ (我八点以后起床)|Thử nói: 我每天……点起床。
2.2.2|nd|Khi nào cô ấy có thể xuất viện?|Tuần sau|Ngày mai|Tháng sau|医生说下个星期。
2.2.3|vs|Vì sao B biết nhiều về David?|Vì anh ấy là bạn cùng lớp|Vì anh ấy là anh trai|Vì làm cùng công ty|他是我同学。
2.2.4|vs|Vì sao thầy Trương thứ bảy cũng không nghỉ?|Vì mấy ngày nay thầy rất bận|Vì thầy không thích nghỉ|Vì thầy bị ốm|他这几天很忙，没有时间休息。
2.3.1|nd|Chiếc đồng hồ là của ai?|Của bố B|Của B|Của A|是我爸爸的。
2.3.2|nd|Tờ báo này ra ngày nào?|Hôm qua|Sáng nay|Hôm kia|不是，是昨天的。
2.3.3|nd|Phòng nhỏ bên cạnh là của ai?|Của con gái|Của vợ chồng B|Của con trai|旁边那个小的房间是我女儿的。
2.3.4|nd|Cái ly của A màu gì, ở đâu?|Màu đỏ, bên trái|Màu đỏ, bên phải|Màu trắng, bên trái|左边那个红色的是我的。
2.4.1|nd|Quyển sách này do ai viết?|Chính A viết|B viết|Thầy giáo viết|这本书是我写的。
2.4.1|vs|Vì sao A tặng sách cho B?|Vì hôm nay là sinh nhật B|Vì B thi tốt|Vì B sắp đi xa|生日快乐！这是送给你的！
2.4.2|nd|Ai đã nghe điện thoại buổi sáng?|Con trai|Con gái|Người vợ (A)|是儿子接的。
2.4.3|nd|B bắt đầu đá bóng từ lúc mấy tuổi, đã đá bao lâu?|Từ 11 tuổi, đã 10 năm|Từ 10 tuổi, đã 11 năm|Từ 11 tuổi, đã 2 năm|我十一岁的时候开始踢足球，已经踢了十年了。
2.4.4|nd|B đến công ty vào năm nào, ai giới thiệu việc?|Năm 2011, ông Tạ giới thiệu|Năm 2010, ông Tạ giới thiệu|Năm 2011, giáo viên giới thiệu|我是2011年来的。这个工作是他帮我介绍的。
2.5.1|nd|Tối nay B muốn ăn ở đâu, nấu món gì?|Ăn ở nhà, nấu cá|Ăn ở quán, ăn cá|Ăn ở nhà, nấu thịt cừu|我想在家吃。就做你爱吃的鱼吧。
2.5.1|bn|Tối nay bạn muốn ăn ở nhà hay ở ngoài?|Ăn ở nhà (我想在家吃)|Ăn ở ngoài (我想在外面吃)|Sao cũng được (都可以)|Thử nói: 晚上我想……
2.5.2|nd|Chiếc áo đầu tiên có vấn đề gì, cuối cùng mua chiếc nào?|Hơi rộng; mua chiếc nhỏ|Hơi đắt; mua chiếc nhỏ|Hơi rộng; không mua|有点儿大。这件不错，就买这件吧。
2.5.3|vs|Vì sao B không đi đánh bóng?|Vì mấy ngày nay hơi mệt|Vì trời mưa|Vì phải làm việc|这两天有点儿累，不去打球了。
2.5.3|nd|B làm bài thi phần nào chưa tốt?|Đọc và viết|Nghe và nói|Nghe|读和写不好。
2.5.4|vs|Vì sao B không uống cà phê nữa?|Vì đã uống hai ly rồi|Vì không thích|Vì hết cà phê|我已经喝两杯了。
2.5.4|nd|Sau này B định uống thế nào?|Mỗi ngày một ly|Không uống nữa|Hai ly mỗi ngày|每天喝一杯。
2.6.1|nd|Sao B biết cậu Vương đã đến?|Thấy xe đạp của cậu ấy ngoài cửa|Nghe thấy tiếng cậu ấy|Cậu ấy nhắn tin|我在门外看见他的自行车了。
2.6.2|vs|Vì sao B không muốn ăn thịt cừu nữa?|Vì tuần này ngày nào cũng ăn|Vì không ngon|Vì quá đắt|这个星期天天都吃羊肉。
2.6.3|vs|Vì sao hôm qua họ không đi chơi bóng rổ?|Vì trời mưa|Vì quá mệt|Vì không có bóng|因为昨天下雨，所以我们都没去。
2.6.3|bn|Bạn có hay đi bơi không?|Tôi đi bơi mỗi ngày (我天天游泳)|Thỉnh thoảng tôi đi bơi (我有时候游泳)|Tôi ít khi đi bơi (我很少游泳)|Thử nói: 我……游泳。
2.6.4|nd|Anh Trương đi Bắc Kinh làm gì?|Thăm chị gái|Đi du lịch|Đi làm việc|听说是去看他姐姐。
2.7.1|vs|Vì sao David còn học trong lớp?|Vì mai có kiểm tra, cần chuẩn bị|Vì đang chơi|Vì đang ngủ|明天有考试，他说今天要好好准备。
2.7.2|nd|Người đang đến sân bay còn bao lâu thì tới?|20 phút|2 phút|30 phút|二十分钟就到。
2.7.3|vs|Vì sao lái xe cũng không nhanh?|Vì trên đường có quá nhiều xe|Vì xe bị hỏng|Vì đường rất xa|开车也不快，路上车太多了！
2.7.3|bn|Nhà bạn có xa trường (hoặc công ty) không?|Rất gần (很近)|Hơi xa (有点儿远)|Rất xa (很远)|Thử nói: 我家离……很远/很近。
2.7.4|vs|Vì sao A muốn mừng sinh nhật hôm nay?|Vì tuần sau A đi Bắc Kinh|Vì A quên ngày|Vì không có thời gian|下个星期我要去北京，今天过吧。
2.8.1|nd|Buổi chiều nay B có đi xem phim không?|Không, chiều mai mới đi|Có, đi ngay|Không đi nữa|今天下午我没有时间，明天下午再去吧。
2.8.2|nd|Vì sao B muốn gọi điện cho David?|Cô Vương nhờ gọi|Muốn rủ đi chơi|Muốn mượn sách|王老师让我给大卫打个电话。
2.8.2|nd|David sao rồi?|Bị bệnh|Về quê|Thi tốt|听说大卫病了。
2.8.3|nd|Khách gặp vấn đề gì, ở phòng số mấy?|Cửa không mở được, phòng 317|Mất chìa khóa, phòng 317|Cửa không mở được, phòng 713|我房间的门打不开了。317。
2.8.4|nd|Chiếc váy trắng và chiếc đen có vấn đề gì?|Trắng hơi dài, đen hơi đắt|Trắng hơi đắt, đen hơi dài|Trắng hơi nhỏ, đen hơi cũ|这件白的有点儿长，那件黑的有点儿贵。
2.9.1|vs|Vì sao không tìm được Trương Hoan?|Vì A gọi nhầm số|Vì cô ấy đi vắng|Vì cô ấy đã chuyển nhà|你打错了。
2.9.2|nd|Lần đầu B múa là lúc mấy tuổi?|Lúc 7 tuổi|Lúc 17 tuổi|Lúc 11 tuổi|我第一次跳舞是在七岁的时候。
2.9.2|nd|A mong điều gì?|Con gái học múa với B|Con gái học vẽ|Con gái học hát|我希望她能跟您学跳舞。
2.9.3|nd|David bắt đầu đi làm khi nào?|Thứ hai tuần sau|Ngay hôm nay|Tháng sau|从下个星期一开始。
2.9.4|vs|Vì sao B không làm xong bài?|Vì câu hỏi quá nhiều|Vì không hiểu đề|Vì hết giờ|题太多，我没做完。
2.10.1|nd|Sáng mai các con có gì?|Giờ học tiếng Trung|Bài kiểm tra|Đi chơi|明天上午还有汉语课呢。
2.10.2|vs|Vì sao người bệnh không được đọc báo?|Vì bác sĩ nói cần nghỉ ngơi nhiều|Vì mắt đau|Vì hết báo|医生说你要多休息。
2.10.2|nd|Sau khi uống thuốc bao lâu không được uống trà?|Hai giờ|Một giờ|Ba giờ|吃药后两个小时不要喝茶。
2.10.3|vs|Vì sao B mua nhiều đồ?|Vì trưa nay anh trai về ăn cơm|Vì có khách đến|Vì sinh nhật mẹ|哥哥今天中午回来吃饭。
2.10.4|nd|Điện thoại ở đâu, chiếc áo đỏ ở đâu?|Điện thoại trên bàn cạnh máy tính; áo giặt rồi, phơi bên ngoài|Điện thoại trong túi; áo trong tủ|Điện thoại trên bàn; áo chưa tìm thấy|手机在桌子上呢，电脑旁边。那件衣服我帮你洗了，在外边呢。
2.11.1|nd|Người hát cùng Vương Phương là ai?|Một người bạn do bạn học giới thiệu|Bạn trai|Anh trai|我同学介绍的，昨天第一次见。
2.11.2|nd|Anh trai của B hơn B mấy tuổi?|Ba tuổi|Năm tuổi|Hai tuổi|他比我大三岁。
2.11.3|nd|Dưa hấu hôm nay giá thế nào?|Rẻ hơn hôm qua|Đắt hơn hôm qua|Bằng hôm qua|比昨天便宜。
2.11.4|nd|Cô giáo mới họ gì, bao nhiêu tuổi?|Họ Vương, 28 tuổi|Họ Trương, 28 tuổi|Họ Vương, 38 tuổi|她姓王，二十八岁。
2.12.1|nd|Ai dậy sớm hơn?|B dậy sớm hơn A một giờ|A dậy sớm hơn B|Hai người như nhau|你比我早起一个小时。
2.12.1|vs|Vì sao B nói ngủ sớm dậy sớm tốt?|Vì tốt cho sức khỏe|Vì có thời gian xem tivi|Vì tiết kiệm tiền|早睡早起身体好。
2.12.2|nd|Ai nấu ăn ngon hơn?|Vợ của B|B|A|我妻子比我做得好。
2.12.3|vs|Vì sao hai người vào nhà?|Vì trời tuyết, B mặc quá ít|Vì trời mưa|Vì muốn ăn cơm|你穿得太少了，我们进房间吧。
2.12.4|vs|Vì sao B giúp em trai tìm nhà?|Vì nhà hiện tại hơi xa công ty|Vì nhà quá nhỏ|Vì hết hạn thuê|现在他家离公司有点儿远。
2.13.1|nd|Ông Trương ở đâu, B được dặn gì?|Ông ra ngoài; quay lại buổi chiều|Ông đang họp; chờ ở đây|Ông ra ngoài; gọi điện sau|他出去了。你下午再来吧。
2.13.2|nd|Cô gái đang nói chuyện tên là gì?|Dương Tiếu Tiếu|Vương Phương|Trương Hoan|她姓杨，叫杨笑笑。
2.13.3|nd|Bạn gái của B có đặc điểm gì?|Mắt to, rất hay cười|Cao, tóc dài|Học rất giỏi|长着两个大眼睛，非常爱笑。
2.13.4|nd|Đến khách sạn mất bao lâu, đến giao lộ thì làm gì?|Đi bộ 20 phút; rẽ phải|Đi bộ 2 phút; rẽ phải|Đi bộ 20 phút; rẽ trái|走路二十分钟就到。到了前面的路口再往右走。
2.14.1|nd|B đã xem phim đó chưa?|Chưa|Rồi|Xem hai lần|没看过，听说很有意思。
2.14.1|bn|Bạn đã xem phim Trung Quốc chưa?|Tôi xem rồi (我看过)|Tôi chưa xem (我没看过)|Tôi xem nhiều lần rồi (我看过很多次)|Thử nói: 我看过/没看过中国电影。
2.14.2|vs|Vì sao B đã đi nhiều lần mà vẫn muốn đi nữa?|Vì vẫn muốn đến đó chơi|Vì có công việc|Vì đi thăm bạn|虽然去过好几次，但是还想再去玩儿玩儿。
2.14.2|bn|Bạn đã đến Trung Quốc chưa?|Tôi đi rồi (我去过)|Tôi chưa đi, nhưng muốn đi (我没去过，但是想去)|Tôi chưa đi và chưa muốn đi (我没去过)|Thử nói: 我去过/没去过中国。
2.14.3|nd|Thời tiết ngày mai thế nào, ai đi chạy bộ?|Nắng nhưng lạnh; A đi một mình|Mưa; hai người cùng đi|Nóng; B đi một mình|虽然是晴天，但是很冷。你自己去吧。
2.14.4|nd|Cửa hàng này thế nào?|Đồ cũng ổn nhưng không rẻ|Đồ rẻ nhưng không đẹp|Đồ rất đắt và xấu|这儿的东西还可以，就是不便宜。
2.15.1|nd|A định làm gì vào năm mới, ngày mai làm gì?|Đi Bắc Kinh du lịch; ra ga mua vé|Ở nhà nghỉ; đi làm|Đi Thượng Hải; mua vé máy bay|我想去北京旅游。明天就去火车站买票。
2.15.1|bn|Năm mới bạn định làm gì?|Đi du lịch (我想去旅游)|Ở nhà nghỉ ngơi (我想在家休息)|Về quê thăm gia đình (我想回家看家人)|Thử nói: 新年我想……
2.15.2|nd|Mong ước của mọi người cho năm sau là gì?|Công ty tốt hơn nữa|Được tăng lương|Được nghỉ dài|希望我们的公司明年更好！
2.15.3|nd|Họ đang đợi ai, đã đợi bao lâu?|Đợi em gái, nửa giờ|Đợi bạn, một giờ|Đợi em gái, 5 phút|都等她半个小时了！
2.15.4|nd|Thời tiết thế nào, A về bằng gì?|Trời âm u sắp mưa; đi xe buýt|Trời nắng; đi taxi|Trời có tuyết; đi bộ|天阴了，快要下雨了。我坐公共汽车。
`;
  let DATA = null;
  function data() {
    if (DATA) return DATA;
    DATA = {};
    RAW.split("\n").forEach((ln) => {
      const f = ln.trim().split("|"); if (f.length < 5) return;
      const q = f[1] === "bn" ? { t: "bn", q: f[2], opts: f.slice(3, 6), why: f[6] || "" } : { t: f[1], q: f[2], right: f[3], wrong: [f[4], f[5]], why: f[6] || "" };
      (DATA[f[0]] || (DATA[f[0]] = [])).push(q);
    });
    return DATA;
  }

  // ---------- Dữ liệu bài khóa ----------
  const textOf = (u, it) => (u && u.reading && u.reading.texts && u.reading.texts[it.ri]) || null;
  const linesOf = (u, it) => { const t = textOf(u, it); return t ? (t.lines || []).filter((l) => l && l.zh) : []; };
  // Tách đoạn dài (bài đọc phụ) thành từng câu khi số câu tiếng Trung và tiếng Việt khớp nhau, để có nhiều câu luyện hơn.
  function expand(ls) {
    const out = [];
    ls.forEach((l) => {
      const zs = (l.zh.match(/[^。！？]*[。！？]+[”’"』」]?|[^。！？]+$/g) || []).map((x) => x.trim()).filter(Boolean);
      if (l.zh.length < 30 || zs.length < 2) return out.push(l);
      const vs = String(l.vi || "").split(/(?<=[.!?…])\s+(?=[\p{Lu}'"‘“(])/u).filter(Boolean);
      if (vs.length !== zs.length) return out.push(l);
      const py = Array.isArray(l.py) && l.py.length === l.zh.length && zs.join("") === l.zh ? l.py : null; let p = 0;
      zs.forEach((z, i) => { const o = { who: l.who, zh: z, vi: vs[i] }; if (py) o.py = py.slice(p, p + z.length); p += z.length; out.push(o); });
    });
    return out;
  }
  const pyOf = (l) => (Array.isArray(l.py) ? l.py.filter(Boolean).join(" ") : String(l.py || ""));
  const keyOf = (u, it) => (u && u.track === "std" ? `${u.level}.${u.lesson}.${it.ri + 1}` : "");
  const itemKey = (u, it) => `${u.key}#${it.id}`;
  // Chỉ bài khóa đủ nội dung (bài 1 và 2 của HSK 1 quá ngắn nên không có).
  function has(u, it) {
    const ls = linesOf(u, it);
    return ls.length >= 2 && strip(ls.map((l) => l.zh).join("")).length >= 10;
  }
  const U = () => { const x = Core.S.ui; return x.rdl || (x.rdl = {}); };
  const stat = (u, it) => U()[itemKey(u, it)] || {};

  // ---------- Tạo câu hỏi ----------
  const toksOf = (zh) => Core.segment(zh).map((x) => strip(x)).filter(Boolean);
  const cap = (a, n) => (a.length <= n ? a : a.filter((_, i) => i % (a.length / n) < 1).slice(0, n));
  function mkDich(u, it) {
    const out = [];
    cap(expand(linesOf(u, it)), 40).forEach((l) => {
      const toks = toksOf(l.zh); if (toks.length < 2) return;
      let bank = shuffle(toks.map((_, i) => i)); for (let k = 0; k < 6 && bank.every((b, i) => b === i); k++) bank = shuffle(bank);
      out.push({ t: "dich", l, toks, bank, vi: l.vi || "", rv: { s: l.zh, v: l.vi || "" } });
    });
    return out;
  }
  const FUNC = new Set(["的", "了", "吗", "呢", "吧", "啊", "也", "都", "很", "不", "没", "在"]);
  function mkDien(u, it) {
    const words = (u.words || []).map((w) => w.z).filter(Boolean), wmap = new Map((u.words || []).map((w) => [w.z, w]));
    const allToks = [...new Set([].concat(...(u.reading.texts || []).map((t) => [].concat(...(t.lines || []).map((l) => toksOf(l.zh))))))].filter((z) => !FUNC.has(z) && z.length >= 1);
    const out = [];
    cap(expand(linesOf(u, it)), 40).forEach((l) => {
      const toks = toksOf(l.zh); if (toks.length < 2) return;
      let cand = toks.filter((z) => wmap.has(z) && !FUNC.has(z));
      if (!cand.length) cand = toks.filter((z) => !FUNC.has(z) && z.length >= 2);
      if (!cand.length) return;
      cand.sort((a, b) => b.length - a.length); const ans = cand[0], w = wmap.get(ans);
      const pool = shuffle(words.concat(allToks).filter((z) => z !== ans && !toks.includes(z) && !FUNC.has(z)));
      const same = pool.filter((z) => z.length === ans.length), rest = pool.filter((z) => z.length !== ans.length);
      const dis = [...new Set(same.concat(rest))].slice(0, 3); if (dis.length < 2) return;
      const mask = l.zh.replace(ans, "＿＿");
      if (mask === l.zh) return;
      const mean = w && w.v ? String(w.v).split(/[;；]/)[0].slice(0, 70) : "";
      out.push({ t: "dien", l, mask, ans, opts: shuffle([ans].concat(dis)), mean, py: w ? w.p : "", rv: { s: l.zh, v: l.vi || "" } });
    });
    return out;
  }
  // Bài tập Duy soạn trong Excel (window.SOANBAI_BT.read[cấp.bài.bài khóa]): có khóa này thì thay hẳn câu hỏi viết sẵn (RAW).
  const btRead = (u, it) => { const B = window.SOANBAI_BT, k = keyOf(u, it); return B && B.read && k && Object.prototype.hasOwnProperty.call(B.read, k) ? B.read[k] || [] : null; };
  const btOnly = (u, it) => { const B = window.SOANBAI_BT, k = keyOf(u, it); return !!(B && B.only && k && B.only[k]); };
  const MODE_OF = { hoi: "hoi", chep: "chep", mcq: "hoi", judge: "hoi", cont: "hoi", match: "hoi", fill: "dien", order: "dich", trans: "dich", listen: "nghe", xep: "xep" };
  function handFor(u, it, mode) {
    const raw = btRead(u, it); if (!raw) return [];
    const out = [];
    raw.forEach((h) => {
      if (!h || MODE_OF[h.t] !== mode) return;
      const n0 = out.length;
      const o = (h.opts || []).map((x) => (Array.isArray(x) ? x : String(x))), right = typeof h.ans === "number" && h.ans >= 0 ? o[h.ans] : "";
      const zl = (zh) => ({ who: "", zh, vi: h.vi || "" });
      if (h.t === "hoi") { if (h.k === "bn" || h.ans === -1) out.push({ t: "bn", q: h.q, opts: o, why: h.why || "", rv: { s: h.q, v: "" } }); else if (right) out.push({ t: "hoi", k: h.k || "nd", q: h.q, right, opts: shuffle(o), why: h.why || "", rv: { s: h.q, v: right } }); }
      else if (h.t === "mcq" && right) out.push({ t: "hoi", k: "dc", q: h.q, qzh: /[一-鿿]/.test(h.q) ? 1 : 0, zhOpts: h.lang === "zh" || !h.lang ? 1 : 0, qIsVi: /[一-鿿]/.test(h.q) ? 0 : 1, right, opts: shuffle(o), why: h.why || "", say: h.zh || "", rv: { s: h.zh || h.q, v: h.vi || right } });
      else if (h.t === "cont" && right) out.push({ t: "hoi", k: "dc", q: h.q, qzh: 1, zhOpts: 1, right, opts: shuffle(o), why: h.why || "", say: h.zh || h.q + right, rv: { s: h.zh || h.q + right, v: h.vi || "" } });
      else if (h.t === "judge") { const ok = h.ans === true || h.ans === "true"; out.push({ t: "hoi", k: "ds", q: h.q, qzh: /[一-鿿]/.test(h.q) ? 1 : 0, right: ok ? "Đúng" : "Sai", opts: ["Đúng", "Sai"], why: h.why || "", rv: { s: h.q, v: h.vi || "" } }); }
      else if (h.t === "match") o.filter((x) => Array.isArray(x)).forEach((x) => { const dis = shuffle(o.filter((y) => Array.isArray(y) && y[1] !== x[1]).map((y) => y[1])).slice(0, 2); if (dis.length) out.push({ t: "hoi", k: "dc", q: x[0], qzh: 1, right: x[1], opts: shuffle([x[1], ...dis]), why: "", say: x[0], rv: { s: x[0], v: x[1] } }); });
      else if (h.t === "fill") { const ans = right || String(h.ans || ""), mask = String(h.q || "").replace(/[＿_]+/, "＿＿");
        if (ans && o.length < 2) { const pool = shuffle([...new Set([].concat(...linesOf(u, it).map((l) => toksOf(l.zh))).concat((u.words || []).map((w) => w.z)))].filter((z) => z && z !== ans && !FUNC.has(z))); o.length = 0; o.push(ans, ...pool.slice(0, 3)); }
        if (ans && o.length >= 2 && mask.includes("＿＿")) out.push({ t: "dien", l: zl(h.zh || mask.replace("＿＿", ans)), mask, ans, opts: shuffle(o), mean: h.why || "", py: "", rv: { s: h.zh || mask, v: h.vi || "" } }); }
      else if (h.t === "order" || h.t === "trans") { const zh = String(h.t === "order" ? h.ans || o.join("") : h.ans || ""), toks = h.t === "order" && o.length ? o : toksOf(zh); if (toks.length < 2) return; out.push({ t: "dich", l: { who: "", zh, vi: h.q || h.vi || "" }, toks, bank: shuffle(toks.map((_, i) => i)), vi: h.q || h.vi || "", rv: { s: zh, v: h.q || h.vi || "" } }); }
      else if (h.t === "chep") { const zh = String(h.ans || h.zh || ""), toks = toksOf(zh); if (toks.length < 1) return; let bank = shuffle(toks.map((_, i) => i)); out.push({ t: "chep", l: { who: "", zh, vi: h.vi || "" }, toks, bank, alts: o.filter((x) => typeof x === "string"), vi: h.vi || "", rv: { s: zh, v: h.vi || "" } }); }
      else if (h.t === "listen" && right) out.push({ t: "nghe", l: zl(right), opts: shuffle(o), right, rv: { s: right, v: h.vi || "" } });
      else if (h.t === "xep" && o.length >= 3) out.push({ t: "xep", ls: o.map((z) => ({ who: "", zh: z, vi: "" })), bank: shuffle(o.map((_, i) => i)), rv: { s: o.join(" "), v: "" } });
      if (h.req) out.slice(n0).forEach((q) => { q.req = String(h.req); });
    });
    return out;
  }
  const withHand = (u, it, mode, auto) => { const h = handFor(u, it, mode); return btOnly(u, it) && h.length ? h : h.concat(auto); };
  function mkHoi(u, it) {
    const B = btRead(u, it), out = [], hand = B ? [] : (data()[keyOf(u, it)] || []);
    hand.forEach((h) => {
      if (h.t === "bn") out.push({ t: "bn", q: h.q, opts: h.opts, why: h.why, rv: { s: h.q, v: "" } });
      else out.push({ t: "hoi", k: h.t, q: h.q, right: h.right, opts: shuffle([h.right].concat(h.wrong)), why: h.why, rv: { s: h.q, v: h.right } });
    });
    // câu hỏi đáp tự tạo từ hội thoại: chọn câu trả lời đúng trong bài
    const ls = linesOf(u, it), pool = [];
    (u.reading.texts || []).forEach((t) => { const x = (t.lines || []).filter((l) => l && l.zh); x.forEach((l, i) => { if (i && /[？?]$/.test(x[i - 1].zh) && l.who !== x[i - 1].who) pool.push(l.zh); }); });
    const auto = [];
    ls.forEach((l, i) => {
      const nx = ls[i + 1]; if (!nx || !/[？?]$/.test(l.zh) || nx.who === l.who) return;
      const dis = shuffle([...new Set(pool.filter((z) => z !== nx.zh))]).slice(0, 2); if (dis.length < 2) return;
      auto.push({ t: "hoi", k: "hd", q: l.zh, qvi: l.vi || "", zhOpts: 1, right: nx.zh, opts: shuffle([nx.zh].concat(dis)), why: "", rv: { s: l.zh + " → " + nx.zh, v: nx.vi || "" } });
    });
    let res = out.concat(cap(auto, hand.length ? 8 : 16));
    // Bài không có hội thoại hỏi–đáp: bổ sung câu chọn nghĩa, chọn câu tiếng Trung và hỏi nghĩa từ ghép từ chính bài khóa.
    if (res.length < 6) res = res.concat(mkMeaning(u, it, 8 - res.length));
    return res.slice(0, 30);
  }
  function mkMeaning(u, it, want) {
    const ls = expand(linesOf(u, it)).filter((l) => l.vi && strip(l.zh).length >= 2);
    const pool = [];
    (u.reading.texts || []).forEach((t) => (t.lines || []).forEach((l) => { if (l && l.zh && l.vi) pool.push(l); }));
    const out = [], mine = new Set(ls.map((l) => l.zh));
    ls.forEach((l, i) => {
      if (i % 2 === 0) {
        const dis = shuffle([...new Set(pool.map((x) => x.vi).filter((v) => v !== l.vi))]).slice(0, 2);
        if (dis.length < 2) return;
        out.push({ t: "hoi", k: "dc", q: l.zh, qzh: 1, right: l.vi, opts: shuffle([l.vi].concat(dis)), why: "", say: l.zh, rv: { s: l.zh, v: l.vi } });
      } else {
        const dis = shuffle([...new Set(pool.map((x) => x.zh).filter((z) => z !== l.zh))]).slice(0, 2);
        if (dis.length < 2) return;
        out.push({ t: "hoi", k: "dc", q: l.vi, qvi: "", zhOpts: 1, qIsVi: 1, right: l.zh, opts: shuffle([l.zh].concat(dis)), why: "", rv: { s: l.zh, v: l.vi } });
      }
    });
    // Hỏi nghĩa từ vựng của bài xuất hiện trong bài khóa
    const text = ls.map((l) => l.zh).join(""), ws = (u.words || []).filter((w) => w.z && w.v && text.includes(w.z));
    const allw = (u.words || []).filter((w) => w.z && w.v);
    ws.forEach((w) => {
      const m = (x) => String(x.v).split(/[;；,，]/)[0].trim().slice(0, 40);
      const right = m(w), dis = shuffle([...new Set(allw.filter((x) => x.z !== w.z).map(m).filter((v) => v && v !== right))]).slice(0, 2);
      if (dis.length < 2) return;
      out.push({ t: "hoi", k: "dc", q: w.z, qzh: 1, right, opts: shuffle([right].concat(dis)), why: w.p || "", say: w.z, rv: { s: w.z, v: right } });
    });
    return cap(shuffle(out), Math.max(want, 3));
  }
  // Sắp xếp hội thoại: mỗi câu hỏi là một đoạn 3–6 câu liền nhau, chạm theo đúng thứ tự.
  function mkXep(u, it) {
    const ls = linesOf(u, it).filter((l) => strip(l.zh).length >= 2), out = [];
    if (ls.length < 3) return out;
    const size = ls.length <= 6 ? ls.length : 4;
    for (let i = 0; i < ls.length; i += size) {
      let part = ls.slice(i, i + size); if (part.length < 3) part = ls.slice(Math.max(0, ls.length - size));
      if (out.some((q) => q.ls[0] === part[0])) continue;
      let bank = shuffle(part.map((_, k) => k)); for (let k = 0; k < 6 && bank.every((b, j) => b === j); k++) bank = shuffle(bank);
      out.push({ t: "xep", ls: part, bank, rv: { s: part.map((l) => l.zh).join(" "), v: part.map((l) => l.vi || "").join(" ") } });
    }
    return out;
  }
  // Nghe và chép: phát đúng câu đang hỏi (Core.speak theo chữ của câu), người học xếp từ hoặc gõ lại.
  function mkChep(u, it) { return cap(expand(linesOf(u, it)), 40).map((l) => { const toks = toksOf(l.zh); if (toks.length < 2) return null; let bank = shuffle(toks.map((_, i) => i)); for (let k = 0; k < 6 && bank.every((b, i) => b === i); k++) bank = shuffle(bank); return { t: "chep", l, toks, bank, vi: l.vi || "", rv: { s: l.zh, v: l.vi || "" } }; }).filter(Boolean); }
  // Nghe chọn câu: nghe một câu của bài, chọn đúng câu vừa nghe giữa các câu gần giống trong bài / Unit.
  function mkNghe(u, it) {
    const ls = expand(linesOf(u, it)).filter((l) => strip(l.zh).length >= 2), pool = [];
    (u.reading.texts || []).forEach((t) => expand((t.lines || []).filter((l) => l && l.zh)).forEach((l) => { if (strip(l.zh).length >= 2) pool.push(l.zh); }));
    const all = [...new Set(pool)];
    return cap(ls, 40).map((l) => {
      const n = strip(l.zh).length, dis = shuffle(all.filter((z) => z !== l.zh)).sort((a, b) => Math.abs(strip(a).length - n) - Math.abs(strip(b).length - n)).slice(0, 3);
      if (dis.length < 2) return null; return { t: "nghe", l, right: l.zh, opts: shuffle([l.zh, ...dis]), rv: { s: l.zh, v: l.vi || "" } };
    }).filter(Boolean);
  }
  const BUILD0 = { dich: mkDich, dien: mkDien, hoi: mkHoi, xep: mkXep, chep: mkChep, nghe: mkNghe };
  const BUILD = {}; Object.keys(BUILD0).forEach((m) => { BUILD[m] = (u, it) => withHand(u, it, m, BUILD0[m](u, it)); });
  BUILD.tong = (u, it) => shuffle([].concat(...Object.keys(BUILD0).map((m) => BUILD[m](u, it).map((q) => ((q.mode = m), q)))));

  // ---------- Làm bài ----------
  let S = null, last = null;
  const crumbs = (...t) => (S.head || []).concat(t.map((x) => [x]));
  const L4 = ["A", "B", "C", "D"];
  function begin(ctx, mode, n) {
    let qs = BUILD[mode](ctx.u, ctx.it); if (n > 0 && qs.length > n) qs = (mode === "tong" ? qs : shuffle(qs)).slice(0, n);
    if (!qs.length) return AppKit.toast("Bài khóa này chưa đủ dữ liệu cho chế độ này.");
    last = { ctx, mode, n };
    S = { u: ctx.u, it: ctx.it, head: ctx.crumbs, back: ctx.back, mode, queue: qs.slice(), total: qs.length, done: 0, first: 0, again: 0, bad: [], res: null, pick: [], sel: -1, typ: !!(Core.S.ui && Core.S.ui.rdlTyp), val: "", hint: false, t0: Date.now(), fin: 0 };
    view();
  }
  function side() {
    const pct = Math.round((S.done / S.total) * 100), ls = linesOf(S.u, S.it);
    const ref = ls.map((l) => `<p>${l.who ? `<i class="rdl-who">${esc(l.who)}</i>` : ""}<span class="zh">${esc(l.zh)}</span><small>${esc(l.vi || "")}</small></p>`).join("");
    return `<aside class="glside pcard tone-lemon"><small>${esc(MODES[S.mode][0])}</small><div class="glcnt"><b>Câu ${Math.min(S.done + 1, S.total + S.again)}/${S.total + S.again}</b><div class="stbar"><i style="width:${pct}%"></i></div><small>${S.first} đúng ngay · ${S.again} sai</small></div>
      ${S.mode === "xep" || S.mode === "chep" || S.mode === "nghe" ? "" : `<details class="rdl-ref"><summary>${ic("book-open")} Xem bài khóa</summary><div>${ref}</div></details>`}</aside>`;
  }
  function view() {
    if (!S) return;
    if (!S.queue.length) return finish();
    const q = S.queue[0], r = S.res;
    let body = "", icon = MODES[S.mode][1], title = MODES[S.mode][0], full = "", fb = "";
    const opt = (o, k, zh) => `<button type="button" class="glopt ${r ? (k === q.ai ? "ok" : k === S.sel ? "no" : "") : ""}" data-act="rdl-opt" data-v="${k}" ${r ? "disabled" : ""}><i>${L4[k]}</i><span class="${zh ? "zh" : ""}">${esc(o)}</span></button>`;
    if (q.t === "xep") {
      const left = q.ls.length - S.pick.length, line = (k, dis, act) => `<button type="button" class="rdl-line" data-act="rdl-tok" data-v="${act}" ${dis ? "disabled" : ""}>${q.ls[k].who ? `<i class="rdl-who">${esc(q.ls[k].who)}</i>` : ""}<span class="zh">${esc(q.ls[k].zh)}</span>${S.hint || r ? `<small>${esc(q.ls[k].vi || "")}</small>` : ""}</button>`;
      body = `<div class="glq"><span class="glvi">Chạm các câu theo đúng thứ tự trong bài</span></div>
        <ol class="rdl-seq ${r ? (r.ok ? "ok" : "no") : ""}">${S.pick.map((b, k) => `<li>${line(b, !!r, "a" + k)}</li>`).join("")}${r ? "" : Array(left).fill(`<li class="e"></li>`).join("")}</ol>
        ${r ? "" : `<div class="rdl-pool">${q.bank.filter((b) => !S.pick.includes(b)).map((b) => line(b, false, "b" + b)).join("")}</div><div class="rdl-hintbar"><button type="button" class="ghost" data-act="rdl-hint">${S.hint ? "Ẩn nghĩa" : "Hiện nghĩa"}</button></div>`}`;
      full = "";
      if (r && !r.ok) fb = `<p class="glwhy">Thứ tự đúng:</p>${q.ls.map((l, k) => `<p class="rdl-ok"><b>${k + 1}.</b> ${l.who ? esc(l.who) + ": " : ""}<span class="zh">${esc(l.zh)}</span></p>`).join("")}`;
    } else if (q.t === "nghe") {
      q.ai = q.opts.indexOf(q.right);
      body = `<div class="glq"><button type="button" class="gpghost glsay" data-act="rdl-say" data-z="${esc(q.l.zh)}">${ic("volume-2")} Nghe lại</button><small class="note">Chọn đúng câu bạn vừa nghe</small></div><div class="glopts g1">${q.opts.map((o, k) => opt(o, k, true)).join("")}</div>`;
      full = q.l.zh;
      if (r) fb = `<div class="zh glfull">${esc(q.l.zh)}</div><small>${esc(pyOf(q.l))}</small><div class="glvi2">${esc(q.l.vi || "")}</div>`;
    } else if (q.t === "dich" || q.t === "chep") {
      const who = q.l.who ? `<small class="note">Người nói ${esc(q.l.who)}</small>` : "";
      const typ = !!S.typ;
      const sw = `<div class="rdl-sw" role="group" aria-label="Cách trả lời"><button type="button" class="${typ ? "" : "on"}" data-act="rdl-mode" data-v="0">Chọn từ</button><button type="button" class="${typ ? "on" : ""}" data-act="rdl-mode" data-v="1">Gõ chữ</button></div>`;
      const area = typ
        ? `<div class="glans ${r ? (r.ok ? "ok" : "no") : ""}"><input class="rdl-in zh" type="text" value="${esc(S.val)}" ${r ? "disabled" : ""} placeholder="Gõ câu tiếng Trung (chữ Hán hoặc pinyin không dấu)" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Câu tiếng Trung"></div>
          ${r ? "" : `<div class="rdl-hintbar"><button type="button" class="ghost" data-act="rdl-hint">${S.hint ? "Ẩn gợi ý" : "Gợi ý từ"}</button></div>`}
          ${S.hint && !r ? `<div class="glbank zh">${q.bank.map((b) => `<button type="button" class="glchip" data-act="rdl-add" data-v="${b}">${esc(q.toks[b])}</button>`).join("")}</div>` : ""}`
        : `<div class="glans zh ${r ? (r.ok ? "ok" : "no") : ""}">${S.pick.map((b, k) => `<button type="button" class="glchip" data-act="rdl-tok" data-v="a${k}" ${r ? "disabled" : ""}>${esc(q.toks[b])}</button>`).join("") || `<small class="note">Chạm các từ bên dưới để xếp thành câu tiếng Trung</small>`}</div>
          <div class="glbank zh">${q.bank.map((b) => `<button type="button" class="glchip" data-act="rdl-tok" data-v="b${b}" ${r || S.pick.includes(b) ? "disabled" : ""}>${esc(q.toks[b])}</button>`).join("")}</div>`;
      body = q.t === "chep" ? `${r ? "" : sw}<div class="glq"><button type="button" class="gpghost glsay" data-act="rdl-say" data-z="${esc(q.l.zh)}">${ic("volume-2")} Nghe lại</button>${who}<small class="note">Nghe rồi viết lại đúng câu vừa nghe</small></div>${area}` : `${r ? "" : sw}<div class="glq"><span class="glvi">${esc(q.vi)}</span>${who}</div>${area}`;
      full = q.l.zh;
      if (r) fb = `<div class="zh glfull">${esc(q.l.zh)}</div><small>${esc(pyOf(q.l))}</small><div class="glvi2">${esc(q.vi)}</div><p class="glwhy">Ghi nhớ câu hoàn chỉnh, đọc to một lần rồi bấm tiếp.</p>`;
    } else if (q.t === "dien") {
      q.ai = q.opts.indexOf(q.ans);
      const blank = r && r.ok ? `<span class="glblank">${esc(q.ans)}</span>` : `<span class="glblank">＿＿</span>`;
      body = `<div class="glq"><div class="glsen"><span class="zh">${esc(q.mask).replace("＿＿", blank)}</span></div><small class="note">${esc(q.l.vi || "")}</small></div><div class="glopts">${q.opts.map((o, k) => opt(o, k, true)).join("")}</div>`;
      full = q.l.zh;
      if (r) fb = `${!r.ok ? `<span class="glans1">Đáp án: <b class="zh">${esc(q.ans)}</b></span>` : ""}<div class="zh glfull">${esc(q.l.zh).replace(esc(q.ans), `<mark>${esc(q.ans)}</mark>`)}</div><small>${esc(pyOf(q.l))}</small><div class="glvi2">${esc(q.l.vi || "")}</div>${q.mean ? `<p class="glwhy"><b class="zh">${esc(q.ans)}</b>${q.py ? " (" + esc(q.py) + ")" : ""}: ${esc(q.mean)}</p>` : ""}`;
    } else {
      q.ai = q.t === "bn" ? -1 : q.opts.indexOf(q.right);
      const tag = KIND[q.t === "bn" ? "bn" : q.k];
      if (q.zhOpts) body = `<div class="glq"><span class="rdl-tag">${tag}</span><div class="glsen"><span class="${q.qIsVi ? "" : "zh "}rdl-zq">${esc(q.q)}</span></div><small class="note">${q.k === "dc" ? "Chọn câu tiếng Trung đúng nghĩa." : esc(q.qvi || "") + " Chọn câu trả lời phù hợp trong bài."}</small></div><div class="glopts">${q.opts.map((o, k) => opt(o, k, true)).join("")}</div>`;
      else body = `<div class="glq"><span class="rdl-tag">${tag}</span><span class="glvi rdl-vq${q.qzh ? " zh" : ""}">${esc(q.q)}</span></div><div class="glopts">${q.opts.map((o, k) => opt(o, k, false)).join("")}</div>`;
      full = q.say || (q.zhOpts ? q.right : "");
      if (r) fb = q.t === "bn" ? `<p class="glwhy">Câu mở, không có đáp án sai. ${esc(q.why)}</p>`
        : `${!r.ok ? `<span class="glans1">Đáp án: <b class="${q.zhOpts ? "zh" : ""}">${esc(q.right)}</b></span>` : ""}${q.why ? `<p class="glwhy zh">${esc(q.why)}</p>` : ""}${q.zhOpts ? `<div class="glvi2">${esc(q.rv.v)}</div>` : ""}${!r.ok && !q.zhOpts ? `<p class="glwhy">Xem lại bài khóa ở khung bên cạnh rồi thử lần nữa.</p>` : ""}`;
    }
    if (q.req) body = `<p class="gl-req">${ic("lightbulb")} ${esc(q.req)}</p>` + body;
    const needCheck = q.t === "dich" || q.t === "chep" || q.t === "xep";
    const head = r ? `<div class="glfb ${r.ok ? "ok" : "no"}"><b>${r.free ? "Cảm ơn bạn đã trả lời" : r.ok ? "Đúng rồi!" : "Chưa đúng, câu này sẽ quay lại cuối lượt"}</b>${fb}</div>` : "";
    AppKit.show(crumbs(title), `<div class="gl rdl">${side()}<section class="glcard"><div class="glbody"><div class="glhd"><span>${ic(icon)} ${title}</span><small>Còn ${S.queue.length} câu</small></div>${body}${head}</div>
      <div class="glfoot"><span>${r ? (full ? `<button type="button" class="ghost" data-act="rdl-say" data-z="${esc(full)}">${ic("volume-2")} Nghe câu</button>` : "") : q.t === "dich" || q.t === "chep" || q.t === "xep" ? `<button type="button" class="ghost" data-act="rdl-clear">${S.typ && q.t !== "xep" ? "Xóa" : "Xếp lại"}</button><button type="button" class="ghost" data-act="rdl-skip">Đáp án</button>` : `<button type="button" class="ghost" data-act="rdl-skip">Đáp án</button>`}</span>
      ${r ? `<button type="button" class="primary" data-act="rdl-next">${S.queue.length <= 1 && r.ok ? "Xem kết quả" : "Tiếp tục"} ${ic("chevron-right")}</button>` : needCheck ? `<button type="button" class="primary" data-act="rdl-check">Kiểm tra</button>` : ""}</div></section></div>`);
    if ((q.t === "chep" || q.t === "nghe") && !r && !S.said) { S.said = 1; try { Core.speak(q.l.zh); } catch (e) {} }
    if (S.typ && (q.t === "dich" || q.t === "chep") && !r) setTimeout(() => { const i = document.querySelector(".rdl-in"); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }, 0);
  }
  function answer(ok, sel, free) {
    const q = S.queue[0]; S.res = { ok, free: !!free }; if (sel != null) S.sel = sel;
    if (ok) { if (!q.bad) S.first++; } else { q.bad = 1; S.again++; if (!S.bad.includes(q)) S.bad.push(q); }
    view();
  }
  function next() {
    if (!S || !S.res) return;
    const q = S.queue.shift();
    if (S.res.ok) S.done++;
    else { if (q.opts && q.t !== "xep") { q.opts = shuffle(q.opts); } if (q.bank) { q.bank = shuffle(q.bank); } S.queue.push(q); }
    S.res = null; S.pick = []; S.sel = -1; S.val = ""; S.hint = false; S.said = 0; view();
  }
  function check() {
    if (!S || S.res) return; const q = S.queue[0];
    if (q.t === "xep") { if (S.pick.length < q.ls.length) return AppKit.toast("Hãy xếp đủ các câu trước đã."); return answer(S.pick.every((b, k) => strip(q.ls[b].zh) === strip(q.ls[k].zh))); }
    if (q.t !== "dich" && q.t !== "chep") return;
    if (S.typ) {
      const v = String(S.val || "").trim(); if (!v) return AppKit.toast("Hãy gõ câu trả lời trước đã.");
      const hz = /[一-鿿]/.test(v), np = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/v/g, "u").replace(/[^a-z]/g, "");
      const ok = hz ? strip(v) === strip(q.l.zh) || (q.alts || []).some((a) => strip(a) === strip(v)) : (np(v) !== "" && np(v) === np(pyOf(q.l)));
      return answer(ok);
    }
    if (S.pick.length < q.toks.length) return AppKit.toast("Hãy xếp đủ các từ trước đã.");
    answer(S.pick.map((b) => q.toks[b]).join("") === q.toks.join(""));
  }

  // ---------- Kết quả ----------
  function finish() {
    const total = S.total, acc = total ? Math.round((S.first / total) * 100) : 100, stars = acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0, key = itemKey(S.u, S.it), mode = S.mode;
    if (!S.fin) {
      S.fin = 1;
      try { Core.finish("rd:" + key, "rd-" + mode, { correct: S.first, total, stars, quiet: 1 }); } catch (e) {}
      try {
        const r = U()[key] || (U()[key] = {}); r[mode] = Math.max(r[mode] || 0, acc); r.n = (r.n || 0) + 1;
        const LR = Core.S.ui.lrn || (Core.S.ui.lrn = {}); LR[key] = { n: ((LR[key] && LR[key].n) || 0) + 1, best: (LR[key] && LR[key].best) || 0, t: Date.now() };   // đánh dấu đã đọc như nút "Đã đọc xong"
        Core.save();
      } catch (e) {}
    }
    const secs = Math.floor((Date.now() - S.t0) / 1000), bad = S.bad;
    const list = bad.length ? `<section class="pcard tone-blue rs-side"><header class="pc-h"><span class="pc-i">${pic("target")}</span><h2>${bad.length} câu nên xem lại</h2></header><div class="rs-list">${bad.slice(0, 12).map((x, i) => `<button type="button" class="rs-it" ${/[一-鿿]/.test(x.rv.s) ? `data-act="speak" data-v="${esc(x.rv.s.split(" → ")[0])}"` : ""}><i>${i + 1}</i><span><b class="${/[一-鿿]/.test(x.rv.s) ? "zh" : ""}">${esc(x.rv.s)}</b><small>${esc(x.rv.v)}</small></span>${ic("volume-2")}</button>`).join("")}</div></section>`
      : `<section class="pcard tone-green rs-side"><header class="pc-h"><span class="pc-i">${pic("circle-check")}</span><h2>Không sai câu nào</h2></header><p class="note">Bạn làm đúng hết ngay lần đầu. Rất tốt!</p></section>`;
    const others = Object.keys(MODES).filter((m) => m !== mode).map((m) => `<button type="button" class="rs-b" data-act="rdl-open" data-v="${m}">${ic(MODES[m][1])} ${MODES[m][0]}</button>`).join("");
    AppKit.show(crumbs("Kết quả"), `<div class="dict rs rdl-rs"><section class="pcard tone-blue rs-main"><header class="rs-h"><h2>Chúc mừng!</h2><i class="rs-stamp">ĐÃ XONG</i></header>
      <div class="rs-row"><div class="rs-circles"><div class="rs-c a"><b>${S.first}/${total}</b><small>Đúng ngay</small></div><div class="rs-c b"><b>${acc}%</b><small>Chính xác</small></div><div class="rs-c a"><b>${total - S.first}</b><small>Câu làm sai</small></div></div>
        <div class="rs-info"><b>${esc(MODES[mode][0])}</b><span>Bài đã được ghi nhận là đã học</span><p>${ic("clock")} ${fmt(secs)}</p></div></div>
      <div class="rs-btns"><button type="button" class="rs-b" data-act="rdl-again">${ic("rotate-ccw")} Làm lại</button>${others}<button type="button" class="rs-b next" data-act="rdl-back">Về bài khóa ${ic("chevron-right")}</button></div></section>${list}</div>`);
    if (acc >= 60) setTimeout(() => { try { for (let k = 0; k < 6; k++) Fx.burst(innerWidth * (0.12 + 0.15 * k), innerHeight * 0.28, "conf", 14); } catch (e) {} }, 150);
  }

  function register() {
    const A = AppKit.actions;
    A["rdl-open"] = (v) => { const c = last && last.ctx; if (c && MODES[v]) begin(c, v); };
    A["rdl-again"] = () => { if (last) begin(last.ctx, last.mode, last.n); };
    A["rdl-back"] = () => { const b = (S && S.back) || (last && last.ctx.back); S = null; if (b) b(); };
    A["rdl-opt"] = (v) => { if (!S || S.res) return; const q = S.queue[0]; q.t === "bn" ? answer(true, +v, true) : answer(+v === q.ai, +v); };
    A["rdl-tok"] = (v) => { if (!S || S.res) return; const k = v[0], i = +v.slice(1); if (k === "b" && !S.pick.includes(i)) S.pick.push(i); else if (k === "a") S.pick.splice(i, 1); view(); };
    A["rdl-clear"] = () => { if (!S || S.res) return; S.pick = []; S.val = ""; view(); };
    A["rdl-mode"] = (v) => { if (!S || S.res) return; S.typ = v === "1"; S.pick = []; try { Core.S.ui.rdlTyp = S.typ ? 1 : 0; Core.save(); } catch (e) {} view(); };
    A["rdl-hint"] = () => { if (!S || S.res) return; S.hint = !S.hint; view(); };
    A["rdl-add"] = (v) => { if (!S || S.res) return; const q = S.queue[0]; if (q && q.toks && q.toks[+v] != null) { S.val = (S.val || "") + q.toks[+v]; view(); } };
    document.addEventListener("input", (e) => { const t = e.target; if (S && t && t.classList && t.classList.contains("rdl-in")) S.val = t.value; });
    A["rdl-check"] = check;
    A["rdl-skip"] = () => { if (!S || S.res) return; const q = S.queue[0]; q.t === "bn" ? answer(true, null, true) : answer(false, null); };
    A["rdl-next"] = next;
    A["rdl-say"] = (v, el) => { const z = (el && el.dataset && el.dataset.z) || ""; if (z) Core.speak(z); };
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || !S || !document.querySelector(".gl.rdl .glcard")) return;
      const t = e.target; if (t && (t.tagName === "BUTTON" || t.tagName === "SUMMARY")) return;
      e.preventDefault(); S.res ? next() : check();
    });
  }
  window.addEventListener("load", () => { try { register(); } catch (e) {} });
  // Cầu nối cho trang bài khóa (app.js): có đủ nội dung không, điểm tốt nhất, và mở một chế độ.
  function open(ctx, mode) { if (!has(ctx.u, ctx.it)) return AppKit.toast("Bài khóa này quá ngắn để luyện."); const [m, n] = String(mode).split(":"); begin(ctx, MODES[m] ? m : "hoi", +n || 0); }
  const count = (u, it, m) => { try { return BUILD[m](u, it).length; } catch (e) { return 0; } };
  return { has, stat, open, modes: MODES, sub: MSUB, count };
})();
window.RdLab = RdLab;
