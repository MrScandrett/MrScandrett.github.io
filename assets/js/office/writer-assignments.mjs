const text = node => node?.textContent.trim() || '';
const filled = node => /[\p{L}\p{N}]/u.test(text(node)) && !/\[[^\]]*\]/.test(text(node));
const words = node => filled(node) ? (text(node).match(/[\p{L}\p{N}]+/gu) || []).length : 0;
const sections = (page, min) => {
  const names = [...page.querySelectorAll('h1,h2')].filter(filled).map(h => text(h).toLowerCase());
  return new Set(names).size >= min;
};
const steps = page => [...page.querySelectorAll('ol')].some(list =>
  [...list.children].filter(item => item.matches('li') && words(item) >= 2).length >= 3);
const paragraphs = page => [...page.querySelectorAll('p,div')].filter(node =>
  !node.matches('.of-title,.of-subtitle') && !node.closest('table,li') &&
  !node.querySelector('p,div,ol,ul,h1,h2,table'));
const title = '<p class="of-title">[Write a title]</p>';
const procedure = '<ol><li>[First action]</li><li>[Next action]</li><li>[Last action]</li></ol>';
export const assignments = [
  {
    id:'guide', name:'Paper airplane guide', grades:'3–5',
    brief:'Teach a classmate to fold a paper airplane. List supplies, number the folds and bold a helpful detail.',
    peer:'Have a partner follow your guide silently. Which direction needs a clearer verb?',
    html:title+'<h1>Supplies</h1><ul><li>[Supply]</li></ul><h1>Folding steps</h1>'+procedure,
    checks:[
      ['Add a supply using a bulleted list.', p=>[...p.querySelectorAll('ul li')].some(filled)],
      ['Write three numbered steps of two or more words each.', steps],
      ['Use Bold on a word in a numbered step.', p=>[...p.querySelectorAll('ol li :is(strong,b,span)')].some(n=>filled(n) && (n.matches('strong,b') || /^(bold|[7-9]00)$/.test(n.style.fontWeight)))]
    ]
  },
  {
    id:'lab', name:'Flight test report', grades:'6–8',
    brief:'Compare three paper airplane flights. Change one feature, measure each distance in centimeters and explain the result.',
    peer:'Can another team repeat the test? Check that each number in the conclusion matches the table.',
    html:title+'<h1>Question</h1><p>[What will you change?]</p><h1>Procedure</h1>'+procedure+
      '<h1>Data</h1><table><tbody><tr><th>Trial</th><th>Design</th><th>Distance (cm)</th></tr>'+
      [1,2,3].map(n=>'<tr><td>'+n+'</td><td>[Design]</td><td>[cm]</td></tr>').join('')+
      '</tbody></table><h1>Conclusion</h1><p>[Compare your measurements]</p>',
    checks:[
      ['Write a question ending in a question mark.',p=>paragraphs(p).some(n=>words(n)>=3 && text(n).endsWith('?'))],
      ['Write three numbered steps of two or more words each.',steps],
      ['Complete three rows under the header. Put numbers only in the third column.',p=>[...p.querySelectorAll('table')].some(t=>[...t.rows].slice(1).filter(r=>
        filled(r.cells[0]) && filled(r.cells[1]) && /^\d+(\.\d+)?$/.test(text(r.cells[2]))).length>=3)],
      ['Write a paragraph of at least eight words after the table with a number.',p=>paragraphs(p).some(n=>words(n)>=8 && /\d/.test(text(n)) && [...p.querySelectorAll('table')].some(t=>t.compareDocumentPosition(n)&4))]
    ]
  },
  {
    id:'proposal', name:'Maker space proposal', grades:'9–12',
    brief:'Recommend one improvement to the school maker space. Explain the need, estimate a cost and address an objection. Link a source for your estimate.',
    peer:'Does the source support the estimate? Ask a reviewer to name one tradeoff you overlooked.',
    html:title+'<h1>Need</h1><p>[Describe the problem]</p><h1>Plan</h1><p>[Estimate the cost in dollars]</p><h1>Tradeoff</h1><p>[Address an objection]</p><h1>Source</h1><p>[Link a source]</p>',
    checks:[
      ['Write three body paragraphs of at least 15 words each.',p=>paragraphs(p).filter(n=>words(n)>=15).length>=3],
      ['Include a dollar amount such as $45 in a paragraph.',p=>paragraphs(p).some(n=>filled(n)&&/\$\s*\d/.test(text(n)))],
      ['Select descriptive text of two or more words and use Insert → Link with a web address.',p=>[...p.querySelectorAll('a[href]')].some(a=>words(a)>=2 && !/^https?:/i.test(text(a)) && /^https?:\/\/[^\s/]+/i.test(a.getAttribute('href')))]
    ]
  }
];

export function evaluate(page,task){
  return [
    ['Use Home → Title for your own title.',p=>[...p.querySelectorAll('p.of-title')].some(filled)],
    ['Use Heading 1 or 2 for two different sections.',p=>sections(p,2)],
    ...task.checks,
    ['Replace all bracketed prompts.',p=>filled(p)]
  ].map(([label,test])=>({label,pass:test(page)}));
}

export function assignmentDesk(page,start,saveReport){
  const get=id=>document.getElementById('assignment'+id);
  const choose=get('Choice'), dialog=get('Dialog');
  let active;
  for(const task of assignments) choose.add(new Option(task.grades+' · '+task.name,task.id));
  const selected=()=>assignments.find(task=>task.id===choose.value);
  function refresh(){
    const task=selected();
    get('Open').textContent=active?'Assignments · '+evaluate(page,active).filter(c=>c.pass).length+'/6':'Assignments';
    if(!dialog.open) return;
    const checks=evaluate(page,task);
    get('Brief').textContent=task.brief;
    get('Peer').textContent=task.peer;
    get('Score').textContent='Current document · '+checks.filter(c=>c.pass).length+'/'+checks.length+' checks met';
    get('Checks').replaceChildren(...checks.map(({label,pass})=>{
      const li=document.createElement('li');
      li.textContent=(pass?'✓ Met · ':'○ Try · ')+label;
      li.classList.toggle('met',pass);
      return li;
    }));
  }
  get('Open').onclick=()=>{dialog.showModal();refresh();};
  choose.onchange=refresh;
  get('Start').onclick=()=>{dialog.close();start(selected());};
  get('Save').onclick=()=>{
    const task=selected();
    saveReport([task.name,task.brief,get('Score').textContent,...[...get('Checks').children].map(li=>li.textContent),'Peer review',task.peer].join('\n'));
  };
  return {refresh,load(id){
    active=assignments.find(t=>t.id===id);
    choose.value=(active||assignments[0]).id;
  }};
}
