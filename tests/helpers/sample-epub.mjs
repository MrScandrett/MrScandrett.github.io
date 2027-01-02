// A small science-fiction EPUB written for the reader tests: varied paragraphs, an epigraph, a picture, a table, a note.
import JSZip from 'jszip';

const LINES = [
  'The relay station had been silent for nine days when Maren finally unsealed the inner lock.',
  '“You will want a lamp,” said Okoro, who had not moved from the bench. “The dust gets into everything out here, and then it gets into you.”',
  'She said nothing. Beyond the port the plain ran level to the horizon, the color of old brass, and above it the smaller moon was already setting.',
  '<i>He knows,</i> she thought. <i>He has known since the supply ship turned back.</i> But his face gave away nothing at all.',
  'There were forty-one names on the duty board. Somebody had drawn a careful line through each of them, and beneath the last had written the date, and the hour, and the single word <i>listening</i>.',
  '“How long does the water hold?”',
  '“Three weeks, if we are honest about it. Five if we are not.” Okoro turned the cup over in his hands. “The recyclers were built for a crew that slept in shifts, and nobody has slept properly since the signal began.”',
  'The signal. It came up through the deck plates more than through the air, a slow pulse that the instruments insisted was not there, and that every man and woman in the station had learned to walk in time with.',
];
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGNgYGD4jx8xjEppAA+AY51t3mBeAAAAAElFTkSuQmCC';
const text = (n, count) => Array.from({ length: count }, (_, i) => `<p id="p${i}">${LINES[(i * 3 + n) % LINES.length]} ${LINES[(i * 5 + n + 1) % LINES.length]}</p>`).join('\n');

/** @param {number[]} lengths paragraphs in each chapter */
export async function sampleEpub(lengths = [60, 4, 45]) {
  const zip = new JSZip();
  const ids = lengths.map((_, i) => `c${i}`);
  zip.file('mimetype', 'application/epub+zip');
  zip.file('META-INF/container.xml', '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="p.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('p.opf', `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="x"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="x">t</dc:identifier><dc:title>The Listening Station</dc:title><dc:creator>A. Writer</dc:creator><dc:language>en</dc:language></metadata><manifest><item id="pic" href="pic.png" media-type="image/png"/><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/>${ids.map((c) => `<item id="${c}" href="${c}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${ids.map((c) => `<itemref idref="${c}"/>`).join('')}</spine></package>`);
  zip.file('nav.xhtml', `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>${ids.map((c, i) => `<li><a href="${c}.xhtml">Chapter ${i + 1}</a></li>`).join('')}</ol></nav></body></html>`);
  zip.file('pic.png', PNG, { base64: true });
  ids.forEach((c, n) => zip.file(`${c}.xhtml`, `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${c}</title></head><body><div class="chapter"><h2>Chapter ${n + 1}</h2>
    <blockquote><p>A station is the time for taking the most careful notice of what is missing. This every keeper of the long relay knows.</p><cite>—from “A Keeper’s Handbook” by the Second Archivist</cite></blockquote>
    ${text(n, Math.ceil(lengths[n] / 2))}
    <hr/>
    <p id="mark${n}">The phosphorescent marker of chapter ${n + 1} stood here, with <a href="c${lengths.length - 1}.xhtml#p2">a link onward</a>.</p>
    <p><img src="pic.png" alt="A gray square" width="300" height="200"/></p>
    <table><tr><th>Day</th><th>Water</th></tr><tr><td>1</td><td>210 liters</td></tr><tr><td>9</td><td>96 liters</td></tr></table>
    <div class="section">${text(n + 2, Math.floor(lengths[n] / 2))}</div></div></body></html>`));
  return zip.generateAsync({ type: 'nodebuffer' });
}
