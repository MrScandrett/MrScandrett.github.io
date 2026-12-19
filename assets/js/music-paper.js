// One paper preference for music worksheets. Scope page sizing to worksheet print jobs.
(() => {
  const key='steam.music.paper';
  function mount(button,embedded=false){
    const select=document.createElement('select');
    select.setAttribute('aria-label','Paper size');
    select.title='Paper size';
    select.innerHTML='<option value="letter">US Letter</option><option value="A4">A4</option>';
    try { if(localStorage.getItem(key)==='A4') select.value='A4'; } catch {}
    select.addEventListener('change',()=>{
      try {localStorage.setItem(key,select.value);} catch {}
    });
    if(embedded) button.append(select);
    else {
      select.className='iws-noprint';
      select.dataset.noPrint='';
      button.before(select);
      if(!button.id)return select;
      const style=document.createElement('style');
      button.addEventListener('click',()=>{
        style.textContent='@page {size:'+select.value+' portrait}';
        document.head.append(style);
      },true);
      window.addEventListener('afterprint',()=>style.remove());
    }
    return select;
  }
  window.MusicPaper={mount};
  const button=document.querySelector('#t-print,#wsPrint');
  if(button) mount(button);
})();
