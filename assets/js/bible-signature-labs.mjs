import { acts, cities, eras, feasts, holyPlaces, holyWeek, journeys, parables, translations, witnesses } from './bible-lab-data.mjs';
import { renderFormingAndFilling, renderFracturePromiseArc, renderGenesisPairs, renderGlanceStrip, renderJourneyMap, renderToledotInfographic } from './genesis-infographics.mjs';
import { renderExodusArc, renderExodusGlance, renderExodusMap, renderExodusPairs, renderExodusStructure, renderPlaguesExplorer } from './exodus-infographics.mjs';

const main = document.querySelector('[data-bible-lesson]');
const element = (tag, className, value) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
};

function button(label, action) {
  const node = element('button', '', label);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function mount(title, instructions) {
  const lab = element('section', 'bpl-card bible-lab');
  lab.id = 'bible-signature-lab';
  lab.setAttribute('aria-labelledby', 'bible-lab-title');
  const heading = element('h2', '', title);
  heading.id = 'bible-lab-title';
  lab.append(heading, element('p', '', instructions));
  main.querySelector('.bpl-learning-flow').after(lab);
  const link = element('a', '', 'Signature lab');
  link.href = '#' + lab.id;
  main.querySelector('.bpl-learning-flow').append(link);
  return lab;
}

function select(label, options, action) {
  const wrapper = element('label', 'bible-lab-select', label);
  const input = element('select');
  input.setAttribute('aria-label', label);
  input.replaceChildren(...options.map((option, index) => new Option(option, index)));
  input.addEventListener('change', () => action(Number(input.value)));
  wrapper.append(input);
  return { wrapper, input };
}

function steps(host, labels, label, render, { wrap = false, play = false, rail = false } = {}) {
  let index = 0;
  let timer = null;
  const controls = element('div', 'bible-lab-controls');
  const output = element('div', 'bible-lab-output');
  const picker = select(label, labels, go);
  const previous = button('← Previous', () => go(index - 1));
  const next = button('Next →', () => go(index + 1));
  const status = element('span', 'bible-lab-step-status');
  status.setAttribute('aria-live', 'polite');
  const progress = element('progress', 'bible-lab-step-progress');
  progress.max = labels.length;
  progress.setAttribute('aria-label', label + ' progress');
  const strip = element('div', 'bible-lab-step-rail');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Choose ' + label.toLowerCase());
  const markers = rail ? labels.map((name, i) => {
    const marker = button(String(i + 1), () => go(i));
    marker.setAttribute('aria-label', name);
    marker.title = name;
    strip.append(marker);
    return marker;
  }) : [];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const playback = button('Play route', () => {
    if (timer) { stop(); return; }
    if (index === labels.length - 1) show(0);
    playback.textContent = 'Pause route';
    playback.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => {
      if (!host.isConnected || document.hidden) { stop(); return; }
      show(index + 1);
      if (index === labels.length - 1) stop();
    }, motion.matches ? 4500 : 3300);
  });
  playback.setAttribute('aria-pressed', 'false');

  function stop() {
    clearInterval(timer);
    timer = null;
    playback.textContent = 'Play route';
    playback.setAttribute('aria-pressed', 'false');
  }
  function go(value) {
    stop();
    show(value);
  }
  function show(value) {
    index = wrap ? (value + labels.length) % labels.length : Math.max(0, Math.min(value, labels.length - 1));
    picker.input.value = index;
    previous.disabled = !wrap && index === 0;
    next.disabled = !wrap && index === labels.length - 1;
    status.textContent = (index + 1) + ' / ' + labels.length;
    progress.value = index + 1;
    markers.forEach((marker, i) => {
      marker.setAttribute('aria-pressed', String(i === index));
      marker.classList.toggle('is-past', i < index);
    });
    render(output, index, go);
  }

  controls.append(picker.wrapper, previous, next);
  if (play) controls.append(playback);
  controls.append(status, progress);
  host.append(controls);
  if (rail) host.append(strip);
  host.append(output);
  show(0);
  return stop;
}

function graphic(width, height, label, contents, className = '') {
  const frame = element('div', 'bible-lab-graphic');
  frame.innerHTML = `<svg class="${className}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${contents}</svg>`;
  return frame;
}

function detail(title, context, rows) {
  const article = element('article', 'bible-lab-detail');
  article.setAttribute('aria-live', 'polite');
  article.append(element('p', 'bible-lab-context', context), element('h3', '', title));
  const list = element('dl');
  for (const [label, description] of rows) {
    list.append(element('dt', '', label), element('dd', '', description));
  }
  article.append(list);
  return article;
}

function caption(value) {
  return element('p', 'bible-lab-caption', value);
}

function illustration(output, visual, description, article) {
  const figure = element('figure', 'bible-lab-figure');
  figure.append(visual, element('figcaption', 'bible-lab-caption', description));
  output.replaceChildren(figure, article);
  output.classList.add('bible-lab-layout');
}

function tabernacle() {
  const stations = [
    ['The camp', 'Numbers 2:1–34', 'Tribes camp around the sanctuary. The tents here are schematic. The court uses the proportions specified in Exodus.', [112, 54]],
    ['The outer court', 'Exodus 27:9–19', 'The court is 100 by 50 cubits. Its enclosure is 5 cubits high. The entrance faces east and is 20 cubits wide.', [100, 25]],
    ['Bronze altar', 'Exodus 27:1–8', 'The altar is 5 by 5 cubits and 3 cubits high. It stands outside the tent, near the entrance to the courtyard.', [78, 25]],
    ['Basin', 'Exodus 30:17–21', 'The priests wash here. Exodus places the basin between the altar and the tent and gives no dimensions for it.', [58, 25]],
    ['The Holy Place', 'Exodus 26:15–37; 30:1–10', 'The lampstand stands on the south side and the table on the north. The incense altar stands before the inner veil.', [32, 25]],
    ['The Most Holy Place', 'Exodus 26:31–34; Leviticus 16:2–17', 'Behind the veil is the ark. Leviticus 16 describes the high priest’s entry on the Day of Atonement.', [17, 25]]
  ];
  const furniture = ['Lampstand · south', 'Table · north', 'Incense altar · before the veil'];
  const lab = mount('Walk through the Tabernacle', 'Travel west from the camp toward the ark. Select a stop, switch views, or inspect furnishings inside the Holy Place.');
  const views = select('View', ['Interactive 3D model', 'Measured floor plan'], (index) => {
    plan = index === 1;
    redraw();
  });
  let plan = false;
  let redraw = () => {};
  let model = null, modelFailed = false, modelLoading = false;
  const canvas = element('canvas', 'bible-tabernacle-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Three-dimensional teaching reconstruction of the Tabernacle. Use the view controls to rotate and zoom or switch to the measured floor plan.');
  const modelPanel = element('div', 'bible-tabernacle-model');
  const controls = element('div', 'bible-tabernacle-tools');
  const cut = button('Open cutaway', () => { model?.setCutaway(!model.cutaway); updateModelControls(); });
  const rotateLeft = button('↶ Rotate', () => model?.rotate(-25));
  const rotateRight = button('Rotate ↷', () => model?.rotate(25));
  const zoomIn = button('Zoom +', () => model?.zoom(.82));
  const zoomOut = button('Zoom −', () => model?.zoom(1.22));
  const reset = button('Reset view', () => model?.resetView());
  controls.append(cut, rotateLeft, rotateRight, zoomIn, zoomOut, reset);
  modelPanel.append(canvas, controls);
  const modelStatus = element('p', 'bible-lab-caption', 'Loading interactive model…');
  modelStatus.setAttribute('role','status');
  modelPanel.append(modelStatus);
  function updateModelControls() {
    for (const control of controls.querySelectorAll('button')) control.disabled = !model;
    cut.textContent = model?.cutaway ? 'Close cutaway' : 'Open cutaway';
    cut.setAttribute('aria-pressed', String(!!model?.cutaway));
    modelStatus.textContent = model ? 'Drag to orbit, pinch or use Zoom to inspect. The canvas is a teaching reconstruction; the plan gives the measured court.' : 'Loading interactive model…';
  }
  updateModelControls();
  function loadModel() {
    if (modelLoading || model || modelFailed) return;
    modelLoading = true;
    import('./bible-tabernacle-model.mjs').then(({ createTabernacleModel }) => {
      model = createTabernacleModel(canvas);
      redraw();
    }).catch(error => {
      console.warn('Tabernacle 3D unavailable', error);
      modelFailed = true;
      redraw();
    }).finally(() => { modelLoading = false; });
  }
  lab.append(views.wrapper);
  steps(lab, stations.map(([title]) => title), 'Architectural layer', (output, index) => {
    let selected = -1;
    redraw = () => {
      const project = (x, y, z = 0) => plan ? [80 + x * 4.5, 55 + y * 4.2] : [205 + x * 4 - y * 2.55, 42 + x * 0.94 + y * 2.4 - z * 4.6];
      const poly = (vertices, color, cls = '') => `<polygon class="${cls}" fill="${color}" points="${vertices.map((v) => project(...v).join(',')).join(' ')}"/>`;
      const box = (x, y, w, d, h, color) => [
        !plan && poly([[x, y + d], [x + w, y + d], [x + w, y + d, h], [x, y + d, h]], color, 'bible-lab-side'),
        !plan && poly([[x + w, y], [x + w, y + d], [x + w, y + d, h], [x + w, y, h]], color, 'bible-lab-end'),
        poly([[x, y, h], [x + w, y, h], [x + w, y + d, h], [x, y + d, h]], color)
      ].filter(Boolean).join('');
      const [title, reference, copy, coordinate] = stations[index];
      const focalPoints = [[37, 28], [37, 21], [24, 25]];
      const [x, y] = project(...(selected < 0 ? coordinate : focalPoints[selected]));
      const walls = box(0, 0, 100, 0.6, 5, '#f6e8ca') + box(0, 49.4, 100, 0.6, 5, '#f6e8ca')
        + box(0, 0, 0.6, 50, 5, '#f6e8ca') + box(99.4, 0, 0.6, 15, 5, '#f6e8ca') + box(99.4, 35, 0.6, 15, 5, '#f6e8ca');
      const camp = [[108, 4], [108, 13], [109, 36], [110, 47], [17, 55], [34, 55], [52, 55], [72, 55], [92, 55]].map(([a,b]) => box(a, b, 5, 4, 3, '#a76345')).join('');
      const tent = index < 4
        ? box(12, 20, 30, 10, 10, '#763f67')
        : box(12, 20, 10, 10, 0.2, '#b583bd') + box(22, 20, 20, 10, 0.2, '#e1b972')
          + box(21.7, 20, 0.6, 10, 2, '#763f67')
          + box(36, 27.4, 2, 1.2, 2, '#d6a034') + box(36, 20.5, 2, 1, 1.5, '#d6a034')
          + box(23.5, 24.5, 1, 1, 2, '#d6a034') + box(15.75, 24.25, 2.5, 1.5, 1.5, '#d6a034');
      const outside = box(75.5, 22.5, 5, 5, 3, '#af623f') + box(57, 24, 2, 2, 1, '#567584');
      const drawing = `${box(0, 0, 100, 50, 0, '#e8d1a0')}${camp}${walls}${tent}${outside}
        <circle cx="${x}" cy="${y}" r="10" class="bible-lab-marker"/>
        <text x="28" y="306">West · inner rooms</text><text x="650" y="306" text-anchor="end">East · entrance</text>`;
      const explanations = ['The lampstand provides light in the tent (Exodus 25:31–40; 26:35).', 'The table holds the bread of the Presence (Exodus 25:23–30; 26:35).', 'Aaron burns fragrant incense at the altar before the veil (Exodus 30:1–10).'];
      const card = detail(title, reference, [['What to notice', copy]]);
      if (index === 4) {
        const inspector = select('Furnishing', ['Choose an object', ...furniture], (i) => {
          selected = i - 1;
          redraw();
          output.querySelector('.bible-lab-detail select').focus();
        });
        inspector.input.value = selected + 1;
        card.append(inspector.wrapper);
        if (selected >= 0) card.append(element('p', '', explanations[selected]));
      }
      const diagram = graphic(680, 320, `Tabernacle ${plan ? 'floor plan' : 'cutaway'} highlighting ${title}`, drawing);
      const visual = !plan && !modelFailed ? modelPanel : diagram;
      // An interactive canvas is not printable. Preserve the current schematic
      // alongside it for the paper version and WebGL failure fallback.
      if (!plan && !modelFailed) {
        const old = modelPanel.querySelector('.bible-tabernacle-print');
        old?.remove();
        diagram.classList.add('bible-tabernacle-print');
        modelPanel.append(diagram);
      }
      illustration(output, visual,
        (modelFailed && !plan ? 'Interactive 3D is unavailable on this device; showing the illustrated cutaway. ' : '') +
        'Court and altar proportions follow Exodus 27. The 30 × 10 cubit tent and 20 + 10 cubit room division are customary reconstructions. The basin’s shape, camp, material colors, and individual placements are illustrative.', card);
      if (!plan && !modelFailed) {
        if (model) { model.setStation(index, selected); updateModelControls(); model.render(); }
        else loadModel();
      }
    };
    redraw();
  }, { rail: true });
}

function connections(route) {
  let from = route.start;
  return route.steps.map((step) => {
    const places = [step.from || from, ...step.path];
    from = places.at(-1);
    return places;
  });
}

function routeLab(network) {
  const lab = mount(network ? 'Watch the Acts network grow' : 'Follow Paul’s journeys',
    network ? 'Advance through Acts to see how communities connect across regions. Switch between the whole network and the active leg.' : 'Choose one of the three missionary journeys or the later voyage to Rome. Inspect the whole itinerary or zoom in on the active leg.');
  const host = element('div');
  const engine = window.EarthEngine;
  if (!engine || !window.d3) {
    lab.append(element('p', '', 'The geography engine is unavailable. The Scripture references and route narratives remain in this lesson.'));
    return;
  }
  const width = 780;
  const height = 430;
  let geography = null;
  let mapLabel = 'Natural Earth v5.1.2 · 1:50m modern reference coastlines (public domain).';
  let refreshMap = () => {};
  let stop = () => {};
  let focused = false;
  const viewPicker = select('Map view', [network ? 'Growing network' : 'Entire itinerary', 'Active leg close-up'], (i) => {
    focused = i === 1;
    refreshMap();
  });
  const top = element('div', 'bible-lab-controls bible-route-controls');
  if (!network) top.append(select('Journey', journeys.map(route => route.title), i => showRoute(journeys[i])).wrapper);
  top.append(viewPicker.wrapper);
  lab.append(top, host);
  showRoute(network ? acts : journeys[0]);
  engine.load().then(data => { geography = data.land; refreshMap(); }).catch(() => {
    mapLabel = 'Reference coastlines could not load. City positions and approximate links remain available.';
    refreshMap();
  });

  function fitPoints(points, overview) {
    const lons = points.map(p => p[0]), lats = points.map(p => p[1]);
    const x0 = Math.min(...lons), x1 = Math.max(...lons);
    const y0 = Math.min(...lats), y1 = Math.max(...lats);
    // Add sufficient geographic context even for a single stop or very short leg.
    const lonMargin = Math.max(overview ? 2 : 1.2, (x1-x0)*.12);
    const latMargin = Math.max(overview ? 1.8 : 1, (y1-y0)*.16);
    return [[x0-lonMargin,y0-latMargin],[x1+lonMargin,y1+latMargin]];
  }
  function distance(places) {
    const points = places.map(name => cities[name]);
    return points.slice(1).reduce((sum, point, i) => sum + window.d3.geoDistance(points[i], point)*6371,0);
  }
  function showRoute(route) {
    stop();
    host.replaceChildren();
    const legs = connections(route);
    const labels = legs.map(places => places.join(' → '));
    const all = [...new Set(legs.flat())];
    stop = steps(host, labels, network ? 'Story stop' : 'Travel leg', (output, index) => {
      const step = route.steps[index], leg = legs[index];
      const cumulative = legs.slice(0,index+1).reduce((sum,places)=>sum+distance(places),0);
      const rows = network
        ? [['What happens', step.event], ['Network connection', step.connection]]
        : [['Companions', step.company], ['What happens', step.event], ['Churches and letters', step.letter],
          ['Leg / cumulative distance between markers', `~${Math.round(distance(leg)/10)*10} km / ~${Math.round(cumulative/10)*10} km. These are sums of great-circle distances, not actual ancient travel mileage.`]];
      const article = detail(leg.at(-1), step.ref, rows);
      const startRef = step.ref.match(/^(Acts\s+\d+)(?::(\d+))?/);
      if (startRef) {
        const read = element('a','bible-lab-read-link','Read from '+startRef[0]+' ↗');
        read.href = '../../bible.html#/go/'+encodeURIComponent(startRef[0]);
        read.setAttribute('data-bible-ref','');
        article.append(read);
      }
      const ordered = element('ol','bible-route-stops');
      leg.forEach((name,i) => {
        const item = element('li','');
        item.append(element('span','bible-route-number',String(i+1)),element('span','',name));
        ordered.append(item);
      });
      ordered.setAttribute('aria-label','Stops shown in this leg, in order');
      let animate = true;
      refreshMap = () => {
        const visited = new Set(legs.slice(0,index+1).flat());
        const shown = focused ? [...new Set(leg)] : network ? [...visited] : all;
        const points = (focused ? shown : all).map(name=>cities[name]);
        const projection = engine.projection('equirectangular',{
          geometry:{type:'MultiPoint',coordinates:fitPoints(points,!focused)},
          extent:[[22,25],[width-22,height-25]]
        });
        projection.clipExtent([[0,0],[width,height]]);
        const land = geography ? engine.path(projection,geography) : '';
        const active = new Set(leg);
        const links = legs.map((places,i)=>{
          if(places.length<2 || (focused && i!==index) || (network && i>index)) return '';
          const kind = i===index ? 'is-active' : i>index ? 'is-future' : '';
          const draw = i===index && animate ? 'is-drawing':'';
          return `<polyline class="bible-lab-route ${kind} ${draw}" pathLength="1" points="${places.map(name=>projection(cities[name]).join(',')).join(' ')}"/>`;
        }).join('');
        const rest = shown.filter(name=>!active.has(name)).map(name=>{
          const [x,y]=projection(cities[name]);
          return `<circle class="bible-lab-dot ${visited.has(name)?'':'is-unvisited'}" cx="${x}" cy="${y}" r="4"><title>${name}</title></circle>`;
        }).join('');
        // Number the active leg's points; explicit names remain readable under the map.
        // Space nearby labels with a leader line instead of dropping a city or overlaying text.
        const labelsPlaced=[];
        const activeMarkup = leg.map((name,i)=>{
          const [x,y]=projection(cities[name]);
          const offsets=[[0,-18],[18,0],[0,18],[-18,0],[30,-26],[-30,-26],[30,26],[-30,26]];
          let chosen=offsets.find(([dx,dy])=>x+dx>15&&x+dx<width-15&&y+dy>15&&y+dy<height-15&&
            labelsPlaced.every(([lx,ly])=>Math.hypot(x+dx-lx,y+dy-ly)>24)) || [0,0];
          const lx=x+chosen[0],ly=y+chosen[1];labelsPlaced.push([lx,ly]);
          return `<g><title>${i+1}. ${name}</title><circle class="bible-lab-marker" cx="${x}" cy="${y}" r="5.5"/><line class="bible-route-leader" x1="${x}" y1="${y}" x2="${lx}" y2="${ly}"/><circle class="bible-route-index" cx="${lx}" cy="${ly}" r="11"/><text class="bible-route-index-text" x="${lx}" y="${ly+4}" text-anchor="middle">${i+1}</text></g>`;
        }).join('');
        const grid = [];
        const lonStep = focused ? 2 : 5, latStep=focused ? 2 : 5;
        const bounds=fitPoints(points,!focused);
        for(let lon=Math.ceil(bounds[0][0]/lonStep)*lonStep;lon<bounds[1][0];lon+=lonStep) {
          let [x]=projection([lon,0]);
          grid.push(`<line class="bible-route-grid" x1="${x}" x2="${x}" y1="0" y2="${height}"/>`);
        }
        for(let lat=Math.ceil(bounds[0][1]/latStep)*latStep;lat<bounds[1][1];lat+=latStep){
          let [,y]=projection([0,lat]);
          grid.push(`<line class="bible-route-grid" x1="0" x2="${width}" y1="${y}" y2="${y}"/>`);
        }
        const legend=element('div','bible-route-legend');
        const keys=network?['Active connection','Earlier connection']:['Active leg','Earlier leg','Later leg'];
        keys.forEach((name,i)=>{const item=element('span','bible-route-legend-key '+['active','past','future'][i]);item.append(element('i',''),document.createTextNode(name));legend.append(item);});
        const visual=element('div','bible-route-visual');
        visual.append(graphic(width,height,`Map highlighting ${labels[index]}`,
          `<path class="bible-lab-land" d="${land}"/>${grid.join('')}${links}${rest}${activeMarkup}<g class="bible-route-north"><text x="${width-27}" y="25" text-anchor="middle">N</text><path d="M${width-27} 31l-6 14 6-4 6 4z" /></g>`, 'bible-lab-geography'),legend,ordered);
        illustration(output, visual, `${mapLabel} Lines connect selected places approximately, not reconstructed roads, sailing tracks, or ancient borders. Numbered points match the list below the map.`, article);
        animate = false;
      };
      refreshMap();
    }, { play: true, rail: true });
  }
}

function kingdoms() {
  const lab = mount('Kings, prophets, and empires on one timeline', 'Choose a date to align a ruler or prophet with the event, empire, and biblical texts. Compare the fall of Samaria and the fall of Jerusalem.');
  const x = (year) => 56 + (940 - year) * 1.47;
  const timeline = element('div');
  lab.append(timeline);
  steps(timeline, eras.map(({ date, title }) => `${date} · ${title}`), 'Turning point', (output, index) => {
    const era = eras[index];
    const bands = [
      [930, 722, 53, '#8065a5', 'Israel'],
      [930, 586, 87, '#ad6348', 'Judah'],
      [900, 609, 121, '#447480', 'Assyria'],
      [609, 539, 121, '#ac7341', 'Babylon'],
      [539, 510, 121, '#55763e', 'Persia']
    ];
    const ticks = [900, 800, 700, 600, 520].map((year) => `<text x="${x(year)}" y="176" text-anchor="middle">${year}</text>`).join('');
    const labels = { Israel: [78, 'Northern kingdom · Israel'], Judah: [78, 'Southern kingdom · Judah'], Assyria: [129, 'Assyria'], Babylon: [552, 'Babylon'] };
    // Each band is a group that names its own colour as background-color: contrast checkers
    // (pa11y, contrast-guard.js) read CSS backgrounds, not the rect painted under a label.
    const blocks = bands.map(([start, end, y, color, name]) => `<g style="background-color:${color}"><title>${name}</title><rect x="${x(start)}" y="${y}" width="${x(end) - x(start)}" height="23" rx="4" fill="${color}"/>${labels[name] ? `<text x="${labels[name][0]}" y="${y + 17}" class="bible-lab-white">${labels[name][1]}</text>` : ''}</g>`).join('');
    const dots = eras.map(({ year }, i) => `<circle cx="${x(year)}" cy="149" r="${index === i ? 7 : 4}" class="${index === i ? 'bible-lab-marker' : 'bible-lab-dot'}"/>`).join('');
    const drawing = `${blocks}<text x="645" y="114">Persia ↘</text>
      <line x1="${x(era.year)}" y1="38" x2="${x(era.year)}" y2="149" class="bible-lab-cursor"/>${dots}${ticks}<text x="20" y="176">BCE</text>`;
    illustration(output, graphic(740, 194, `Timeline with ${era.date} selected. Israel ends in 722 or 721 BCE and Judah ends in 587 or 586 BCE.`, drawing),
      'Bands show selected periods of power in the region. Dots are spaced by years; several ancient dates are approximate.',
      detail(era.title, era.date, [['Kings and rulers', era.kings], ['Prophets', era.prophets], ['Biblical books and passages', era.books], ['Imperial context', era.empire], ['Exile, return, and other events', era.event]]));
  }, { rail: true });

  const comparison = element('section', 'bible-era-compare');
  comparison.append(element('h3', '', 'Compare two moments in Israel’s history'),
    element('p', '', 'Select two turning points. Keep the kingdom, ruler, imperial context, and prophetic response distinct.'));
  const selected = [3, 6];
  const pickers = element('div', 'bible-lab-controls');
  const pair = element('div', 'bible-lab-comparison');
  const interval = element('p','bible-era-interval');
  interval.setAttribute('aria-live','polite');
  const options = eras.map(era => era.date + ' · ' + era.title);
  ['First moment','Second moment'].forEach((name,i)=>{
    const picker = select(name, options, next=>{selected[i]=next;showComparison();});
    picker.input.value=selected[i];pickers.append(picker.wrapper);
  });
  function showComparison() {
    pair.replaceChildren(...selected.map(i=> {
      const era=eras[i];
      return detail(era.title,era.date,[['Rulers',era.kings],['Imperial context',era.empire],['Prophetic voice',era.prophets],['Biblical witness',era.books]]);
    }));
    const years=Math.abs(eras[selected[0]].year-eras[selected[1]].year);
    interval.textContent = selected[0]===selected[1] ? 'Choose different moments to compare change across time.' :
      'About '+years+' years separate the indicated dates. '+(selected.includes(3)&&selected.includes(6)?
        'Samaria fell under Assyria; Jerusalem fell later under Babylon. These are distinct kingdoms and crises.':
        'What changed in the rulers and empires? What remains recognizably connected in the biblical story?');
  }
  comparison.append(pickers,pair,interval);
  lab.append(comparison);
  showComparison();
}

function festivals() {
  const lab = mount('Explore the Hebrew calendar', 'See how the observances in Leviticus 23 cluster across the agricultural year. Select a feast to see its biblical date, practice, and meaning.');
  const months = ['Nisan', 'Iyar', 'Sivan', 'Tammuz', 'Av', 'Elul', 'Tishrei', 'Cheshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar'];
  const seasonColors = ['#b6c68a','#e7c889','#cf9c6b','#96bac0'];
  const seasonNames = ['Spring · early grain','Summer · wheat / dry season','Autumn · ingathering','Winter · rainy season'];
  const groups = [[0,1,2],[3],[4,5,6]];
  const polar = (month,radius)=> {
    const theta=(month*30-90)*Math.PI/180;
    return [235+radius*Math.cos(theta),221+radius*Math.sin(theta)];
  };
  const arc = (start,end,r)=> {
    const a=polar(start,r),b=polar(end,r);
    return `M${a.join(',')} A${r} ${r} 0 0 1 ${b.join(',')}`;
  };
  steps(lab, feasts.map(({ title }) => title), 'Observance', (output,index,go) => {
    const feast=feasts[index];
    const sectors=seasonColors.map((color,i)=>`<path d="${arc(i*3-.5,(i+1)*3-.5,112)}" stroke="${color}" fill="none" stroke-width="43" stroke-linecap="butt"/>`).join('');
    const wheel=months.map((month,i)=>{
      const [x,y]=polar(i,142);
      const [lx,ly]=polar(i,181);
      const count=feasts.filter(f=>f.month===i).length;
      return `<g><circle cx="${x}" cy="${y}" r="${i===feast.month?19:count?12:6}" class="${i===feast.month?'bible-lab-marker':'bible-lab-dot'}"/>${count?`<text x="${x}" y="${y+4}" class="bible-calendar-count" text-anchor="middle">${count}</text>`:''}<text x="${lx}" y="${ly+5}" text-anchor="middle" class="bible-calendar-month ${i===feast.month?'is-present':''}">${month}</text></g>`;
    }).join('');
    const drawing=`<circle cx="235" cy="221" r="142" class="bible-lab-wheel"/>${sectors}${wheel}
      <text x="235" y="205" class="bible-calendar-center" text-anchor="middle">${months[feast.month]}</text>
      <text x="235" y="230" text-anchor="middle">Month ${feast.month+1}</text>
      <text x="235" y="252" text-anchor="middle">of the biblical count</text>`;
    const visual=element('div','bible-calendar-visual');
    visual.append(graphic(470,442,`Hebrew calendar, ${months[feast.month]} selected, showing feast counts by month`,drawing));
    const legend=element('div','bible-calendar-legend');
    seasonNames.forEach((name,i)=>{const item=element('span','');const swatch=element('i','');swatch.style.backgroundColor=seasonColors[i];item.append(swatch,document.createTextNode(name));legend.append(item);});
    visual.append(legend);
    const eventGrid=element('div','bible-calendar-events');
    ['Spring · Nisan','Weeks · Sivan','Autumn · Tishrei'].forEach((title,i)=>{
      const group=element('section','');
      group.append(element('h4','',title));
      for(const j of groups[i]){
        const f=feasts[j], btn=button(f.title,()=>{
          go(j);
          output.querySelector('[data-feast-index="'+j+'"]')?.focus();
        });
        btn.dataset.feastIndex=String(j);
        btn.setAttribute('aria-pressed',String(j===index));group.append(btn);
      }
      eventGrid.append(group);
    });
    const card=detail(feast.title,feast.date,[['Season and harvest',feast.season],['Practice',feast.practice],['Remembrance',feast.memory],['Read',feast.ref]]);
    illustration(output,visual,'Month positions are schematic and follow the biblical count beginning at Nisan. Colored arcs indicate broad seasonal patterns, not exact modern dates. Hebrew leap years add an Adar; Firstfruits and Weeks have counting rules rather than simple fixed biblical dates.',card);
    output.append(eventGrid);
  }, { wrap: true });
}

const scriptureCache = new Map();

function reference([book, chapter, start, end]) {
  return `${book} ${chapter}:${start}${end === start ? '' : '–' + end}`;
}

function loadBook(key) {
  if (!scriptureCache.has(key)) {
    scriptureCache.set(key, fetch(new URL(`../data/bible/${key}.json`, import.meta.url)).then((response) => {
      if (!response.ok) throw new Error('Scripture could not be loaded.');
      return response.json();
    }).catch((error) => {
      scriptureCache.delete(key);
      throw error;
    }));
  }
  return scriptureCache.get(key);
}

function readPassage(target, verses, version = 'bsb') {
  const [book, chapter, start, end] = verses;
  const slug = book.toLowerCase().replaceAll(' ', '-');
  const key = version + '/' + slug;
  const pendingBook = loadBook(key);
  target.setAttribute('aria-busy', 'true');
  target.replaceChildren(element('p', '', 'Loading passage…'));
  pendingBook.then((bookText) => {
    const lines = bookText[chapter - 1].slice(start - 1, end);
    if (lines.length !== end - start + 1) throw new Error('Scripture could not be loaded.');
    target.replaceChildren(...lines.map((line, i) => {
      const p = element('p', 'bpl-verse');
      p.append(element('sup', '', String(start + i)), element('span', '', line));
      return p;
    }));
  }).catch(() => {
    target.replaceChildren(element('p', '', `Text could not load. Look up ${reference(verses)} in this edition.`));
  }).finally(() => target.setAttribute('aria-busy', 'false'));
}

function prediction(prompt, options, answer, reveal, legend) {
  const box = element('fieldset', 'bible-lab-prediction');
  box.append(element('legend', '', legend), element('p', '', prompt));
  const result = element('div', 'bible-lab-result');
  result.setAttribute('aria-live', 'polite');
  const check = button('Reveal and compare', () => {
    result.replaceChildren(element('p', '', `You chose “${options[selected]}.” The passage supports “${options[answer]}.”`));
    reveal(result);
  });
  check.disabled = true;
  let selected = -1;
  const choices = options.map((option, i) => {
    const label = element('label');
    const radio = element('input');
    radio.type = 'radio';
    radio.name = 'bible-lab-prediction';
    radio.addEventListener('change', () => {
      selected = i;
      check.disabled = false;
      result.replaceChildren();
    });
    label.append(radio, element('span', '', option));
    return label;
  });
  box.append(...choices, check, result);
  return box;
}

const parableBeats = [
  {beats:['A wounded traveler needs help','A priest sees him and passes','A Levite also passes'], ending:'A Samaritan stops, treats the wounds and provides care.', frame:'The lawyer asks who his neighbor is; Jesus asks who became a neighbor.'},
  {beats:['A son leaves with his inheritance','His resources run out','He decides to return home'],ending:'His father welcomes him and celebrates his return.',frame:'Continue reading to see how the older brother responds to the father’s welcome.'},
  {beats:['Early workers agree on a denarius','Other workers join throughout the day','The last hired receive a denarius'],ending:'The first receive the same agreed wage.',frame:'The owner’s reply distinguishes the agreement from his generosity.'},
  {beats:['Two men go to the temple','The Pharisee lists his accomplishments','The tax collector asks for mercy'],ending:'Jesus says the tax collector goes home justified.',frame:'The narrator names self-righteousness at the start; humility and exaltation frame the ending.'}
];

function parableStudio() {
  const lab = mount('Predict the next turn', 'Follow the story beats, commit to a prediction, and then read Jesus’ ending. Use a detail from the text to explain the surprise.');
  steps(lab, parables.map(({title})=>title), 'Parable', (output,index) => {
    const story=parables[index], beats=parableBeats[index];
    const sequence=element('ol','bible-parable-sequence');
    sequence.setAttribute('aria-label','Story sequence');
    beats.beats.forEach((beat,i)=>{
      const item=element('li','');
      item.append(element('span','bible-parable-number',String(i+1)),element('p','',beat));
      sequence.append(item);
    });
    const ending=element('li','bible-parable-ending');
    ending.append(element('span','bible-parable-number','?'),element('p','','Predict the ending'));
    sequence.append(ending);
    const card=element('article','bible-lab-detail bible-parable-card');
    card.append(element('h3','',story.scene),sequence,prediction(story.setup,story.choices,story.answer,result=>{
      ending.querySelector('span').textContent='4';
      ending.querySelector('p').textContent=beats.ending;
      ending.classList.add('is-revealed');
      const text=element('div');
      result.append(element('h4','',reference(story.verse)+' · BSB'),text,element('p','',story.insight),element('p','bible-parable-frame',beats.frame));
      readPassage(text,story.verse);
      if(index===0){
        const figure=element('figure','bible-parable-art');
        figure.setAttribute('data-zoomable','');
        const img=element('img');
        img.src='../../assets/images/lessons/good-samaritan/vangogh.webp';img.alt='Van Gogh depicts a man lifting a wounded traveler onto a horse as two figures recede along the road.';img.loading='lazy';
        const cap=element('figcaption','','Compare Van Gogh’s choice of scene with the actions in Luke 10:33–35. ');
        const credit=element('a','','Vincent van Gogh, The Good Samaritan (after Delacroix), 1890 · Public domain');
        credit.href='https://commons.wikimedia.org/wiki/File:Vincent_Willem_van_Gogh_022.jpg';cap.append(credit);
        figure.append(img,cap);result.append(figure);
        const more=element('a','','Explore the Good Samaritan lesson ↗');more.href='good-samaritan.html';result.append(more);
      }else if(index===2){
        const wages=element('div','bible-wage-compare');
        for(const label of ['Hired early','Hired last']){
          const row=element('div','');row.append(element('strong','',label),element('span','bible-wage-coin','1 denarius'));wages.append(row);
        }
        wages.setAttribute('aria-label','The early and late workers receive the same daily payment');result.append(wages);
      }
    }, 'What happens next?'));
    card.addEventListener('change',()=>{ending.querySelector('span').textContent='?';ending.querySelector('p').textContent='Predict the ending';ending.classList.remove('is-revealed');});
    output.replaceChildren(card);
  }, {rail:true});
}

// Two photographs, one visible difference, and what that difference can (and can't) establish.
const MANUSCRIPT_PHOTOS = [
  {
    title: 'The Great Isaiah Scroll', date: 'Hebrew · Dead Sea Scrolls · c. 125 BCE',
    src: '../../assets/images/lessons/bible-pathway/great-isaiah-scroll-27774b6.webp',
    alt: 'An opened leather scroll showing several columns of Hebrew handwriting',
    caption: 'Sheets of leather are sewn into one long roll, about 7 m (24 ft) when opened. Read it by unrolling sideways; the Hebrew letters hang from ruled lines.',
    credit: 'Israel Museum, Jerusalem / Ardon Bar Hama', page: 'https://commons.wikimedia.org/wiki/File:Great_Isaiah_Scroll.jpg'
  },
  {
    title: 'Codex Sinaiticus', date: 'Greek · 4th century CE',
    src: '../../assets/images/lessons/bible-pathway/codex-sinaiticus-matthew-6-4-32-7ee2a68.webp',
    alt: 'A parchment page with four narrow columns of Greek capital letters',
    caption: 'One page of a bound book (a codex), with four narrow columns of Greek capitals and no spaces between words. This page holds Matthew 6:4–32.',
    credit: 'British Library / Codex Sinaiticus Project', page: 'https://commons.wikimedia.org/wiki/File:Codex_Sinaiticus_Matthew_6,4-32.JPG'
  }
];

function choiceSet(name, legend, prompt, options) {
  const box = element('fieldset', 'bible-lab-prediction');
  box.append(element('legend', '', legend), element('p', '', prompt));
  const result = element('div', 'bible-lab-result');
  result.setAttribute('aria-live', 'polite');
  for (const [i, [text]] of options.entries()) {
    const label = element('label');
    const radio = element('input');
    radio.type = 'radio';
    radio.name = name;
    radio.addEventListener('change', () => result.replaceChildren(element('p', '', options[i][1])));
    label.append(radio, element('span', '', text));
    box.append(label);
  }
  box.append(result);
  return box;
}

function photoEvidence() {
  const pair = element('div', 'bible-lab-comparison');
  for (const photo of MANUSCRIPT_PHOTOS) {
    const figure = element('figure', 'bible-lab-figure');
    figure.setAttribute('data-zoomable', '');
    figure.dataset.lightboxGroup = 'manuscript-evidence';
    const img = element('img');
    img.src = photo.src;
    img.alt = photo.alt;
    img.loading = 'lazy';
    const cap = element('figcaption', 'bible-lab-caption');
    const credit = element('small', '');
    credit.setAttribute('data-no-glossary', '');
    const source = element('a', '', 'Source');
    source.href = photo.page;
    credit.append(photo.credit + ' · Public domain · ', source);
    cap.append(element('strong', '', photo.title + ' · ' + photo.date), document.createElement('br'), photo.caption + ' ', credit);
    figure.append(img, cap);
    pair.append(figure);
  }
  const notes = element('label', 'bible-lab-select', 'In your own words: one difference you can see');
  const area = element('textarea');
  area.rows = 2;
  notes.append(area);
  return [
    element('h3', '', 'Look first · Two manuscripts, two photographs'),
    pair,
    choiceSet('manuscript-difference', 'Step 1 · See', 'Which of these can you actually see in the photographs?', [
      ['One is a long roll of sewn sheets; the other is one page of a bound book with four narrow columns.', 'Yes. That is the format, and you can see it: scroll versus codex.'],
      ['The letters differ: Hebrew on the scroll, Greek capitals on the codex page.', 'Yes. Script and language are visible on the surface.'],
      ['One copy is more accurate than the other.', 'A photo can’t show accuracy. You would need to compare the words with other copies, as in the Mark 16:8 lab below.'],
      ['The scroll was written by Isaiah himself.', 'Nothing in the photo shows who wrote it. Both of these are copies made centuries after the books were first written.']
    ]),
    notes,
    choiceSet('manuscript-claim', 'Step 2 · Reason', 'You noticed the scroll-versus-book difference. What can that evidence establish?', [
      ['By the 300s, Christian scribes were copying Scripture in bound books with columns, not only on scrolls.', 'Supported. The codex page itself is the evidence for the format, and its date comes from experts’ study of the handwriting and materials.'],
      ['Sinaiticus is closer to the original wording than the Isaiah Scroll.', 'Not supported. They hold different books in different languages, and format says nothing about wording.'],
      ['Book format proves the codex was copied more carefully.', 'Not supported. Careful copying is judged by comparing texts, not by whether a copy is rolled or bound.'],
      ['Both photos show the authors’ original manuscripts.', 'Not supported. Both are later copies; no original manuscript of any biblical book is known to survive.']
    ]),
    caption('A photograph is evidence about the object: its format, script, material, layout and condition. Claims about wording need the text itself, which is what the next lab compares.')
  ];
}

function manuscripts() {
  const lab = mount('Compare manuscript witnesses and translations', 'Inspect two copies of Mark side by side. Then compare English editions and test what their wording communicates.');
  const panel = element('div', 'bible-lab-comparison');
  const controls = element('div', 'bible-lab-controls');
  const choices = [0, 2];
  function compare() {
    panel.replaceChildren(...choices.map((index) => {
      const witness = witnesses[index];
      const card = detail(witness.title, witness.date, [['What comes next?', witness.next]]);
      const greek = element('p', 'bible-lab-greek', witness.excerpt);
      greek.lang = 'grc';
      const link = element('a', '', 'Manuscript source');
      link.href = witness.source;
      card.querySelector('h3').after(greek);
      card.append(link);
      return card;
    }));
  }
  ['Left witness', 'Right witness'].forEach((label, side) => {
    const picker = select(label, witnesses.map(({ title }) => title), (index) => {
      choices[side] = index;
      compare();
    });
    picker.input.value = choices[side];
    controls.append(picker.wrapper);
  });
  lab.append(...photoEvidence(), element('h3', '', 'Manuscripts · Mark 16:8'), controls, panel,
    caption('The displayed Greek gives the final two words of verse 8 in normalized lowercase, “for they were afraid.” Inspect what follows the shared words. Three witnesses give a sample of the evidence about Mark’s ending.'),
    element('h3', '', 'Translation choices'));
  compare();
  steps(lab, translations.map(({ title }) => title), 'Verse', (output, index) => {
    const item = translations[index];
    const columns = element('div', 'bible-lab-comparison');
    for (const [edition, title] of [['bsb', 'Berean Standard Bible'], ['kjv', 'King James Version']]) {
      const article = element('article', 'bible-lab-detail');
      const text = element('div');
      article.append(element('h4', '', title), text);
      columns.append(article);
      readPassage(text, item.verse, edition);
    }
    output.replaceChildren(columns, prediction(item.prompt, item.choices, item.answer, (result) => {
      result.append(element('p', '', item.insight));
    }, 'Test your reading'));
  });
}

function gospelReader() {
  const lab = mount('Holy Week map and Gospel reader', 'Select a day and scene to read the Gospel accounts alongside one another. Watch for the details each writer emphasizes.');
  const books = ['Matthew', 'Mark', 'Luke', 'John'];
  steps(lab, holyWeek.map(({ title }) => title), 'Day', (output, index) => {
    const day = holyWeek[index];
    const map = element('div');
    const parallel = element('div', 'bible-lab-comparison bible-lab-gospels');
    const selector = select('Place and scene', day.scenes.map(({ place, event }) => place + ' · ' + event), showScene);
    output.replaceChildren(selector.wrapper, map, parallel, caption('Passages use the locally stored Berean Standard Bible (public domain).'));
    showScene(0);

    function showScene(sceneIndex) {
      const scene = day.scenes[sceneIndex];
      const markers = Object.entries(holyPlaces).map(([name, [x, y]]) => `<circle class="${name === scene.place ? 'bible-lab-marker' : 'bible-lab-dot'}" cx="${x}" cy="${y}" r="${name === scene.place ? 9 : 5}"/>
        <text x="${x}" y="${y + (name === 'Golgotha' ? -14 : 23)}" text-anchor="middle">${name}</text>`).join('');
      const visual = graphic(730, 300, `Schematic map near Jerusalem highlighting ${scene.place}`, `
        <path class="bible-lab-city" d="M170 63 L326 50 L336 105 L320 191 L269 245 L187 230 L163 157 Z"/>
        <path class="bible-lab-valley" d="M374 34 Q351 115 364 160 Q378 200 343 253"/>
        <path class="bible-lab-road" d="M327 117 Q440 94 520 93 Q592 136 610 246"/>
        <text x="242" y="166" text-anchor="middle">Jerusalem</text><text x="690" y="32" text-anchor="end">N ↑</text>${markers}`);
      illustration(map, visual, 'Schematic geography and a traditional teaching sequence. Precise sites and some day assignments are uncertain.',
        detail(scene.event, day.title + ' · ' + scene.place, [['Compare the witnesses', scene.note]]));
      parallel.replaceChildren(...books.map((book, gospel) => {
        const range = scene.verses[gospel];
        const card = element('article', 'bible-lab-detail');
        const text = element('div');
        card.append(element('h4', '', book), text);
        if (range) {
          const verses = [book, ...range];
          text.before(element('p', 'bible-lab-context', reference(verses)));
          readPassage(text, verses);
        } else {
          text.append(element('p', '', 'No direct parallel for this scene in this Gospel.'));
        }
        return card;
      }));
    }
  });
}

// Genesis divides itself with a repeated heading, “This is the account of …” (Hebrew toledot).
// Verse counts per chapter (BSB) place each section to scale on the chapter bar.
const GENESIS_CHAPTERS = [31, 25, 24, 26, 32, 22, 24, 22, 29, 32, 32, 20, 18, 24, 21, 16, 27, 33, 38, 18, 34, 24, 20, 67, 34, 35, 46, 22, 35, 43, 55, 32, 20, 31, 29, 43, 36, 30, 23, 23, 57, 38, 34, 34, 28, 34, 31, 22, 33, 26];
const GENESIS_KINDS = {
  prologue: ['#55763e', 'Prologue'],
  world: ['#447480', 'The whole world'],
  line: ['#a0602f', 'The chosen line'],
  branch: ['#8065a5', 'A side branch']
};
const GENESIS_SECTIONS = [
  ['Prologue: seven days', 'prologue', [1, 1], [2, 3], ['Genesis', 2, 1, 3], 'Creation in six days of work and a seventh day of rest.', 'The prologue has no “account of” heading. It sets the stage for everything the ten headings will follow.'],
  ['The heavens and the earth', 'world', [2, 4], [4, 26], ['Genesis', 2, 4, 4], 'The garden, the first disobedience, and Cain’s violence against Abel. Seth is born and people “call upon the name of the LORD” (4:26).', 'The account of the heavens and the earth is about what came out of them: humanity in the garden.'],
  ['Adam', 'world', [5, 1], [6, 8], ['Genesis', 5, 1, 1], 'Ten generations from Adam to Noah, a refrain of “and then he died,” and God’s grief over violence.', 'This heading alone says “book of the generations.” Listen for the refrain: almost every life ends “and then he died.” Enoch’s does not (5:24).'],
  ['Noah', 'world', [6, 9], [9, 29], ['Genesis', 6, 9, 9], 'The ark, the flood, and God’s covenant with every living creature.', 'The flood account sits inside Noah’s account. Compare the commission in 9:1 with 1:28.'],
  ['Noah’s sons', 'world', [10, 1], [11, 9], ['Genesis', 10, 1, 1], 'The Table of Nations (Genesis 10) and the tower of Babel (11:1–9).', 'Every nation is listed first; then Babel explains the scattering. The wide view comes before the narrow one.'],
  ['Shem', 'line', [11, 10], [11, 26], ['Genesis', 11, 10, 10], 'Ten generations from Shem to Terah, ending with Abram, Nahor, and Haran.', 'The camera narrows: out of all the nations in chapter 10, this list follows one line.'],
  ['Terah', 'line', [11, 27], [25, 11], ['Genesis', 11, 27, 27], 'Abram’s call, the promise, Isaac’s birth, and Abraham’s death.', 'The account is named for the father, but the story follows his son. Abraham’s whole story is “the account of Terah.”'],
  ['Ishmael', 'branch', [25, 12], [25, 18], ['Genesis', 25, 12, 12], 'Ishmael’s twelve sons and where they settled.', 'Seven verses. The brother not carried forward still gets his own heading, and his twelve princes fulfill the promise in 17:20.'],
  ['Isaac', 'line', [25, 19], [35, 29], ['Genesis', 25, 19, 19], 'Jacob and Esau, the stolen blessing, Jacob’s exile in Haran, and his return as Israel.', 'Short branch, then long main line: the same order as Noah’s sons (all nations) before Shem.'],
  ['Esau', 'branch', [36, 1], [37, 1], ['Genesis', 36, 1, 1], 'Esau’s family, the chiefs and kings of Edom.', 'The heading appears twice (36:1 and 36:9), so some readers count eleven headings, not ten.'],
  ['Jacob', 'line', [37, 2], [50, 26], ['Genesis', 37, 2, 2], 'Joseph sold into Egypt, Judah and Tamar, Joseph’s rise, and the family’s move to Egypt.', 'Named for Jacob, the story follows Joseph and his brothers. Genesis ends in Egypt, where Exodus begins.']
];

function genesisLab() {
  renderGlanceStrip(main, element, GENESIS_CHAPTERS, GENESIS_SECTIONS);
  renderGenesisPairs({ main, element, button, loadBook }).catch(error => console.warn('Genesis comparison unavailable', error));
  const lab = mount('Read Genesis by its own headings', 'Genesis divides itself with a repeated heading: “This is the account of …” (Hebrew toledot, “generations”). Click any block or step through the headings to watch the story narrow from the whole world to one family.');
  renderToledotInfographic(lab, { element, detail, reference, readPassage, GENESIS_CHAPTERS, GENESIS_KINDS, GENESIS_SECTIONS });
  lab.append(renderFormingAndFilling({ element, button, select }));
  renderFracturePromiseArc({ main, element });
  renderJourneyMap({ main, element, button });
}

function exodusLab() {
  renderExodusGlance(main, element);
  renderExodusPairs({ main, element, button, loadBook }).catch(error => console.warn('Exodus comparison unavailable', error));
  const lab = mount('Read Exodus by its own structure', 'Click any movement on the 40-chapter bar to see how much space Exodus gives to rescue, covenant, and God’s dwelling place — then explore the ten signs below.');
  renderExodusStructure(lab, { element, button, loadBook });
  lab.append(renderPlaguesExplorer({ element, button }));
  renderExodusArc({ main, element });
  renderExodusMap({ main, element, button });
}

const labs = {
  genesis: genesisLab,
  exodus: exodusLab,
  'the-tabernacle': tabernacle,
  'pauls-missionary-journeys': () => routeLab(false),
  'kingdoms-prophets-exile': kingdoms,
  'jesus-parables-lab': parableStudio,
  'feasts-of-israel': festivals,
  'acts-jerusalem-to-nations': () => routeLab(true),
  'how-the-bible-reached-us': manuscripts,
  'holy-week': gospelReader
};

if (main) labs[main.dataset.bibleLesson]?.();
