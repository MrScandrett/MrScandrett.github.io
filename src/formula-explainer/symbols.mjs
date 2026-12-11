import { plainItalics } from "./tokens.mjs";

var COLOR_MAP = {
  lhs: 'var(--fx-c-lhs, #0284c7)',
  geo: 'var(--fx-c-geo, #7c3aed)',
  drive: 'var(--fx-c-drive, #d97706)',
  resist: 'var(--fx-c-resist, #db2777)',
  const: 'var(--fx-c-const, #059669)',
  op: 'var(--fx-c-op, #475569)',
  neutral: 'var(--fx-c-neutral, #2563eb)'
};

var STROKE_HEX = {
  lhs: '#38bdf8',
  geo: '#a78bfa',
  drive: '#fbbf24',
  resist: '#f472b6',
  const: '#34d399',
  op: '#94a3b8',
  neutral: '#60a5fa'
};

var SUP_MAP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', 'ⁿ': 'n', 'ᵗ': 't', 'ˢ': 's', 'ᵖ': 'p', 'ᵡ': 'x', 'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c', 'ᵐ': 'm', 'ⁱ': 'i', '⁻': '−' };
var SUB_MAP = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₛ': 's', 'ᵢ': 'i', 'ₒ': 'o', 'ᵣ': 'r', 'ₜ': 't', 'ₓ': 'x', 'ᵧ': 'y', 'ₙ': 'n', 'ₐ': 'a', 'ₑ': 'e', 'ₖ': 'k', 'ₘ': 'm', 'ₚ': 'p', 'ₕ': 'h', 'ₗ': 'l', 'ⱼ': 'j', 'ᵤ': 'u', 'ᵥ': 'v' };

function normalizeSymbolKey(raw) {
  if (!raw) return '';
  var s = plainItalics(String(raw).trim());
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿᵗˢᵖᵡᵃᵇᶜᵐⁱ⁻]+/g, function (run) {
    return '^' + run.split('').map(function (c) { return SUP_MAP[c] || c; }).join('');
  });
  s = s.replace(/\^\^+/g, '^');
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗⱼᵤᵥ]+/g, function (run) {
    return '_' + run.split('').map(function (c) { return SUB_MAP[c] || c; }).join('');
  });
  s = s.replace(/__+/g, '_');
  return s;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

var ROLE_LABELS = {
  lhs: 'The result',
  drive: 'Raises the result',
  resist: 'Lowers the result',
  geo: 'Size and shape',
  const: 'Fixed number',
  neutral: 'Variable'
};
var ROLE_ORDER = ['lhs', 'drive', 'resist', 'geo', 'const', 'neutral'];

// "v_t" and "ρₛ" both become real subscripts, so students never see a raw underscore.
function mathHtml(str) {
  var s = escapeHtml(str == null ? '' : str);
  s = s.replace(/([A-Za-zα-ωΑ-Ωℓ][\u0302\u0304\u0305\u0307]?)_([A-Za-z0-9α-ωΑ-Ω₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗⱼᵤᵥ\uD835\uDC34-\uDC67→∞′'−\-]+(?:_[A-Za-z0-9]+)*)/g, function (_, base, sub) {
    var cleanSub = sub.replace(/[₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗⱼᵤᵥ]/g, function (c) { return SUB_MAP[c] || c; }).replace(/_/g, '');
    return base + '<sub>' + cleanSub + '</sub>';
  });
  return s.replace(/[₀₁₂₃₄₅₆₇₈₉ₛᵢₒᵣₜₓᵧₙₐₑₖₘₚₕₗⱼᵤᵥ]+/g, function (run) {
    return '<sub>' + run.split('').map(function (c) { return SUB_MAP[c] || c; }).join('') + '</sub>';
  });
}

export {
  normalizeSymbolKey, SUP_MAP, SUB_MAP, escapeHtml, STROKE_HEX, COLOR_MAP, ROLE_LABELS,
  ROLE_ORDER, mathHtml,
};
