import { TOOLBOX } from './tools.mjs';

const draw = ['brush', 'eraser', 'bucket', 'shape', 'eyedropper', 'move', 'hand', 'zoom'];
const create = [...draw, 'type', 'crop', 'gradient'];
const basics = 'new open files scanDrawing save export quickPng close undo redo newLayer zoomIn zoomOut fit maximize shortcuts about deselect';
const projects = basics + ' place sticker cut copy paste transform dup deleteLayer raise lower missions';
export const WORKSPACES = {
  Draw: { hint: 'K–2 · Paint and shapes', tools: draw, commands: basics },
  Create: { hint: '3–5 · Text, stickers and crop', tools: create, commands: projects },
  Design: { hint: '6–8 · Selections and masks', tools: [...create, 'marquee', 'ellipse', 'lasso', 'wand'],
    commands: projects + ' addMask maskFromSel invertMask removeBg fx newAdjust selectAll invertSel subject colorRange filter actual toggleSnap' },
  Studio: { hint: '9–12+ · All tools', tools: TOOLBOX.flat() }
};

export function groupsFor(name) {
  const tools = WORKSPACES[name].tools;
  return TOOLBOX.map(group => group.filter(id => tools.includes(id))).filter(group => group.length);
}

export function menusFor(name, menus) {
  const commands = WORKSPACES[name].commands?.split(' ');
  if (!commands) return menus;
  const result = {};
  for (const [title, items] of Object.entries(menus)) {
    const visible = [];
    for (const item of items) {
      if (item === '-') {
        if (visible.length && visible.at(-1) !== '-') visible.push(item);
      } else if (commands.includes(item[1])) visible.push(item);
    }
    if (visible.at(-1) === '-') visible.pop();
    if (visible.length) result[title] = visible;
  }
  return result;
}
