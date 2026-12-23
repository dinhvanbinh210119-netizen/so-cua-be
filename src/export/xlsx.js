// Tạo file .xlsx: mỗi bảng một trang tính, ngày là kiểu ngày thật, lọc và cố định dòng tiêu đề.
import { dayNo } from "../lib/date.js";
import { zip, xml, HEAD } from "./zip.js";

const col = (n) => { let s = ""; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
const rels = (list) => `${HEAD}<Relationships xmlns="${PKG}">${list.map(([id, type, target]) => `<Relationship Id="${id}" Type="${REL}/${type}" Target="${target}"/>`).join("")}</Relationships>`;
// Kiểu ô: 0 thường, 1 tên trang, 2 tiêu đề cột, 3 chữ, 4 ngày, 5 số, 6 ghi chú
const STYLES = `${HEAD}<styleSheet ${NS}><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FF2340C4"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF1A2133"/><name val="Arial"/><family val="2"/></font><font><i/><sz val="10"/><color rgb="FF5A6478"/><name val="Arial"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFCB2E"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFC4CBDA"/></left><right style="thin"><color rgb="FFC4CBDA"/></right><top style="thin"><color rgb="FFC4CBDA"/></top><bottom style="thin"><color rgb="FFC4CBDA"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

export function xlsx(report, images = {}) {
  const strings = new Map(), str = (s) => { const k = String(s); if (!strings.has(k)) strings.set(k, strings.size); return strings.get(k); };
  let used = 0;
  const text = (r, s, v) => { used++; return `<c r="${r}" s="${s}" t="s"><v>${str(v)}</v></c>`; };
  const cell = (r, v, k) => (v == null || v === "" ? `<c r="${r}" s="3"/>` : k === "date" && /^\d{4}-\d\d-\d\d$/.test(v) ? `<c r="${r}" s="4"><v>${dayNo(v) + 25569}</v></c>` : k === "num" && Number.isFinite(+v) ? `<c r="${r}" s="5"><v>${+v}</v></c>` : text(r, 3, v));
  const sheets = report.parts.flatMap((p) => p.tables.map((t, i) => ({ ...t, note: i === 0 ? p.note : "", pics: i === 0 ? (p.charts || []).map((k) => images[k]).filter(Boolean) : [] }))).filter((t, _, all) => t.rows.length || all.every((x) => !x.rows.length));
  const files = {}, media = [];
  const info = report.info.map(([a, b]) => `${a}: ${b}`).join("    ");
  sheets.forEach((t, i) => {
    const last = col(t.cols.length - 1), top = 4, end = top + Math.max(1, t.rows.length);
    const rows = [`<row r="1" ht="24" customHeight="1">${text("A1", 1, t.t)}</row>`, `<row r="2">${text("A2", 6, info)}</row>`, `<row r="${top}" ht="34" customHeight="1">${t.cols.map((c, j) => text(col(j) + top, 2, c.t)).join("")}</row>`,
      ...(t.rows.length ? t.rows.map((r, n) => `<row r="${top + 1 + n}">${t.cols.map((c, j) => cell(col(j) + (top + 1 + n), r[j], c.k)).join("")}</row>`) : [`<row r="${top + 1}">${text(`A${top + 1}`, 6, "Chưa có dữ liệu")}</row>`]),
      ...(t.note ? [`<row r="${end + 2}">${text(`A${end + 2}`, 6, t.note)}</row>`] : [])];
    const draw = t.pics.length > 0;
    files[`xl/worksheets/sheet${i + 1}.xml`] = `${HEAD}<worksheet ${NS} xmlns:r="${REL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${end + (t.note ? 2 : 0)}"/><sheetViews><sheetView workbookViewId="0"${i ? "" : ' tabSelected="1"'} showGridLines="0"><pane ySplit="${top}" topLeftCell="A${top + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${top + 1}" sqref="A${top + 1}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${t.cols.map((c, j) => `<col min="${j + 1}" max="${j + 1}" width="${c.w + 2}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.join("")}</sheetData>${t.rows.length ? `<autoFilter ref="A${top}:${last}${end}"/>` : ""}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>${draw ? '<drawing r:id="rId1"/>' : ""}</worksheet>`;
    if (!draw) return;
    const n = Object.keys(files).filter((f) => f.startsWith("xl/drawings/drawing")).length + 1, row0 = end + 3;
    files[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`] = rels([["rId1", "drawing", `../drawings/drawing${n}.xml`]]);
    files[`xl/drawings/drawing${n}.xml`] = `${HEAD}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${t.pics.map((p, j) => { const cx = Math.round(560 * 9525), cy = Math.round((560 * p.h * 9525) / p.w); return `<xdr:oneCellAnchor><xdr:from><xdr:col>${j ? 6 : 0}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row0}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${j + 2}" name="Biểu đồ ${j + 1}" descr="${xml(p.alt)}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="${REL}" r:embed="rId${j + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`; }).join("")}</xdr:wsDr>`;
    files[`xl/drawings/_rels/drawing${n}.xml.rels`] = rels(t.pics.map((p, j) => { media.push(p.data); return [`rId${j + 1}`, "image", `../media/image${media.length}.png`]; }));
  });
  media.forEach((d, i) => { files[`xl/media/image${i + 1}.png`] = d; });
  const drawings = Object.keys(files).filter((f) => /drawings\/drawing\d+\.xml$/.test(f));
  const all = {
    "[Content_Types].xml": `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}${drawings.map((f) => `<Override PartName="/${f}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`,
    "_rels/.rels": rels([["rId1", "officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": `${HEAD}<workbook ${NS} xmlns:r="${REL}"><sheets>${sheets.map((t, i) => `<sheet name="${xml(t.t.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><definedNames>${sheets.map((t, i) => (t.rows.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xml(t.t.slice(0, 31))}'!$A$4:$${col(t.cols.length - 1)}$${4 + t.rows.length}</definedName>` : "") + `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${xml(t.t.slice(0, 31))}'!$4:$4</definedName>`).join("")}</definedNames></workbook>`,
    "xl/_rels/workbook.xml.rels": rels([...sheets.map((_, i) => [`rId${i + 1}`, "worksheet", `worksheets/sheet${i + 1}.xml`]), [`rId${sheets.length + 1}`, "styles", "styles.xml"], [`rId${sheets.length + 2}`, "sharedStrings", "sharedStrings.xml"]]),
    "xl/styles.xml": STYLES,
    "xl/sharedStrings.xml": `${HEAD}<sst ${NS} count="${used}" uniqueCount="${strings.size}">${[...strings.keys()].map((s) => `<si><t xml:space="preserve">${xml(s)}</t></si>`).join("")}</sst>`,
    ...files,
  };
  return new Blob(zip(all), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
