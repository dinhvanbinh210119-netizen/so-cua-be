// Sáu mốc vận động thô của WHO (MGRS 2006): a–b là khoảng tuổi (tháng) từ 1% đến 99% trẻ khỏe mạnh đạt được.
export const MOTOR = [
  { k: "w_sit", t: "Ngồi vững không cần đỡ", a: 3.8, b: 9.2 },
  { k: "w_stand_help", t: "Đứng khi có chỗ vịn", a: 4.8, b: 11.4 },
  { k: "w_crawl", t: "Bò bằng tay và đầu gối", a: 5.2, b: 13.5 },
  { k: "w_walk_help", t: "Đi khi có người dắt", a: 5.9, b: 13.7 },
  { k: "w_stand", t: "Tự đứng một mình", a: 6.9, b: 16.9 },
  { k: "w_walk", t: "Tự đi một mình", a: 8.2, b: 17.6 },
];

// Mốc theo tuổi, dịch từ bộ mốc của CDC Hoa Kỳ (bản 2022): việc mà từ 75% trẻ trở lên làm được ở tuổi đó.
export const AREAS = { v: "Vận động", n: "Ngôn ngữ", x: "Tình cảm, giao tiếp", t: "Nhận thức" };
const g = (m, o) => ({ m, items: Object.entries(o).flatMap(([area, list]) => list.map(([k, t]) => ({ k: `c${m}${k}`, t, area }))) });
export const MILESTONES = [
  g(2, {
    v: [["i", "Ngẩng đầu khi nằm sấp"], ["j", "Cử động cả hai tay, hai chân"], ["k", "Xòe bàn tay trong chốc lát"]],
    n: [["e", "Phát ra âm thanh khác tiếng khóc"], ["f", "Giật mình khi có tiếng động lớn"]],
    x: [["a", "Nín khi được bế hoặc dỗ dành"], ["b", "Nhìn vào mặt người đối diện"], ["c", "Vui khi thấy người thân lại gần"], ["d", "Cười khi được trò chuyện"]],
    t: [["g", "Nhìn theo khi người thân di chuyển"], ["h", "Nhìn đồ chơi vài giây"]],
  }),
  g(4, {
    v: [["i", "Giữ vững đầu khi được bế"], ["m", "Chống khuỷu tay nâng ngực khi nằm sấp"], ["j", "Cầm được đồ chơi đặt vào tay"], ["k", "Quơ tay về phía đồ chơi"], ["l", "Đưa tay lên miệng"]],
    n: [["d", "Ê a các âm như “ô”, “a”"], ["e", "Ê a đáp lại khi được nói chuyện"], ["f", "Quay đầu về phía giọng nói"]],
    x: [["a", "Tự cười để được chú ý"], ["b", "Cười khúc khích khi được chọc"], ["c", "Nhìn, cựa quậy hoặc ê a để được chú ý"]],
    t: [["g", "Há miệng khi đói và thấy ti hoặc bình sữa"], ["h", "Ngắm bàn tay mình"]],
  }),
  g(6, {
    v: [["j", "Lật từ sấp sang ngửa"], ["k", "Duỗi thẳng tay nâng người khi nằm sấp"], ["l", "Chống tay để ngồi"]],
    n: [["d", "Ê a qua lại với người lớn"], ["e", "Phun phì phì bằng môi lưỡi"], ["f", "Ré lên khi thích thú"]],
    x: [["a", "Nhận ra người quen"], ["b", "Thích ngắm mình trong gương"], ["c", "Cười thành tiếng"]],
    t: [["g", "Cho đồ vật vào miệng để khám phá"], ["h", "Với tay lấy đồ chơi mình muốn"], ["i", "Ngậm miệng khi không muốn ăn nữa"]],
  }),
  g(9, {
    v: [["j", "Tự ngồi dậy"], ["m", "Ngồi vững không cần đỡ"], ["k", "Chuyển đồ từ tay này sang tay kia"], ["l", "Dùng các ngón tay khều thức ăn"]],
    n: [["f", "Bập bẹ “ma ma ma”, “ba ba ba”"], ["g", "Giơ tay đòi bế"]],
    x: [["a", "Rụt rè, bám người thân hoặc sợ người lạ"], ["b", "Biểu lộ nhiều nét mặt"], ["c", "Quay lại khi được gọi tên"], ["d", "Phản ứng khi người thân rời đi"], ["e", "Cười khi chơi ú òa"]],
    t: [["h", "Tìm đồ vật bị rơi khuất mắt"], ["i", "Đập hai đồ vật vào nhau"]],
  }),
  g(12, {
    v: [["g", "Vịn đứng lên"], ["h", "Đi men, bám vào đồ đạc"], ["i", "Uống bằng cốc không nắp khi được cầm giúp"], ["j", "Nhặt đồ nhỏ bằng ngón cái và ngón trỏ"]],
    n: [["b", "Vẫy tay tạm biệt"], ["c", "Gọi “ba”, “mẹ” hoặc tên gọi riêng"], ["d", "Hiểu “không”, dừng lại một chút khi nghe"]],
    x: [["a", "Chơi cùng người lớn, như vỗ tay theo bài hát"]],
    t: [["e", "Bỏ đồ vật vào hộp, vào cốc"], ["f", "Tìm đồ chơi vừa thấy bị giấu đi"]],
  }),
  g(15, {
    v: [["l", "Tự đi vài bước"], ["m", "Tự bốc thức ăn"]],
    n: [["f", "Nói được 1–2 từ ngoài “ba”, “mẹ”"], ["g", "Nhìn vào đồ vật quen khi nghe gọi tên"], ["h", "Làm theo lời nói kèm cử chỉ"], ["i", "Chỉ tay để xin hoặc nhờ giúp"]],
    x: [["a", "Bắt chước trẻ khác khi chơi"], ["b", "Đưa cho xem đồ vật mình thích"], ["c", "Vỗ tay khi vui"], ["d", "Ôm búp bê, gấu bông"], ["e", "Ôm, thơm người thân"]],
    t: [["j", "Dùng đúng cách điện thoại, cốc, sách"], ["k", "Xếp chồng ít nhất 2 khối"]],
  }),
  g(18, {
    v: [["j", "Đi vững không cần vịn"], ["o", "Tự leo lên, leo xuống ghế"], ["k", "Vẽ nguệch ngoạc"], ["l", "Uống bằng cốc không nắp, đôi khi đổ"], ["m", "Tự bốc ăn gọn"], ["n", "Tập xúc bằng thìa"]],
    n: [["f", "Nói từ 3 từ trở lên ngoài “ba”, “mẹ”"], ["g", "Làm theo một yêu cầu không cần ra hiệu"]],
    x: [["a", "Ra chơi riêng nhưng ngoái lại tìm người thân"], ["b", "Chỉ cho người lớn xem thứ thú vị"], ["c", "Chìa tay cho rửa"], ["d", "Cùng xem vài trang sách"], ["e", "Xỏ tay, nhấc chân khi được mặc đồ"]],
    t: [["h", "Bắt chước làm việc nhà"], ["i", "Chơi đồ chơi đơn giản như đẩy ô tô"]],
  }),
  g(24, {
    v: [["k", "Chạy"], ["j", "Đá bóng"], ["l", "Bước lên vài bậc cầu thang"], ["m", "Ăn bằng thìa"]],
    n: [["d", "Nói câu 2 từ, như “uống sữa”"], ["c", "Chỉ đúng hình trong sách khi được hỏi"], ["e", "Chỉ được ít nhất 2 bộ phận cơ thể"], ["f", "Biết gật đầu, hôn gió"]],
    x: [["a", "Nhận ra khi người khác đau hoặc buồn"], ["b", "Nhìn mặt người lớn khi gặp tình huống lạ"]],
    t: [["g", "Một tay giữ đồ, tay kia làm việc khác"], ["h", "Thử bấm nút, vặn núm đồ chơi"], ["i", "Chơi cùng lúc nhiều đồ chơi"]],
  }),
  g(30, {
    v: [["n", "Nhảy bật hai chân khỏi mặt đất"], ["l", "Vặn tay nắm cửa, mở nắp"], ["m", "Tự cởi vài món đồ"], ["o", "Lật từng trang sách"]],
    n: [["d", "Nói được khoảng 50 từ"], ["e", "Nói câu có hành động, như “chó chạy”"], ["f", "Gọi tên đồ vật trong sách"], ["g", "Biết xưng “con”, “mình”"]],
    x: [["a", "Chơi cạnh trẻ khác, đôi khi chơi cùng"], ["b", "Khoe điều mình làm được"], ["c", "Làm theo nếp quen, như dọn đồ chơi"]],
    t: [["h", "Chơi giả vờ, như cho búp bê ăn"], ["i", "Tự tìm cách, như đứng lên ghế để với"], ["j", "Làm theo yêu cầu 2 bước"], ["k", "Nhận ra ít nhất một màu"]],
  }),
  g(36, {
    v: [["j", "Xâu hạt lớn, xâu nui"], ["k", "Tự mặc vài món đồ"], ["l", "Dùng nĩa"]],
    n: [["c", "Trò chuyện qua lại ít nhất 2 lượt"], ["d", "Hỏi “ai”, “gì”, “ở đâu”, “tại sao”"], ["e", "Nói được hành động trong tranh"], ["f", "Nói được tên mình"], ["g", "Nói đủ rõ để người ngoài hiểu"]],
    x: [["a", "Nín trong 10 phút sau khi được gửi trẻ"], ["b", "Để ý và vào chơi cùng bạn"]],
    t: [["h", "Vẽ hình tròn khi được làm mẫu"], ["i", "Tránh chạm vật nóng khi được nhắc"]],
  }),
  g(48, {
    v: [["n", "Bắt được bóng lớn"], ["o", "Tự múc ăn, rót nước khi có người trông"], ["p", "Cởi được vài cúc áo"], ["q", "Cầm bút bằng các ngón tay"]],
    n: [["g", "Nói câu từ 4 từ trở lên"], ["h", "Nhắc lại vài từ trong bài hát, câu chuyện"], ["i", "Kể được một việc trong ngày"], ["j", "Trả lời câu hỏi “dùng để làm gì?”"]],
    x: [["a", "Đóng vai khi chơi, như làm cô giáo"], ["b", "Đòi đi chơi với bạn"], ["c", "An ủi người đang buồn"], ["d", "Biết tránh nguy hiểm"], ["e", "Thích giúp việc"], ["f", "Biết cư xử khác nhau tùy nơi"]],
    t: [["k", "Gọi tên vài màu"], ["l", "Đoán được đoạn tiếp theo của truyện quen"], ["m", "Vẽ người có từ 3 bộ phận"]],
  }),
  g(60, {
    v: [["n", "Cài được vài cúc áo"], ["o", "Nhảy lò cò"]],
    n: [["d", "Kể chuyện có ít nhất 2 sự việc"], ["e", "Trả lời câu hỏi về truyện vừa nghe"], ["f", "Trò chuyện qua lại hơn 3 lượt"], ["g", "Nhận ra từ có vần"]],
    x: [["a", "Theo luật chơi, biết chờ đến lượt"], ["b", "Hát, múa hoặc diễn cho xem"], ["c", "Làm việc nhà đơn giản"]],
    t: [["h", "Đếm đến 10"], ["i", "Đọc được vài số từ 1 đến 5"], ["j", "Dùng từ chỉ thời gian: hôm qua, ngày mai"], ["k", "Tập trung 5–10 phút vào một việc"], ["l", "Viết được vài chữ trong tên mình"], ["m", "Nhận ra vài chữ cái"]],
  }),
];
export const MILESTONE = {};
for (const x of MILESTONES) for (const i of x.items) MILESTONE[i.k] = { ...i, m: x.m };
for (const x of MOTOR) MILESTONE[x.k] = x;
// Việc có ở cả hai bộ mốc: đánh dấu một bên là đủ, sổ chỉ lưu theo mã của WHO
export const TWIN = { c9m: "w_sit", c18j: "w_walk" };

export const groupName = (m) => (m < 24 ? `${m} tháng` : m === 30 ? "30 tháng" : `${m / 12} tuổi`);

// Mã mốc của bản cũ sang bản mới (null: bản mới không còn mốc này, giữ lại thành mốc riêng của gia đình)
export const OLD_MILESTONES = {
  m2a: "c2i", m2b: "c2d", m2c: "c2g", m2d: "c2e",
  m4a: "c4i", m4b: "c4m", m4c: "c4j", m4d: "c4l", m4e: "c4b",
  m6a: null, m6b: "c6l", m6c: "c6h", m6d: "c6e", m6e: "c6a",
  m9a: "c9m", m9b: "c9j", m9c: "c9k", m9d: "c9f", m9e: "c9c", m9f: "c9a", m9g: "c9h",
  m12a: "c12g", m12b: "c12h", m12c: "c12j", m12d: "c12b", m12e: "c12c", m12f: "c12d",
  m15a: "c15l", m15b: "c15m", m15c: "c15f", m15d: "c15i",
  m18a: "c18j", m18b: "c18o", m18c: "c18n", m18d: "c18f", m18e: "c18g",
  m24a: "c24k", m24b: "c24j", m24c: "c24l", m24d: "c24d", m24e: "c24e",
};
export const OLD_MILESTONE_NAMES = { m6a: "Lật từ ngửa sang sấp" };
