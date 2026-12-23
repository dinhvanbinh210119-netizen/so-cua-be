// Lịch tiêm theo nhóm bệnh. Nguồn: Thông tư 52/2025/TT-BYT (tiêm chủng mở rộng) và lịch dịch vụ VNVC cập nhật 05/11/2026.
// Liều: k = mã lưu trong sổ (giữ nguyên mã của bản cũ), m = tháng tuổi nên tiêm, e = tháng tuổi bắt đầu tính là trễ,
// a = [mã mũi trước, số ngày tối thiểu], x = quá tháng tuổi này thì không tiêm nữa.
// src: "mr" = miễn phí ở trạm y tế, "dv" = dịch vụ. flex = bắt đầu lúc nào cũng được, không báo trễ.
const d = (k, t, m, e, o = {}) => ({ k, t, m, e, ...o });

export const GROUPS = [
  {
    k: "lao", t: "Lao", plans: [
      { k: "bcg", t: "BCG", src: "mr", doses: [d("bcg", "BCG", 0, 1, { n: "Trong tháng đầu sau sinh" })] }],
  },
  {
    k: "vgb", t: "Viêm gan B sơ sinh", plans: [
      { k: "vgb", t: "Viêm gan B", src: "mr", doses: [d("vgb0", "Viêm gan B sơ sinh", 0, 0.5, { x: 2, n: "Trong 24 giờ đầu sau sinh. Bé lỡ mũi này thì mũi 5 trong 1 hoặc 6 trong 1 từ 2 tháng đã có viêm gan B" })] }],
  },
  {
    k: "combo", t: "Bạch hầu, ho gà, uốn ván, bại liệt, Hib, viêm gan B", s: "5 trong 1 hoặc 6 trong 1", plans: [
      {
        k: "5", t: "5 trong 1 và bại liệt", src: "mr", doses: [
          d("q5_1", "5 trong 1 mũi 1", 2, 3), d("opv1", "Bại liệt uống lần 1", 2, 3),
          d("q5_2", "5 trong 1 mũi 2", 3, 4, { a: ["q5_1", 28] }), d("opv2", "Bại liệt uống lần 2", 3, 4, { a: ["opv1", 28] }),
          d("q5_3", "5 trong 1 mũi 3", 4, 5, { a: ["q5_2", 28] }), d("opv3", "Bại liệt uống lần 3", 4, 5, { a: ["opv2", 28] }),
          d("ipv1", "Bại liệt tiêm mũi 1", 5, 6), d("ipv2", "Bại liệt tiêm mũi 2", 9, 10, { a: ["ipv1", 120] }),
          d("dpt4", "Bạch hầu, ho gà, uốn ván nhắc lại", 18, 24, { a: ["q5_3", 180] })],
      },
      {
        k: "6", t: "6 trong 1 (Hexaxim, Infanrix Hexa)", src: "dv", doses: [
          d("s6_1", "6 trong 1 mũi 1", 2, 3), d("s6_2", "6 trong 1 mũi 2", 3, 4, { a: ["s6_1", 28] }), d("s6_3", "6 trong 1 mũi 3", 4, 5, { a: ["s6_2", 28] }),
          d("s6_4", "6 trong 1 mũi nhắc", 18, 24, { a: ["s6_3", 180], n: "Có nơi tiêm từ 15–16 tháng" }),
          d("b4", "4 trong 1 nhắc lúc 4–6 tuổi", 48, 72, { a: ["s6_4", 365], n: "Bạch hầu, ho gà, uốn ván, bại liệt" })],
      }],
  },
  {
    k: "rota", t: "Tiêu chảy do Rota", s: "Vắc xin uống", plans: [
      { k: "2", t: "2 liều (Rotavin, Rotarix)", src: "mr", doses: [d("rota1", "Rota liều 1", 2, 3, { x: 6 }), d("rota2", "Rota liều 2", 3, 4, { a: ["rota1", 28], x: 6 })] },
      { k: "3", t: "3 liều (RotaTeq)", src: "dv", doses: [d("rota1", "Rota liều 1", 2, 3, { x: 6 }), d("rota2", "Rota liều 2", 3, 4, { a: ["rota1", 28], x: 7 }), d("rota3", "Rota liều 3", 4, 5, { a: ["rota2", 28], x: 7.5 })] }],
  },
  {
    k: "phecau", t: "Phế cầu", s: "Viêm phổi, viêm tai giữa, viêm màng não", plans: [
      {
        k: "4", t: "Synflorix, Prevenar 13, Vaxneuvance, Prevenar 20", src: "dv", doses: [
          d("pc1", "Phế cầu mũi 1", 2, 3), d("pc2", "Phế cầu mũi 2", 3, 4, { a: ["pc1", 28] }), d("pc3", "Phế cầu mũi 3", 4, 6, { a: ["pc2", 28] }),
          d("pc4", "Phế cầu mũi nhắc", 12, 18, { a: ["pc3", 60], n: "Synflorix cần cách mũi 3 ít nhất 6 tháng" })],
      }],
    note: "Bé bắt đầu sau 7 tháng tuổi thì cần ít mũi hơn, nơi tiêm sẽ hướng dẫn. Chương trình miễn phí mới triển khai ở một số tỉnh.",
  },
  {
    k: "cum", t: "Cúm mùa", s: "Hai mũi đầu, sau đó mỗi năm một mũi", plans: [
      {
        k: "1", t: "Vaxigrip Tetra, Influvac Tetra, GC Flu, Ivacflu-S", src: "dv", doses: [
          d("cum1", "Cúm mũi 1", 6, 8), d("cum2", "Cúm mũi 2", 7, 9, { a: ["cum1", 28] }),
          d("cum3", "Cúm nhắc hằng năm (lần 1)", 19, 21, { a: ["cum2", 365] }), d("cum4", "Cúm nhắc hằng năm (lần 2)", 31, 33, { a: ["cum3", 365] }),
          d("cum5", "Cúm nhắc hằng năm (lần 3)", 43, 45, { a: ["cum4", 365] }), d("cum6", "Cúm nhắc hằng năm (lần 4)", 55, 57, { a: ["cum5", 365] })],
      }],
  },
  {
    k: "nmcb", t: "Não mô cầu nhóm B", s: "Viêm màng não, nhiễm khuẩn huyết", plans: [
      { k: "bex", t: "Bexsero (từ 2 tháng)", src: "dv", doses: [d("nb1", "Bexsero mũi 1", 2, 6), d("nb2", "Bexsero mũi 2", 4, 8, { a: ["nb1", 60] }), d("nb3", "Bexsero mũi nhắc", 12, 18, { a: ["nb2", 60] })] },
      { k: "bc", t: "VA-Mengoc-BC (từ 6 tháng)", src: "dv", doses: [d("mcbc1", "Não mô cầu BC mũi 1", 6, 9), d("mcbc2", "Não mô cầu BC mũi 2", 8, 11, { a: ["mcbc1", 45] })] }],
  },
  {
    k: "nmca", t: "Não mô cầu nhóm A, C, Y, W", s: "Viêm màng não, nhiễm khuẩn huyết", plans: [
      { k: "mna", t: "Menactra (từ 9 tháng)", src: "dv", doses: [d("acyw1", "Menactra mũi 1", 9, 12), d("acyw2", "Menactra mũi 2", 12, 18, { a: ["acyw1", 90] })] },
      { k: "mqf", t: "MenQuadfi (từ 2 tháng)", src: "dv", doses: [d("mq1", "MenQuadfi mũi 1", 2, 4), d("mq2", "MenQuadfi mũi 2", 4, 6, { a: ["mq1", 56] }), d("mq3", "MenQuadfi mũi 3", 6, 9, { a: ["mq2", 56] }), d("mq4", "MenQuadfi mũi nhắc", 12, 18, { a: ["mq3", 60] })] },
      { k: "nim", t: "Nimenrix (từ 2 tháng)", src: "dv", doses: [d("nm1", "Nimenrix mũi 1", 2, 4), d("nm2", "Nimenrix mũi 2", 4, 8, { a: ["nm1", 56] }), d("nm3", "Nimenrix mũi 3", 12, 18, { a: ["nm2", 60] })] }],
  },
  {
    k: "soi", t: "Sởi, quai bị, rubella", plans: [
      { k: "mr", t: "Sởi lúc 9 tháng, sởi – rubella lúc 18 tháng", src: "mr", doses: [d("soi1", "Sởi mũi 1", 9, 10), d("mr", "Sởi – rubella", 18, 24, { a: ["soi1", 28] })] },
      { k: "mmr", t: "Sởi lúc 9 tháng, rồi MMR 2 mũi", src: "dv", doses: [d("soi1", "Sởi mũi 1", 9, 10), d("mmr1", "MMR mũi 1", 12, 15, { a: ["soi1", 60] }), d("mmr2", "MMR mũi 2", 15, 24, { a: ["mmr1", 90], n: "Có nơi hẹn lúc 4–6 tuổi" })] },
      { k: "pri", t: "Priorix 3 mũi", src: "dv", doses: [d("pri1", "Priorix mũi 1", 9, 12), d("pri2", "Priorix mũi 2", 12, 15, { a: ["pri1", 90] }), d("pri3", "Priorix mũi 3", 48, 72, { a: ["pri2", 365] })] }],
  },
  {
    k: "vnnb", t: "Viêm não Nhật Bản", plans: [
      { k: "jev", t: "Jevax 3 mũi (từ 12 tháng)", src: "mr", doses: [d("vnnb1", "Viêm não Nhật Bản mũi 1", 12, 15), d("vnnb2", "Viêm não Nhật Bản mũi 2", 12.4, 15.5, { a: ["vnnb1", 7], n: "Sau mũi 1 từ 1 đến 2 tuần" }), d("vnnb3", "Viêm não Nhật Bản mũi 3", 24, 30, { a: ["vnnb2", 330], n: "Sau đó nhắc 3 năm một lần đến 15 tuổi" })] },
      { k: "imo", t: "Imojev 2 mũi (từ 9 tháng)", src: "dv", doses: [d("imo1", "Imojev mũi 1", 9, 12), d("imo2", "Imojev mũi 2", 21, 33, { a: ["imo1", 365], n: "Sau mũi 1 từ 1 đến 2 năm" })] }],
  },
  {
    k: "tdau", t: "Thủy đậu", plans: [
      { k: "vari", t: "Varilrix (từ 9 tháng)", src: "dv", doses: [d("tdau1", "Thủy đậu mũi 1", 9, 15), d("tdau2", "Thủy đậu mũi 2", 12, 24, { a: ["tdau1", 90] })] },
      { k: "vax", t: "Varivax, Barycela, Varicella (từ 12 tháng)", src: "dv", doses: [d("tdau1", "Thủy đậu mũi 1", 12, 15), d("tdau2", "Thủy đậu mũi 2", 15, 24, { a: ["tdau1", 90] })] }],
  },
  {
    k: "vga", t: "Viêm gan A", plans: [
      { k: "ava", t: "Avaxim 80U hoặc Twinrix (viêm gan A và B)", src: "dv", doses: [d("vga1", "Viêm gan A mũi 1", 12, 18), d("vga2", "Viêm gan A mũi 2", 18, 30, { a: ["vga1", 180] })] }],
  },
  // Nhóm chọn thêm: mặc định tắt
  {
    k: "tcm", t: "Tay chân miệng (EV71)", opt: 1, plans: [
      { k: "env", t: "Envacgen (từ 2 tháng đến dưới 6 tuổi)", src: "dv", doses: [d("ev1", "Envacgen mũi 1", 2, 0, { flex: 1, x: 72 }), d("ev2", "Envacgen mũi 2", 4, 0, { flex: 1, a: ["ev1", 56], x: 72 }), d("ev3", "Envacgen mũi nhắc", 14, 0, { flex: 1, a: ["ev2", 300], x: 72, n: "Cho bé bắt đầu tiêm trước 2 tuổi" })] }],
  },
  {
    k: "rsv", t: "Virus hợp bào hô hấp (RSV)", opt: 1, plans: [
      { k: "bey", t: "Kháng thể Beyfortus", src: "dv", doses: [d("rsv1", "Beyfortus", 0, 0, { flex: 1, x: 12 })] }],
  },
  {
    k: "thuong", t: "Thương hàn", opt: 1, plans: [
      { k: "vi", t: "Typhim Vi, Typhoid Vi (từ 2 tuổi)", src: "dv", doses: [d("thuong", "Thương hàn", 24, 0, { flex: 1, n: "Nhắc lại 3 năm một lần" }), d("thuong2", "Thương hàn nhắc lại", 60, 0, { flex: 1, a: ["thuong", 1095] })] }],
  },
  {
    k: "ta", t: "Tả", opt: 1, s: "Khi sống hoặc đến vùng có dịch", plans: [
      { k: "mor", t: "mORCVAX uống (từ 2 tuổi)", src: "dv", doses: [d("ta1", "Tả liều 1", 24, 0, { flex: 1 }), d("ta2", "Tả liều 2", 24.5, 0, { flex: 1, a: ["ta1", 14] })] }],
  },
  {
    k: "sxh", t: "Sốt xuất huyết", opt: 1, plans: [
      { k: "qde", t: "Qdenga (từ 4 tuổi)", src: "dv", doses: [d("sxh1", "Qdenga mũi 1", 48, 0, { flex: 1 }), d("sxh2", "Qdenga mũi 2", 51, 0, { flex: 1, a: ["sxh1", 90] })] }],
  },
];

export const DOSE = {};
for (const g of GROUPS) for (const p of g.plans) for (const x of p.doses) DOSE[x.k] ??= { ...x, g: g.k, src: p.src };

// Cách tiêm chung của gia đình quyết định phác đồ mặc định và nhóm nào hiện sẵn.
export const MODES = {
  mr: { t: "Trạm y tế", d: "Tiêm chủng mở rộng, miễn phí" },
  dv: { t: "Dịch vụ", d: "VNVC, Long Châu, bệnh viện…" },
};
export function defaultPlan(g, mode) {
  if (g.k === "rota" || g.k === "nmcb" || g.k === "nmca") return g.plans[0];
  if (mode === "dv") return { soi: g.plans[1], tdau: g.plans[1] }[g.k] || g.plans.find((p) => p.src === "dv") || g.plans[0];
  return g.plans.find((p) => p.src === "mr") || g.plans[0];
}
export const defaultOn = (g, mode) => !g.opt && (mode === "dv" || g.plans.some((p) => p.src === "mr"));

export const AFTER_SHOT = [
  "Ở lại nơi tiêm 30 phút, về nhà theo dõi ít nhất 24 giờ, tốt nhất 48 giờ.",
  "Sốt nhẹ, quấy, sưng đỏ chỗ tiêm thường hết trong 1–2 ngày. Cho bé bú, uống nhiều hơn, không đắp gì lên chỗ tiêm.",
  "Đưa bé đi cấp cứu ngay nếu khó thở, tím tái, co giật, sốt từ 39°C, khóc thét không dứt, li bì hoặc nổi mẩn khắp người.",
];
