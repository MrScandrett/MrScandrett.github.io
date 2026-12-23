/*
 * touch-pad — a bone ring to walk with and four stones to act with.
 * It fills the same `keys` set the keyboard does, so movement has one path.
 */
import { stickKeys } from './hud-model.js';

const WALK_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];

export function enableTouchPad({ keys, actions }) {
  const root = document.getElementById('touch-pad');
  const stick = document.getElementById('stick');
  const knob = stick.querySelector('i');
  let finger = null;

  root.hidden = false;
  document.body.classList.add('has-touch');

  function steer(x, y) {
    WALK_KEYS.forEach((code) => keys.delete(code));
    stickKeys(x, y).forEach((code) => keys.add(code));
    const reach = Math.max(1, Math.hypot(x, y));
    knob.style.transform = `translate(${(x / reach) * 55}%, ${(y / reach) * 55}%)`;
  }

  function follow(event) {
    const box = stick.getBoundingClientRect();
    steer(
      (event.clientX - box.left - box.width / 2) / (box.width / 2),
      (event.clientY - box.top - box.height / 2) / (box.height / 2)
    );
  }

  stick.addEventListener('pointerdown', (event) => {
    if (finger !== null) return;
    event.preventDefault();
    finger = event.pointerId;
    stick.setPointerCapture(finger);
    follow(event);
  });
  stick.addEventListener('pointermove', (event) => {
    if (event.pointerId === finger) follow(event);
  });
  const letGo = (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    steer(0, 0);
  };
  stick.addEventListener('pointerup', letGo);
  stick.addEventListener('pointercancel', letGo);

  for (const button of root.querySelectorAll('[data-touch]')) {
    const name = button.dataset.touch;
    button.addEventListener('contextmenu', (event) => event.preventDefault());
    if (name !== 'run') {
      button.addEventListener('click', () => actions[name]());
      continue;
    }
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const running = !keys.has('ShiftLeft');
      if (running) keys.add('ShiftLeft');
      else keys.delete('ShiftLeft');
      button.setAttribute('aria-pressed', String(running));
    });
  }
}
