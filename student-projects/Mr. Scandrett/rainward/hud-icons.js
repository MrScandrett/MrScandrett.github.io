// Rainward's own line icons for the round buttons around the map (24 × 24, drawn
// in currentColor), plus a helper that turns a button into a labelled medallion.
;(()=>{
const ICONS={
  protect:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  roam:'<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  follow:'<ellipse cx="12" cy="15.5" rx="4.2" ry="3.6"/><circle cx="6.3" cy="10" r="1.8"/><circle cx="9.9" cy="6.3" r="1.8"/><circle cx="14.1" cy="6.3" r="1.8"/><circle cx="17.7" cy="10" r="1.8"/>',
  rest:'<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 15c0-4 3-6 7-6 0 4-3 6-7 6zM6 21h12"/>',
  dispatch:'<path d="M3 16V8h11v8M14 11h4l3 3v2h-2M9 16h5"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  habitat:'<path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  journal:'<path d="M7 3h11v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M5 19a2 2 0 0 1 2-2h11M9 7h6M9 10h6"/>',
  guide:'<path d="M12 6C10 4.5 7 4 4 4.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6zM12 6v14.5"/>',
  region:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  camp:'<path d="M3 20h18M12 4L4 20M12 4l8 16M12 12l-3 8M12 12l3 8"/>',
  hq:'<path d="M3 20h18M5 20v-9l7-6 7 6v9"/><path d="M10 20v-5h4v5"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>'}
function icon(name){
  return '<svg class="rw-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[name]||'')+'</svg>'
}
// Turn a button into a medallion: icon, a hover/focus label and an optional cost tag.
function medal(button,name,label,extra){
  button.classList.add('medal')
  button.innerHTML=icon(name)+'<span class="tip"></span>'+(extra?'<span class="tag">'+extra+'</span>':'')
  setLabel(button,label)
  return button
}
function setLabel(button,label){
  const tip=button.querySelector('.tip')
  if(!tip){button.textContent=label;return}
  if(tip.textContent!==label)tip.textContent=label
  button.setAttribute('aria-label',label)
}
window.RainwardIcons={icon,medal,setLabel}
})()
