const storageKey='fakebook:singer-presets:v1';
const starters=[
  ['Default singer',{}],
  ['Soft jazz',{singerVoice:'baritone',singerStyle:'jazz',singerOctave:'auto',singerTone:40,singerDeEss:85}],
  ['Clear pop',{singerVoice:'mezzo',singerStyle:'pop',singerOctave:'auto',singerDeEss:80,singerRoom:10}],
  ['Chapel choir',{singerVoice:'soprano',singerStyle:'opera',singerStyleAmount:45,singerGroup:'satb',singerOctave:'auto',singerBlend:75,singerRoom:40}]
];

export function installSingerPresets(el,defaults,opts,apply){
  const list=el('[data-singer-presets]'), name=el('[data-singer-name]');
  const status=el('[data-singer-status]'), update=el('[data-singer-update]');
  const remove=el('[data-singer-delete]');
  // Only include voice settings. Keep the hiring toggle and all band/song settings live.
  const keys=Object.keys(defaults).filter(k=>/^singer[A-Z]/.test(k));
  const snapshot=source=>Object.fromEntries(keys.map(k=>[k,typeof source[k]===typeof defaults[k]?source[k]:defaults[k]]));
  const key=s=>s.trim().toLowerCase();
  let saved=[], selected=null;
  function refresh(){
    list.replaceChildren(new Option('Current settings',''));
    for(const [label] of starters) list.add(new Option(label,label));
    const group=document.createElement('optgroup');
    group.label='My singers';
    for(const item of saved) group.append(new Option(item.name,item.name));
    if(saved.length) list.append(group);
    list.value=selected?.name || '';
    update.disabled=remove.disabled=!selected;
  }
  try{
    const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
    saved=data.filter(item=>typeof item?.name==='string' && item.settings);
  }catch{
    status.textContent='Saved voices unavailable in this browser.';
  }
  refresh();
  function store(next,choice,message){
    try{localStorage.setItem(storageKey,JSON.stringify(next));}
    catch{status.textContent='Could not save. Check browser storage.';return;}
    saved=next;
    selected=choice;
    name.value=choice?.name || '';
    refresh();
    status.textContent=message;
  }
  list.addEventListener('change',()=>{
    const label=list.value;
    selected=saved.find(item=>item.name===label);
    update.disabled=remove.disabled=!selected;
    name.value=selected?.name || '';
    status.textContent='';
    if(!label) return;
    const settings=selected?.settings || starters.find(([title])=>title===label)?.[1];
    apply(snapshot(settings));
    status.textContent='Loaded '+label+'.';
  });
  function write(replace){
    const label=name.value.trim();
    if(!label){status.textContent='Enter a singer name.';name.focus();return;}
    if(starters.some(([title])=>key(title)===key(label)) ||
       saved.some(item=>(!replace || item!==selected) && key(item.name)===key(label))){
      status.textContent='That name is taken. Choose another or update the selected singer.';return;
    }
    const item={name:label,settings:snapshot(opts)};
    store(replace?saved.map(s=>s===selected?item:s):[...saved,item],item,'Saved '+label+' in this browser.');
  }
  el('[data-singer-save]').addEventListener('click',()=>write(false));
  update.addEventListener('click',()=>write(true));
  remove.addEventListener('click',()=>{
    if(selected && window.confirm('Delete “'+selected.name+'” from this browser?')){
      store(saved.filter(s=>s!==selected),null,'Preset deleted. Current sound retained.');
    }
  });
  return ()=>{
    const base=selected?.settings || starters.find(([label])=>label===list.value)?.[1];
    if(base && keys.some(k=>opts[k]!== (base[k] ?? defaults[k]))) {
      list.value='';
      status.textContent=selected?'Editing '+selected.name+'. Update or save as a new singer.':'Custom settings.';
    }
  };
}
