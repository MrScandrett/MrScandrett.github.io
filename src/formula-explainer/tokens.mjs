import { SUP_MAP, SUB_MAP, normalizeSymbolKey, escapeHtml } from "./symbols.mjs";

/* ------------------------------------------------------------------------
   HTML-aware Tokenization
   Splits equation DOM nodes while keeping <sub>/<sup> inside each token!
   ------------------------------------------------------------------------ */
var FUNCTION_RE = /^(?:det|atan2|atan|asin|acos|sqrt|cosh|sinh|tanh|sin|cos|tan|log|exp|lim|max|min|mod|ln)$/;
var MULTI_IDENT_RE = /^(?:(?:lambda|theta|omega|alpha|beta|gamma|delta|epsilon|sigma|rho|eta|tau|phi|mu)(?![a-z])|det(?![a-z])|atan2|atan|asin|acos|sqrt|cosh|sinh|tanh|sin|cos|tan|log|exp|lim|max|min|mod|ln|RT60|Re|MA|EMF|KE|PE|pOH|pH|dB|ΔΦ|Δt|ΔU|Δv|ΔP|ΔT|∂²w|∂t²|∂u|∂v|∂t|∂B|∂E|∂Ψ|∇p|∇v|dx(?![A-Za-z])|dt(?![A-Za-z])|dv(?![A-Za-z]))/;
var OP_CHARS = { '=': 1, '≈': 1, '∝': 1, '→': 1, '←': 1, '↔': 1, '+': 1, '−': 1, '-': 1, '×': 1, '·': 1, '⋅': 1, '*': 1, '/': 1, '÷': 1, '⁄': 1, '(': 1, ')': 1, '[': 1, ']': 1, '√': 1, '^': 1, '∑': 1, 'Σ': 1, '∫': 1, 'Π': 1, '±': 1, '≤': 1, '≥': 1, '<': 1, '>': 1 };

function isWordMode(plainText) {
  var words = plainText.match(/[A-Za-z]{4,}/g) || [];
  var filtered = words.filter(function (w) {
    return !/^(?:cosh|sinh|tanh|atan|asin|acos|sin|cos|tan|sqrt|frac|text|cdot)$/.test(w);
  });
  return filtered.length >= 2;
}

// Convert nested DOM inside expression element into flat stream of { html, text, isSpace, canTakeSubSup }
function flattenExprNodes(root) {
  var chunks = [];
  function walk(node) {
    if (node.nodeType === 3) {
      var txt = node.nodeValue || '';
      if (txt) chunks.push({ kind: 'text', text: txt });
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName;
    if (tag === 'SUB' || tag === 'SUP') {
      var inner = (node.textContent || '').trim();
      if (inner) {
        chunks.push({
          kind: tag.toLowerCase(),
          text: inner,
          html: '<' + tag.toLowerCase() + '>' + escapeHtml(inner) + '</' + tag.toLowerCase() + '>'
        });
      }
      return;
    }
    if (tag === 'BR') {
      chunks.push({ kind: 'br' });
      return;
    }
    var cls = node.getAttribute('class') || '';
    var styleAttr = node.getAttribute('style') || '';
    // Preserve single atomic iceq/styled var spans if tiny
    if (node.childNodes.length === 1 && node.firstChild.nodeType === 3 && cls && /iceq-v/.test(cls)) {
      chunks.push({ kind: 'text', text: node.textContent || '', classHint: cls, styleHint: styleAttr });
      return;
    }
    for (var i = 0; i < node.childNodes.length; i++) {
      walk(node.childNodes[i]);
    }
  }
  walk(root);
  return chunks;
}

function scanTextAtoms(txt, wordMode) {
  var out = [];
  var i = 0;
  while (i < txt.length) {
    var ch = txt[i];
    if (/\s/.test(ch)) {
      var j = i;
      while (j < txt.length && /\s/.test(txt[j])) j++;
      out.push({ kind: 'space', text: txt.slice(i, j) });
      i = j;
      continue;
    }
    var cp = txt.codePointAt(i);
    if (cp >= 0x1D434 && cp <= 0x1D467) {
      var italic = String.fromCodePoint(cp);
      out.push({ kind: 'atom', text: plainItalics(italic), html: italic, canAttach: true });
      i += 2;
      continue;
    }
    var rest = txt.slice(i);
    // "(constant when no external torque acts)": a note in words, not part of the maths
    if (ch === '(' && i > 0 && /\s/.test(txt[i - 1])) {
      var noteMatch = rest.match(/^\(([A-Za-z ,'’-]*[A-Za-z]{4,}[A-Za-z ,'’-]*)\)/);
      if (noteMatch && /\s/.test(noteMatch[1].trim()) || (noteMatch && !wordMode)) {
        out.push({ kind: 'space', text: noteMatch[0] });
        i += noteMatch[0].length;
        continue;
      }
    }
    var constMatch = rest.match(/^(?:constant|const)(?![A-Za-z])/i);
    if (constMatch) {
      out.push({ kind: 'atom', text: constMatch[0], html: escapeHtml(constMatch[0]) });
      i += constMatch[0].length;
      continue;
    }
    // "v_y", "A_y", or "ΔP_buoy" typed with a literal underscore: one symbol with a real subscript
    var subMatch = rest.match(/^(ΔP|ΔT|Δv|KE|PE|[A-Za-zα-ωΑ-Ω])_([a-z]+|[0-9]+|[A-Z]+(?![a-z_]))/);
    if (subMatch) {
      out.push({ kind: 'atom', text: subMatch[0], html: escapeHtml(subMatch[1]) + '<sub>' + escapeHtml(subMatch[2]) + '</sub>', canAttach: true });
      i += subMatch[0].length;
      continue;
    }
    var deltaMatch = rest.match(/^Δ(?:KE|PE|[A-Za-zα-ωΦ])/);
    if (deltaMatch) {
      out.push({ kind: 'atom', text: deltaMatch[0], html: escapeHtml(deltaMatch[0]), canAttach: true });
      i += deltaMatch[0].length;
      continue;
    }
    if (OP_CHARS[ch]) {
      out.push({ kind: 'atom', text: ch, html: escapeHtml(ch), isOp: true });
      i++;
      continue;
    }
    var wholeWord = wordMode && rest.match(/^[A-Za-z]{4,}[A-Za-z\-']*/);
    if (wholeWord && !FUNCTION_RE.test(wholeWord[0]) && !/^(?:atan2|RT60)/.test(rest)) {
      out.push({ kind: 'atom', text: wholeWord[0], html: escapeHtml(wholeWord[0]), canAttach: true });
      i += wholeWord[0].length;
      continue;
    }
    // Prose connectors like "with" or "and" between two equations stay plain text
    if (!wordMode && (i === 0 || /\s/.test(txt[i - 1]))) {
      var connMatch = rest.match(/^(?:and|with|where|when)(?=\s|$)/i);
      if (connMatch) {
        out.push({ kind: 'space', text: connMatch[0] });
        i += connMatch[0].length;
        continue;
      }
    }
    var fnMatch = rest.match(MULTI_IDENT_RE);
    if (fnMatch) {
      var fn = fnMatch[0];
      out.push({ kind: 'atom', text: fn, html: escapeHtml(fn), canAttach: true });
      i += fn.length;
      continue;
    }
    // Mixed symbol + plain English word variables (e.g. "braking", "thrust", "height")
    var mixedWord = !wordMode && rest.match(/^[a-z]{5,}(?![A-Za-z])/);
    if (
      mixedWord &&
      !FUNCTION_RE.test(mixedWord[0]) &&
      !/^(?:lambda|theta|omega|alpha|beta|gamma|delta|epsilon|sigma|rho|eta|tau|phi|mu)/.test(mixedWord[0]) &&
      !/(?:sin|cos|tan|log|sqrt|exp)$/.test(mixedWord[0])
    ) {
      out.push({ kind: 'atom', text: mixedWord[0], html: escapeHtml(mixedWord[0]), canAttach: true });
      i += mixedWord[0].length;
      continue;
    }
    // Numbers (digits + optional comma groups + decimal point)
    var numMatch = rest.match(/^\d+(?:,\d{3})*(?:\.\d+)?/);
    if (numMatch) {
      var numStr = numMatch[0];
      out.push({ kind: 'atom', text: numStr, html: escapeHtml(numStr), isNum: true, canAttach: true });
      i += numStr.length;
      continue;
    }
    // Unicode fractions ½ etc.
    if (/[½¼¾⅓⅔]/.test(ch)) {
      out.push({ kind: 'atom', text: ch, html: escapeHtml(ch), isNum: true });
      i++;
      continue;
    }
    // Word equations: take whole word
    if (wordMode && /[A-Za-z]/.test(ch)) {
      var wMatch = rest.match(/^[A-Za-z][A-Za-z0-9\-']*/);
      if (wMatch) {
        out.push({ kind: 'atom', text: wMatch[0], html: escapeHtml(wMatch[0]), canAttach: true });
        i += wMatch[0].length;
        continue;
      }
    }
    // Variable letter (Latin/Greek/Nabla) optionally followed by combining bar/hat/tilde, star, Unicode sub/sup, or prime
    var varMatch = rest.match(/^[A-Za-zα-ωΑ-Ω∇∂ΦΔλμρηπθρσφωεℏℓ][\u0302\u0304\u0305\u0307]?★?(?:[₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗⱼᵤᵥ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵗˢᵖᵡᵃᵇᶜᵐⁱ⁻]+)?(?:\d{1,2}(?![\d.]))?[′']?/);
    if (varMatch) {
      var tok = varMatch[0];
      out.push({ kind: 'atom', text: tok, html: escapeHtml(tok), canAttach: true });
      i += tok.length;
      continue;
    }
    // Standalone superscript/subscript character if orphaned
    if (SUP_MAP[ch] || SUB_MAP[ch]) {
      out.push({ kind: 'suffix', text: ch, html: escapeHtml(ch), kindTag: SUP_MAP[ch] ? 'sup' : 'sub' });
      i++;
      continue;
    }
    // Punctuation / commas / colons as plain separators
    out.push({ kind: 'space', text: ch });
    i++;
  }
  return out;
}

var NAME_NOT_WORD = /^(?:lambda|theta|omega|alpha|beta|gamma|delta|epsilon|sigma|constant|const|and|the|for|per)$/i;

function closesBracket(segments) {
  var last = segments[segments.length - 1];
  return !!last && last.kind === 'atom' && (last.text === ')' || last.text === ']');
}

function tokenizeExpression(symEl) {
  var plainText = (symEl.textContent || '').replace(/\s+/g, ' ').trim();
  var wordMode = isWordMode(plainText);
  var rawChunks = flattenExprNodes(symEl);
  var segments = [];

  for (var c = 0; c < rawChunks.length; c++) {
    var chunk = rawChunks[c];
    if (chunk.kind === 'br') {
      segments.push({ kind: 'space', text: '\n', br: true });
    } else if (chunk.kind === 'text') {
      var atoms = scanTextAtoms(chunk.text, wordMode);
      for (var a = 0; a < atoms.length; a++) {
        var item = atoms[a];
        if (item.kind === 'suffix' && segments.length && (segments[segments.length - 1].canAttach || (item.kindTag === 'sup' && segments[segments.length - 1].isPower))) {
          var prevA = segments[segments.length - 1];
          prevA.text += item.text;
          prevA.html += item.html;
        } else if (item.kind === 'suffix' && item.kindTag === 'sup' && closesBracket(segments)) {
          // "(x + 3)²": the power belongs to the whole bracket, so it is a symbol of its own
          segments.push({ kind: 'atom', text: item.text, html: item.html, isOp: true, isPower: true });
        } else {
          segments.push(item);
        }
      }
    } else if (chunk.kind === 'sup' && closesBracket(segments)) {
      var supChar = { '2': '²', '3': '³' }[chunk.text];
      segments.push({ kind: 'atom', text: supChar || '^' + chunk.text, html: chunk.html, isOp: true, isPower: true });
    } else if ((chunk.kind === 'sub' || chunk.kind === 'sup') && segments.length && segments[segments.length - 1].kind === 'atom') {
      var prev = segments[segments.length - 1];
      prev.text += (chunk.kind === 'sub' ? '_' : '^') + chunk.text;
      prev.html += chunk.html;
    } else if (chunk.kind === 'sub' || chunk.kind === 'sup') {
      segments.push({ kind: 'atom', text: chunk.text, html: chunk.html });
    }
  }

  // Merge ∇² + v -> ∇²v and ∂/∇ + variable separated across inline <span> tags
  var merged = [];
  for (var m = 0; m < segments.length; m++) {
    var cur = segments[m];
    if (cur.kind === 'atom' && m + 1 < segments.length && segments[m + 1].kind === 'atom') {
      var nxt = segments[m + 1];
      if ((cur.text === '∇^2' || cur.text === '∇²') && (nxt.text === 'v' || nxt.text === 'u')) {
        merged.push({ kind: 'atom', text: '∇^2' + nxt.text, html: cur.html + nxt.html, canAttach: true });
        m++;
        continue;
      }
      if ((cur.text === '∂' && /^(?:v|u|B|E|Ψ)$/.test(nxt.text)) || (cur.text === '∇' && /^(?:v|u|p)$/.test(nxt.text))) {
        merged.push({ kind: 'atom', text: cur.text + nxt.text, html: cur.html + nxt.html, canAttach: true });
        m++;
        continue;
      }
    }
    merged.push(cur);
  }

  // Everything inside "( … )²" is raised to that power together.
  for (var pw = 1; pw < merged.length; pw++) {
    if (!merged[pw].isPower) continue;
    var pd = 0;
    for (var pb = pw - 1; pb >= 0; pb--) {
      var pa = merged[pb];
      if (pa.kind !== 'atom') continue;
      if (pa.text === ')' || pa.text === ']') pd++;
      else if (pa.text === '(' || pa.text === '[') { pd--; if (pd === 0) break; }
      else if (!pa.isOp && !pa.isNum) pa.inPower = merged[pw].text.replace(/^\^/, '');
    }
  }

  // "Beat rate = ...": two words with only a space between them are one name.
  if (wordMode) {
    var isNameWord = function (sg) {
      return !!sg && sg.kind === 'atom' && !sg.isOp && !sg.isNum && /^[A-Za-z]{3,}$/.test(sg.text) &&
        !FUNCTION_RE.test(sg.text) && !NAME_NOT_WORD.test(sg.text);
    };
    for (var nw = 0; nw + 2 < merged.length; nw++) {
      var nameHead = merged[nw];
      if (nameHead.kind !== 'atom' || nameHead.isOp || nameHead.isNum || !/^[A-Za-z]{3,}(?: [A-Za-z]{3,})*$/.test(nameHead.text)) continue;
      if (FUNCTION_RE.test(nameHead.text) || NAME_NOT_WORD.test(nameHead.text)) continue;
      if (merged[nw + 1].kind === 'space' && merged[nw + 1].text === ' ' && isNameWord(merged[nw + 2])) {
        nameHead.text += ' ' + merged[nw + 2].text;
        nameHead.html += ' ' + merged[nw + 2].html;
        merged.splice(nw + 1, 2);
        nw--;
      }
    }
  }

  // "|a − b|": bars that hug their contents are an absolute value, opened and closed in pairs.
  // (" | " with a space on both sides separates two equations and is left alone.)
  var barAt = [];
  for (var bi = 0; bi < merged.length; bi++) {
    var bs = merged[bi];
    if (bs.kind !== 'space' || bs.text !== '|') continue;
    var gapBefore = bi > 0 && merged[bi - 1].kind === 'space' && !merged[bi - 1].br;
    var gapAfter = bi + 1 < merged.length && merged[bi + 1].kind === 'space' && !merged[bi + 1].br;
    if (!(gapBefore && gapAfter)) barAt.push(bi);
  }
  if (barAt.length && barAt.length % 2 === 0) {
    barAt.forEach(function (at, n) {
      merged[at] = { kind: 'atom', text: '|', html: '|', isOp: true, absOpen: n % 2 === 0, absClose: n % 2 === 1 };
    });
  }

  // "Physics equation: d = v² / (2μg)": the label before the colon is plain text.
  var firstEq = 0;
  while (firstEq < merged.length && !(merged[firstEq].kind === 'atom' && /^[=≈∝→]$/.test(merged[firstEq].text))) firstEq++;
  for (var lbl = 0; lbl < merged.length && lbl < firstEq; lbl++) {
    if (merged[lbl].kind === 'space' && merged[lbl].text.indexOf(':') !== -1) {
      for (var back = 0; back < lbl; back++) {
        if (merged[back].kind === 'atom') merged[back] = { kind: 'space', text: merged[back].text };
      }
      merged[lbl].text = merged[lbl].text.replace(/:/g, ' ');
      break;
    }
  }

  // A box can hold several equations ("v = g·t | y = ½·g·t²", or two lines split by <br>).
  // Split at top-level separators so each equation gets its own left and right side.
  function isEquals(sg) { return sg.kind === 'atom' && /^[=≈∝→]$/.test(sg.text); }
  function hasEquals(from, to) {
    for (var h = from; h < to; h++) if (isEquals(merged[h])) return true;
    return false;
  }
  var ranges = [];
  var rangeStart = 0, sepDepth = 0;
  for (var sp = 0; sp < merged.length; sp++) {
    var ms = merged[sp];
    if (ms.kind === 'atom') {
      if (ms.text === '(' || ms.text === '[' || ms.absOpen) sepDepth++;
      else if (ms.text === ')' || ms.text === ']' || ms.absClose) sepDepth = Math.max(0, sepDepth - 1);
      continue;
    }
    // " | " with spaces around it separates equations; "|v|" is an absolute value
    var spaced = function (at) { return !!merged[at] && merged[at].kind === 'space' && /^[\s\u00a0]+$/.test(merged[at].text); };
    var isSeparator = ms.br || /[,;]|[\s\u00a0]{2,}/.test(ms.text) || (ms.text === '|' && spaced(sp - 1) && spaced(sp + 1));
    if (sepDepth === 0 && isSeparator && hasEquals(rangeStart, sp) && hasEquals(sp, merged.length)) {
      ranges.push([rangeStart, sp]);
      rangeStart = sp + 1;
    }
  }
  ranges.push([rangeStart, merged.length]);

  var eqIdx = -1;
  var chained = false;
  var anyRelation = false;
  ranges.forEach(function (range) {
    var localEq = -1, eqCount = 0;
    for (var s = range[0]; s < range[1]; s++) {
      if (isEquals(merged[s])) {
        if (localEq === -1) localEq = s;
        eqCount++;
      }
    }
    if (eqCount > 1) chained = true;
    if (eqIdx === -1) eqIdx = localEq;
    var lhsValues = 0, lhsOps = 0, lhsDepth = 0;
    for (var l = range[0]; l < localEq; l++) {
      var la = merged[l];
      if (la.kind !== 'atom') continue;
      if (la.text === '(' || la.text === '[' || la.absOpen) lhsDepth++;
      else if (la.text === ')' || la.text === ']' || la.absClose) lhsDepth--;
      else if (lhsDepth === 0 && la.isOp) { if (lhsValues) lhsOps++; } // a leading "·" is a separator
      else if (lhsDepth === 0) lhsValues++;
    }
    var relation = localEq !== -1 && (lhsValues !== 1 || lhsOps > 0);
    // "a = b = c" is a chain of steps, and "PV = nRT" a relation: neither has one result,
    // so no top/bottom claims are made about their symbols
    if (relation) anyRelation = true;
    assignStructure(range[0], range[1], eqCount > 1 || relation ? -1 : localEq);
  });
  if (ranges.length > 1) eqIdx = -1 - ranges.length; // several equations: no single fraction layout
  var unparsed = merged.some(function (sg) {
    return sg.kind === 'space' && !sg.br && sg.text.charAt(0) !== '(' && /[^\s\u00a0|,.;:'’\-–·*★°%]/.test(sg.text);
  });

  // Structure of one equation's right-hand side. Each bracket is a group. A group "has a
  // sum" when parts are added or subtracted at its own level, and "slash" once a division
  // has been seen in it. That decides what can honestly be said about a symbol: "double it
  // and the result doubles" is only true for a plain factor of a pure product.
  function assignStructure(from, to, eqAt) {
    var slashSeenAfterEq = false;
    var parenDepth = 0;
    var groups = [{ hasSum: false, sign: 1 }];
    var afterFunction = false;
    for (var k = from; k < to; k++) {
      var seg = merged[k];
      if (seg.kind !== 'atom') continue;
      seg.key = normalizeSymbolKey(seg.text);
      var isOpen = seg.text === '(' || seg.text === '[' || !!seg.absOpen;
      var isClose = seg.text === ')' || seg.text === ']' || !!seg.absClose;
      if (isOpen) parenDepth++;
      if (eqAt === -1) {
        seg.side = 'expr';
      } else if (k < eqAt) {
        seg.side = 'lhs';
      } else if (k === eqAt) {
        seg.side = 'eq';
      } else {
        var topLevel = parenDepth === 0;
        var plusMinus = /^[+−\-±]$/.test(seg.text);
        var isSlash = seg.text === '/' || seg.text === '÷' || seg.text === '⁄';
        var isTimes = /^[×·⋅*]$/.test(seg.text);
        if (topLevel && (plusMinus || /^[=≈]$/.test(seg.text))) slashSeenAfterEq = false;
        else if (topLevel && slashSeenAfterEq && isTimes && k > from && (merged[k - 1].text === ')' || merged[k - 1].text === ']')) slashSeenAfterEq = false;
        seg.side = slashSeenAfterEq ? 'denom' : 'num';
        if (isSlash && topLevel) slashSeenAfterEq = true;
        if (isOpen) {
          var parent = groups[groups.length - 1];
          groups.push({ hasSum: false, sign: 1, fn: seg.absOpen ? 'abs' : afterFunction, inv: !!parent.inv !== !!parent.slash });
        } else if (!isClose) {
          var group = groups[groups.length - 1];
          if (plusMinus) {
            // a leading minus ("= −∇p + ...") is a sign, not a sum
            if (group.started) group.hasSum = true;
            group.sign = seg.text === '+' ? 1 : seg.text === '±' ? 0 : -1;
            group.slash = false;
          } else if (isSlash) {
            if (!topLevel) group.slash = true;
          } else {
            group.started = true;
            seg.groups = groups.slice();
            seg.termSign = group.hasSum || groups.length === 1 ? group.sign : groups[0].sign;
            seg.inFunction = (afterFunction && afterFunction !== 'sqrt') || groups.some(function (g) { return g.fn && g.fn !== 'sqrt'; });
            seg.inRoot = !seg.inFunction && (afterFunction === 'sqrt' || groups.some(function (g) { return g.fn === 'sqrt'; }));
            // a division inside brackets flips top/bottom for what follows it
            if (!topLevel && (!!group.inv !== !!group.slash)) seg.side = seg.side === 'denom' ? 'num' : 'denom';
          }
        }
        if (isClose && groups.length > 1) {
          groups.pop();
          groups[groups.length - 1].started = true;
        }
        afterFunction = seg.text === '√' || seg.text === 'sqrt' ? 'sqrt' : FUNCTION_RE.test(seg.text);
      }
      seg.depth = parenDepth - (isOpen ? 1 : 0);
      if (isClose) parenDepth = Math.max(0, parenDepth - 1);
    }
  }

  // One top-level "/" after the equals sign, with no top-level + or − beside it,
  // can be shown as a stacked fraction without changing what the formula says.
  var fraction = null;
  if (eqIdx >= 0 && !anyRelation) {
    var depth = 0, slashAt = -1, simple = true, topAtoms = 0, bottomAtoms = 0;
    for (var q = eqIdx + 1; q < merged.length && simple; q++) {
      var sq = merged[q];
      if (sq.kind !== 'atom') {
        if (/\S/.test(sq.text)) simple = false;
        continue;
      }
      if (sq.text === '(' || sq.text === '[' || sq.absOpen) depth++;
      else if (sq.text === ')' || sq.text === ']' || sq.absClose) depth--;
      else if (depth === 0 && (sq.text === '/' || sq.text === '⁄')) {
        if (slashAt !== -1) simple = false;
        slashAt = q;
        continue;
      } else if (depth === 0 && /^[+−\-±=≈∝→←↔<>≤≥÷]$/.test(sq.text)) {
        simple = false;
      } else if (depth === 0 && slashAt !== -1 && /^[×·⋅*]$/.test(sq.text)) {
        // "c / 2 × √x" is (c / 2) × √x: stacking it would put √x under the bar
        simple = false;
      }
      if (slashAt === -1) topAtoms++; else bottomAtoms++;
    }
    if (simple && slashAt !== -1 && topAtoms && bottomAtoms) fraction = { eq: eqIdx, slash: slashAt };
  }

  return { plainText: plainText, segments: merged, fraction: fraction, chained: chained, unparsed: unparsed, wordMode: wordMode,
    eqIndex: eqIdx, relation: anyRelation, multi: ranges.length > 1 };
}

/* ------------------------------------------------------------------------
   Extract author-written legend items from container or sibling <ul>
   ------------------------------------------------------------------------ */
// "ρ<sub>f</sub>" in a legend must produce the same key ("ρ_f") as the formula token.
function symbolKeyOf(el) {
  var out = '';
  for (var i = 0; i < el.childNodes.length; i++) {
    var n = el.childNodes[i];
    if (n.nodeType === 3) out += n.nodeValue;
    else if (n.nodeType === 1 && n.tagName === 'SUB') out += '_' + n.textContent.trim();
    else if (n.nodeType === 1 && n.tagName === 'SUP') out += '^' + n.textContent.trim();
    else if (n.nodeType === 1) out += n.textContent;
  }
  return normalizeSymbolKey(out);
}

function extractLegend(container) {
  var entries = [];
  var varsEl = container.querySelector('.cl-formula-vars, .fl-formula-vars, .formula-vars, .vars');
  if (varsEl) {
    var rows = varsEl.children;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var strong = row.querySelector('strong, b');
      var rawSym = strong ? strong.textContent.trim() : '';
      var full = row.textContent.replace(/\s+/g, ' ').trim();
      var desc = full;
      if (rawSym && full.indexOf(rawSym) === 0) {
        desc = full.slice(rawSym.length).replace(/^\s*[:=—–-]\s*/, '').trim();
      }
      entries.push({ el: row, key: strong ? symbolKeyOf(strong) : '', rawSym: rawSym, desc: desc });
    }
  } else if (container.getAttribute('data-formula-legend') === 'next') {
    var next = container.nextElementSibling;
    while (next && next.tagName === 'P' && next.textContent.trim().length < 50) {
      next = next.nextElementSibling;
    }
    if (next && (next.tagName === 'UL' || next.tagName === 'OL')) {
      var items = next.querySelectorAll('li');
      for (var j = 0; j < items.length; j++) {
        var li = items[j];
        var b = li.querySelector('strong, b');
        var symText = b ? b.textContent.trim() : '';
        var symToken = symText.split(/[\s(]/)[0] || '';
        var liText = li.textContent.replace(/\s+/g, ' ').trim();
        entries.push({ el: li, key: normalizeSymbolKey(symToken), rawSym: symToken, desc: liText });
      }
    }
  }
  return { varsEl: varsEl, entries: entries };
}

// Mathematical italic letters (𝑒, 𝑃, 𝑥 ...) read as their plain letters.
function plainItalics(str) {
  return str.replace(/[\uD835][\uDC34-\uDC67]/g, function (pair) {
    var cp = pair.codePointAt(0) - 0x1D434;
    return String.fromCharCode(cp < 26 ? 65 + cp : 97 + cp - 26);
  });
}

var NOT_WORDS = /^(?:cosh|sinh|tanh|atan|asin|acos|sqrt|constant|const|lambda|theta|omega|alpha|beta|gamma|delta|epsilon|sigma)$/i;
var PROSE_WORDS = /(?:^|[\s(])(?:the|that|this|with|from|when|then|and|or|of|is|are|was|every|each|per|by|to|for|between|can|has|have|its|their|into|than|about|after|before|comes)(?=[\s,.:;)]|$)/i;

// Does this text read as an equation (rather than a sentence, a caption, code or a list)?
function isMathyText(text) {
  var t = plainItalics(String(text || '')).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 120) return false;
  if (/[∑Σ∫∏Π∂∇‖]/.test(t)) return false; // sums, integrals and vector calculus need a hand-written entry
  if (/(^|[^A-Za-z])d[a-zθ]?\s*\/\s*d[a-zθ]/.test(t)) return false; // derivatives
  if (!/[=≈∝]/.test(t)) return false;
  if (/[\\<>{}"“”]|https?:|\.\.\.|…/.test(t)) return false;
  // "Physics equation: d = ..." keeps its label; "(constant when no torque acts)" is a trailing note
  var core = t.replace(/^[A-Za-z][A-Za-z ]{0,28}:\s+/, '').replace(/\s\([A-Za-z '’-]+\)\s*$/, '');
  if (/[.!?]\s+[A-Z]|[.!?:]$/.test(core)) return false;
  if (/(^|[^A-Za-z0-9_²³₀-₉])\([^()]*,[^()]*\)/.test(core)) return false; // a tuple or a vector, not a formula
  if (PROSE_WORDS.test(core)) return false;
  var words = (core.match(/[A-Za-z]{4,}/g) || []).filter(function (w) { return !NOT_WORDS.test(w); });
  return words.length <= 4;
}

var INLINE_FORMAT = { SUB: 1, SUP: 1, EM: 1, I: 1, B: 1, STRONG: 1, VAR: 1, BR: 1 };
function isInlineFormatting(node) {
  if (node.nodeType !== 1) return true;
  if (INLINE_FORMAT[node.tagName]) return true;
  // a short coloured <span>v</span> around one symbol
  if (node.tagName !== 'SPAN' || (node.textContent || '').length > 16) return false;
  for (var i = 0; i < node.children.length; i++) if (!INLINE_FORMAT[node.children[i].tagName]) return false;
  return true;
}
function hasOnlyInlineFormatting(el) {
  for (var i = 0; i < el.children.length; i++) if (!isInlineFormatting(el.children[i])) return false;
  return true;
}

var SYM_SELECTOR = '.cl-formula-sym, .fl-formula-sym, .eq-math, .eqn, .formula-main, .math-line, .em-f-math, .en-f-math, .ohm-f-main, .iceq-expr, .iceq-card-formula, .jcm-eq-sym, .cgi-formula, .ec-formula-sym, .ldv-formula-sym, .eq-formula, .ap-formula-math, .en-symbol, .rh-f-eq, .en-formula-box > .formula';
var NOT_FORMULA_SELECTOR = '.cl-formula-vars, .fl-formula-vars, .formula-vars, .vars, [class*="note"], [class*="desc"], [class*="legend"], [class*="label"], [class*="caption"], [class*="title"], [class*="hint"], small, figcaption, h1, h2, h3, h4, h5, h6, pre';

// Find the element that holds the equation itself, leaving titles, notes and legends alone.
// `trusted` (a catalog formula named by data-formula) skips the "does this read as an
// equation" test. Returns null when no clean equation is found.
function findFormulaExprElement(container, trusted) {
  var explicit = container.querySelector('[data-formula-expr]');
  if (explicit) return explicit;
  var sym = container.querySelector(SYM_SELECTOR);
  if (sym) return trusted || isMathyText(sym.textContent) ? sym : null;

  // 1. The equation is typed straight into the box, possibly followed by a note element:
  //    "E = mc²<p>Energy equals ...</p>". Take the leading run of text and inline formatting.
  var run = [];
  for (var i = 0; i < container.childNodes.length; i++) {
    var n = container.childNodes[i];
    if (n.nodeType === 3 || (n.nodeType === 1 && isInlineFormatting(n) && !n.matches(NOT_FORMULA_SELECTOR))) run.push(n);
    else if (n.nodeType === 1) break;
  }
  var runText = run.map(function (n) { return n.textContent || ''; }).join('');
  if (runText.trim() && (trusted || isMathyText(runText))) {
    var wrapper = document.createElement('span');
    wrapper.className = 'cos-fx-sym';
    container.insertBefore(wrapper, run[0]);
    for (var m = 0; m < run.length; m++) wrapper.appendChild(run[m]);
    return wrapper;
  }
  // "<strong>Beat rate = |a − b|</strong><br>Example: ...": the equation is the first line.
  var brAt = -1;
  for (var b = 0; b < run.length; b++) if (run[b].nodeType === 1 && run[b].tagName === 'BR') { brAt = b; break; }
  if (brAt > 0) {
    var firstLine = run.slice(0, brAt);
    var lineText = firstLine.map(function (n) { return n.textContent || ''; }).join('');
    if (lineText.trim() && (trusted || isMathyText(lineText))) {
      var lineWrap = document.createElement('span');
      lineWrap.className = 'cos-fx-sym';
      container.insertBefore(lineWrap, firstLine[0]);
      for (var fl = 0; fl < firstLine.length; fl++) lineWrap.appendChild(firstLine[fl]);
      return lineWrap;
    }
  }
  if (runText.trim()) return null; // the box opens with prose: not ours to take apart

  // 2. Otherwise the first element inside the box that holds just an equation.
  var all = container.querySelectorAll('*');
  for (var a = 0; a < all.length; a++) {
    var el = all[a];
    if (el.closest(NOT_FORMULA_SELECTOR) || INLINE_FORMAT[el.tagName]) continue;
    if (!hasOnlyInlineFormatting(el)) continue;
    if (isMathyText(el.textContent)) return el;
  }
  return null;
}

// What the lesson itself says about each symbol: the notes inside the box (or the
// paragraph right after it) are searched for "T = tension" definitions and for the
// sentence that mentions the symbol, so explanations use the author's own words.
function collectProse(container, exprEl) {
  var clone = container.cloneNode(true);
  var marked = clone.querySelectorAll('.cos-fx-sym, .cos-fx-key, .cos-fx-hint, .cos-fx-panel, [data-fx-expr-mark]');
  for (var i = 0; i < marked.length; i++) marked[i].remove();
  var text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
  var neighbors = [container.nextElementSibling, container.previousElementSibling];
  neighbors.forEach(function (el) {
    if (el && /^(?:P|SMALL|FIGCAPTION)$/.test(el.tagName) && el.textContent.length < 600) {
      text += ' ' + el.textContent.replace(/\s+/g, ' ').trim();
    }
  });
  return text;
}

var NAME_STOP = /^(?:the|a|an|and|or|of|is|are|with|by|to|for|from|in|on|as|at|if|so|then|than|that|this|when|where|while|but|its|per|into|grows|equals|times|both|each|every|only|also|between|same|because|since|means|gives|uses|use|using|call|called|let|say|where)$/i;
function symbolForms(seg) {
  var forms = {};
  [seg.text, seg.key, seg.key.replace(/_/g, ''), seg.key.replace(/\^[0-9n]+$/, ''), seg.key.replace(/\^[0-9n]+$/, '').replace(/_/g, '')].forEach(function (f) {
    if (f && !/^(?:a|A|I)$/.test(f)) forms[f] = 1;
  });
  return Object.keys(forms);
}
function escapeRe(str) { return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function mineNotes(prose, atoms) {
  if (!prose) return;
  var sentences = prose.split(/(?<=[.!?])\s+/);
  atoms.forEach(function (seg) {
    if (seg.isOp || seg.isNum || FUNCTION_RE.test(seg.text)) return;
    // Authors often introduce an unambiguous symbol in parentheses, even “a” or “I”.
    var symbol = escapeRe(seg.key.replace(/\^[0-9n]+$/, ''));
    var inParens = new RegExp('\\(' + symbol + '\\)');
    var definition = sentences.find(function (sentence) {
      return sentence.length <= 240 && inParens.test(sentence);
    });
    if (definition) {
      seg.note = definition.trim();
      var name = definition.split(inParens)[0].match(/([A-Za-z][A-Za-z-]*(?: [A-Za-z][A-Za-z-]*){0,2})\s*$/);
      if (name) seg.noteTitle = name[1].replace(/^(?:the|its|an?) /i, '');
      return;
    }
    var forms = symbolForms(seg);
    for (var f = 0; f < forms.length && !seg.note; f++) {
      var sym = escapeRe(forms[f]);
      // "T = tension" / "T is the tension"
      var def = prose.match(new RegExp('(?:^|[\\s,;(])' + sym + '\\s*(?:=|:)\\s*([^,;.()=·]{2,60})'));
      if (def) {
        seg.noteTitle = def[1].trim();
        seg.note = forms[f] + ' = ' + def[1].trim() + '.';
        break;
      }
      var bounded = new RegExp('(?:^|[^A-Za-z0-9_])' + sym + '(?![A-Za-z0-9_])');
      for (var s = 0; s < sentences.length; s++) {
        if (sentences[s].length > 240 || !bounded.test(sentences[s])) continue;
        seg.note = sentences[s].trim();
        // "Period T is the time ..." -> Period; "W, the number of microstates" -> number of microstates
        var after = sentences[s].match(new RegExp('(?:^|[^A-Za-z0-9_])' + sym + ',\\s+the\\s+([^,.;]{3,50})'));
        var before = sentences[s].match(new RegExp('((?:[A-Za-z][a-z’\'-]+\\s+){1,2})' + sym + '(?![A-Za-z0-9_])'));
        if (after) {
          seg.noteTitle = after[1].trim();
        } else if (before) {
          var words = before[1].trim().split(/\s+/);
          while (words.length && NAME_STOP.test(words[0])) words.shift();
          if (words.length && !NAME_STOP.test(words[words.length - 1])) seg.noteTitle = words.join(' ');
        }
        break;
      }
    }
  });
}

function genericTitle(seg, leg) {
  if (seg.noteTitle) return capitalize(seg.noteTitle.slice(0, 48));
  if (leg && leg !== seg.note) return capitalize(leg.split(/[.(]/)[0].slice(0, 48).trim());
  return 'Variable ' + seg.text;
}

/* ------------------------------------------------------------------------
   Fallback Explanation Builder for Any Formula Site-Wide
   ------------------------------------------------------------------------ */
function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

function powerInfo(text) {
  var n = text.replace(/^\^/, '');
  if (n === '²') return { t: 'Squared', m: 'Multiplies everything in the brackets by itself.', e: 'Work out the bracket first, then square the answer. It applies to the whole bracket, not just the last symbol in it.', v: 'none' };
  if (n === '³') return { t: 'Cubed', m: 'Multiplies everything in the brackets by itself, three times over.', e: 'Work out the bracket first, then cube the answer. It applies to the whole bracket, not just the last symbol in it.', v: 'none' };
  return { t: 'Power of ' + n, m: 'Raises everything in the brackets to the power ' + n + '.', e: 'Work out the bracket first, then apply the power to the answer.' + (/^[−-]/.test(n) ? ' A negative power means “one divided by”, so a bigger bracket gives a smaller result.' : ''), v: 'none' };
}

function describeGenericToken(seg, allAtoms, legendMap) {
  var key = seg.key;
  var leg = legendMap[key] || legendMap[key.replace(/\^[0-9n]+$/, '')] || seg.note || '';
  var hasEq = allAtoms.some(function (a) { return a.key === '=' || a.key === '≈' || a.key === '∝'; });
  var sideLabel = seg.side === 'lhs'
    ? 'The result'
    : seg.side === 'num'
      ? 'On top: raises the result'
      : seg.side === 'denom'
        ? 'On the bottom: lowers the result'
        : seg.side === 'eq'
          ? 'Balance'
          : 'Part of the formula';

  if (seg.isOp) {
    var opInfo = {
      '=': { t: 'Equals sign', m: 'Says the two sides are the same size.', e: 'Whatever changes on one side must be matched on the other for the formula to stay true.', v: 'role-balance' },
      '≈': { t: 'Approximately equals', m: 'Says the two sides are close, but not exactly equal.', e: 'The formula is a good estimate under the stated conditions.', v: 'role-balance' },
      '∝': { t: 'Proportional to', m: 'Says one quantity grows or shrinks in step with another.', e: 'Double the right side and the left side doubles too.', v: 'none' },
      '+': { t: 'Plus', m: 'Adds two parts together.', e: 'Making either part bigger makes the total bigger.', v: 'none' },
      '−': { t: 'Minus', m: 'Takes the second part away from the first.', e: 'If the second part grows bigger than the first, the answer turns negative.', v: 'none' },
      '-': { t: 'Minus', m: 'Takes the second part away from the first.', e: 'If the second part grows bigger than the first, the answer turns negative.', v: 'none' },
      '×': { t: 'Times', m: 'Multiplies the quantities on either side.', e: 'If either one is zero, the whole product is zero.', v: 'none' },
      '·': { t: 'Times', m: 'Multiplies the quantities on either side.', e: 'If either one is zero, the whole product is zero.', v: 'none' },
      '⋅': { t: 'Times', m: 'Multiplies the quantities on either side.', e: 'If either one is zero, the whole product is zero.', v: 'none' },
      '/': { t: 'Divided by', m: 'Divides what comes before it by what comes after.', e: 'Making the top bigger grows the answer. Making the bottom bigger shrinks it.', v: 'role-inverse' },
      '÷': { t: 'Divided by', m: 'Divides what comes before it by what comes after.', e: 'Making the top bigger grows the answer. Making the bottom bigger shrinks it.', v: 'role-inverse' },
      '⁄': { t: 'Divided by', m: 'Divides what comes before it by what comes after.', e: 'Making the top bigger grows the answer. Making the bottom bigger shrinks it.', v: 'role-inverse' },
      '(': { t: 'Opening bracket', m: 'Brackets mean “work this out first”.', e: 'Whatever is outside the brackets applies to everything inside them.', v: 'none' },
      ')': { t: 'Closing bracket', m: 'Ends the group that began at the opening bracket.', e: 'Treat everything inside the brackets as one number.', v: 'none' },
      '|': { t: 'Absolute value', m: 'The pair of bars means “the size of what is inside”. A negative answer inside becomes positive.', e: 'Only how far apart the values are matters, not which one is bigger.', v: 'none' },
      '√': { t: 'Square root', m: 'Finds the number that, multiplied by itself, gives what is inside.', e: 'It softens growth: make the inside four times as big and the root only doubles.', v: 'role-sqrt' }
    }[seg.text] || (seg.isPower ? powerInfo(seg.text) : null) || { t: 'Operator ' + seg.text, m: 'Tells you how to combine the quantities next to it.', e: 'It is part of the structure of the formula.', v: 'none' };

    return {
      symbol: seg.text,
      title: opInfo.t,
      role: 'Operator',
      colorRole: 'op',
      meaning: opInfo.m,
      equationRole: opInfo.e,
      visualType: opInfo.v,
      caption: 'Operators are the instructions: they say how to combine the quantities around them.'
    };
  }

  if (/^(?:constant|const)$/i.test(seg.text)) {
    return {
      symbol: seg.text,
      title: 'Constant',
      role: 'Stays the same',
      colorRole: 'const',
      meaning: 'A value that does not change.',
      equationRole: 'The formula says the other side keeps this same value the whole time.',
      visualType: 'none',
      caption: ''
    };
  }

  if (FUNCTION_RE.test(seg.text)) {
    return {
      symbol: seg.text,
      title: { sin: 'Sine', cos: 'Cosine', tan: 'Tangent', log: 'Logarithm', ln: 'Natural logarithm', sqrt: 'Square root', exp: 'Exponential', max: 'Maximum', min: 'Minimum', mod: 'Remainder' }[seg.text] || ('The function ' + seg.text),
      role: 'Function',
      colorRole: 'op',
      meaning: 'A function. It takes the quantity that follows it and turns it into a new number.',
      equationRole: 'Because it is a function, the result does not simply double when the quantity inside it doubles.',
      visualType: 'none',
      caption: ''
    };
  }

  if (seg.isNum || seg.text === 'π') {
    return {
      symbol: seg.text,
      title: 'The number ' + seg.text,
      role: 'Fixed number',
      colorRole: 'const',
      meaning: leg ? capitalize(leg) : ('A fixed number. It stays ' + seg.text + ' no matter what the other quantities are.'),
      equationRole: seg.side === 'denom'
        ? 'It is on the bottom of the fraction, so it divides its part of the formula by ' + seg.text + '.'
        : 'It is a fixed part of the formula. It sets the size of the answer but not how the variables affect each other.',
      visualType: 'none',
      caption: 'A constant only stretches or shrinks the answer by a fixed amount.'
    };
  }

  // The result written as a function, "y(t) = ...": t is what the result depends on.
  if (seg.side === 'lhs' && seg.depth > 0) {
    return {
      symbol: seg.text,
      title: genericTitle(seg, leg),
      role: 'What the result depends on',
      colorRole: 'neutral',
      meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
      equationRole: 'The left side is written as a function of ' + seg.text + ': choose a value for ' + seg.text + ' and the formula gives the result.',
      visualType: 'none',
      caption: ''
    };
  }

  var hasSquare = /\^2$/.test(key) || /²/.test(seg.text);
  var hasCube = /\^3$/.test(key) || /³/.test(seg.text);
  var colorRole = seg.side === 'lhs' ? 'lhs' : seg.side === 'denom' ? 'resist' : seg.side === 'num' ? 'drive' : 'neutral';
  var eqImpact = seg.side === 'lhs'
    ? 'This is what the formula works out. Everything on the other side of the equals sign decides its value.'
    : seg.side === 'denom'
      ? (hasSquare
          ? 'It is on the bottom and squared, so it has a strong effect: double it and the result drops to a quarter.'
          : 'It is on the bottom of the fraction: double it and the result halves.')
      : hasSquare
        ? 'It is squared, so it has a strong effect: double it and its part of the result becomes four times as big (2² = 4).'
        : hasCube
          ? 'It is cubed, so it has a very strong effect: double it and its part of the result becomes eight times as big (2³ = 8).'
          : hasEq
            ? 'It multiplies the result directly: double it and the result doubles.'
            : 'One of the quantities this formula connects.';

  var noClaim = seg.side === 'expr';
  if (noClaim) {
    eqImpact = hasEq
      ? 'This formula says that two things are equal, rather than giving a recipe for one result. ' + seg.text + ' is one of the quantities it ties together: change it and something else in the formula has to change to keep both sides equal.'
      : 'One of the quantities this formula connects.';
  }
  var vType = noClaim ? 'none' : (seg.side === 'denom' && hasSquare)
    ? 'inverse-square-3d'
    : seg.side === 'denom'
      ? 'role-inverse'
      : hasSquare
        ? 'role-quadratic'
        : hasCube
          ? 'role-cubic'
          : 'role-linear';

  if (seg.inPower) {
    var pName = seg.inPower === '²' ? 'squared' : seg.inPower === '³' ? 'cubed' : 'raised to the power ' + seg.inPower;
    return {
      symbol: seg.text,
      title: genericTitle(seg, leg),
      role: 'Inside a bracket that is ' + (seg.inPower === '²' || seg.inPower === '³' ? pName : 'raised to a power'),
      colorRole: 'neutral',
      meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
      equationRole: 'It sits inside brackets that are ' + pName + ' as a whole. Work out the bracket first, then apply the power, so its effect is not a simple “double it, double the result”.',
      visualType: 'none',
      caption: ''
    };
  }

  if (seg.inRoot && !(seg.groups || []).some(function (g) { return g.hasSum; })) {
    var rootUp = seg.side !== 'denom';
    return {
      symbol: seg.text,
      title: genericTitle(seg, leg),
      role: 'Under the square root',
      colorRole: rootUp ? 'drive' : 'resist',
      meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
      equationRole: rootUp
        ? 'It is under the square root, so its effect is softened: make it four times as big and the result only doubles.'
        : 'It is on the bottom, under the square root: make it four times as big and the result halves.',
      visualType: 'none',
      caption: ''
    };
  }

  if (seg.inFunction || seg.inRoot) {
    return {
      symbol: seg.text,
      title: genericTitle(seg, leg),
      role: 'Inside a function',
      colorRole: 'neutral',
      meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
      equationRole: 'It is fed into a function, so its effect is not a simple “double it, double the result”. Try a few values to see how the result responds.',
      visualType: 'none',
      caption: ''
    };
  }

  var chain = seg.groups || [];
  var inSum = chain.some(function (g) { return g.hasSum; });
  if (inSum) {
    var nested = chain.length > 1 && chain[chain.length - 1].hasSum;
    var up = seg.termSign === 0 ? null : (seg.termSign > 0) !== (seg.side === 'denom' && !nested);
    var power = hasSquare ? ' It is squared, so its part changes fast: double it and that part becomes four times as big.'
      : hasCube ? ' It is cubed, so its part changes very fast: double it and that part becomes eight times as big.' : '';
    if (nested || up === null) {
      sideLabel = 'Inside the brackets';
      colorRole = 'neutral';
      eqImpact = 'It sits inside brackets with other parts added or subtracted. Work out the bracket first. How it changes the result depends on the rest of the bracket.' + power;
    } else if (up) {
      sideLabel = 'In a part that is added';
      colorRole = 'drive';
      eqImpact = 'It belongs to one of the parts being added. Make it bigger and the result gets bigger, though not in exact proportion, because the other parts stay the same.' + power;
    } else {
      sideLabel = seg.termSign < 0 ? 'In a part that is subtracted' : 'On the bottom of its part';
      colorRole = 'resist';
      eqImpact = (seg.termSign < 0
        ? 'It belongs to a part that is subtracted. Make it bigger and the result gets smaller.'
        : 'It is on the bottom of one of the parts being added. Make it bigger and that part shrinks.') + power;
    }
    return {
      symbol: seg.text,
      title: genericTitle(seg, leg),
      role: sideLabel,
      colorRole: colorRole,
      meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
      equationRole: eqImpact,
      visualType: 'none',
      caption: ''
    };
  }

  return {
    symbol: seg.text,
    title: genericTitle(seg, leg),
    role: sideLabel,
    colorRole: colorRole,
    meaning: leg ? capitalize(leg) : ('The symbol ' + seg.text + ' stands for one of the quantities in this formula.'),
    equationRole: eqImpact,
    visualType: vType,
    caption: noClaim ? '' : 'The white dot is where things stand now. Move the slider to see how the result responds to ' + seg.text + '.',
    whatIf: noClaim ? null : {
      param: 'scale',
      label: 'Make ' + seg.text + ' bigger or smaller',
      min: 0.25,
      max: 3.0,
      step: 0.05,
      format: function (val) { return val.toFixed(2) + '×'; },
      summary: function (st) {
        var k = st.scale || 1;
        var out = seg.side === 'lhs'
          ? k
          : seg.side === 'denom'
            ? (hasSquare ? 1 / (k * k) : hasCube ? 1 / (k * k * k) : 1 / k)
            : (hasSquare ? k * k : hasCube ? k * k * k : k);
        return seg.text + ' × ' + k.toFixed(2) + '  →  result × ' + out.toFixed(2);
      }
    }
  };
}

export {
  plainItalics, FUNCTION_RE, tokenizeExpression, extractLegend, findFormulaExprElement,
  collectProse, mineNotes, describeGenericToken,
};
