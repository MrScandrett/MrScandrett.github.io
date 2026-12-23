/* templates.mjs — starting points for a new Writer document. */

const lines = (...html) => html.join('');
const title = (text) => `<p class="of-title">${text}</p>`;
const blank = '<p><br></p>';

export const TEMPLATES = [
  {
    name: 'Blank page',
    title: 'Untitled document',
    html: blank
  },
  {
    name: 'Lab report',
    title: 'Lab report',
    html: lines(title('Lab title'), '<p>Name · Class · Date</p>',
      '<h1>Question</h1><p>What are you trying to find out?</p>',
      '<h1>Hypothesis</h1><p>If … then … because …</p>',
      '<h1>Materials</h1><ul><li>Item and amount</li></ul>',
      '<h1>Procedure</h1><ol><li>First step</li><li>Second step</li></ol>',
      '<h1>Data</h1><table><tbody><tr><th>Trial</th><th>What you changed</th><th>What you measured</th></tr><tr><td>1</td><td><br></td><td><br></td></tr><tr><td>2</td><td><br></td><td><br></td></tr><tr><td>3</td><td><br></td><td><br></td></tr></tbody></table>',
      '<h1>Conclusion</h1><p>Was your hypothesis supported? Quote your own numbers.</p>')
  },
  {
    name: 'Essay',
    title: 'Essay',
    html: lines('<p>Your name<br>Teacher<br>Class<br>Date</p>', '<p class="of-title" style="text-align:center">A title that makes a claim</p>',
      '<p>Introduction: hook the reader, give the background, then state your thesis in one sentence.</p>',
      '<p>Body paragraph: one reason, its evidence, and why the evidence matters.</p>',
      '<p>Body paragraph: your next reason.</p>',
      '<p>Body paragraph: answer the strongest objection.</p>',
      '<p>Conclusion: what should the reader now believe or do?</p>',
      '<h2>Works cited</h2><p>Author. “Title.” Website, date, address.</p>')
  },
  {
    name: 'Letter',
    title: 'Letter',
    html: lines('<p>Your name<br>Your school</p>', '<p>Date</p>', '<p>Recipient’s name<br>Organization</p>',
      '<p>Dear …,</p>', '<p>Say why you are writing in the first sentence.</p>',
      '<p>Give the details they need to say yes.</p>', '<p>Say what happens next and thank them.</p>',
      '<p>Sincerely,</p>', blank, '<p>Your name</p>')
  },
  {
    name: 'Meeting notes',
    title: 'Meeting notes',
    html: lines(title('Meeting notes'), '<p>Date · People here</p>',
      '<h1>Goal</h1><p>What this meeting has to decide.</p>',
      '<h1>Discussion</h1><ul><li>Point</li></ul>',
      '<h1>Decisions</h1><ul><li>What was decided</li></ul>',
      '<h1>Next steps</h1><table><tbody><tr><th>Task</th><th>Who</th><th>By when</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table>')
  },
  {
    name: 'Résumé',
    title: 'Résumé',
    html: lines(title('Your Name'), '<p class="of-subtitle">email · phone · town</p>',
      '<h2>Goal</h2><p>The job, program or team you want, and what you bring to it.</p>',
      '<h2>Experience</h2><h3>Role · Place · Dates</h3><ul><li>Something you did and what changed because of it</li></ul>',
      '<h2>Projects</h2><ul><li>Name: what you built and the tools you used</li></ul>',
      '<h2>Skills</h2><ul><li>Skill</li></ul>',
      '<h2>Education</h2><p>School · Grade or graduation year</p>')
  }
];
