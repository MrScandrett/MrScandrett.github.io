/*
 * hud — keeps the stone slab, water bowl, sky dial and field notes in step
 * with the game. It reads game state and never changes it.
 */
import { nextObjective, canRide } from './game.js';
import {
  COUNTED,
  GEAR,
  covers,
  describeCreature,
  describeProp,
  holdings,
  packChanges,
  timeOfDay,
  tremorLabel,
} from './hud-model.js';

const byId = (id) => document.getElementById(id);
const FOOTFALL = 0.62; // seconds between a rex's steps

export function createHud({ sound }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slots = Object.fromEntries(
    [...document.querySelectorAll('[data-slot]')].map((slot) => [slot.dataset.slot, slot])
  );
  const counts = Object.fromEntries([...COUNTED, ...GEAR].map((key) => [key, byId(`stat-${key}`)]));
  const costs = [...document.querySelectorAll('[data-cost]')];
  const buttons = { camp: byId('btn-camp'), corral: byId('btn-corral'), ride: byId('btn-ride') };
  const ripples = [...document.querySelectorAll('#bowl .water i')];
  const prompt = byId('prompt');
  const log = byId('log');

  let portraits = {};
  let before = null;
  let built = { camp: false, corral: false };
  let won = false;
  let trust = null;
  let sinceStep = 0;
  let nextRipple = 0;
  let shownPortrait = null;

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function draw(canvas, kind) {
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (portraits[kind]) context.drawImage(portraits[kind], 0, 0);
  }

  function fillTrust(host, amount) {
    host.querySelector('i').style.width = `${amount}%`;
    setText(host.querySelector('b'), `Trust ${amount}`);
  }

  /** Lift a "+3" off the slot that changed. */
  function celebrate({ key, by }) {
    const slot = slots[key];
    const tag = document.createElement('span');
    tag.className = by > 0 ? 'gain' : 'gain is-loss';
    tag.setAttribute('aria-hidden', 'true');
    tag.textContent = GEAR.includes(key) ? 'Found!' : `${by > 0 ? '+' : '−'}${Math.abs(by)}`;
    slot.appendChild(tag);
    setTimeout(() => tag.remove(), 1300);
    if (calm.matches) return;
    slot.animate(
      [{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.09)' }, { transform: 'none' }],
      { duration: 340, easing: 'ease-out' }
    );
  }

  function sync(game) {
    const pack = holdings(game);
    if (before) {
      const changes = packChanges(before, pack);
      changes.forEach(celebrate);
      for (const { key, by } of changes) if (by > 0) sound.play(GEAR.includes(key) ? 'gear' : key);
    }
    before = pack;

    for (const key of ['wood', 'amber', 'ferns']) setText(counts[key], String(pack[key]));
    setText(counts.eggs, `${pack.eggs}/6`);
    for (const key of GEAR) setText(counts[key], pack[key] ? 'Found' : '—');
    for (const [key, slot] of Object.entries(slots)) slot.classList.toggle('is-empty', !pack[key]);

    const { camp, corral } = game.world.buildings;
    const now = { camp: Boolean(camp), corral: Boolean(corral) };
    if ((now.camp && !built.camp) || (now.corral && !built.corral)) sound.play('build');
    built = now;
    for (const tag of costs) tag.classList.toggle('is-short', !covers(tag.dataset.cost, pack));
    buttons.camp.disabled = now.camp || pack.wood < 20;
    buttons.corral.disabled = now.corral || pack.wood < 10 || pack.amber < 5;
    buttons.ride.disabled = !canRide(game);
    for (const key of ['camp', 'corral']) {
      buttons[key].classList.toggle('is-built', now[key]);
      setText(buttons[key].querySelector('.what'), now[key] ? `${key === 'camp' ? 'Camp' : 'Corral'} built` : `Build ${key}`);
    }

    setText(byId('objective'), nextObjective(game));
    if (game.won && !won) sound.play('triumph');
    won = game.won;
  }

  function companion(game) {
    const card = byId('mate');
    card.hidden = !game.trike;
    if (!game.trike) return;
    setText(byId('stat-trike'), game.trikeName ?? 'Unnamed');
    setText(byId('mate-state'), game.corralled ? 'Safe in the corral' : 'At your side');
    fillTrust(card.querySelector('.trust'), Math.round(game.trike.trust));
  }

  function inspect(target, trikeName, touch) {
    const card = target && (target.creature ? describeCreature(target.creature, trikeName) : describeProp(target.prop));
    prompt.hidden = !card;
    document.body.classList.toggle('has-target', Boolean(card));
    if (!card) {
      trust = null;
      return;
    }
    prompt.classList.toggle('is-danger', Boolean(card.danger));
    setText(byId('prompt-name'), card.name);
    setText(byId('prompt-note'), card.note ?? '');
    setText(byId('prompt-action'), card.passive ? card.action : `${touch ? 'Tap' : 'E'} · ${card.action}`);

    const portrait = byId('prompt-portrait');
    portrait.hidden = !card.portrait;
    if (card.portrait && card.portrait !== shownPortrait) {
      shownPortrait = card.portrait;
      draw(portrait, card.portrait);
    }

    const bar = byId('prompt-trust');
    const known = typeof card.trust === 'number';
    bar.hidden = !known;
    if (known) {
      if (trust !== null && card.trust >= trust + 5) sound.play('trust');
      trust = card.trust;
      fillTrust(bar, card.trust);
    } else {
      trust = null;
    }
  }

  function sky(turn, day, raining) {
    const time = timeOfDay(turn);
    byId('sky-wheel').style.transform = `rotate(${turn}turn)`;
    document.body.classList.toggle('is-night', time === 'night');
    byId('sky').classList.toggle('is-raining', raining);
    setText(byId('sky-label'), `Day ${day} · ${raining ? 'rain' : time}`);
    byId('sky').setAttribute('aria-label', `Day ${day}, ${time}${raining ? ', raining' : ''}`);
  }

  /** Called every frame; each rex step sends one ring across the bowl. */
  function feel(strength, delta) {
    sinceStep += delta;
    if (sinceStep < FOOTFALL) return;
    sinceStep = 0;
    const bowl = byId('bowl');
    setText(byId('bowl-label'), tremorLabel(strength));
    bowl.classList.toggle('is-alarmed', strength >= 0.75);
    bowl.style.setProperty('--tremor', strength.toFixed(2));
    if (strength <= 0) return;
    sound.play('step', strength);
    if (calm.matches) return;
    ripples[nextRipple].animate(
      [
        { transform: 'scale(0.1)', opacity: 0.3 + strength * 0.7 },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration: 1500, easing: 'ease-out' }
    );
    nextRipple = (nextRipple + 1) % ripples.length;
  }

  function hurt() {
    sound.play('hurt');
    byId('hurt').animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.08 }, { opacity: 0 }], { duration: 1100 });
    if (calm.matches) return;
    byId('panel').animate(
      [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translate(${x}px, ${-x / 2}px)` })),
      { duration: 420 }
    );
  }

  function note(message) {
    if (!message) return;
    const line = document.createElement('div');
    line.textContent = message;
    log.appendChild(line);
    while (log.childElementCount > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }

  function setPortraits(next) {
    portraits = next;
    draw(byId('mate-portrait'), 'triceratops');
    draw(byId('name-portrait'), 'triceratops');
  }

  return { companion, feel, hurt, inspect, note, setPortraits, sky, sync };
}
