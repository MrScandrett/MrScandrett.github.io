// Curated teaching examples. Skip strings and comments, keep offsets into the original source.
const common = {
  '+=': ['Add and store the result.', 'With x = 3, x += 2 gives 5.', 'Subtracting 2 would give 1.'],
  '-=': ['Subtract and store the result.', 'With x = 5, x -= 2 gives 3.', 'x += 2 gives 7.'],
  '=': ['Store the value on the right in the name on the left.', 'score = 3 sets the score.', 'score == 3 tests it instead.'],
  '==': ['Compare two values.', '3 == 3 is true.', '3 == 4 is false.'],
  '<': ['Test a strict upper bound.', '4 < 5 passes.', '5 < 5 fails. Use <= to include 5.'],
  '>': ['Check for a larger value.', '6 > 5 passes.', '5 > 5 fails. Use >= to include 5.'],
  '&&': ['Both conditions must pass.', 'A collision needs overlap on both axes.', 'Using || would accept either axis alone.'],
  '||': ['Either condition can pass.', 'Left arrow or A can trigger a move.', 'Using && requires both keys.'],
  '!': ['Reverse a truth test.', '!true gives false.', 'Remove ! to keep the original result.'],
  if: ['Run the following branch only when its test passes.', 'if (score > 5) skips 5.', 'Use >= to include 5.'],
  else: ['Take the other branch when the test fails.', 'A missed target can reset a streak.', 'Remove this branch and a miss leaves the streak alone.'],
  for: ['Repeat a block with a counter or sequence.', 'A counter from 0 through 3 visits four items.', 'Stopping before 3 visits only three.'],
  return: ['End this function call and send a result back.', 'return n * 2 gives 8 for 4.', 'return n + 2 gives 6 for 4.'],
  currentState: ['Remember which state is active between events.', 'A start event can move Idle to Running.', 'Change the starting state and the first event may follow a different rule.'],
  handleEvent: ['Process one incoming event using the current state.', 'Look for a matching transition.', 'Without a match this machine keeps its state.'],
  '.': ['Access a member of the object on the left.', 'player.x reads horizontal position.', 'player.y reads vertical position.']
};
const js = {
  document: ['The current web page as an object.', 'document.querySelector searches the page.', 'Calling querySelector on a section limits the search to its descendants.'],
  getElementById: ['Look up one element by its ID.', 'getElementById("game") looks for id="game".', 'Include a # here and you look for an ID containing that symbol.'],
  '++': ['Increase the variable by one.', 'After i++ a counter at 2 becomes 3.', 'Use i += 2 to skip every other index.'],
  '!==': ['Check for a different value or type.', '3 !== "3" is true.', '3 !== 3 is false.'],
  '[]': ['Create an empty array.', 'Its length starts at 0.', 'Add an item and length becomes 1.'],
  const: ['Declare a name that cannot be reassigned.', 'const score = 0 keeps that binding fixed.', 'Use let if score needs to change.'],
  let: ['Declare a variable you can reassign.', 'let score = 0 starts at zero.', 'With const, assigning a new score throws an error.'],
  function: ['Define a reusable set of instructions.', 'The parentheses name its inputs.', 'Calling it twice runs its body twice.'],
  '===': ['Compare value and type without conversion.', '3 === 3 is true.', '3 === "3" is false.'],
  '=>': ['Create a function from inputs on the left and a body on the right.', 'n => n + 1 sends 3 to 4.', 'n => n * 2 sends 3 to 6.'],
  '?.': ['Stop this lookup if the current state has no entry.', 'A missing entry gives undefined.', 'Direct indexing into undefined throws an error.'],
  TRANSITIONS: ['Look up destinations by state and event.', 'Idle → start → Running', 'Change the destination to Paused and start now leads there.'],
  querySelector: ['Find the first matching page element.', '#start looks for an ID.', '.start looks for a class. No match gives null.'],
  querySelectorAll: ['Collect all matching elements.', '.card finds every card.', '.card.featured keeps only cards with both classes.'],
  addEventListener: ['Register a function to run when an event arrives.', 'click waits for activation.', 'input reacts to edits as you type.'],
  textContent: ['Read or replace the text inside an element.', 'Assign "Hello" to display it.', 'Assign an empty string to clear the content.'],
  forEach: ['Run a function for each item.', 'Three cards give three calls.', 'An empty list gives no calls.'],
  includes: ['Check whether a value occurs in the collection or text.', '"cat".includes("at") is true.', 'Searching for "AT" fails because case matters.'],
  hidden: ['Control whether this element is hidden.', 'true hides the card.', 'false removes the hidden flag.'],
  length: ['Read a count.', '[4, 7].length is 2.', 'Add another item and it becomes 3.'],
  some: ['Check whether any item passes a test.', 'One occupied cell is enough for a match.', 'An empty array returns false.'],
  push: ['Append to the end of an array.', '[1, 2] gains 3 at the end.', 'unshift adds to the front.'],
  unshift: ['Insert at the front of the array.', 'Add the new head before the body.', 'push would add it at the tail.'],
  pop: ['Remove the last item.', 'Dropping the tail keeps the snake the same length after adding a head.', 'Skip this after eating to grow.'],
  tickMs: ['Time between steps in milliseconds.', '150 ms gives about 6.7 steps per second.', '75 ms doubles the pace.'],
  boardSize: ['Number of cells along one side.', '20 × 20 gives 400 cells.', '10 × 10 gives 100 larger cells on the same canvas.'],
  requestAnimationFrame: ['Ask the browser to call a function before a repaint.', 'Request again each frame to keep moving.', 'Without another request the animation stops.'],
  getContext: ['Get drawing tools for this canvas.', '"2d" gives a flat drawing surface.', 'An unsupported context returns null.'],
  fillRect: ['Paint a rectangle at x, y with a width and height.', 'fillRect(5, 8, 20, 10)', 'Double 20 to 40 to widen it.'],
  collides: ['Test whether two boxes overlap.', 'All four edge tests must pass.', 'Strict comparisons exclude edges that only touch.']
};
const arduino = {
  scaleReading: ['Convert a sensor reading into an LED brightness value.', 'The input is named raw inside the function.', 'Change its calculation once and every call uses the new conversion.'],
  raw: ['The parameter holding this call’s sensor reading.', 'scaleReading(512) gives raw the value 512.', 'Pass 0 to test the bottom of the range.'],
  map: ['Rescale an integer from one range into another.', 'map(1023, 0, 1023, 0, 255) gives 255.', 'Swap the last two limits and the same input gives 0.'],
  HIGH: ['A high digital logic level.', 'An active-high LED lights up.', 'LOW reverses this output.'],
  LOW: ['A low digital logic level.', 'An active-high LED goes dark.', 'HIGH reverses this output.'],
  println: ['Send a value followed by a line ending.', 'Each reading gets its own line.', 'print leaves the next value on this line.'],
  const: ['Declare a value that stays fixed.', 'A pin number can stay constant.', 'Use a mutable variable for a changing reading.'],
  void: ['This function sends no value back.', 'void loop() performs actions.', 'An int function should return an integer.'],
  int: ['Store a whole number.', 'int n = 3 holds 3.', 'Assigning 3.7 drops the fractional part.'],
  byte: ['Store an unsigned 8-bit value.', 'The range is 0 to 255.', 'Converting 256 to byte wraps to 0.'],
  bool: ['Store a true or false value.', 'false can mean off.', 'true can mean on.'],
  '#include': ['Bring declarations from a header into this sketch.', 'Servo.h makes the Servo interface available.', 'Remove it and the compiler may no longer recognize Servo.'],
  setup: ['Run once after power-up or reset.', 'Configure pins before using them.', 'Move a repeated blink here and it happens just once.'],
  loop: ['Repeat after setup finishes.', 'Read a sensor on each pass.', 'A longer delay means fewer readings per second.'],
  pinMode: ['Set how a pin interacts with a circuit.', 'OUTPUT lets the sketch drive the pin.', 'INPUT listens for a signal.'],
  digitalWrite: ['Set a digital output level.', 'HIGH lights an active-high LED.', 'LOW turns that LED off.'],
  analogRead: ['Convert a pin voltage into a number.', 'On a 10-bit ADC the range is 0–1023.', 'At 12 bits the range becomes 0–4095.'],
  digitalRead: ['Read a logic level.', 'HIGH or LOW reflects the input.', 'With a pull-up, a button wired to ground reads LOW when pressed.'],
  analogWrite: ['On a PWM pin, control the fraction of time the output is high.', '128 is about half on with 8-bit PWM.', '255 is fully on at that resolution.'],
  delay: ['Pause sketch execution for milliseconds.', 'delay(1000) waits one second.', 'delay(250) waits a quarter second.'],
  Serial: ['Communicate over the serial connection.', 'Serial.println sends a line to the monitor.', 'Serial.print leaves the next message on the same line.'],
  enum: ['Define named choices for a type.', 'State can list Idle and Running.', 'Add Paused and give it a transition.'],
  switch: ['Choose a branch using the current value.', 'Match currentState to a case.', 'Change the state to select a different case next time.'],
  case: ['Mark a matching branch inside switch.', 'Execution starts at the matching label.', 'Without a break or return it can continue into the next case.'],
  break: ['Leave this switch or loop.', 'Skip the remaining cases.', 'Remove it and execution can fall through.']
};
export function programmingHints(source, language) {
  const hints = new Map();
  const rules = language === 'arduino' ? arduino : js;
  const pattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|#include|[\w$]+|\d+\.\d+|\[\]|\[|\+\+|===|!==|==|!=|=>|\?\.|&&|\|\||[+*\/<>-]=|[.!=<>]/g;
  for (const {0:word,index} of source.matchAll(pattern)) {
    if (word==='.' && /\d/.test(source[index-1])) continue;
    if (language==='js' && word==='[') {
      const prefix=source.slice(0,index).trimEnd();
      const access=/[\w$)\]]$/.test(prefix) && !/\breturn$/.test(prefix);
      const note=access ? ['Look up a value by index or key.', 'colors[0] reads the first color.'] :
        ['Group values in an array or unpack them into names.', 'const [x, y] = [3, 4] gives x = 3 and y = 4.'];
      hints.set(index,{word,note,change:access?'colors[1] reads the second color.':'Swap the numbers and x becomes 4.'});
      continue;
    }
    const rule = Object.hasOwn(rules,word) ? rules[word] : Object.hasOwn(common,word) && common[word];
    if (rule) hints.set(index,{word,note:rule.slice(0,2),change:rule[2]});
  }
  return hints;
}
