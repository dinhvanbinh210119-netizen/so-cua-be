// Tạo file .docx khổ A4 dọc: tiêu đề, thông tin bé, từng mục kèm bảng và biểu đồ, đánh số trang.
import { fmt } from "../lib/date.js";
import { num } from "../lib/num.js";
import { zip, xml, HEAD } from "./zip.js";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
const WIDTH = 9866; // bề rộng phần chữ, đơn vị 1/20 điểm: A4 trừ lề 18 mm hai bên
const run = (t, o = "") => `<w:r>${o ? `<w:rPr>${o}</w:rPr>` : ""}${String(t).split("\n").map((s, i) => `${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${xml(s)}</w:t>`).join("")}</w:r>`;
const para = (t, style, pr = "") => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ""}${pr}</w:pPr>${t === "" ? "" : run(t)}</w:p>`;
const show = (v, k) => (v == null || v === "" ? "" : k === "date" ? fmt(v) : k === "num" ? num(v) : v);

// Cột ngắn như ngày, số, tình trạng thì vừa đủ chữ để không gãy dòng, chỗ còn lại chia cho cột dài.
function widths(t, idx) {
  const sum = (a) => a.reduce((n, x) => n + x, 0), share = (list, all) => { const s = sum(list); return list.map((x) => (x / s) * all); };
  const need = idx.map((i) => Math.max(...t.cols[i].t.split(" ").map((s) => s.length * 120), ...t.rows.map((r) => String(show(r[i], t.cols[i].k)).length * 106)) + 200);
  if (need.every((n) => n <= 1900)) return share(need, WIDTH).map(Math.round);
  const fill = (long) => { const rest = share(idx.filter((_, j) => long[j]).map((i) => t.cols[i].w), WIDTH - sum(need.filter((_, j) => !long[j]))); return need.map((n, j) => Math.round(long[j] ? rest.shift() : n)); };
  const w = fill(need.map((n) => n > 1900));
  return Math.min(...w.filter((_, j) => need[j] > 1900)) >= 1500 ? w : fill(idx.map((i) => !t.cols[i].k));
}
function table(t) {
  // Trang giấy hẹp nên bỏ cột nào để trống hết
  const idx = t.cols.map((c, i) => (c.x || !t.rows.some((r) => r[i] != null && r[i] !== "") ? -1 : i)).filter((i) => i >= 0), w = widths(t, idx);
  const cell = (inner, j, fill) => `<w:tc><w:tcPr><w:tcW w:w="${w[j]}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ""}<w:vAlign w:val="${fill ? "center" : "top"}"/></w:tcPr>${inner}</w:tc>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${WIDTH}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="C4CBDA"/>`).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map((x) => `<w:gridCol w:w="${x}"/>`).join("")}</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${idx.map((i, j) => cell(para(t.cols[i].t, "Dau"), j, "FFCB2E")).join("")}</w:tr>${t.rows.map((r) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${idx.map((i, j) => { const k = t.cols[i].k; return cell(para(show(r[i], k), "O", k === "num" ? '<w:jc w:val="right"/>' : ""), j); }).join("")}</w:tr>`).join("")}</w:tbl>`;
}
const picture = (p, id) => { const cx = Math.round((WIDTH / 1440) * 914400), cy = Math.round((cx * p.h) / p.w); return `<w:p><w:pPr><w:spacing w:before="120" w:after="60"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Biểu đồ ${id}" descr="${xml(p.alt)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="bieu-do-${id}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdP${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; };

const font = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/>';
const style = (id, name, ppr, rpr, o = "") => `<w:style w:type="paragraph" ${o} w:styleId="${id}"><w:name w:val="${name}"/>${id === "Normal" ? "" : '<w:basedOn w:val="Normal"/>'}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
const STYLES = `${HEAD}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${font}<w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${
  style("Normal", "Normal", "", "", 'w:default="1"')}${style("Title", "Title", '<w:spacing w:after="60"/>', '<w:b/><w:color w:val="2340C4"/><w:sz w:val="40"/>')}${style("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="320" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="2340C4"/><w:sz w:val="30"/>')}${style("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="24"/>')}${
  style("Dau", "Đầu bảng", '<w:keepNext/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="18"/>', 'w:customStyle="1"')}${style("O", "Ô bảng", '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', '<w:sz w:val="19"/>', 'w:customStyle="1"')}${style("Nho", "Chú thích nhỏ", '<w:spacing w:before="80"/>', '<w:i/><w:color w:val="5A6478"/><w:sz w:val="18"/>', 'w:customStyle="1"')}${style("Chan", "Chân trang", '<w:jc w:val="center"/>', '<w:color w:val="5A6478"/><w:sz w:val="18"/>', 'w:customStyle="1"')}</w:styles>`;
// Mở ở chế độ Word 2013 trở lên, không hiện chữ "Chế độ tương thích"
const SETTINGS = `${HEAD}<w:settings xmlns:w="${W}"><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;

export function docx(report, images = {}) {
  const pics = [];
  const body = report.parts.map((p) => {
    const some = p.tables.filter((t) => t.rows.length);
    const charts = some.length ? (p.charts || []).map((k) => images[k]).filter(Boolean).map((i) => { pics.push(i); return picture(i, pics.length); }).join("") : "";
    return para(p.title, "Heading1") + (some.length ? some.map((t) => (p.tables.length > 1 && t.t !== p.title ? para(t.t, "Heading2") : "") + table(t)).join("") + (p.note ? para(p.note, "Nho") : "") + charts : para("Chưa có dữ liệu.", "Nho"));
  }).join("");
  const info = report.info.map(([a, b]) => `<w:p><w:pPr><w:spacing w:after="30"/></w:pPr>${run(a + ": ", '<w:color w:val="5A6478"/>')}${run(b, "<w:b/>")}</w:p>`).join("");
  const document = `${HEAD}<w:document xmlns:w="${W}" xmlns:r="${REL}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${para("Sổ theo dõi của bé", "Title")}${info}${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const field = (f) => `<w:fldSimple w:instr=" ${f} ">${run("1")}</w:fldSimple>`;
  const files = {
    "[Content_Types].xml": `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`,
    "word/document.xml": document,
    "word/styles.xml": STYLES,
    "word/settings.xml": SETTINGS,
    "word/footer1.xml": `${HEAD}<w:ftr xmlns:w="${W}"><w:p><w:pPr><w:pStyle w:val="Chan"/></w:pPr>${run("Trang ")}${field("PAGE")}${run("/")}${field("NUMPAGES")}</w:p></w:ftr>`,
    "word/_rels/document.xml.rels": `${HEAD}<Relationships xmlns="${PKG}"><Relationship Id="rIdS" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rIdF" Type="${REL}/footer" Target="footer1.xml"/><Relationship Id="rIdC" Type="${REL}/settings" Target="settings.xml"/>${pics.map((_, i) => `<Relationship Id="rIdP${i + 1}" Type="${REL}/image" Target="media/bieu-do-${i + 1}.png"/>`).join("")}</Relationships>`,
  };
  pics.forEach((p, i) => { files[`word/media/bieu-do-${i + 1}.png`] = p.data; });
  return new Blob(zip(files), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
