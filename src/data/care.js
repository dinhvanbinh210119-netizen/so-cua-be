// Ăn uống, vi chất và dấu hiệu nguy hiểm. Nguồn ghi ở SOURCES cuối file.

// Chế độ ăn theo tháng tuổi. meals/snacks/milk: khoảng khuyến nghị [từ, đến] để so với mức bé đang ăn.
export const STAGES = [
  {
    a: 0, b: 6, t: "Bú mẹ hoàn toàn", age: "0–5 tháng",
    rows: [["Số cữ bú", "8–12 cữ mỗi ngày, theo nhu cầu"], ["Nước lọc, bột, cháo", "Chưa cần"], ["Không có sữa mẹ", "Dùng sữa công thức theo tuổi"]],
    tips: ["Bé sẵn sàng ăn dặm khi giữ vững đầu, ngồi được có đỡ và đưa tay với thức ăn, thường là khi tròn 6 tháng."],
  },
  {
    a: 6, b: 9, t: "Bắt đầu ăn dặm", age: "6–8 tháng", meals: [2, 3], snacks: [0, 2],
    rows: [["Bữa chính", "2–3 bữa mỗi ngày"], ["Bữa phụ", "1–2 bữa nếu bé còn đói"], ["Mỗi bữa", "Bắt đầu 2–3 thìa, tăng dần đến nửa bát 250 ml"], ["Độ thô", "Nghiền mịn, đặc sánh, rồi lợn cợn dần"], ["Sữa", "Bú mẹ theo nhu cầu, hoặc 600–800 ml sữa công thức"]],
    tips: ["Mỗi bát đủ bốn nhóm: tinh bột, đạm, rau củ, dầu mỡ.", "Mỗi ngày có thịt, cá, trứng hoặc gan để đủ sắt.", "Món mới cho thử riêng 2–3 ngày rồi mới thêm món khác."],
    menu: [["Sáng", "Bú sữa, cháo khoai lang nghiền"], ["Trưa", "Cháo thịt lợn bí đỏ, 1 thìa cà phê dầu ăn"], ["Chiều", "Chuối hoặc bơ nghiền"], ["Tối", "Cháo trứng rau ngót, bú sữa"]],
  },
  {
    a: 9, b: 12, t: "Ăn thô hơn, tập cầm", age: "9–11 tháng", meals: [3, 4], snacks: [1, 2],
    rows: [["Bữa chính", "3–4 bữa mỗi ngày"], ["Bữa phụ", "1–2 bữa"], ["Mỗi bữa", "Khoảng nửa bát 250 ml"], ["Độ thô", "Cháo đặc, thức ăn băm nhỏ, miếng mềm để bé tự cầm"], ["Sữa", "Bú mẹ theo nhu cầu, hoặc 500–600 ml sữa công thức"]],
    tips: ["Cho bé tự bốc miếng mềm: chuối, bí đỏ hấp, trứng cuộn.", "Thêm 1–2 thìa cà phê dầu hoặc mỡ vào mỗi bát.", "Bé quay đi, ngậm miệng là đã no, đừng ép."],
    menu: [["Sáng", "Bú sữa, cháo thịt bò cà rốt"], ["Giữa sáng", "Sữa chua không đường"], ["Trưa", "Cháo cá hồi bí đỏ, 1 thìa cà phê dầu ăn"], ["Chiều", "Đu đủ hoặc bơ"], ["Tối", "Cháo trứng gà rau ngót, bú sữa trước khi ngủ"]],
  },
  {
    a: 12, b: 24, t: "Ăn cùng mâm gia đình", age: "12–23 tháng", meals: [3, 4], snacks: [1, 2],
    rows: [["Bữa chính", "3–4 bữa mỗi ngày"], ["Bữa phụ", "1–2 bữa"], ["Mỗi bữa", "Từ ba phần tư đến một bát 250 ml"], ["Độ thô", "Cơm nát, thức ăn gia đình cắt nhỏ, nêm rất nhạt"], ["Sữa", "Tiếp tục bú mẹ, hoặc 400–500 ml sữa tươi nguyên kem mỗi ngày"]],
    tips: ["Tập cho bé tự xúc bằng thìa, uống bằng cốc và bỏ dần bình.", "Mỗi ngày có thịt, cá hoặc trứng, cùng rau và trái cây.", "Uống quá 700 ml sữa mỗi ngày bé dễ bỏ bữa và thiếu sắt."],
    menu: [["Sáng", "Phở bò cắt nhỏ, 150 ml sữa"], ["Giữa sáng", "Chuối hoặc thanh long"], ["Trưa", "Cơm nát, cá kho nhạt, canh bí xanh"], ["Chiều", "Sữa chua, bánh mì mềm"], ["Tối", "Cơm nát, trứng hấp thịt, rau dền; 150 ml sữa trước khi ngủ"]],
  },
  {
    a: 24, b: 61, t: "Ba bữa chính, hai bữa phụ", age: "2–5 tuổi", meals: [3, 3], snacks: [2, 2],
    rows: [["Bữa chính", "3 bữa cùng gia đình"], ["Bữa phụ", "2 bữa: trái cây, sữa chua, khoai"], ["Mỗi bữa", "Khoảng một bát, để bé tự quyết ăn bao nhiêu"], ["Độ thô", "Như người lớn, cắt nhỏ, nêm nhạt"], ["Sữa", "400–500 ml mỗi ngày"]],
    tips: ["Ăn xong trong 30 phút, không vừa ăn vừa xem điện thoại.", "Món bé chê có thể phải mời lại 8–10 lần bé mới quen."],
    menu: [["Sáng", "Bún, phở hoặc xôi, 1 cốc sữa"], ["Giữa sáng", "Trái cây theo mùa"], ["Trưa", "Cơm, thịt viên sốt cà chua, canh rau ngót"], ["Chiều", "Sữa chua, khoai lang"], ["Tối", "Cơm, cá chiên, rau luộc, đậu phụ"]],
  },
];
export const stageAt = (m) => STAGES.find((s) => m >= s.a && m < s.b) || STAGES[STAGES.length - 1];

// Không cho ăn: u = đến tháng tuổi nào
export const AVOID = [
  { t: "Mật ong", w: "Nguy cơ ngộ độc botulinum.", u: 12 },
  { t: "Muối, nước mắm, hạt nêm, đường", w: "Thận còn yếu, bé quen vị mặn và ngọt.", u: 12 },
  { t: "Sữa bò tươi thay sữa chính", w: "Thiếu sắt, khó tiêu. Sữa chua, phô mai thì được.", u: 12 },
  { t: "Nước ép trái cây", w: "Nhiều đường, ít xơ. Cho ăn quả tươi.", u: 12 },
  { t: "Hạt nguyên, nho và cà chua bi nguyên quả, thạch, bỏng ngô, kẹo cứng", w: "Dễ hóc. Nghiền mịn hoặc bổ dọc làm tư.", u: 60 },
  { t: "Thịt, trứng, hải sản chưa chín kỹ", w: "Dễ nhiễm khuẩn, giun sán.", u: 61 },
  { t: "Cá kiếm, cá cờ, cá thu vua, cá ngừ mắt to", w: "Nhiều thủy ngân.", u: 61 },
  { t: "Nước ngọt, trà, cà phê, nước tăng lực", w: "Nhiều đường hoặc caffeine.", u: 61 },
];

// Món để chạm chọn nhanh. al: nhóm dễ gây dị ứng.
const f = (g, list) => list.split("|").map((s) => { const [k, t, al] = s.split(":"); return { k, t, g, al }; });
export const FOOD_GROUPS = ["Tinh bột", "Đạm", "Rau củ", "Trái cây", "Sữa và hạt"];
export const FOODS = [
  ...f(0, "gao:Cháo gạo|khoailang:Khoai lang|khoaitay:Khoai tây|yenmach:Yến mạch|ngo:Ngô|bunpho:Bún, phở|mi:Mì, nui:lúa mì|banhmi:Bánh mì:lúa mì"),
  ...f(1, "lon:Thịt lợn|bo_t:Thịt bò|ga:Thịt gà|trung:Trứng:trứng|caloc:Cá lóc:cá|cahoi:Cá hồi:cá|catrang:Cá trắng khác:cá|tom:Tôm:hải sản|cua:Cua:hải sản|muc:Mực:hải sản|ngheu:Nghêu, hàu:hải sản|luon:Lươn:cá|gan:Gan|dauphu:Đậu phụ:đậu nành|dauxanh:Đậu xanh|daudo:Đậu đỏ, đậu đen"),
  ...f(2, "bido:Bí đỏ|carot:Cà rốt|raungot:Rau ngót|mongtoi:Mồng tơi|rauden:Rau dền|caiboxoi:Cải bó xôi|suplo:Súp lơ xanh|bixanh:Bí xanh|susu:Su su|muop:Mướp|cachua:Cà chua|cuden:Củ dền|dauhalan:Đậu Hà Lan|nam:Nấm"),
  ...f(3, "chuoi:Chuối|quabo:Bơ|dudu:Đu đủ|xoai:Xoài|tao:Táo|le:Lê|cam:Cam, quýt|thanhlong:Thanh long|duahau:Dưa hấu|hongxiem:Hồng xiêm|dautay:Dâu tây|kiwi:Kiwi|nho:Nho bổ nhỏ"),
  ...f(4, "suachua:Sữa chua:sữa bò|phomai:Phô mai:sữa bò|suatuoi:Sữa tươi (từ 12 tháng):sữa bò|lac:Bơ lạc, lạc xay:lạc|vung:Vừng:vừng|hat:Hạt điều, óc chó xay:hạt"),
];
export const FOOD = Object.fromEntries(FOODS.map((x) => [x.k, x]));
export const REACT = { like: "Thích", ok: "Bình thường", dislike: "Không thích", allergy: "Nghi dị ứng" };
export const ALLERGY_HELP = "Nổi mẩn, sưng môi, nôn trong vòng 2 giờ sau khi ăn là dấu hiệu dị ứng: ngừng món đó và hỏi bác sĩ. Khó thở, tím tái, lả đi thì gọi 115 ngay.";

// Vi chất. kind: daily = uống hằng ngày, dose = uống theo đợt. lv: y = nên có, q = hỏi bác sĩ trước, n = không cần thường quy.
export const SUPPS = [
  {
    k: "vitd", t: "Vitamin D3", a: 0, b: 61, kind: "daily", lv: "y",
    by: (m) => (m < 12 ? "400 IU mỗi ngày" : "Cần 600 IU mỗi ngày, tính cả từ sữa, cá, trứng và nắng"),
    d: "Bổ sung từ vài ngày sau sinh, nhất là bé bú mẹ. Sữa mẹ có rất ít vitamin D. Sau 12 tháng, hỏi bác sĩ có cần uống tiếp không nếu bé uống sữa và ra nắng đều.",
  },
  {
    k: "iron", t: "Sắt", a: 4, b: 24, kind: "daily", lv: "q",
    by: (m) => (m < 6 ? "Bé bú mẹ hoàn toàn: 1 mg cho mỗi kg cân nặng" : "Ưu tiên thịt đỏ, gan, cá, trứng mỗi ngày"),
    d: "Bé sinh non, nhẹ cân, ăn ít thịt cá hoặc da xanh nên khám và xét nghiệm máu, thường làm lúc 9–12 tháng. Thừa sắt có hại nên chỉ uống theo liều bác sĩ kê.",
  },
  {
    k: "vita", t: "Vitamin A liều cao", a: 6, b: 36, kind: "dose", lv: "y", every: "Tháng 6 và tháng 12",
    by: (m) => (m < 12 ? "1 viên 100.000 IU mỗi đợt" : "1 viên 200.000 IU mỗi đợt"),
    d: "Uống miễn phí tại trạm y tế, hai đợt mỗi năm, thường vào ngày 1–2/6 và 1–2/12. Bé lỡ đợt thì hỏi trạm y tế để uống bù. Không tự mua uống thêm.",
  },
  {
    k: "worm", t: "Tẩy giun", a: 12, b: 61, kind: "dose", lv: "y", every: "1–2 lần mỗi năm",
    by: (m) => (m < 24 ? "Từ 12 tháng, liều riêng cho bé dưới 2 tuổi" : "Uống một liều duy nhất mỗi lần"),
    d: "Bộ Y tế hướng dẫn tẩy giun từ 12 tháng tuổi. Số lần tùy vùng, liều tùy tuổi, hỏi trạm y tế hoặc bác sĩ trước khi uống.",
  },
  {
    k: "zinc", t: "Kẽm khi bị tiêu chảy", a: 0, b: 61, kind: "daily", lv: "q",
    by: () => "Uống 10–14 ngày, liều theo bác sĩ",
    d: "Uống cùng oresol pha đúng tỉ lệ. Trong nước thường dùng 10 mg (dưới 6 tháng) hoặc 20 mg mỗi ngày, WHO từ năm 2024 gợi ý 5 mg để bé đỡ nôn. Bé ăn đủ thịt, cá, trứng thì không cần uống thường xuyên.",
  },
  {
    k: "other", t: "Canxi, DHA, men vi sinh, siro ăn ngon", a: 6, b: 61, kind: "daily", lv: "n",
    by: () => "Bé ăn uống, lớn bình thường thì không cần",
    d: "Canxi có sẵn trong sữa, DHA trong cá. Tránh cốm, siro “ăn ngon, tăng cân” không rõ thành phần vì có loại trộn thuốc. Chỉ dùng khi bác sĩ khuyên.",
  },
];
export const LEVEL = { y: "Nên có", q: "Hỏi bác sĩ trước", n: "Không cần thường quy" };
// Việc cần nhớ theo tháng tuổi
export const SUPP_TIMELINE = [
  { m: 0, t: "Vitamin K1 tiêm sau sinh, bệnh viện thường tiêm sẵn. Bắt đầu vitamin D3 400 IU mỗi ngày." },
  { m: 4, t: "Bú mẹ hoàn toàn: hỏi bác sĩ về sắt." },
  { m: 6, t: "Uống vitamin A ở đợt gần nhất (tháng 6 hoặc tháng 12). Bữa ăn dặm phải có đồ giàu sắt." },
  { m: 9, t: "Từ 9 đến 12 tháng: hỏi bác sĩ về xét nghiệm thiếu máu, thiếu sắt." },
  { m: 12, t: "Nhu cầu vitamin D tăng lên 600 IU. Bắt đầu tẩy giun. Vitamin A chuyển sang liều cho bé từ 12 tháng." },
  { m: 24, t: "Tẩy giun đổi sang liều cho trẻ từ 2 tuổi." },
  { m: 36, t: "Thôi uống vitamin A liều cao định kỳ." },
];
// Đợt vitamin A tháng 6 và tháng 12
export function vitaRounds(dob, from, to, ageMonths) {
  const out = [];
  for (let y = +from.slice(0, 4) - 1; y <= +to.slice(0, 4) + 1; y++)
    for (const mo of ["06", "12"]) { const d = `${y}-${mo}-01`; if (d >= from && d <= to && d >= dob) { const m = ageMonths(dob, d); if (m >= 6 && m < 36) out.push({ id: `${y}-${mo}`, date: d, m }); } }
  return out;
}

export const ILLNESSES = ["Sốt", "Ho, sổ mũi", "Tiêu chảy", "Nôn", "Viêm họng", "Viêm phế quản", "Viêm phổi", "Viêm tai giữa", "Tay chân miệng", "Sốt phát ban", "Cúm", "Thủy đậu", "Dị ứng, mẩn đỏ", "Mọc răng"];
export const DANGER = [
  "Dưới 3 tháng tuổi mà sốt từ 38°C.",
  "Sốt từ 39°C không hạ, hoặc sốt quá 2 ngày.",
  "Co giật, li bì, khó đánh thức.",
  "Thở nhanh, rút lõm lồng ngực, tím môi. Đếm lúc bé nằm yên: 2–11 tháng từ 50 lần, 1–5 tuổi từ 40 lần mỗi phút là thở nhanh.",
  "Bỏ bú, không uống được, nôn tất cả mọi thứ.",
  "Tiêu chảy kèm mắt trũng, khô môi, 6 giờ không tiểu, hoặc phân có máu.",
  "Ban tím không mất khi ấn, cổ cứng, thóp phồng.",
  "Giật mình liên tục, run tay chân, đi loạng choạng khi bị tay chân miệng.",
  "Chảy máu cam, chảy máu chân răng, nôn ra máu, đau bụng nhiều khi đang sốt.",
];

export const SOURCES = [
  ["Tăng trưởng", "Chuẩn tăng trưởng trẻ em của WHO (2006), bảng theo ngày tuổi 0–5 tuổi.", "https://www.who.int/tools/child-growth-standards"],
  ["Vận động", "Khoảng tuổi đạt sáu mốc vận động thô, nghiên cứu MGRS của WHO (2006).", "https://www.who.int/tools/child-growth-standards/standards/motor-development-milestones"],
  ["Mốc phát triển", "Bộ mốc theo tuổi của CDC Hoa Kỳ (bản 2022).", "https://www.cdc.gov/act-early/milestones/index.html"],
  ["Tiêm chủng miễn phí", "Thông tư 52/2025/TT-BYT của Bộ Y tế.", "https://luatvietnam.vn/y-te/thong-tu-52-2025-tt-byt-danh-muc-benh-truyen-nhiem-va-vac-xin-bat-buoc-422882-d1.html"],
  ["Tiêm dịch vụ", "Lịch tiêm cho trẻ 0–5 tuổi của VNVC, cập nhật 05/11/2026.", "https://vnvc.vn/lich-tiem-chung-cho-tre-tu-0-den-5-tuoi/"],
  ["Kẽm khi tiêu chảy", "Hướng dẫn của WHO về viêm phổi và tiêu chảy ở trẻ dưới 10 tuổi (2024).", "https://www.who.int/publications/i/item/9789240103412"],
  ["Ăn dặm", "Hướng dẫn của WHO về ăn bổ sung cho trẻ 6–23 tháng (2023).", "https://www.who.int/publications/i/item/9789240081864"],
];
