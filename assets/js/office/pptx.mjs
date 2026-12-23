/* pptx.mjs — PowerPoint files for OfficeOS Slides, both directions.
 *
 *   pptxParts(deck, { title })      deck → { path: content } to be zipped
 *   deckFromPptx(parts, win)        an opened .pptx → deck data (run cleanDeck)
 *
 * The export keeps every text box, shape, picture and speaker note editable in
 * PowerPoint. No DOM globals: tests hand in a jsdom window. */

import { THEMES, W, H, color, fontOf, element } from './deck.mjs';
import { xml, base64Bytes } from './docx.mjs';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const EMU = 9525; // per slide pixel: 1280 px is PowerPoint's 13.333 in
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' + REL + '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const TYPE = 'application/vnd.openxmlformats-officedocument.presentationml';

const emu = (px) => Math.round(px * EMU);
const hex = (value) => value.slice(1).toUpperCase();
const solid = (value) => `<a:solidFill><a:srgbClr val="${hex(value)}"/></a:solidFill>`;
const xfrm = (x, y, w, h) => `<a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm>`;
const geometry = (shape) => `<a:prstGeom prst="${shape}"><a:avLst/></a:prstGeom>`;
const relations = (list) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
  + list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${type}" Target="${target}"/>`).join('')
  + '</Relationships>';
const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';

function textShape(e, id, theme, isTitle) {
  const run = `<a:rPr lang="en-US" sz="${Math.round(e.size * 75)}" b="${e.bold ? 1 : 0}" i="${e.italic ? 1 : 0}"${e.underline ? ' u="sng"' : ''} dirty="0">`
    + `${solid(color(e.color, theme))}<a:latin typeface="${xml(fontOf(e, theme))}"/></a:rPr>`;
  const align = { left: 'l', center: 'ctr', right: 'r' }[e.align];
  const bullet = e.bullets ? `<a:buFont typeface="Arial"/><a:buChar char="•"/>` : '<a:buNone/>';
  const indent = e.bullets ? ` marL="${emu(e.size * 0.9)}" indent="-${emu(e.size * 0.9)}"` : ' marL="0" indent="0"';
  const paragraphs = e.text.split('\n').map((line) =>
    `<a:p><a:pPr algn="${align}"${indent}>${line ? bullet : '<a:buNone/>'}</a:pPr>${line ? `<a:r>${run}<a:t>${xml(line)}</a:t></a:r>` : ''}<a:endParaRPr lang="en-US" sz="${Math.round(e.size * 75)}"/></a:p>`).join('');
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${isTitle ? 'Title' : 'Text'} ${id}"/><p:cNvSpPr${isTitle ? '' : ' txBox="1"'}/><p:nvPr>${isTitle ? '<p:ph type="title"/>' : ''}</p:nvPr></p:nvSpPr>`
    + `<p:spPr>${xfrm(e.x, e.y, e.w, e.h)}${geometry('rect')}<a:noFill/></p:spPr>`
    + `<p:txBody><a:bodyPr wrap="square" lIns="${emu(14)}" rIns="${emu(14)}" tIns="${emu(8)}" bIns="${emu(8)}" anchor="${{ top: 't', middle: 'ctr', bottom: 'b' }[e.valign]}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paragraphs}</p:txBody></p:sp>`;
}

function shape(e, id, theme) {
  const paint = color(e.fill, theme);
  if (e.type === 'line' || e.type === 'arrow') {
    return `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id}" name="${e.type} ${id}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr>`
      + `<p:spPr>${xfrm(e.x, e.y + e.h / 2, e.w, 0)}${geometry('line')}<a:ln w="${emu(6)}">${solid(paint)}${e.type === 'arrow' ? '<a:tailEnd type="triangle"/>' : ''}</a:ln></p:spPr></p:cxnSp>`;
  }
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Shape ${id}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>`
    + `<p:spPr>${xfrm(e.x, e.y, e.w, e.h)}${geometry(e.type === 'ellipse' ? 'ellipse' : 'rect')}${solid(paint)}<a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
}

const picture = (e, id, rel) => `<p:pic><p:nvPicPr><p:cNvPr id="${id}" name="Picture ${id}" descr="${xml(e.alt)}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>`
  + `<p:blipFill><a:blip r:embed="${rel}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(e.x, e.y, e.w, e.h)}${geometry('rect')}</p:spPr></p:pic>`;

function themeXml(theme) {
  const slot = (name, value) => `<a:${name}><a:srgbClr val="${hex(value)}"/></a:${name}>`;
  const font = (name, face) => `<a:${name}><a:latin typeface="${face}"/><a:ea typeface=""/><a:cs typeface=""/></a:${name}>`;
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  return `${HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${theme.name}"><a:themeElements><a:clrScheme name="${theme.name}">`
    + slot('dk1', theme.text) + slot('lt1', theme.bg) + slot('dk2', theme.muted) + slot('lt2', theme.soft)
    + [1, 2, 3, 4, 5, 6].map((n) => slot(`accent${n}`, theme.accent)).join('') + slot('hlink', theme.accent) + slot('folHlink', theme.muted)
    + `</a:clrScheme><a:fontScheme name="${theme.name}">${font('majorFont', theme.heading)}${font('minorFont', theme.body)}</a:fontScheme>`
    + `<a:fmtScheme name="Simple"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${`<a:ln w="9525">${fill}</a:ln>`.repeat(3)}</a:lnStyleLst>`
    + `<a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

const CLR_MAP = 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';

/* The title placeholder lives on the master and layout so PowerPoint's outline
 * view and screen readers know which text is a slide's title. */
const placeholder = (type, name, id, y, h) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr/><p:nvPr><p:ph type="${type}"${type === 'body' ? ' idx="1"' : ''}/></p:nvPr></p:nvSpPr>`
  + `<p:spPr>${xfrm(80, y, 1120, h)}${geometry('rect')}</p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;

export function pptxParts(deck, { title = 'Untitled' } = {}) {
  const theme = THEMES[deck.theme] || THEMES.clean;
  const parts = {};
  const media = new Map();
  const overrides = [
    ['/ppt/presentation.xml', `${TYPE}.presentation.main+xml`],
    ['/ppt/slideMasters/slideMaster1.xml', `${TYPE}.slideMaster+xml`],
    ['/ppt/slideLayouts/slideLayout1.xml', `${TYPE}.slideLayout+xml`],
    ['/ppt/notesMasters/notesMaster1.xml', `${TYPE}.notesMaster+xml`],
    ['/ppt/theme/theme1.xml', 'application/vnd.openxmlformats-officedocument.theme+xml'],
    ['/ppt/theme/theme2.xml', 'application/vnd.openxmlformats-officedocument.theme+xml'],
    ['/docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml']
  ];

  deck.slides.forEach((slide, index) => {
    const n = index + 1;
    const rels = [['slideLayout', '../slideLayouts/slideLayout1.xml']];
    let titled = false;
    const shapes = slide.elements.map((e, i) => {
      const id = i + 2;
      if (e.type === 'text') {
        const isTitle = !titled && e.role === 'title';
        titled ||= isTitle;
        return textShape(e, id, theme, isTitle);
      }
      if (e.type !== 'image') return shape(e, id, theme);
      const data = e.src.match(/^data:image\/(png|jpeg|gif);base64,(.*)$/is);
      if (!data) return '';
      if (!media.has(e.src)) {
        const name = `image${media.size + 1}.${data[1].toLowerCase()}`;
        parts[`ppt/media/${name}`] = base64Bytes(data[2]);
        media.set(e.src, name);
      }
      rels.push(['image', `../media/${media.get(e.src)}`]);
      return picture(e, id, `rId${rels.length}`);
    }).join('');

    if (slide.notes.trim()) {
      rels.push(['notesSlide', `../notesSlides/notesSlide${n}.xml`]);
      const lines = slide.notes.split('\n').map((line) => `<a:p>${line ? `<a:r><a:rPr lang="en-US"/><a:t>${xml(line)}</a:t></a:r>` : ''}</a:p>`).join('');
      parts[`ppt/notesSlides/notesSlide${n}.xml`] = `${HEAD}<p:notes ${NS}><p:cSld><p:spTree>${GROUP}`
        + '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Notes"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/>'
        + `<p:txBody><a:bodyPr/><a:lstStyle/>${lines}</p:txBody></p:sp></p:spTree></p:cSld></p:notes>`;
      parts[`ppt/notesSlides/_rels/notesSlide${n}.xml.rels`] = relations([['notesMaster', '../notesMasters/notesMaster1.xml'], ['slide', `../slides/slide${n}.xml`]]);
      overrides.push([`/ppt/notesSlides/notesSlide${n}.xml`, `${TYPE}.notesSlide+xml`]);
    }

    parts[`ppt/slides/slide${n}.xml`] = `${HEAD}<p:sld ${NS}><p:cSld><p:bg><p:bgPr>${solid(color(slide.bg || 'bg', theme))}<a:effectLst/></p:bgPr></p:bg>`
      + `<p:spTree>${GROUP}${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>`
      + `${slide.transition === 'fade' ? '<p:transition spd="med"><p:fade/></p:transition>' : ''}</p:sld>`;
    parts[`ppt/slides/_rels/slide${n}.xml.rels`] = relations(rels);
    overrides.push([`/ppt/slides/slide${n}.xml`, `${TYPE}.slide+xml`]);
  });

  const masterTree = `<p:spTree>${GROUP}${placeholder('title', 'Title', 2, 48, 110)}${placeholder('body', 'Text', 3, 190, 470)}</p:spTree>`;
  const level = (size, font) => `<a:lvl1pPr><a:defRPr sz="${size}"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="${font}"/></a:defRPr></a:lvl1pPr>`;
  parts['ppt/slideMasters/slideMaster1.xml'] = `${HEAD}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>${masterTree}</p:cSld>`
    + `<p:clrMap ${CLR_MAP}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>`
    + `<p:txStyles><p:titleStyle>${level(4400, '+mj-lt')}</p:titleStyle><p:bodyStyle>${level(2400, '+mn-lt')}</p:bodyStyle><p:otherStyle>${level(1800, '+mn-lt')}</p:otherStyle></p:txStyles></p:sldMaster>`;
  parts['ppt/slideMasters/_rels/slideMaster1.xml.rels'] = relations([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]);
  parts['ppt/slideLayouts/slideLayout1.xml'] = `${HEAD}<p:sldLayout ${NS} type="titleOnly" preserve="1"><p:cSld name="Title Only"><p:spTree>${GROUP}${placeholder('title', 'Title', 2, 48, 110)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`;
  parts['ppt/slideLayouts/_rels/slideLayout1.xml.rels'] = relations([['slideMaster', '../slideMasters/slideMaster1.xml']]);
  parts['ppt/notesMasters/notesMaster1.xml'] = `${HEAD}<p:notesMaster ${NS}><p:cSld><p:spTree>${GROUP}${placeholder('body', 'Notes', 2, 360, 300)}</p:spTree></p:cSld><p:clrMap ${CLR_MAP}/></p:notesMaster>`;
  parts['ppt/notesMasters/_rels/notesMaster1.xml.rels'] = relations([['theme', '../theme/theme2.xml']]);
  parts['ppt/theme/theme1.xml'] = themeXml(theme);
  parts['ppt/theme/theme2.xml'] = themeXml(THEMES.clean);

  const slideIds = deck.slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('');
  parts['ppt/presentation.xml'] = `${HEAD}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>`
    + `<p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst>`
    + `<p:sldSz cx="${emu(W)}" cy="${emu(H)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`;
  parts['ppt/_rels/presentation.xml.rels'] = relations([
    ['slideMaster', 'slideMasters/slideMaster1.xml'], ['notesMaster', 'notesMasters/notesMaster1.xml'],
    ...deck.slides.map((_, i) => ['slide', `slides/slide${i + 1}.xml`]), ['theme', 'theme/theme1.xml']
  ]);

  parts['docProps/core.xml'] = `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title></cp:coreProperties>`;
  parts['_rels/.rels'] = `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="ppt/presentation.xml"/>`
    + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
  parts['[Content_Types].xml'] = `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + ['png', 'jpeg', 'gif'].map((ext) => `<Default Extension="${ext}" ContentType="image/${ext}"/>`).join('')
    + overrides.map(([name, type]) => `<Override PartName="${name}" ContentType="${type}"/>`).join('')
    + '</Types>';
  return parts;
}

/* ── .pptx → deck ─────────────────────────────────────────────────────── */

const tags = (node, name) => [...(node?.getElementsByTagName(name) || [])];
const tag = (node, name) => node?.getElementsByTagName(name)[0] || null;

/* 'slides/../media/a.png' relative to the folder of the part that names it. */
function resolve(from, target) {
  if (target.startsWith('/')) return target.slice(1);
  const path = from.split('/').slice(0, -1);
  for (const step of target.split('/')) {
    if (step === '..') path.pop(); else if (step !== '.') path.push(step);
  }
  return path.join('/');
}

export async function deckFromPptx(parts, win = globalThis) {
  const parse = async (path) => parts[path] ? new win.DOMParser().parseFromString(await parts[path].text(), 'application/xml') : null;
  const relsOf = async (path) => {
    const at = path.lastIndexOf('/');
    const doc = await parse(`${path.slice(0, at)}/_rels${path.slice(at)}.rels`);
    return new Map(tags(doc, 'Relationship').map((r) => [r.getAttribute('Id'), { type: r.getAttribute('Type').split('/').pop(), path: resolve(path, r.getAttribute('Target')) }]));
  };

  const presentation = await parse('ppt/presentation.xml');
  if (!presentation) throw new Error('That is not a PowerPoint (.pptx) file.');
  const size = tag(presentation, 'p:sldSz');
  const sx = W / Number(size?.getAttribute('cx') || emu(W));
  const sy = H / Number(size?.getAttribute('cy') || emu(H));
  const root = await relsOf('ppt/presentation.xml');

  const themeDoc = await parse('ppt/theme/theme1.xml');
  const scheme = {};
  for (const slot of tag(themeDoc, 'a:clrScheme')?.children || []) {
    const value = slot.firstElementChild?.getAttribute('val');
    const last = slot.firstElementChild?.getAttribute('lastClr');
    scheme[slot.localName] = `#${(last || value || '000000').toLowerCase()}`;
  }
  Object.assign(scheme, { tx1: scheme.dk1, bg1: scheme.lt1, tx2: scheme.dk2, bg2: scheme.lt2 });
  const fillOf = (node) => {
    const fill = node && [...node.children].find((c) => c.localName === 'solidFill');
    const value = fill?.firstElementChild?.getAttribute('val');
    if (!value) return null;
    return /^[0-9a-f]{6}$/i.test(value) ? `#${value.toLowerCase()}` : scheme[value] || null;
  };

  const boxOf = (node) => {
    const x = tag(node, 'a:xfrm') || tag(node, 'p:xfrm');
    const off = tag(x, 'a:off');
    const ext = tag(x, 'a:ext');
    return off && ext ? { x: off.getAttribute('x') * sx, y: off.getAttribute('y') * sy, w: ext.getAttribute('cx') * sx, h: ext.getAttribute('cy') * sy } : null;
  };

  const slides = [];
  for (const id of tags(presentation, 'p:sldId')) {
    const path = root.get(id.getAttribute('r:id'))?.path;
    const doc = path && await parse(path);
    if (!doc) continue;
    const rels = await relsOf(path);
    /* Placeholders often leave their position to the layout. */
    const layoutPath = [...rels.values()].find((r) => r.type === 'slideLayout')?.path;
    const layout = layoutPath && await parse(layoutPath);
    const masterPath = layoutPath && [...(await relsOf(layoutPath)).values()].find((r) => r.type === 'slideMaster')?.path;
    const master = masterPath && await parse(masterPath);
    const inherited = (ph) => {
      const index = ph.getAttribute('idx');
      const kind = (ph.getAttribute('type') || 'body').replace('ctrTitle', 'title').replace('subTitle', 'body');
      for (const source of [layout, master]) {
        for (const other of tags(source, 'p:ph')) {
          const same = index ? other.getAttribute('idx') === index
            : (other.getAttribute('type') || 'body').replace('ctrTitle', 'title') === kind;
          const box = same && boxOf(other.parentElement.parentElement.parentElement);
          if (box) return box;
        }
      }
      return null;
    };

    const elements = [];
    for (const node of tags(tag(doc, 'p:spTree'), '*').filter((n) => ['p:sp', 'p:pic', 'p:cxnSp'].includes(n.tagName))) {
      const ph = tag(node, 'p:ph');
      const phType = ph?.getAttribute('type') || '';
      if (['dt', 'ftr', 'sldNum'].includes(phType)) continue;
      const isTitle = /title/i.test(phType) && phType !== 'subTitle';
      const box = boxOf(node) || (ph && inherited(ph)) || (isTitle ? { x: 80, y: 48, w: 1120, h: 110 } : { x: 80, y: 190, w: 1120, h: 470 });
      const props = tag(node, 'p:spPr');
      const preset = tag(props, 'a:prstGeom')?.getAttribute('prst');
      if (node.tagName === 'p:pic') {
        const image = rels.get(tag(node, 'a:blip')?.getAttribute('r:embed'))?.path;
        const ext = image?.split('.').pop().toLowerCase().replace('jpg', 'jpeg');
        if (parts[image] && ['png', 'jpeg', 'gif'].includes(ext)) {
          elements.push(element('image', { ...box, src: `data:image/${ext};base64,${await parts[image].base64()}`, alt: tag(node, 'p:cNvPr')?.getAttribute('descr') || '' }));
        }
        continue;
      }
      if (node.tagName === 'p:cxnSp') {
        const arrow = !!(tag(props, 'a:tailEnd') || tag(props, 'a:headEnd'));
        elements.push(element(arrow ? 'arrow' : 'line', { ...box, y: box.y - 20, h: 40, fill: fillOf(tag(props, 'a:ln')) || 'accent' }));
        continue;
      }
      const fill = fillOf(props);
      if (fill && !ph) elements.push(element(preset === 'ellipse' ? 'ellipse' : 'rect', { ...box, fill }));
      const body = tag(node, 'p:txBody');
      const paragraphs = tags(body, 'a:p');
      const text = paragraphs.map((p) => tags(p, 'a:t').map((t) => t.textContent).join('')).join('\n').replace(/\n+$/, '');
      if (!text) continue;
      const run = tag(body, 'a:rPr');
      const properties = tag(body, 'a:pPr');
      const anchor = tag(body, 'a:bodyPr')?.getAttribute('anchor');
      const bulleted = paragraphs.some((p) => tag(p, 'a:buChar') || tag(p, 'a:buAutoNum'))
        || (!!ph && !isTitle && phType !== 'subTitle' && paragraphs.length > 1 && !tag(body, 'a:buNone'));
      elements.push(element('text', {
        ...box, text, role: isTitle ? 'title' : 'body',
        size: run?.getAttribute('sz') ? Math.round(run.getAttribute('sz') / 75) : isTitle ? 56 : 30,
        bold: run?.getAttribute('b') === '1', italic: run?.getAttribute('i') === '1', underline: run?.getAttribute('u') === 'sng',
        color: fillOf(run) || 'text', bullets: bulleted,
        align: { ctr: 'center', r: 'right' }[properties?.getAttribute('algn')] || (phType === 'ctrTitle' || phType === 'subTitle' ? 'center' : 'left'),
        valign: { ctr: 'middle', b: 'bottom' }[anchor] || 'top'
      }));
    }

    const notesPath = [...rels.values()].find((r) => r.type === 'notesSlide')?.path;
    const notesDoc = notesPath && await parse(notesPath);
    const notesShape = tags(notesDoc, 'p:sp').find((s) => tag(s, 'p:ph')?.getAttribute('type') === 'body');
    slides.push({
      elements,
      bg: fillOf(tag(tag(doc, 'p:bg'), 'p:bgPr')),
      transition: tag(doc, 'p:transition') ? 'fade' : 'none',
      notes: tags(notesShape, 'a:p').map((p) => tags(p, 'a:t').map((t) => t.textContent).join('')).join('\n').trim()
    });
  }

  /* Keep the look of the file: its colours may not suit any of our themes. */
  const dark = (value) => { const n = parseInt(String(value || '#ffffff').slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) < 128; };
  return { theme: dark(slides[0]?.bg || scheme.lt1) ? 'midnight' : 'clean', slides };
}
