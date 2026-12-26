// Prints an imported score's own engraving: one tall SVG, dealt out to letter pages a whole system at a time.
import {paginate} from './handouts.mjs';

const PAD=4;

// Top, bottom and right edge of each system's ink. fake-book-arrangement.js puts data-system on every part of a system.
export function scoreBands(svg) {
  const bands=[];
  for(const node of svg.children) {
    if(node.dataset.system===undefined) continue;
    const box=node.getBBox(), id=node.dataset.system;
    if(!box.width && !box.height) continue;
    let band=bands.find(b=>b.id===id);
    if(!band) bands.push(band={id,top:Infinity,bottom:-Infinity,right:0});
    band.top=Math.min(band.top,box.y-PAD);
    band.bottom=Math.max(band.bottom,box.y+box.height+PAD);
    band.right=Math.max(band.right,box.x+box.width+PAD);
  }
  return bands;
}

// One SVG for each page. A page holds only its own systems, so nothing is clipped even where two systems nearly touch.
// paper: {width, first, next, footer} in CSS px, the height left for music on the first page and on later ones.
export function scorePages(svg,paper) {
  const view=svg.viewBox.baseVal, bands=scoreBands(svg);
  const width=Math.max(view.width,...bands.map(b=>b.right)), scale=paper.width/width;
  const slices=paginate(bands,view.height,paper.first/scale,paper.next/scale,paper.footer/scale);
  return slices.map(([from,to])=>{
    const page=svg.cloneNode(true);
    const own=bands.filter(b=>(b.top+b.bottom)/2>=from && (b.top+b.bottom)/2<to), ids=own.map(b=>b.id);
    if(own.length) {
      for(const node of [...page.children]) if(node.dataset.system!==undefined && !ids.includes(node.dataset.system)) node.remove();
      from=Math.min(...own.map(b=>b.top)); to=Math.max(...own.map(b=>b.bottom));
    }
    page.removeAttribute('width'); page.removeAttribute('height');
    page.setAttribute('viewBox','0 '+from.toFixed(1)+' '+width.toFixed(1)+' '+(to-from).toFixed(1));
    page.setAttribute('focusable','false');
    page.setAttribute('preserveAspectRatio','xMinYMin meet');
    return page;
  });
}
