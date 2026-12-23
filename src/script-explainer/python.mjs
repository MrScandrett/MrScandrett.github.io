// Illustrative traces deliberately use different inputs from prediction exercises.
const rules = {
  '+=': ['Add to the current value.', 'score += 1 adds one point.', 'score += 2 awards two points.'],
  '-=': ['Subtract from the current value.', 'x -= 5 moves left.', 'x += 5 moves right.'],
  state: ['Store the active state.', 'An event can move Idle to Running.', 'Change the initial value to start in a different state.'],
  TRANSITIONS: ['Look up destinations by state and event.', 'Idle → start → Running', 'Change the destination to redirect that event.'],
  global: ['Let this function update the outer variable.', 'global state shares the current state.', 'Without it an assignment makes state local here.'],
  get: ['Look up a dictionary key.', 'get(event) finds the destination.', 'A missing key returns None unless a default is supplied.'],
  tick: ['Limit the frame rate and measure elapsed milliseconds.', 'tick(60) targets at most 60 frames per second.', 'tick(30) gives each frame about twice as much time.'],
  dt: ['Elapsed time in seconds used for movement.', '300 pixels/s × 0.01 s = 3 pixels.', 'At 0.02 s the same speed moves 6 pixels.'],
  get_pressed: ['Read the current key states.', 'A held key can move the paddle every frame.', 'A single keydown event only signals the press.'],
  Rect: ['Define a rectangular area.', 'Rect(10, 20, 80, 16) starts at (10, 20).', 'Double 80 to 160 to widen it.'],
  colliderect: ['Test whether two rectangles overlap.', 'Overlapping areas return True.', 'Edges that only touch return False.'],
  flip: ['Show the completed frame.', 'Draw first, then display.', 'Skip this call and the new drawing may never appear.'],
  running: ['This flag controls the game loop.', 'True allows another frame.', 'False stops the loop at the next test.'],
  '=': ['Binds the name on the left to the value on the right.', 'steps = 8 stores 8.', 'steps == 8 asks a question instead of storing a value.'],
  '==': ['Checks whether two values are equal.', '8 == 8 → True', '8 == 9 → False'],
  '>=': ['Tests a lower limit, including the boundary.', '8 >= 8 → True', '8 > 8 → False'],
  '<': ['Checks for a strictly smaller value.', '7 < 8 → True', '8 < 8 → False'],
  '>': ['Checks for a strictly larger value.', '9 > 8 → True', '8 > 8 → False'],
  if: ['Tests whether to run the next indented block.', 'if steps >= 8 runs at 8.', 'At 7 Python skips that block.'],
  elif: ['Tests another condition only if earlier branches failed.', 'After a failed if, elif can run.', 'A separate if would test again even after a match.'],
  else: ['Runs the fallback when earlier conditions fail.', 'A false if leads here.', 'Remove the fallback and a failed test can skip all branches.'],
  for: ['Takes one value at a time from the sequence after in.', 'for n in [8, 9] visits 8 then 9.', 'Add 10 and the body runs once more.'],
  while: ['Repeats the body while the test stays true.', 'while n < 8 checks before each pass.', 'At 8 the loop stops. Using <= includes 8.'],
  range: ['Supplies integers up to, but excluding, the stop value.', 'range(2) → 0, 1', 'range(2, 5) → 2, 3, 4'],
  print: ['Displays the values inside the parentheses.', 'print(8 + 1) shows 9.', 'print("8 + 1") shows the text 8 + 1.'],
  def: ['Defines a function for later calls.', 'def triple(n): names the input n.', 'Add a second required input and callers must supply it.'],
  return: ['Ends this call and sends a value back to the caller.', 'return n + 2 sends back 10 for n = 8.', 'Printing instead displays 10 and falling off the end returns None.'],
  '*': ['Multiplies these operands.', '8 * 2 → 16', '8 * 3 → 24']
};

export function pythonHints(source) {
  const hints = new Map();
  let offset = 0;
  for (const line of source.split('\n')) {
    const block = line.match(/^(\s*)(if|elif|else|for|while|def)\b/);
    for (const match of line.matchAll(/#.*|"(?:\\.|[^"\\])*(?:"|$)|'(?:\\.|[^'\\])*(?:'|$)|\w+|==|>=|<=|!=|\*\*|[+-]=|[=<>:*]/g)) {
      const word = match[0], start = offset+match.index;
      let rule = Object.hasOwn(rules,word) && rules[word];
      if (word==='get' && line.slice(0,match.index).endsWith('pygame.event.')) rule=['Fetch and remove pending events.', 'Read clicks and quit requests each frame.', 'Skip polling and the game can miss the request to close.'];
      let related;
      if (block && (word===block[2] || (word===':' && /^\s*(?:#.*)?$/.test(line.slice(match.index+1))))) {
        let end = offset + line.length;
        for (const child of source.slice(end+1).split('\n')) {
          if (child.trim() && child.search(/\S/) <= block[1].length) break;
          end += 1+child.length;
        }
        related = [offset,end];
        if (word===':') rule = ['Starts the indented body of this '+block[2]+' statement.', 'Indentation groups the lines that belong together.', 'Remove the colon and Python reports a syntax error.'];
      }
      if (rule) hints.set(start,{word,note:rule.slice(0,2),change:rule[2],related});
    }
    offset += line.length+1;
  }
  return hints;
}
