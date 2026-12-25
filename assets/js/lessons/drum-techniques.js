/* drum-techniques.js: drawings of the movement (drum-technique-art.js), a player, "Print this page" and "+ Add to worksheet" under each technique (#dr-technique-1 to -12).
 * Notation comes from drum-techniques-data.js; printing goes through the worksheet (instrument-worksheet.js, item `technique`). */
(function () {
  'use strict';
  function init() {
    const T = window.DrumTechniques, Lab = window.DrumLab;
    if (!T || !Lab) return;
    const Art = window.DrumTechniqueArt;
    T.TECHNIQUES.forEach((tech, i) => {
      const n = i + 1, article = document.getElementById('dr-technique-' + n), task = article && article.querySelector('.micro-task');
      if (!task || article.querySelector('.dr-player')) return;
      const art = Art && Art.ART[n];
      if (art) {
        const row = document.createElement('div');
        row.className = 'dr-tech-art';
        art.cards.forEach(c => {
          const fig = document.createElement('figure'), img = document.createElement('img'), cap = document.createElement('figcaption'), name = document.createElement('strong');
          fig.setAttribute('data-zoomable', '');
          fig.setAttribute('data-lightbox-group', 'technique-' + n);
          img.src = 'data:image/svg+xml,' + encodeURIComponent(c.svg);
          img.width = 880; img.height = 600; img.alt = c.alt;
          name.textContent = c.title + ': ';
          cap.append(name, c.caption);
          fig.append(img, cap);
          row.append(fig);
        });
        const key = document.createElement('p');
        key.className = 'dr-tech-key';
        key.textContent = Art.KEY;
        task.before(row, key);
      }
      const host = document.createElement('div');
      host.className = 'dr-player';
      const actions = document.createElement('div');
      actions.className = 'dr-tech-actions no-print';
      const btn = (text, label, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dr-mini';
        b.textContent = text;
        b.setAttribute('aria-label', text + ': ' + label);
        b.addEventListener('click', () => fn(b));
        actions.append(b);
      };
      btn('🖨 Print this page', tech.title, () => window.InstrumentWorksheet && window.InstrumentWorksheet.printOnly({ t: 'technique', n }, 'Drum technique'));
      btn('+ Add to worksheet', tech.title, b => Lab.addToWorksheet({ t: 'technique', n }, b));
      task.after(host, actions);
      Lab.createPlayer(host, { patterns: tech.patterns });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
