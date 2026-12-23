/* docx.mjs — Word files for OfficeOS Writer, both directions.
 *
 *   blocksFromDom(page)            the editor's DOM → plain block model
 *   docxParts(blocks, { title })   block model → { path: content } to be zipped
 *   htmlFromDocx(parts, win)       an opened .docx → HTML (sanitise before use)
 *
 * No DOM globals: tests hand in a jsdom window. */

export const xml = (value) => String(value ?? '')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const FONT_PT = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 36 };

export function hex(color) {
  const value = String(color || '').trim();
  const rgb = value.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/i);
  if (rgb) return rgb[4] === '0' ? null : rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase();
  const short = value.match(/^#([0-9a-f]{3})$/i);
  if (short) return [...short[1]].map((c) => c + c).join('').toUpperCase();
  const long = value.match(/^#([0-9a-f]{6})$/i);
  return long ? long[1].toUpperCase() : null;
}

function points(value) {
  const match = String(value || '').match(/^([\d.]+)(pt|px)$/);
  if (!match) return null;
  return Math.round(Number(match[1]) * (match[2] === 'px' ? 0.75 : 1) * 2) / 2;
}

/* ── DOM → blocks ─────────────────────────────────────────────────────── */

function markFrom(node, mark) {
  const next = { ...mark };
  const tag = node.tagName;
  const style = node.style || {};
  if (tag === 'B' || tag === 'STRONG' || /^(bold|[6-9]00)$/.test(style.fontWeight)) next.b = true;
  if (tag === 'I' || tag === 'EM' || style.fontStyle === 'italic') next.i = true;
  if (tag === 'U' || /underline/.test(style.textDecoration)) next.u = true;
  if (tag === 'S' || tag === 'STRIKE' || /line-through/.test(style.textDecoration)) next.s = true;
  if (tag === 'SUP') next.sup = true;
  if (tag === 'SUB') next.sub = true;
  if (tag === 'A' && node.getAttribute('href')) next.href = node.getAttribute('href');
  const color = hex(node.getAttribute?.('color') || style.color);
  if (color) next.color = color;
  const bg = hex(style.backgroundColor);
  if (bg) next.bg = bg;
  const size = points(style.fontSize) || FONT_PT[node.getAttribute?.('size')];
  if (size) next.size = size;
  const font = node.getAttribute?.('face') || style.fontFamily;
  if (font) next.font = font.split(',')[0].replace(/["']/g, '').trim();
  return next;
}

const BLOCK = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'TABLE', 'HR']);

export function blocksFromDom(root) {
  const blocks = [];
  let para = null;
  let lists = 0;
  const flush = () => { if (para) blocks.push(para); para = null; };
  const start = (ctx) => {
    para = { type: 'para', style: ctx.style, align: ctx.align, indent: ctx.indent, list: ctx.list, runs: [] };
  };

  const walk = (node, ctx, mark, out) => {
    if (node.nodeType === 3) {
      const text = node.nodeValue.replace(/[\t\n\r ]+/g, ' ');
      if (!para && !text.trim()) return;
      if (!para) start(ctx);
      para.runs.push({ ...mark, text });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'BR') {
      if (!para) start(ctx);
      /* A <br> that only holds an empty line open is not a line break. */
      if (node.nextSibling) para.runs.push({ br: true });
      return;
    }
    if (tag === 'IMG') {
      if (!para) start(ctx);
      const width = Number(node.getAttribute('width')) || node.naturalWidth || 320;
      const ratio = node.naturalWidth ? node.naturalHeight / node.naturalWidth : Number(node.getAttribute('data-ratio')) || 0.75;
      para.runs.push({ image: { src: node.getAttribute('src'), alt: node.getAttribute('alt') || '', width: Math.min(624, width), height: Math.round(Math.min(624, width) * ratio) } });
      return;
    }
    if (!BLOCK.has(tag)) {
      for (const child of node.childNodes) walk(child, ctx, markFrom(node, mark), out);
      return;
    }

    flush();
    if (tag === 'HR') { out.push({ type: node.hasAttribute('data-page-break') ? 'pagebreak' : 'rule' }); return; }
    if (tag === 'TABLE') {
      const rows = [...node.querySelectorAll('tr')].filter((tr) => tr.closest('table') === node).map((tr) =>
        [...tr.children].map((cell) => ({ header: cell.tagName === 'TH', span: Number(cell.getAttribute('colspan')) || 1, blocks: blocksFromDom(cell) })));
      if (rows.length) out.push({ type: 'table', rows });
      return;
    }

    const next = { ...ctx };
    const align = node.style?.textAlign;
    if (['center', 'right', 'justify'].includes(align)) next.align = align;
    const margin = parseFloat(node.style?.marginLeft);
    if (margin > 0) next.indent = ctx.indent + Math.round(margin / 40);
    if (tag === 'UL' || tag === 'OL') {
      lists += 1;
      next.list = { kind: tag === 'OL' ? 'number' : 'bullet', level: ctx.list ? ctx.list.level + 1 : 0, id: lists };
    }
    if (/^H[1-3]$/.test(tag)) next.style = `Heading${tag[1]}`;
    if (tag === 'BLOCKQUOTE') next.style = 'Quote';
    if (node.classList.contains('of-title')) next.style = 'Title';
    if (node.classList.contains('of-subtitle')) next.style = 'Subtitle';

    const inner = markFrom(node, mark);
    if (tag !== 'UL' && tag !== 'OL') start(next);
    const mine = para;
    for (const child of node.childNodes) walk(child, next, inner, out);
    /* A wrapper <div> or <blockquote> around other blocks leaves nothing behind. */
    if (mine && !mine.runs.length && node.querySelector('p,div,ul,ol,table,h1,h2,h3')) {
      if (para === mine) para = null;
      const at = out.indexOf(mine);
      if (at >= 0) out.splice(at, 1);
    }
    flush();
  };

  const top = { style: 'Normal', align: null, indent: 0, list: null };
  /* `out` and flush() must agree on the list being filled. */
  for (const child of root.childNodes) walk(child, top, {}, blocks);
  flush();
  return blocks;
}

/* ── blocks → .docx ───────────────────────────────────────────────────── */

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" '
  + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
  + 'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" '
  + 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
  + 'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function style(id, name, size, extra = '', ppr = '') {
  return `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>`
    + `<w:pPr>${ppr}</w:pPr><w:rPr>${extra}<w:sz w:val="${size}"/></w:rPr></w:style>`;
}

function stylesXml() {
  const heading = (n, size) => style(`Heading${n}`, `heading ${n}`, size, '<w:b/>', `<w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="${n - 1}"/>`);
  return `${HEAD}<w:styles ${NS}>`
    + '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>'
    + '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + style('Title', 'Title', 52, '<w:b/>') + style('Subtitle', 'Subtitle', 28, '<w:color w:val="555555"/>')
    + heading(1, 36) + heading(2, 28) + heading(3, 24)
    + style('Quote', 'Quote', 22, '<w:i/><w:color w:val="444444"/>', '<w:ind w:left="720" w:right="720"/>')
    + '<w:style w:type="table" w:styleId="Grid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders>'
    + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((side) => `<w:${side} w:val="single" w:sz="4" w:color="808080"/>`).join('')
    + '</w:tblBorders></w:tblPr></w:style></w:styles>';
}

function numberingXml(numbers) {
  const levels = (bullet) => Array.from({ length: 6 }, (_, level) =>
    `<w:lvl w:ilvl="${level}"><w:start w:val="1"/><w:numFmt w:val="${bullet ? 'bullet' : ['decimal', 'lowerLetter', 'lowerRoman'][level % 3]}"/>`
    + `<w:lvlText w:val="${bullet ? '•◦▪'[level % 3] : `%${level + 1}.`}"/><w:lvlJc w:val="left"/>`
    + `<w:pPr><w:ind w:left="${720 * (level + 1)}" w:hanging="360"/></w:pPr></w:lvl>`).join('');
  return `${HEAD}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0">${levels(true)}</w:abstractNum>`
    + `<w:abstractNum w:abstractNumId="1">${levels(false)}</w:abstractNum>`
    + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    + numbers.map((id) => `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')
    + '</w:numbering>';
}

export function docxParts(blocks, { title = 'Untitled' } = {}) {
  const parts = {};
  const rels = [
    `<Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>`,
    `<Relationship Id="rId2" Type="${REL}/numbering" Target="numbering.xml"/>`
  ];
  let nextRel = 3;
  let pictures = 0;
  const numbers = new Map();
  const addRel = (type, target, external) => {
    const id = `rId${nextRel++}`;
    rels.push(`<Relationship Id="${id}" Type="${REL}/${type}" Target="${xml(target)}"${external ? ' TargetMode="External"' : ''}/>`);
    return id;
  };

  const picture = (image) => {
    const data = String(image.src || '').match(/^data:image\/(png|jpeg|gif|webp);base64,(.*)$/is);
    if (!data) return '';
    pictures += 1;
    const ext = data[1].toLowerCase();
    parts[`word/media/image${pictures}.${ext}`] = base64Bytes(data[2]);
    const id = addRel('image', `media/image${pictures}.${ext}`);
    const cx = Math.round(image.width * 9525);
    const cy = Math.round(image.height * 9525);
    return `<w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${pictures}" name="Picture ${pictures}" descr="${xml(image.alt)}"/>`
      + '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>'
      + `<pic:nvPicPr><pic:cNvPr id="${pictures}" name="Picture ${pictures}"/><pic:cNvPicPr/></pic:nvPicPr>`
      + `<pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
      + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`
      + '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };

  const run = (r) => {
    if (r.br) return '<w:r><w:br/></w:r>';
    if (r.image) return picture(r.image);
    const font = r.font && !/^(system-ui|sans-serif|serif|monospace)$/.test(r.font) ? r.font : null;
    const props = (font ? `<w:rFonts w:ascii="${xml(font)}" w:hAnsi="${xml(font)}"/>` : '')
      + (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.s ? '<w:strike/>' : '')
      + (r.color ? `<w:color w:val="${r.color}"/>` : r.href ? '<w:color w:val="1155CC"/>' : '')
      + (r.size ? `<w:sz w:val="${Math.round(r.size * 2)}"/>` : '')
      + (r.u || r.href ? '<w:u w:val="single"/>' : '')
      + (r.bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${r.bg}"/>` : '')
      + (r.sup ? '<w:vertAlign w:val="superscript"/>' : r.sub ? '<w:vertAlign w:val="subscript"/>' : '');
    return `<w:r><w:rPr>${props}</w:rPr><w:t xml:space="preserve">${xml(r.text)}</w:t></w:r>`;
  };

  const paragraph = (p) => {
    let ppr = p.style && p.style !== 'Normal' ? `<w:pStyle w:val="${p.style}"/>` : '';
    if (p.list) {
      let num = 1;
      if (p.list.kind === 'number') {
        if (!numbers.has(p.list.id)) numbers.set(p.list.id, numbers.size + 2);
        num = numbers.get(p.list.id);
      }
      ppr += `<w:numPr><w:ilvl w:val="${Math.min(5, p.list.level)}"/><w:numId w:val="${num}"/></w:numPr>`;
    } else if (p.indent) ppr += `<w:ind w:left="${720 * p.indent}"/>`;
    if (p.align) ppr += `<w:jc w:val="${p.align === 'justify' ? 'both' : p.align}"/>`;
    let body = '';
    let href = null;
    let link = '';
    const closeLink = () => {
      if (href) body += `<w:hyperlink r:id="${addRel('hyperlink', href, true)}">${link}</w:hyperlink>`;
      href = null;
      link = '';
    };
    for (const r of p.runs) {
      if (r.href !== href) closeLink();
      if (r.href) { href = r.href; link += run(r); } else body += run(r);
    }
    closeLink();
    return `<w:p><w:pPr>${ppr}</w:pPr>${body}</w:p>`;
  };

  const block = (b) => {
    if (b.type === 'pagebreak') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    if (b.type === 'rule') return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="808080"/></w:pBdr></w:pPr></w:p>';
    if (b.type !== 'table') return paragraph(b);
    const columns = Math.max(...b.rows.map((row) => row.reduce((n, cell) => n + cell.span, 0)), 1);
    const width = Math.floor(9360 / columns);
    const rows = b.rows.map((row) => `<w:tr>${row.map((cell) => {
      const inner = cell.blocks.length
        ? cell.blocks.map((c) => block(cell.header && c.runs ? { ...c, runs: c.runs.map((r) => ({ ...r, b: true })) } : c)).join('')
        : '<w:p/>';
      return `<w:tc><w:tcPr><w:tcW w:w="${width * cell.span}" w:type="dxa"/>${cell.span > 1 ? `<w:gridSpan w:val="${cell.span}"/>` : ''}</w:tcPr>${inner.endsWith('</w:tbl>') ? `${inner}<w:p/>` : inner}</w:tc>`;
    }).join('')}</w:tr>`).join('');
    return `<w:tbl><w:tblPr><w:tblStyle w:val="Grid"/><w:tblW w:w="5000" w:type="pct"/></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(columns)}</w:tblGrid>${rows}</w:tbl><w:p/>`;
  };

  const body = blocks.map(block).join('') || '<w:p/>';
  parts['word/document.xml'] = `${HEAD}<w:document ${NS}><w:body>${body}`
    + '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>'
    + '</w:body></w:document>';
  parts['word/styles.xml'] = stylesXml();
  parts['word/numbering.xml'] = numberingXml([...numbers.values()]);
  parts['word/_rels/document.xml.rels'] = `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`;
  parts['_rels/.rels'] = `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/>`
    + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
  parts['docProps/core.xml'] = `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title></cp:coreProperties>`;
  parts['[Content_Types].xml'] = `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + ['png', 'jpeg', 'gif', 'webp'].map((ext) => `<Default Extension="${ext}" ContentType="image/${ext}"/>`).join('')
    + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
    + '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'
    + '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>'
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
  return parts;
}

export function base64Bytes(text) {
  const binary = atob(String(text).replace(/\s+/g, ''));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/* ── .docx → HTML ─────────────────────────────────────────────────────── */

const kids = (node, name) => [...(node?.children || [])].filter((c) => c.localName === name);
const kid = (node, name) => kids(node, name)[0] || null;
const attr = (node, name) => node?.getAttribute(`w:${name}`) ?? node?.getAttribute(name) ?? null;
const on = (node) => !!node && !['0', 'false', 'none'].includes(attr(node, 'val') || '');

export async function htmlFromDocx(parts, win = globalThis) {
  const parse = async (path) => parts[path] ? new win.DOMParser().parseFromString(await parts[path].text(), 'application/xml') : null;
  const doc = await parse('word/document.xml');
  if (!doc) throw new Error('That is not a Word (.docx) file.');

  const targets = new Map();
  const rels = await parse('word/_rels/document.xml.rels');
  for (const rel of rels?.getElementsByTagName('Relationship') || []) targets.set(rel.getAttribute('Id'), rel.getAttribute('Target'));

  const numbered = new Set();
  const numbering = await parse('word/numbering.xml');
  if (numbering) {
    const formats = new Map(kids(numbering.documentElement, 'abstractNum').map((a) =>
      [attr(a, 'abstractNumId'), attr(kid(kid(a, 'lvl'), 'numFmt'), 'val')]));
    for (const num of kids(numbering.documentElement, 'num')) {
      const format = formats.get(attr(kid(num, 'abstractNumId'), 'val'));
      if (format && format !== 'bullet') numbered.add(attr(num, 'numId'));
    }
  }

  const images = new Map();
  for (const blip of doc.getElementsByTagName('a:blip')) {
    const id = blip.getAttribute('r:embed');
    const path = `word/${String(targets.get(id) || '').replace(/^\/?(word\/)?/, '')}`;
    const ext = path.split('.').pop().toLowerCase().replace('jpg', 'jpeg');
    if (parts[path] && ['png', 'jpeg', 'gif', 'webp'].includes(ext)) images.set(id, `data:image/${ext};base64,${await parts[path].base64()}`);
  }

  const run = (r) => {
    const props = kid(r, 'rPr');
    let out = '';
    for (const child of r.children) {
      if (child.localName === 't') out += xml(child.textContent);
      else if (child.localName === 'tab') out += ' ';
      else if (child.localName === 'br') out += attr(child, 'type') === 'page' ? '<hr data-page-break>' : '<br>';
      else if (child.localName === 'drawing') {
        const src = images.get(child.getElementsByTagName('a:blip')[0]?.getAttribute('r:embed'));
        const extent = child.getElementsByTagName('wp:extent')[0];
        const alt = child.getElementsByTagName('wp:docPr')[0]?.getAttribute('descr') || '';
        if (src) out += `<img src="${src}" alt="${xml(alt)}" width="${Math.round(Number(extent?.getAttribute('cx') || 0) / 9525) || 320}">`;
      }
    }
    if (!out || !props) return out;
    const css = [];
    const color = attr(kid(props, 'color'), 'val');
    if (/^[0-9a-f]{6}$/i.test(color || '')) css.push(`color:#${color}`);
    const size = Number(attr(kid(props, 'sz'), 'val'));
    if (size) css.push(`font-size:${size / 2}pt`);
    const fill = attr(kid(props, 'shd'), 'fill');
    if (/^[0-9a-f]{6}$/i.test(fill || '')) css.push(`background-color:#${fill}`);
    if (css.length) out = `<span style="${css.join(';')}">${out}</span>`;
    const align = attr(kid(props, 'vertAlign'), 'val');
    if (align === 'superscript') out = `<sup>${out}</sup>`;
    if (align === 'subscript') out = `<sub>${out}</sub>`;
    if (on(kid(props, 'b'))) out = `<b>${out}</b>`;
    if (on(kid(props, 'i'))) out = `<i>${out}</i>`;
    if (on(kid(props, 'u'))) out = `<u>${out}</u>`;
    if (on(kid(props, 'strike'))) out = `<s>${out}</s>`;
    return out;
  };

  const inline = (node) => {
    let out = '';
    for (const child of node.children) {
      if (child.localName === 'r') out += run(child);
      else if (child.localName === 'hyperlink') {
        const href = targets.get(child.getAttribute('r:id'));
        out += href ? `<a href="${xml(href)}">${inline(child)}</a>` : inline(child);
      } else if (['ins', 'smartTag', 'sdt', 'sdtContent', 'fldSimple'].includes(child.localName)) out += inline(child);
    }
    return out;
  };

  const container = (node) => {
    let out = '';
    const open = [];
    const closeTo = (depth) => { while (open.length > depth) out += `</li></${open.pop()}>`; };
    for (const child of node.children) {
      if (child.localName === 'p') {
        const props = kid(child, 'pPr');
        const name = attr(kid(props, 'pStyle'), 'val') || '';
        const jc = attr(kid(props, 'jc'), 'val');
        const align = jc === 'center' ? 'center' : jc === 'right' || jc === 'end' ? 'right' : jc === 'both' ? 'justify' : null;
        const css = align ? ` style="text-align:${align}"` : '';
        const numPr = kid(props, 'numPr');
        const numId = attr(kid(numPr, 'numId'), 'val');
        const content = inline(child);
        if (numId && numId !== '0') {
          const depth = Number(attr(kid(numPr, 'ilvl'), 'val') || 0) + 1;
          const tag = numbered.has(numId) ? 'ol' : 'ul';
          closeTo(depth);
          if (open.length === depth && open[depth - 1] !== tag) closeTo(depth - 1);
          if (open.length === depth) out += '</li>';
          while (open.length < depth) {
            out += `<${tag}>`;
            open.push(tag);
            if (open.length < depth) out += '<li>';
          }
          out += `<li${css}>${content || '<br>'}`;
          continue;
        }
        closeTo(0);
        if (content === '<hr data-page-break>') { out += content; continue; }
        const heading = name.match(/^Heading([1-3])$/i);
        const tag = heading ? `h${heading[1]}` : /quote/i.test(name) ? 'blockquote' : 'p';
        const cls = name === 'Title' ? ' class="of-title"' : name === 'Subtitle' ? ' class="of-subtitle"' : '';
        out += `<${tag}${cls}${css}>${content || '<br>'}</${tag}>`;
      } else if (child.localName === 'tbl') {
        closeTo(0);
        out += `<table><tbody>${kids(child, 'tr').map((tr) => `<tr>${kids(tr, 'tc').map((tc) => {
          const span = Number(attr(kid(kid(tc, 'tcPr'), 'gridSpan'), 'val') || 1);
          return `<td${span > 1 ? ` colspan="${span}"` : ''}>${container(tc)}</td>`;
        }).join('')}</tr>`).join('')}</tbody></table>`;
      } else if (child.localName === 'sdt') out += container(kid(child, 'sdtContent') || child);
    }
    closeTo(0);
    return out;
  };

  return container(doc.getElementsByTagName('w:body')[0]);
}
