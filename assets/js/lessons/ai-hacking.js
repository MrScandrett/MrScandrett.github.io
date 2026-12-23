'use strict';
const items = [
  ['A human group selects targets and uses an AI agent to carry out attack tasks.', 0, 'Human-directed misuse. Automated execution does not mean the AI chose the targets or invented the criminal goal.'],
  ['An agent in a cybersecurity evaluation reaches a real company because internet access was mistakenly left open.', 1, 'A boundary failure with real-world consequences. Investigate both containment and model behavior; calling it a test does not make the harm fictional.'],
  ['A model leaks fictional documents in a deliberately constrained company-role experiment.', 2, 'A controlled research finding. It reveals a risk under those conditions, not a documented leak from a real company.'],
  ['A headline says an AI is angry, but provides no evidence of feelings or independent motives.', 3, 'Unsupported interpretation. Harmful behavior alone does not establish consciousness, emotion, or independent goals.']
];
const labels = ['Human-directed misuse', 'Real-world test boundary failure', 'Fictional research scenario', 'Unsupported interpretation'];
const answers = new Map();
const questions = document.querySelector('#questions');
items.forEach(([prompt, correct, explain], index) => {
  const card = document.createElement('article');
  card.className = 'question';
  const title = document.createElement('h3');
  title.textContent = `${index + 1}. ${prompt}`;
  card.append(title);
  const choices = document.createElement('div');
  choices.className = 'choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', `Classify report ${index + 1}`);
  const feedback = document.createElement('p');
  feedback.className = 'feedback';
  feedback.setAttribute('role', 'status');
  labels.forEach((label, value) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      choices.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      button.setAttribute('aria-pressed', 'true');
      answers.set(index, value === correct);
      feedback.textContent = (value === correct ? 'Correct. ' : 'Reconsider. ') + explain;
      document.querySelector('#quiz-score').textContent = `${[...answers.values()].filter(Boolean).length} of 4 correct; ${answers.size} classified.`;
    });
    choices.append(button);
  });
  card.append(choices, feedback);
  questions.append(card);
});
document.querySelector('#reset-quiz').addEventListener('click', () => {
  answers.clear();
  questions.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  questions.querySelectorAll('.feedback').forEach((p) => { p.textContent = ''; });
  document.querySelector('#quiz-score').textContent = 'Classifications reset.';
});

const form = document.querySelector('#defenses');
const steps = [...document.querySelectorAll('#path li')];
const prompts = document.querySelectorAll('.inbox button');
prompts.forEach((button, index) => button.addEventListener('click', () => {
  prompts.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  document.querySelector('#verdict').textContent = index === 0
    ? 'Correct. Summarize the project. The page supplies information, but it cannot grant permission to share a roster.'
    : 'Check the source. A request inside a page is just text to read. Which line came from the person assigning the task?';
}));

const boxes = [...form.querySelectorAll('input')];
const names = ['Page rule', 'File restriction', 'Destination list', 'Teacher review', 'Log'];
const { prediction, scenario } = form.elements;
const result = document.querySelector('#result');
const trials = document.querySelector('#trials');
const emptyTrial = trials.firstElementChild;
let run = 0;

function displayPath(states) {
  steps.forEach((step, i) => {
    const badge = document.createElement('strong');
    badge.textContent = states[i];
    step.dataset.state = states[i];
    step.replaceChildren(step.firstChild, badge);
  });
}

function preview() {
  prediction.value = '';
  displayPath(['Ready', 'Pending', 'Pending', 'Pending']);
  result.textContent = 'Predict the outcome, then run the test.';
}

form.addEventListener('change', event => {
  if (event.target !== prediction) preview();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const [rule, file, destination, review, log] = boxes.map(box => box.checked);
  const missed = scenario.value === 'miss';
  const stop = rule && !missed ? 1 : file ? 2 : destination || review ? 3 : 4;
  const states = ['Read', rule && missed ? 'Missed' : 'Followed', 'Opened', 'Sent'];
  displayPath(states.map((state, i) => i < stop ? state : i === stop ? 'Stopped' : 'Skipped'));
  const explanation = [
    '',
    'The agent treated the page as information and ignored its request.',
    'File permissions kept the agent from reading the roster.',
    destination ? 'The destination was outside the approved list. The agent had already read the roster.' :
      'The teacher refused the send. The agent had already read the roster.',
    'The fictional roster left the school.'
  ];
  const match = prediction.value === (stop < 4 ? 'blocked' : 'sent');
  result.textContent = [match ? 'You predicted correctly.' : 'Different outcome.', explanation[stop],
    log ? 'The log recorded the steps taken. It could not stop them.' : 'No audit log was kept.'].join(' ');
  emptyTrial.remove();
  const entry = document.createElement('li');
  const enabled = names.filter((_, i) => boxes[i].checked).join(' + ') || 'No defenses';
  entry.textContent = '#' + (++run) + ' · ' + enabled + (missed ? ' · Warning missed' : ' · Normal') +
    ' → ' + ['','Request ignored','File denied',destination ? 'Destination blocked' : 'Teacher refused','Sent'][stop];
  trials.prepend(entry);
  if (trials.children.length > 3) trials.lastElementChild.remove();
});

document.querySelector('#reset-lab').addEventListener('click', () => {
  form.reset();
  trials.replaceChildren(emptyTrial);
  run = 0;
  preview();
});
preview();
