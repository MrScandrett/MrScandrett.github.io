const tags = {
  h1:'the main heading', h2:'a section heading', h3:'a subsection heading', p:'a paragraph',
  a:'a link when it has an href', img:'an image', button:'an interactive button',
  header:'introductory content', main:'the main content', nav:'navigation links',
  footer:'a footer', section:'a thematic group', article:'a standalone composition',
  div:'a generic block container', span:'a generic inline container', ul:'a bulleted list',
  ol:'a numbered list', li:'one list item', form:'a form for collecting input',
  label:'a caption for a control', input:'an input control', table:'a data table',
  tr:'a table row', td:'a data cell', th:'a header cell', figure:'a self-contained illustration or example',
  figcaption:'a figure caption', audio:'an audio player', video:'a video player',
  head:'document settings', title:'the document title', body:'the visible page content',
  canvas:'a drawing surface', script:'a script', link:'a link to a resource', meta:'document metadata'
};
const attributes = {
  id:'a unique identifier targeted with #', class:'reusable group names targeted with .',
  alt:'a text alternative for the image', href:'the destination address', src:'the resource address',
  type:'the kind of control or resource', for:'the ID of the associated control', lang:'the language',
  width:'the width', height:'the height', rel:'the relationship to the linked resource',
  controls:'built-in playback controls', required:'a requirement to fill in this field'
};
export function htmlHints(source) {
  const hints = new Map(), stack = [];
  for (const match of source.matchAll(/<!--[\s\S]*?-->|<\/?[a-z][\w-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const tag = match[0];
    if (tag.startsWith('<!--')) continue;
    const closing = tag.startsWith('</'), start = match.index + (closing?2:1);
    const word = tag.match(/[\w-]+/)[0], name = word.toLowerCase();
    const role = Object.hasOwn(tags,name) ? tags[name] : 'an HTML element';
    const single = /^(img|input|br|hr|meta|link|source|area|base|col|embed|param|track|wbr)$/.test(name);
    const hint = {word,note:[closing?'End '+role+'.':'Mark up '+role+'.',tag],
      change: single?'This is a void element. It takes no closing tag.':
        'Move the closing tag and you change which content belongs inside.'};
    hints.set(start,hint);
    if (closing) {
      const i = stack.findLastIndex(item=>item.word===word);
      if (i>=0) {
        stack[i].related = hint.related = [stack[i].offset,start+word.length];
        stack.length=i;
      }
      continue;
    }
    if (!single) stack.push(Object.assign(hint,{offset:start}));
    const rest = tag.slice(1+word.length);
    for (const attr of rest.matchAll(/"[^"]*"|'[^']*'|[\w-]+/g)) {
      const key = attr[0];
      if (!Object.hasOwn(attributes,key)) continue;
      hints.set(start+word.length+attr.index,{word:key,note:['Give <'+word+'> '+attributes[key]+'.',tag],
        change:key==='class'?'Rename the class and CSS using its old name stops matching.':
          key==='id'?'Update links and selectors that refer to this ID too.':
          key==='alt'?'An empty alt tells screen readers to skip a decorative image.':
          'Remove '+key+' and the browser no longer gets this instruction from the tag.'});
    }
  }
  return hints;
}
const properties = {
  color:'text color', background:'background layers', 'background-color':'background color',
  padding:'space inside the border', margin:'space outside the border', gap:'space between items',
  border:'the edge around the box', 'border-radius':'corner rounding', width:'box width',
  height:'box height', 'max-width':'the upper limit on width', display:'the layout mode',
  'grid-template-columns':'the columns in a grid', 'flex-direction':'the main axis of a flex layout',
  'justify-content':'alignment along the main axis in flexbox', 'align-items':'cross-axis alignment in flexbox',
  'font-size':'text size', 'font-family':'the typeface', 'font-weight':'letter thickness',
  'line-height':'line spacing', 'box-sizing':'whether width includes padding and border',
  outline:'a line drawn outside the border', transition:'how changes animate', transform:'visual position, rotation or scale'
};
export function cssHints(source) {
  const hints = new Map();
  for (const {0:word,index} of source.matchAll(/\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|--[\w-]+|[.#]?[a-z][\w-]*|\d+(?:\.\d+)?(?:rem|em|px|fr|%|vh|vw)|[;{}]/gi)) {
    const after=source.slice(index+word.length), before=source.slice(0,index);
    let rule;
    if (word.startsWith('--')) rule=[/^\s*:/.test(after)?'Define a reusable CSS value.':'Read a custom property here.', 'var('+word+')','Change the definition to update every use in its scope.'];
    else if (Object.hasOwn(properties,word) && /^\s*:/.test(after)) {
      const example=word+after.split(/[;}\n]/)[0];
      rule=['Set '+properties[word]+'.',example,word==='padding'?'Double the padding to leave more room inside the border.':
        word==='color'?'Set color: navy and descendants can inherit that text color.':
        'Remove this declaration to see which inherited, default or competing style takes effect.'];
    } else if (/^[.#]?[a-z]/i.test(word) && /^[^;{}]*\{/.test(after) && !before.endsWith('@')) {
      rule=[word.startsWith('.')?'Match elements with this class.':word.startsWith('#')?'Match this ID.':before.endsWith(':')?'Limit the selector to this pseudo-class or pseudo-element.':'Select elements by tag name.',
        word+' { color: teal; }','Change the selector to .card to target elements with class="card".'];
    } else if (/^\d/.test(word)) {
      const unit=word.match(/[a-z%]+$/i)[0];
      rule=[{px:'CSS pixels',rem:'Relative to the root font size',em:'Relative to font size',fr:'A share of remaining grid space','%':'A percentage of a property-specific reference',vh:'Hundredths of viewport height',vw:'Hundredths of viewport width'}[unit],word,'Try '+parseFloat(word)*2+unit+' to double the specified value.'];
    } else if (word===';') rule=['Separate declarations in a rule.', 'color: red; padding: 4px;', 'Without the middle separator the browser may discard both styles.'];
    if(rule) hints.set(index,{word,note:rule.slice(0,2),change:rule[2]});
  }
  return hints;
}
