/* Cached procedural material illustrations. Numerical models never depend on image loads. */
(() => {
  'use strict';
  const assets = {};
  const base = '../../assets/images/lessons/rocks-and-soil/materials/';
  for (const name of ['granite','limestone','basalt','sandstone','topsoil','subsoil','parent']) {
    const img = new Image();
    img.decoding = 'async';
    img.src = base + name + '.webp';
    assets[name] = img;
  }
  function drawMaterial(ctx, name, x, y, w, h) {
    const img = assets[name];
    if (!img?.complete || !img.naturalWidth || w <= 0 || h <= 0) return false;
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const sw = w / scale, sh = h / scale;
    ctx.drawImage(img, (img.naturalWidth-sw)/2, (img.naturalHeight-sh)/2, sw, sh, x, y, w, h);
    return true;
  }
  globalThis.RocksSoilVisuals = Object.freeze({ drawMaterial });

  const details = document.getElementById('rsProfilePhotos');
  const template = document.getElementById('rsProfilePhotoTemplate');
  const grid = document.getElementById('rsProfilePhotoGrid');
  function loadProfiles() {
    if (!details?.open || !template || !grid || grid.childElementCount) return;
    const content = template.content.cloneNode(true);
    for (const img of content.querySelectorAll('[data-photo-src]')) {
      const figure = img.closest('figure');
      const message = figure.querySelector('.rs-photo-unavailable');
      img.addEventListener('load', () => {
        figure.setAttribute('data-zoomable','');
        img.tabIndex = 0;
        img.setAttribute('role','button');
        img.setAttribute('aria-label',img.alt);
      }, {once:true});
      img.addEventListener('error', () => {
        img.hidden=true;
        message.hidden=false;
        figure.removeAttribute('data-zoomable');
      }, {once:true});
      img.src=img.dataset.photoSrc;
    }
    grid.appendChild(content);
  }
  details?.addEventListener('toggle',loadProfiles);
  loadProfiles();
})();
