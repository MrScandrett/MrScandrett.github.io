// Run with --json for a per-snippet review queue. Never include source text.
import {readdirSync,readFileSync} from 'node:fs';
import {load} from 'cheerio';
const rows=[];
const subjects=new Map();
const counts={};
for (const file of readdirSync('lessons',{recursive:true}).filter(f=>f.endsWith('.html')).sort()) {
  const $=load(readFileSync('lessons/'+file,'utf8'));
  const subject=file.split('/')[0];
  const isLab=file==='computer-science/foundations/data-lab.html';
  const stats=subjects.get(subject) || {pages:0,reviewed:0,editor:0,excluded:0,unknown:0};
  const elements=$('pre,code,textarea,[contenteditable=true],[data-explain]').filter((_,el)=>!$(el).parents('pre,code,textarea,[contenteditable=true]').length);
  if (!elements.length) continue;
  subjects.set(subject,stats);
  stats.pages++;
  function record(selector,language,renderer,status,help) {
    rows.push({page:'lessons/'+file,selector,language,renderer,status,help});
    stats[status]++;
    if(status==='reviewed') counts[language]=(counts[language]||0)+1;
  }
  elements.each((_,el)=>{
    const node=$(el);
    const path=[el,...node.parents().toArray()].reverse().map(n=>n.name+':nth-child('+($(n).index()+1)+')').join(' > ');
    const panel=node.is('[data-explain]') ? node : node.find('[data-explain]').first();
    const lang=panel.attr('data-language') || node.attr('data-language') || node.attr('class')?.match(/language-([\w-]+)/)?.[1];
    const lab=isLab && (node.is('#query') || node.closest('article').length && !node.is('#trace'));
    const reviewed=lab || panel.is('[data-explain][data-language]');
    const editor=node.is('textarea,[contenteditable=true]');
    const excluded=node.closest('[data-no-explain],[aria-hidden=true],[data-formula],[role=log],output,button,[data-answer],#trace').length;
    record(path,lang || (lab ? node.text().startsWith('=')?'spreadsheet':'sql':'unknown'),
      editor?'editable':(node.is('#query') && lab || panel.is('[data-code-live]'))?'generated':node.text().trim()?'static':'empty or generated',
      excluded?'excluded':editor?'editor':reviewed?'reviewed':'unknown',
      reviewed?'script-explainer':node.attr('title')?'title':'unverified');
  });
  if(isLab) record('#feedback code','spreadsheet','generated','reviewed','script-explainer');
}
if(process.argv.includes('--json')) console.log(JSON.stringify(rows,null,2));
else {
  console.table(Object.fromEntries(subjects));
  console.log('Reviewed examples by language',counts);
  console.log('Static HTML scan only. Dynamic viewers and unknown examples need manual review.');
}
