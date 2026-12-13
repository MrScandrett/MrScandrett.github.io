import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { cleanHtml } from '../assets/js/office/sanitize.mjs';
import { blocksFromDom, docxParts, htmlFromDocx, hex } from '../assets/js/office/docx.mjs';
import { TEMPLATES, LAYOUTS, THEMES, fromTemplate, newSlide, element, cleanDeck } from '../assets/js/office/deck.mjs';
import { pptxParts, deckFromPptx } from '../assets/js/office/pptx.mjs';
import { TEMPLATES as DOCS } from '../assets/js/office/templates.mjs';

const { window } = new JSDOM('');
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/* What unzip() hands the importers, without zipping. */
const unzipped = (parts) => Object.fromEntries(Object.entries(parts).map(([path, content]) => [path, {
  text: async () => String(content),
  base64: async () => Buffer.from(content).toString('base64')
}]));

const page = (html) => new JSDOM(`<div>${html}</div>`).window.document.body.firstChild;

function wellFormed(parts) {
  for (const [path, content] of Object.entries(parts)) {
    if (!/\.(xml|rels)$/.test(path)) continue;
    const doc = new window.DOMParser().parseFromString(content, 'application/xml');
    assert.equal(doc.getElementsByTagName('parsererror').length, 0, `${path} is not well-formed XML`);
  }
}

/* Every internal relationship must point at a part that is in the package. */
function linked(parts) {
  for (const [path, content] of Object.entries(parts)) {
    if (!path.endsWith('.rels')) continue;
    const base = new URL(path.replace(/_rels\/([^/]*)\.rels$/, '$1'), 'file:///pkg/');
    for (const [, target, external] of content.matchAll(/Target="([^"]+)"( TargetMode="External")?/g)) {
      if (!external) assert.ok(parts[new URL(target, base).pathname.slice(5)], `${path} → ${target} is missing`);
    }
  }
}

test('cleanHtml keeps writing and drops anything that could run or phone home', () => {
  const dirty = `<p onclick="x()" style="color:red;position:fixed;background-color:url(evil)">Hi <script>alert(1)</script><a href="javascript:alert(1)">bad</a> <a href="https://example.org">good</a></p>
    <img src="https://tracker.example/x.png"><img src="x" onerror="alert(1)"><iframe src="//evil"></iframe><article><h1 class="of-title nope">T</h1></article>`;
  const out = cleanHtml(dirty, window);
  assert.doesNotMatch(out, /script|onclick|javascript:|tracker|onerror|iframe|position|url\(|nope|article/);
  assert.match(out, /href="https:\/\/example\.org"/);
  assert.match(out, /<h1 class="of-title">T<\/h1>/);
  assert.match(out, /color: red/);
});

test('colours from the editor become Word colours', () => {
  assert.equal(hex('rgb(26, 79, 180)'), '1A4FB4');
  assert.equal(hex('#abc'), 'AABBCC');
  assert.equal(hex('rgba(0, 0, 0, 0)'), null);
});

test('a document keeps its structure through a .docx and back', async () => {
  const html = '<p class="of-title">Report</p><h1>Question</h1><p style="text-align: center;">A <b>bold</b> <i>claim</i> &amp; &lt;proof&gt; <a href="https://example.org">link</a></p>'
    + '<ul><li>one<ul><li>inner</li></ul></li><li>two</li></ul><ol><li>first</li></ol><ol><li>again</li></ol>'
    + `<table><tbody><tr><th>A</th><td>B</td></tr></tbody></table><hr data-page-break=""><p><img src="${PNG}" alt="dot" width="40"></p><blockquote>said</blockquote>`;
  const parts = docxParts(blocksFromDom(page(html)), { title: 'Report' });
  wellFormed(parts);
  linked(parts);
  const xml = parts['word/document.xml'];
  assert.match(xml, /w:pStyle w:val="Heading1"/);
  assert.match(xml, /w:br w:type="page"/);
  assert.equal((parts['word/numbering.xml'].match(/startOverride/g) || []).length, 2, 'each numbered list restarts at 1');

  const back = cleanHtml(await htmlFromDocx(unzipped(parts), window), window);
  for (const expected of [/class="of-title">Report/, /<h1>Question<\/h1>/, /<b>bold<\/b>/, /&amp; &lt;proof&gt;/,
    /<ul><li>one<ul><li>inner<\/li><\/ul><\/li><li>two<\/li><\/ul>/, /<ol><li>first<\/li><li>again<\/li><\/ol>|<ol><li>first<\/li><\/ol>/,
    /<table>.*<b>A<\/b>.*B.*<\/table>/, /data-page-break/, /<img src="data:image\/png;base64,[^"]+" alt="dot" width="40">/, /<blockquote>said<\/blockquote>/]) {
    assert.match(back, expected);
  }
});

test('every Writer template exports and survives the sanitiser', () => {
  for (const template of DOCS) {
    assert.equal(cleanHtml(template.html, window).includes('<'), true, template.name);
    wellFormed(docxParts(blocksFromDom(page(template.html))));
  }
});

test('every deck template and layout is usable and keeps its boxes on the slide', () => {
  for (const [name, [, make]] of Object.entries(LAYOUTS)) {
    for (const e of make()) assert.ok(e.x >= 0 && e.y >= 0 && e.x + e.w <= 1280 && e.y + e.h <= 720, `${name} overflows`);
  }
  for (const template of TEMPLATES) {
    assert.ok(THEMES[template.theme], template.name);
    for (const [layout] of template.slides) assert.ok(LAYOUTS[layout], `${template.name}: ${layout}`);
    wellFormed(pptxParts(fromTemplate(template)));
  }
});

test('an opened deck is rebuilt field by field', () => {
  const deck = cleanDeck({ theme: 'nope', slides: [{ bg: 'url(x)', elements: [
    { type: 'image', src: 'https://tracker.example/x.png' },
    { type: 'script' },
    { type: 'text', text: 'ok', x: 'NaN', size: 9999, color: 'red;}' }
  ] }] });
  assert.equal(deck.theme, 'clean');
  assert.equal(deck.slides[0].bg, null);
  assert.equal(deck.slides[0].elements.length, 1);
  assert.deepEqual([deck.slides[0].elements[0].size, deck.slides[0].elements[0].color, deck.slides[0].elements[0].x], [200, 'text', 0]);
  assert.equal(cleanDeck(null).slides.length, 1);
});

test('a deck keeps text, shapes, pictures and notes through a .pptx and back', async () => {
  const slide = newSlide('content', ['Plants & water', 'Roots drink\nLeaves lose it'], 'Say hello\nThen ask');
  slide.elements.push(element('image', { src: PNG, alt: 'leaf' }), element('arrow', { x: 100, y: 600, w: 300 }), element('ellipse', { fill: '#ff0000' }));
  slide.transition = 'fade';
  const parts = pptxParts({ theme: 'midnight', slides: [slide, newSlide('title', ['End'])] }, { title: 'Test' });
  wellFormed(parts);
  linked(parts);
  assert.match(parts['ppt/slides/slide1.xml'], /<p:ph type="title"\/>/);
  for (const path of Object.keys(parts).filter((p) => /^ppt\/.*[^s]\.xml$/.test(p))) {
    assert.ok(parts['[Content_Types].xml'].includes(`PartName="/${path}"`), `${path} has no content type`);
  }

  const back = cleanDeck(await deckFromPptx(unzipped(parts), window));
  assert.equal(back.slides.length, 2);
  assert.equal(back.theme, 'midnight');
  const [first] = back.slides;
  const texts = first.elements.filter((e) => e.type === 'text');
  assert.deepEqual(texts.map((e) => e.text), ['Plants & water', 'Roots drink\nLeaves lose it']);
  assert.equal(texts[0].role, 'title');
  assert.equal(texts[1].bullets, true);
  assert.equal(first.notes, 'Say hello\nThen ask');
  assert.equal(first.transition, 'fade');
  assert.equal(first.elements.find((e) => e.type === 'image').alt, 'leaf');
  assert.ok(first.elements.some((e) => e.type === 'arrow'));
  assert.equal(first.elements.find((e) => e.type === 'ellipse').fill, '#ff0000');
  assert.deepEqual([Math.round(texts[0].x), Math.round(texts[0].w), texts[0].size], [80, 1120, 44]);
});

test('files that are not Office files say so', async () => {
  await assert.rejects(htmlFromDocx({}, window), /Word/);
  await assert.rejects(deckFromPptx({}, window), /PowerPoint/);
});
