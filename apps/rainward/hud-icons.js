// Rainward's own line drawings (24 × 24, in currentColor), and a helper that turns
// a plain button into a piece of the kit: drawing, name, shortcut key and paper tag.
;(()=>{
const ICONS={
  // Tool roll: survey stake, binoculars, spoor, grass, field vehicle, quadrat.
  protect:'<path d="M7 3v18M4 21h6"/><path d="M7 4c3-1.6 5 1.6 11 0-1.6 2.6-1.6 4.4 0 7-6 1.6-8-1.6-11 0"/>',
  roam:'<circle cx="6.5" cy="16" r="3.7"/><circle cx="17.5" cy="16" r="3.7"/><path d="M3.2 14.2L6 6.5h3l1 7.5M20.8 14.2L18 6.5h-3l-1 7.5M10 11h4M10.2 16h3.6"/>',
  follow:'<ellipse cx="12" cy="15.5" rx="4.2" ry="3.6"/><circle cx="6.3" cy="10" r="1.8"/><circle cx="9.9" cy="6.3" r="1.8"/><circle cx="14.1" cy="6.3" r="1.8"/><circle cx="17.7" cy="10" r="1.8"/>',
  rest:'<path d="M12 21c0-7 0-11 1-17M12 21c-1-6-3-9-7-11M12 21c1-6 3-8 7-9M12 21c-.5-3-3-5-6-5M4 21h16"/>',
  dispatch:'<path d="M2.5 16.5V11l2-4.5h9V11h5.5l2 1.5v4h-2M9 16.5h6M2.5 11h11M8.5 6.5V11"/><circle cx="6.5" cy="17" r="2.3"/><circle cx="17" cy="17" r="2.3"/>',
  habitat:'<path d="M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16"/>',
  camera:'<path d="M3 8h4l1.5-3h7L17 8h4v11H3z"/><circle cx="12" cy="13" r="3.7"/><path d="M18 10.5h.5"/>',
  journal:'<path d="M7 3h11v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8.5 3v18M11.5 7.5h4M11.5 10.5h4M15 21v-5"/>',
  guide:'<path d="M12 6C10 4.5 7 4 4 4.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6zM12 6v14.5"/>',
  region:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  camp:'<path d="M2.5 20h19M12 5L4 20M12 5l8 15M11 3l1 2 1-2M12 12l-3 8M12 12l3 8"/>',
  hq:'<path d="M6 5h12v16H6zM9 3h6v4H9zM9 11h6M9 14h6M9 17h3"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  sound:'<path d="M4 10v4h3l5 4V6l-5 4zM15.5 9.5a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10"/>',
  mute:'<path d="M4 10v4h3l5 4V6l-5 4zM16 10l5 5M21 10l-5 5"/>',
  // Notebook index tabs.
  reserve:'<path d="M3 20h18M5 20v-8l7-6 7 6v8M10 20v-5h4v5M17 8V4"/>',
  leaf:'<path d="M5 19C4 10 9 4 20 4c0 11-6 16-15 15zM5 19c3-5 6-8 10-10"/>',
  spanner:'<path d="M14.5 9.5L5 19M20 6l-3 3-2-2 3-3a4.5 4.5 0 0 0-5.7 5.7L4 18l2 2 8.3-8.3A4.5 4.5 0 0 0 20 6z"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><path d="M14.8 8.8C14 7.8 13 7.5 12 7.5c-1.6 0-2.8.8-2.8 2.2 0 3 5.7 1.6 5.7 4.6 0 1.4-1.3 2.2-2.9 2.2-1.2 0-2.3-.4-3-1.4M12 6v12"/>',
  quill:'<path d="M5 20C7 12 11 6 20 4c0 6-4 11-12 11M4 21h10M12 11l3 .5"/>',
  lens:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6M8 10.5a2.5 2.5 0 0 1 2.5-2.5"/>',
  chart:'<path d="M4 4v16h16M7 15l4-5 3 3 5-7"/>'}
function icon(name){
  return '<svg class="rw-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[name]||'')+'</svg>'
}
// `tag` is a paper tag on a string (a price or a count); `key` is stencilled in the corner.
function dress(button,name,label,{key='',tag}={}){
  button.classList.add('kit-item')
  button.innerHTML=icon(name)+'<span class="label"></span>'+(key?'<span class="key" aria-hidden="true">'+key+'</span>':'')+(tag==null?'':'<span class="tag">'+tag+'</span>')
  if(key)button.setAttribute('aria-keyshortcuts',key)
  setLabel(button,label)
  return button
}
function setLabel(button,label){
  const text=button.querySelector('.label')
  if(!text){button.textContent=label;return}
  if(text.textContent!==label)text.textContent=label
  button.setAttribute('aria-label',label)
}
window.RainwardIcons={icon,dress,setLabel,names:Object.keys(ICONS)}
})()
