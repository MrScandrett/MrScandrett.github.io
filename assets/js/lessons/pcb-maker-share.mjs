import { exportBoardSVG, fabricationReview, generateBOMCSV } from './pcb-maker-engine.js';
import { projectFile } from './pcb-maker-shell.mjs';

export function shareCopy(project, models) {
  const missing = (project.shells || []).find(part => !models.has(part.asset));
  if (missing) throw new Error('Missing enclosure model '+missing.name+'. Restore or remove it in Shell before sharing.');
  const slug = project.board.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70) || 'board';
  return { slug, name:slug+'.pcb.json', json:projectFile(project,models) };
}

export function classroomFiles(project, models, note = '', copy = shareCopy(project,models)) {
  const {slug,name,json} = copy;
  return {
    'README.txt': [
      project.board.title+' · Rev '+project.board.rev,
      'Extract this folder. In the latest PCB Maker, choose Open and select '+name+'.',
      'Older releases may substitute parts. Check the footprint names before editing.',
      'The SVG is a board preview. The parts list and preflight are snapshots for review.',
      'Use Export in PCB Maker for manufacturing files.',
      note.trim() ? '\nProject notes\n'+note.trim() : '',
    ].join('\n'),
    [name]:json,
    [slug+'-Board.svg']:exportBoardSVG(project),
    [slug+'-Parts.csv']:generateBOMCSV(project),
    [slug+'-Preflight.txt']:fabricationReview(project).report,
  };
}
