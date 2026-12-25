/* The Excel workbook (.xlsx) of a visit desk. Every total, address and map link is a live
   formula, so the file keeps working when rows are changed or added in Excel, Numbers or Google Sheets.
   Formulas stay with functions all three have had for years (no XLOOKUP, no ENCODEURL, which Excel for Mac
   lacks). Each cell also carries its worked-out value, for previews that don't calculate. */
import { createDesk, daysBetween } from './visit-desk-core.mjs';
import { writeZip } from '../fab-io.mjs';

const xml = v => String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const column = i => (i >= 26 ? column(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
export const serial = iso => daysBetween('1899-12-30', iso);

// Styles, by position in cellXfs below.
const S = { plain: 0, head: 1, date: 2, money: 3, time: 4, link: 5, title: 6, pick: 7, note: 8, label: 9, total: 10, number: 11 };
const STYLES = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="mmm\\ d,\\ yyyy"/><numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0.00;[Red]\\-&quot;$&quot;#,##0.00"/><numFmt numFmtId="166" formatCode="h:mm\\ AM/PM"/></numFmts>
<fonts count="6"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font><font><u/><sz val="12"/><color rgb="FF1B6FB8"/><name val="Calibri"/></font><font><b/><sz val="20"/><name val="Calibri"/></font><font><i/><sz val="11"/><color rgb="FF50535C"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC92F1E"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD23F"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF8E3"/></patternFill></fill></fills>
<borders count="2"><border/><border><left style="medium"/><right style="medium"/><top style="medium"/><bottom style="medium"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="12"><xf/><xf fontId="5" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="166" applyNumberFormat="1"/><xf fontId="2" applyFont="1"/><xf fontId="3" applyFont="1"/><xf fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf fontId="4" applyFont="1"/><xf fontId="1" applyFont="1"/><xf numFmtId="165" fontId="1" fillId="4" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="1" applyNumberFormat="1"/></cellXfs></styleSheet>`;

const day = iso => iso ? { v: serial(iso), s: S.date } : null;
const cash = cents => ({ v: cents / 100, s: S.money });
const f = (formula, value, s = S.plain) => ({ f: formula, v: value, s });

function cell(ref, c) {
  if (c === null || c === undefined || c === '') return '';
  const o = typeof c === 'object' ? c : { v: c }, s = o.s ? ` s="${o.s}"` : '';
  if (o.f) return typeof o.v === 'number' ? `<c r="${ref}"${s}><f>${xml(o.f)}</f><v>${o.v}</v></c>` : `<c r="${ref}"${s} t="str"><f>${xml(o.f)}</f><v>${xml(o.v ?? '')}</v></c>`;
  if (typeof o.v === 'number') return `<c r="${ref}"${s}><v>${o.v}</v></c>`;
  if (o.v === undefined || o.v === '') return `<c r="${ref}"${s}/>`;
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(o.v)}</t></is></c>`;
}
function sheetXml({ rows, widths, table, lists = [] }) {
  const last = column(Math.max(...rows.map(r => r.length)) - 1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${table ? '' : ' showGridLines="0"'}>${table ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="17"/>
<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${rows.map((r, i) => `<row r="${i + 1}">${r.map((c, j) => cell(column(j) + (i + 1), c)).join('')}</row>`).join('')}</sheetData>${table ? `<autoFilter ref="A1:${last}${rows.length}"/>` : ''}
${lists.length ? `<dataValidations count="${lists.length}">${lists.map(([where, source]) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${where}"><formula1>${xml(source)}</formula1></dataValidation>`).join('')}</dataValidations>` : ''}</worksheet>`;
}

/* ---------- formulas that work with addresses ---------- */
const web = ref => `SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(${ref},"&","%26"),"#","%23")," ","+")`;
export const join = (street, city, state, zip) => `TRIM(${street}&IF(${city}="","",", "&${city})&IF(${state}&${zip}="","",", "&TRIM(${state}&" "&${zip})))`;
const mapTo = ref => `HYPERLINK("https://www.google.com/maps/search/?api=1&query="&${web(ref)},"Open map")`;
const driveTo = (from, to) => `HYPERLINK("https://www.google.com/maps/dir/?api=1"&IF(${from}="","","&origin="&${web(from)})&"&destination="&${web(to)},"Directions")`;

const LAST = 5000; // totals look this far down, so rows added later still count
const col = (name, letter) => `${name}!$${letter}$2:$${letter}$${LAST}`;

/** Sheets as plain data: [{ name, rows, widths, table, lists }]. */
export function sheets(profile, book, today) {
  const P = createDesk(profile), W = profile.words, D = W.Clients, V = W.Visits, proofs = P.PROOFS.length;
  // Columns of the client sheet. The proof dates sit in the middle, so what follows them moves with their number.
  const at = Object.fromEntries(['ready', 'bought', 'done', 'left', 'owes', 'notes', 'house'].map((k, i) => [k, column(10 + proofs + i - (proofs ? 0 : 1))]));
  // Two clients can share a name, so each gets one label that no other row has.
  const labels = new Map(), taken = new Set(), names = book.clients.map(d => d.name.toLowerCase());
  const clients = [...book.clients].sort((a, b) => a.name.localeCompare(b.name));
  for (const d of clients) {
    const base = names.filter(n => n === d.name.toLowerCase()).length > 1 && d.owner ? `${d.name} (${d.owner})` : d.name;
    let label = base;
    for (let n = 2; taken.has(label.toLowerCase()); n++) label = `${base} ${n}`;
    taken.add(label.toLowerCase());
    labels.set(d.id, label);
  }
  const head = list => list.map(v => ({ v, s: S.head }));
  const address = d => [d.address, d.area, [d.state, d.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const spare = n => Array.from({ length: n }, () => null);
  const count = (id, status) => book.runs.filter(r => r.clientId === id && r.status === status).length;

  const clientRow = (d, i) => {
    const n = i + 2, blank = (formula) => `IF($A${n}="","",${formula})`;
    const bought = d ? P.packsOf(book, d.id).reduce((t, p) => t + p.runs, 0) : '', done = d ? count(d.id, 'done') : '';
    return [d ? labels.get(d.id) : '', d?.kind, d?.owner, d?.phone, d?.address, d?.area, d?.state, d?.zip,
      f(blank(join('E' + n, 'F' + n, 'G' + n, 'H' + n)), d ? address(d) : ''),
      f(`IF(I${n}="","",${mapTo('I' + n)})`, d && address(d) ? 'Open map' : '', S.link),
      ...P.PROOFS.map(([k]) => day(d?.proofs[k]) ?? { v: '', s: S.date }),
      ...(proofs ? [f(blank(`IF(COUNT(K${n}:${column(9 + proofs)}${n})<${proofs},"Missing proof",IF(MIN(K${n}:${column(9 + proofs)}${n})<TODAY(),"Not current","Good"))`), !d ? '' : P.PROOFS.some(([k]) => !d.proofs[k]) ? 'Missing proof' : P.proofReport(d, today).canBoard ? 'Good' : 'Not current')] : []),
      f(blank(`SUMIFS(${col('Payments', 'D')},${col('Payments', 'B')},$A${n})`), bought), f(blank(`COUNTIFS(${col(V, 'C')},$A${n},${col(V, 'D')},"done")`), done), f(blank(`${at.bought}${n}-${at.done}${n}`), d ? bought - done : ''),
      f(blank(`SUMIFS(${col('Payments', 'E')},${col('Payments', 'B')},$A${n},${col('Payments', 'F')},"")`), d ? P.owedBy(book, d.id) / 100 : '', S.money), d?.notes,
      f(`IFERROR(IF(ISNUMBER(VALUE(LEFT(E${n},1))),LEFT(E${n},FIND(" ",E${n}&" ")-1),""),"")`, d ? P.houseNumber(d.address) : '')];
  };
  const lookup = (key, letter) => `IFERROR(INDEX(${col(D, letter)},MATCH(${key},${col(D, 'A')},0))&"","")`;
  const runRow = (r, i) => {
    const n = i + 2, d = r && P.clientOf(book, r.clientId), t = r?.time.split(':').map(Number);
    return [r ? day(r.date) : { v: '', s: S.date }, r ? { v: (t[0] * 60 + t[1]) / 1440, s: S.time } : { v: '', s: S.time }, d ? labels.get(d.id) : '', r?.status, r?.minutes || '', r?.effort,
      f(`IF($C${n}="","",${lookup('$C' + n, 'F')})`, d?.area ?? ''), f(`IF($C${n}="","",${lookup('$C' + n, 'I')})`, d ? address(d) : ''), r?.note];
  };
  const byDate = (a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '');

  /* First sheet: look up one client, then plan a route. */
  const pick = clients[0], ref = '$B$4', stops = [];
  for (const r of P.runsOn(book, today)) if (r.status === 'booked' && !stops.includes(r.clientId)) stops.push(r.clientId);
  const facts = [[W.Kind, 'B', pick?.kind], [W.Owner, 'C', pick?.owner], ['Phone', 'D', pick?.phone], ['House number', at.house, pick && P.houseNumber(pick.address)], ['Street', 'E', pick?.address], ['City', 'F', pick?.area], ['State', 'G', pick?.state], ['ZIP', 'H', pick?.zip], ['Whole address', 'I', pick && address(pick)], ...(proofs ? [[profile.proof.Title, at.ready, pick && clientRow(pick, 0)[10 + proofs].v]] : []), [`${V} left`, at.left, pick && String(P.punchCard(book, pick.id).left)]];
  const where = 'B' + (5 + facts.findIndex(x => x[1] === 'I'));
  const finder = [[{ v: book.settings.business, s: S.title }], [{ v: 'Yellow boxes are yours to change. Everything else works itself out.', s: S.note }], [],
    [{ v: `Find a ${W.client}`, s: S.label }, { v: pick ? labels.get(pick.id) : '', s: S.pick }],
    ...facts.map(([label, letter, v]) => [{ v: label, s: S.label }, f(lookup(ref, letter), v ?? '')]),
    [{ v: 'Map', s: S.label }, f(`IF(${where}="","",${mapTo(where)})`, pick && address(pick) ? 'Open map' : '', S.link)], [],
    [{ v: 'Plan a route', s: S.title }], [{ v: 'Start from', s: S.label }, { v: book.settings.home, s: S.pick }], [],
    head(['Stop', W.Client, 'Address', 'Phone', 'Drive there'])];
  const firstStop = finder.length + 1;
  for (let i = 0; i < 12; i++) {
    const n = firstStop + i, d = P.clientOf(book, stops[i]), from = i ? `C${n - 1}` : `$B$${firstStop - 3}`;
    finder.push([i + 1, { v: d ? labels.get(d.id) : '', s: S.pick }, f(lookup('B' + n, 'I'), d ? address(d) : ''), f(lookup('B' + n, 'D'), d?.phone ?? ''),
      f(`IF(C${n}="","",${driveTo(from, 'C' + n)})`, d && address(d) ? 'Directions' : '', S.link)]);
  }

  const months = Array.from({ length: 12 }, (_, i) => P.addMonths(today.slice(0, 7), i - 11));
  const monthRow = (month, i) => {
    const n = i + 2, m = P.monthMoney(book, month), span = c => `${c},">="&$A${n},${c},"<"&EDATE($A${n},1)`;
    return [{ f: i ? `EDATE(A${n - 1},1)` : '', v: serial(month + '-01'), s: S.date }, f(`SUMIFS(${col('Payments', 'E')},${span(col('Payments', 'F'))})`, m.cameIn / 100, S.money), f(`SUMIFS(${col('Costs', 'D')},${span(col('Costs', 'A'))})`, m.wentOut / 100, S.money),
      f(`B${n}-C${n}`, m.kept / 100, S.money), f(`COUNTIFS(${col(V, 'D')},"done",${span(col(V, 'A'))})`, m.runs), f(`SUMIFS(${col('Miles', 'B')},${span(col('Miles', 'A'))})`, m.miles)];
  };
  const sum = k => months.reduce((t, m) => t + P.monthMoney(book, m)[k], 0) / 100;
  const cities = [...new Set([...book.clients.map(d => d.area).filter(Boolean), ...P.AREAS])].sort((a, b) => a.localeCompare(b));
  const cityRow = (c, i) => { const n = i + 2, here = book.clients.filter(d => d.area.toLowerCase() === c.toLowerCase());
    return [c, f(`COUNTIF(${col(D, 'F')},A${n})`, here.length), f(`COUNTIFS(${col(V, 'G')},A${n},${col(V, 'D')},"done")`, here.reduce((t, d) => t + count(d.id, 'done'), 0)), f(`COUNTIFS(${col(V, 'G')},A${n},${col(V, 'D')},"booked")`, here.reduce((t, d) => t + count(d.id, 'booked'), 0))]; };

  return [
    { name: 'Address finder', rows: finder, widths: [16, 34, 46, 18, 14], lists: [['B4', col(D, 'A')], [`B${firstStop}:B${firstStop + 11}`, col(D, 'A')]] },
    { name: D, table: true, widths: [20, 20, 20, 17, 26, 20, 7, 9, 46, 11, ...P.PROOFS.map(() => 14), ...(proofs ? [14] : []), 13, 12, 12, 11, 40, 10], rows: [head([W.Client, W.Kind, W.Owner, 'Phone', 'Street', 'City', 'State', 'ZIP', 'Whole address', 'Map', ...P.PROOFS.map(v => v[1] + ' until'), ...(proofs ? [profile.proof.Title] : []), `${V} bought`, `${V} done`, `${V} left`, 'Owes', 'Notes', 'House no.']), ...[...clients, ...spare(60)].map(clientRow)] },
    { name: V, table: true, widths: [14, 11, 20, 10, 9, 17, 20, 46, 46], rows: [head(['Date', 'Time', W.Client, 'Status', 'Minutes', W.Effort, 'City', 'Address', 'Note']), ...[...[...book.runs].sort(byDate), ...spare(200)].map(runRow)], lists: [[`C2:C${LAST}`, col(D, 'A')], [`D2:D${LAST}`, '"booked,done,skipped"']] },
    { name: 'Payments', table: true, widths: [14, 20, 18, 8, 12, 14, 10], rows: [head(['Sold on', W.Client, 'Plan', V, 'Price', 'Paid on', 'How']), ...[...book.packs].sort(byDate).map(p => [day(p.date), labels.get(p.clientId), P.PLANS.find(x => x.id === p.plan).name, p.runs, cash(p.price), day(p.paid), p.paid ? p.method : 'Not paid yet'])], lists: [[`B2:B${LAST}`, col(D, 'A')]] },
    { name: 'Costs', table: true, widths: [14, 18, 36, 12], rows: [head(['Date', 'Category', 'Note', 'Amount']), ...[...book.costs].sort(byDate).map(c => [day(c.date), P.COSTS.find(x => x.id === c.kind).name, c.note, cash(c.amount)])] },
    { name: 'Miles', table: true, widths: [14, 10], rows: [head(['Date', 'Miles']), ...[...book.miles].sort(byDate).map(m => [day(m.date), m.miles])] },
    { name: 'By month', widths: [16, 13, 13, 13, 9, 9], rows: [head(['Month starting', 'Came in', 'Went out', 'Kept', V, 'Miles']), ...months.map(monthRow), [{ v: '12 months', s: S.label }, ...[['B', 'cameIn'], ['C', 'wentOut'], ['D', 'kept']].map(([c, k]) => f(`SUM(${c}2:${c}13)`, sum(k), S.total))]] },
    { name: 'By city', widths: [24, 9, 12, 12], rows: [head(['City', D, `${V} done`, `${V} booked`]), ...cities.map(cityRow)] }
  ];
}

export function workbook(profile, book, today) {
  const list = sheets(profile, book, today), rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', pack = 'http://schemas.openxmlformats.org/package/2006', top = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return writeZip([
    ['[Content_Types].xml', `${top}<Types xmlns="${pack}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${list.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${top}<Relationships xmlns="${pack}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${top}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${list.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${list.map((s, i) => s.table ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${s.name}!$A$1:$${column(s.rows[0].length - 1)}$${s.rows.length}</definedName>` : '').join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${top}<Relationships xmlns="${pack}/relationships">${list.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${list.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', top + STYLES],
    ...list.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])
  ].map(([name, body]) => ({ name, data: body })));
}
