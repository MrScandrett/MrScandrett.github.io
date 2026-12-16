import {deckFromPptx} from './pptx.mjs';
import {THEMES, color, fontOf} from './deck.mjs';

const make = tag => document.createElement(tag);
const tags = (node, name) => Array.from(node?.getElementsByTagNameNS('*', name) || []);
const first = (node, name) => tags(node,name)[0];
const text = node => tags(node,'t').map(t => t.textContent).join('');

async function xml(parts, path) {
  if (!parts[path]) return null;
  const doc = new DOMParser().parseFromString(await parts[path].text(),'application/xml');
  if (first(doc,'parsererror')) throw Error();
  return doc;
}

function formatted(raw, id, format, epoch1904) {
  const n = Number(raw);
  if (!Number.isFinite(n) || !raw) return raw;
  const code = format?.replace(/"[^"]*"|\[[^\]]*\]/g,'') || '';
  if ([9,10].includes(id) || code.includes('%')) {
    return (100*n).toFixed(id === 10 ? 2 : Math.min(10,code.match(/\.(0+)/)?.[1].length || 0)) + '%';
  }
  const date = (id >= 14 && id <= 17) || id === 22 || /[yd]/i.test(code);
  const time = (id >= 18 && id <= 22) || /[hs]/i.test(code);
  if (date || time) {
    const days = n - (epoch1904 ? 24107 : n < 60 ? 25568 : 25569);
    const value = new Date(Math.round(days * 86400000));
    if (Number.isNaN(value.getTime())) return raw;
    const iso = value.toISOString();
    return [date && iso.slice(0,10),time && iso.slice(11,19)].filter(Boolean).join(' ');
  }
  return [2,4].includes(id) ? n.toFixed(2) : raw;
}

export async function workbook(parts,tables=[]) {
  const book = await xml(parts,'xl/workbook.xml');
  const rels = await xml(parts,'xl/_rels/workbook.xml.rels');
  const paths = new Map(tags(rels,'Relationship').map(r => [r.getAttribute('Id'),r.getAttribute('Target')]));
  const strings = tags(await xml(parts,'xl/sharedStrings.xml'),'si').map(text);
  const styles = await xml(parts,'xl/styles.xml');
  const formats = new Map(tags(styles,'numFmt').map(f => [+f.getAttribute('numFmtId'),f.getAttribute('formatCode')]));
  const ids = tags(first(styles,'cellXfs'),'xf').map(x => +x.getAttribute('numFmtId'));
  const epoch = ['1','true'].includes(first(book,'workbookPr')?.getAttribute('date1904'));
  const sections = [];
  let budget = 100000;
  for (const sheet of tags(book,'sheet')) {
    if (['hidden','veryHidden'].includes(sheet.getAttribute('state'))) continue;
    const target = paths.get(sheet.getAttribute('r:id'));
    if (!target) throw Error();
    const path = new URL(target,'https://local.invalid/xl/workbook.xml').pathname.slice(1);
    const doc = await xml(parts,path);
    if (!doc) throw Error();
    const hidden = tags(doc,'col').filter(c => ['1','true'].includes(c.getAttribute('hidden')));
    const rows = [], used = new Set();
    for (const row of tags(doc,'row')) {
      if (['1','true'].includes(row.getAttribute('hidden'))) continue;
      const values = new Map();
      let col = 0;
      for (const cell of tags(row,'c')) {
        const letters = cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
        col = letters ? [...letters].reduce((n,c) => n*26+c.charCodeAt(0)-64,0) : col+1;
        if (hidden.some(c => col >= +c.getAttribute('min') && col <= +c.getAttribute('max'))) continue;
        const type = cell.getAttribute('t');
        const raw = first(cell,'v')?.textContent || '';
        const id = ids[+cell.getAttribute('s')];
        let value = raw;
        if (type === 'inlineStr') value = text(cell);
        else if (type === 's' && raw) value = strings[+raw];
        else if (type === 'b') value = raw === '1' ? 'TRUE' : 'FALSE';
        else if (!type || type === 'n') value = formatted(raw,id,formats.get(id),epoch);
        if (!value && first(cell,'f')) value = '=' + (first(cell,'f').textContent || '[uncalculated]');
        if (!value) continue;
        values.set(col,value);
        used.add(col);
      }
      if (values.size) rows.push(values);
    }
    budget -= rows.length * used.size;
    if (budget < 0) throw RangeError();
    const columns = [...used].sort((a,b)=>a-b);
    if (columns.length) tables.push({
      name:sheet.getAttribute('name'),
      rows:rows.map(row=>columns.map(index=>row.get(index) ?? ''))
    });
    for (let start=0; start<columns.length; start+=8) {
      const section = make('section'), heading = make('h2'), table = make('table');
      heading.textContent = sheet.getAttribute('name') + (columns.length > 8 ? ' · Part '+(1+start/8) : '');
      const band = columns.slice(start,start+8);
      if (start) band.unshift(columns[0]);
      for (const row of rows) {
        const tr = table.insertRow();
        for (const index of band) tr.insertCell().textContent = row.get(index) ?? '';
      }
      section.append(heading,table);
      sections.push(section);
    }
  }
  return sections;
}

export async function presentation(parts) {
  const deck = await deckFromPptx(parts);
  const theme = THEMES[deck.theme];
  return deck.slides.map(slide => {
    const page = make('section');
    page.style.backgroundColor = slide.bg || theme.bg;
    for (const e of slide.elements) {
      const node = make(e.type === 'image' ? 'img' : 'div');
      Object.assign(node.style,{position:'absolute',left:e.x+'px',top:e.y+'px',width:e.w+'px',height:e.h+'px'});
      if (e.type === 'image') {
        node.src = e.src;
        node.alt = e.alt;
      } else if (e.type === 'text') {
        Object.assign(node.style,{display:'flex',flexDirection:'column',whiteSpace:'pre-wrap',
          justifyContent:({middle:'center',bottom:'flex-end'})[e.valign] || 'flex-start',
          fontFamily:fontOf(e,theme)+', Arial, sans-serif',fontSize:e.size+'px',
          fontWeight:e.bold?'bold':'normal',fontStyle:e.italic?'italic':'normal',
          textDecoration:e.underline?'underline':'none',textAlign:e.align,color:color(e.color,theme)});
        node.textContent = e.bullets ? e.text.replace(/^(.+)/gm,'• $1') : e.text;
      } else {
        node.style.backgroundColor = color(e.fill,theme);
        if (e.type === 'ellipse') node.style.borderRadius = '50%';
        if (e.type === 'line') node.style.clipPath = 'inset(45% 0)';
        if (e.type === 'arrow') node.style.clipPath = 'polygon(0 45%,90% 45%,90% 20%,100% 50%,90% 80%,90% 55%,0 55%)';
      }
      page.append(node);
    }
    return page;
  });
}
