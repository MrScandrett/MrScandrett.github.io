const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const INSTRUMENTS = {
  piano: 'Grand Piano', ePiano: 'Electric Piano', organ: 'Organ', pluck: 'Guitar Pluck',
  bass: 'Bass', strings: 'Strings', pad: 'Warm Pad', synth: 'Synth Lead',
  'analog-mono': 'Amber Ladder Mono', 'vintage-poly': 'Cobalt-60 Poly', 'retro-fm': 'Crystal-7 FM',
  'semi-modular': 'Patch-20 Modular', chiptune: 'Pixel-8 Chip',
  violin: 'Violin', viola: 'Viola', cello: 'Cello', contrabass: 'Double Bass',
  sax: 'Saxophone', flute: 'Flute', oboe: 'Oboe', clarinet: 'Clarinet', bassoon: 'Bassoon',
  horn: 'French Horn', trumpet: 'Trumpet', harp: 'Harp', xylophone: 'Xylophone', drums: 'Drum Kit',
};
const snapOptions = [['bar', 'Bar'], [1, 'Beat'], [0.5, '1/8'], [0.25, '1/16'], [0, 'Off']];
const gridOptions = [[1, '1/4'], [0.5, '1/8'], [0.25, '1/16'], [0.125, '1/32'], [1 / 3, '1/8 triplet'], [1 / 6, '1/16 triplet']];
const DOCK_TABS = [
  ['tools', 'Channel', 'Add instruments, EQ, and learning tools to a channel'],
  ['edit', 'Edit', 'Piano roll or audio clip editor for the selected clip'],
  ['play', 'Play', 'On-screen keyboard and drum pads for the armed track'],
  ['mix', 'Mix', 'Volume, pan, mute, solo and level meters for every track'],
  ['fx', 'FX', 'Channel effects (EQ, compressor) for one track'],
];
// Drum pads in a 4×3 grid: hands on the bottom row like a pad controller.
const PADS = [[49, 'Crash'], [51, 'Ride'], [46, 'Open Hat'], [56, 'Cowbell'],
  [48, 'High Tom'], [47, 'Mid Tom'], [41, 'Low Tom'], [42, 'Closed Hat'],
  [36, 'Kick'], [38, 'Snare'], [39, 'Clap'], [37, 'Rim']];
const instrumentOptions = (sel) => Object.keys(INSTRUMENTS).map((k) => `<option value="${k}"${k === sel ? ' selected' : ''}>${INSTRUMENTS[k]}</option>`).join('');
function mountStudio(root, LOOPS, TEMPLATES) {

root.innerHTML = `
  <div class="daw-workflow"><strong>Make a song in layers</strong><span>1. Choose a channel and sound → 2. Arm ● and record → 3. Add another layer → 4. Mix and export</span></div>
  <div class="daw-bar daw-transport" role="toolbar" aria-label="Transport">
    <div class="daw-group daw-transport-btns">
      <button type="button" class="daw-btn" data-act="home" aria-label="Back to start" title="Back to start (Home)">⏮</button>
      <button type="button" class="daw-btn daw-play" data-act="play" aria-label="Play" title="Play / pause (Space)">▶</button>
      <button type="button" class="daw-btn" data-act="stop" aria-label="Stop" title="Stop (press twice to go back to the start)">⏹</button>
      <button type="button" class="daw-btn daw-rec" data-act="record" aria-label="Record" title="Start recording on the armed track">⏺ Record</button>
      <button type="button" class="daw-btn daw-toggle daw-studio-btn" data-act="studio" aria-pressed="false" aria-label="Full-screen studio" title="Full-screen studio (Ctrl/⌘+Shift+F)">⛶ <span>Expand</span></button>
    </div>
    <div class="daw-group daw-lcd-capsule">
      <div class="daw-lcd" aria-live="off">
        <span class="daw-lcd-state" data-ref="transport-state">Stopped</span>
        <span class="daw-lcd-pos" title="Bar · beat · sixteenth" data-ref="pos">1.1.1</span>
        <span class="daw-lcd-time" data-ref="time">0:00.0</span>
      </div>
      <label class="daw-field"><span>Tempo</span><input type="number" data-ref="bpm" min="40" max="240" step="1" aria-label="Tempo in beats per minute"></label>
      <label class="daw-field"><span>Meter</span>
        <select data-ref="sig" aria-label="Time signature"><option>4/4</option><option>3/4</option><option>2/4</option><option>5/4</option><option>6/8</option><option>9/8</option><option>12/8</option><option>5/8</option><option>7/8</option></select>
      </label>
    </div>
    <div class="daw-group daw-mode-toggles">
      <button type="button" class="daw-btn daw-toggle" data-act="loop" aria-pressed="false" title="Loop the region on the ruler (drag across the ruler to set it)">Loop</button>
      <button type="button" class="daw-btn daw-toggle" data-act="metronome" aria-pressed="false" title="Metronome click">Click</button>
      <button type="button" class="daw-btn daw-toggle" data-act="countin" aria-pressed="true" title="One bar of clicks before recording starts">Count-in</button>
      <button type="button" class="daw-btn daw-toggle" data-act="punch" aria-pressed="false" title="Record only between the loop markers (set the loop region first)">Punch</button>
    </div>
    <div class="daw-group daw-master-cluster">
      <label class="daw-field daw-master"><span>Master</span><input type="range" data-ref="master" min="0" max="1.2" step="0.01" aria-label="Master volume"><span class="daw-meter" aria-hidden="true"><i data-ref="meter"></i></span></label>
    </div>
  </div>
  <div class="daw-input" data-ref="input" aria-label="Live input">
    <div class="daw-input-title"><strong data-ref="input-name">Input</strong><span data-ref="input-state">Arm a track to play or record</span></div>
    <div class="daw-input-level" role="meter" aria-label="Microphone input level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-ref="input-level"><i data-ref="input-meter"></i></div>
    <label class="daw-field daw-input-channel">Mic input <select data-ref="input-channel" aria-label="Microphone input channel"><option value="mono1">Mono 1</option><option value="mono2">Mono 2</option><option value="stereo">Stereo 1/2</option></select></label>
    <button type="button" class="daw-btn daw-toggle" data-act="monitor" aria-pressed="false" disabled>Hear mic</button>
    <span class="daw-input-help">For one microphone, choose its input number. Stereo preserves two distinct inputs. Use headphones when hearing your mic.</span>
  </div>
  <details class="daw-region"><summary>Loop &amp; seek</summary><div class="daw-region-body"><div class="daw-bar" aria-label="Loop and navigation">
    <label class="daw-field">Position (beat)<input type="number" data-position min="1" step="0.25" value="1"></label>
    <label class="daw-field">Loop from (beat)<input type="number" data-loop-bound="start" min="1" step="0.25" value="1"></label>
    <label class="daw-field">Loop to (beat)<input type="number" data-loop-bound="end" min="1.25" step="0.25" value="17"></label>
    <span class="daw-note">End beat is exclusive. Recording makes one continuous take.</span>
  </div>
  <div class="daw-bar daw-markers" aria-label="Song sections">
    <button type="button" class="daw-btn" data-act="add-marker" title="Mark a section (verse, chorus…) at the playhead">＋ Marker at playhead</button>
    <div class="daw-marker-list" data-marker-list></div>
  </div></div></details>
  <details class="daw-file-tools" open>
  <summary>Tracks &amp; files</summary>
  <div class="daw-bar daw-files" role="toolbar" aria-label="Tracks and files">
    <div class="daw-group">
      <div class="daw-menu-wrap">
        <button type="button" class="daw-btn" data-menu="add" aria-haspopup="true" aria-expanded="false">＋ Track</button>
        <div class="daw-menu" data-menu-panel="add" hidden>
          <p class="daw-menu-label">Instrument track (MIDI)</p>
          ${Object.keys(INSTRUMENTS).map((k) => `<button type="button" data-act="add-instrument" data-instrument="${k}">${INSTRUMENTS[k]}</button>`).join('')}
          <p class="daw-menu-label">Audio track</p>
          <button type="button" data-act="add-audio">🎙 Audio (mic or files)</button>
          <p class="daw-menu-label">Loop library (adds a clip at the playhead, in the song's key)</p>
          ${Object.entries(LOOPS).map(([id, l]) => `<button type="button" data-act="loop-insert" data-loop="${id}">${esc(l.name)}</button>`).join('')}
        </div>
      </div>
      <button type="button" class="daw-btn" data-act="new-clip">Add note clip</button>
      <button type="button" class="daw-btn" data-act="import" title="Import audio files, MIDI files or a saved project — or drag them onto the tracks">⤓ Import</button>
      <div class="daw-menu-wrap">
        <button type="button" class="daw-btn" data-menu="export" aria-haspopup="true" aria-expanded="false">⤒ Export</button>
        <div class="daw-menu" data-menu-panel="export" hidden>
          <button type="button" data-act="export-mix">Song mix (.wav)</button>
          <button type="button" data-act="export-loop">Loop region mix (.wav)</button>
          <button type="button" data-act="export-stems">Stems — one WAV per track (.zip)</button>
          <button type="button" data-act="export-midi">MIDI notes (.mid)</button>
          <button type="button" data-act="bounce">Bounce selected track to audio</button>
          <button type="button" data-act="export-normalize" aria-pressed="false">Normalize mixes to −14 LUFS: off</button>
        </div>
      </div>
      <div class="daw-menu-wrap">
        <button type="button" class="daw-btn" data-menu="project" aria-haspopup="true" aria-expanded="false">Project</button>
        <div class="daw-menu" data-menu-panel="project" hidden>
          <button type="button" data-act="new">New song</button>
          ${Object.entries(TEMPLATES).map(([id, t]) => `<button type="button" data-act="template" data-template="${id}">New ${esc(t.name)} song (template)</button>`).join('')}
          <button type="button" data-act="open">Open project (.mlab.zip)…</button>
          <button type="button" data-act="save">Save project (.mlab.zip)</button>
          <button type="button" data-act="share-link">Copy share link (notes &amp; mix, no audio)</button>
        </div>
      </div>
      <label class="daw-field daw-name"><span>Song</span><input type="text" data-ref="name" maxlength="60" aria-label="Song name"></label>
    </div>
    <div class="daw-group daw-history-tools">
      <button type="button" class="daw-btn" data-act="undo" aria-label="Undo" title="Undo (Ctrl/⌘+Z)">↶</button>
      <button type="button" class="daw-btn" data-act="redo" aria-label="Redo" title="Redo (Ctrl/⌘+Shift+Z)">↷</button>
      <label class="daw-field"><span>Snap</span>
        <select data-ref="snap" aria-label="Snap clips to">${snapOptions.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
      </label>
      <button type="button" class="daw-btn" data-act="zoom-out" aria-label="Zoom out">−</button>
      <button type="button" class="daw-btn" data-act="zoom-in" aria-label="Zoom in">＋</button>
    </div>
  </div>
  </details>
  <div class="daw-scroll" data-ref="scroll" tabindex="0" aria-label="Tracks timeline. Space plays, Delete removes the selected clip.">
    <div class="daw-tracks" data-ref="tracks"></div>
    <div class="daw-drop" aria-hidden="true">Drop audio, MIDI or a project file</div>
  </div>
  <div class="daw-dock">
    <div class="daw-tabs" role="tablist" aria-label="Studio panels">
      ${DOCK_TABS.map(([id, label, title]) => `<button type="button" role="tab" class="daw-tab" id="daw-tab-${id}" data-tab="${id}" aria-controls="daw-panel-${id}" aria-selected="false" tabindex="-1" title="${title}">${label}</button>`).join('')}
    </div>
    <section class="daw-panel daw-channel" role="tabpanel" id="daw-panel-tools" aria-labelledby="daw-tab-tools" data-ref="tools"></section>
    <div class="daw-panel daw-editor" role="tabpanel" id="daw-panel-edit" aria-labelledby="daw-tab-edit" data-ref="editor"></div>
    <div class="daw-panel daw-play" role="tabpanel" id="daw-panel-play" aria-labelledby="daw-tab-play" data-ref="play" hidden></div>
    <div class="daw-panel daw-mixer" role="tabpanel" id="daw-panel-mix" aria-labelledby="daw-tab-mix" data-ref="mixer" hidden></div>
    <section class="daw-panel daw-effects" role="tabpanel" id="daw-panel-fx" aria-labelledby="daw-tab-fx" data-ref="effects" hidden></section>
  </div>
  <div class="daw-ready" data-ref="ready" role="region" aria-label="Exported file" hidden></div>
  <p class="daw-status" data-ref="status" role="status" aria-live="polite"></p>
  <input type="file" aria-label="Import audio, MIDI or a saved project" data-ref="file" multiple accept="audio/*,audio/midi,audio/x-midi,application/zip,.wav,.mp3,.ogg,.m4a,.flac,.aif,.aiff,.mid,.midi,.zip" hidden>
`;
}

export { esc, INSTRUMENTS, gridOptions, DOCK_TABS, PADS, instrumentOptions, mountStudio };
