/* Shared drawing helpers for the Seq2Seq and Transformer lessons: word bars, attention
 * heatmaps and small number matrices. Pure DOM, no maths (that lives in attention-kit.js). */
(function (root) {
  'use strict';

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'style') node.style.cssText = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function pct(x) { return Math.round(x * 100) + '%'; }

  // One labelled bar per word. values in [0, 1]. opts.hot = index to colour differently.
  function bars(host, words, values, opts) {
    opts = opts || {};
    host.textContent = '';
    host.classList.add('att-bars');
    words.forEach(function (w, i) {
      var v = Math.max(0, Math.min(1, values[i] || 0));
      var row = el('div', { class: 'att-bar' });
      row.appendChild(el('span', { class: 'att-bar-word', title: w }, w));
      var track = el('span', { class: 'att-bar-track', 'aria-hidden': 'true' });
      track.appendChild(el('span', { class: 'att-bar-fill' + (opts.hot === i ? ' is-hot' : ''), style: 'width:' + (v * 100).toFixed(1) + '%' }));
      row.appendChild(track);
      row.appendChild(el('span', { class: 'att-bar-num' }, opts.format ? opts.format(values[i], i) : pct(v)));
      host.appendChild(row);
    });
  }

  // Heatmap: rows attend to columns. opts.current = highlighted row, opts.upTo = rows after it are
  // dimmed, opts.onPick(row) when a row is clicked, opts.caption.
  function heatmap(host, rowWords, colWords, weights, opts) {
    opts = opts || {};
    host.textContent = '';
    var wrap = el('div', { class: 'att-heat-wrap' });
    var table = el('table', { class: 'att-heat' + (opts.numbers ? ' show-numbers' : '') });
    if (opts.caption) table.appendChild(el('caption', { class: 'visually-hidden' }, opts.caption));
    var thead = el('thead'), hr = el('tr');
    hr.appendChild(el('th', { scope: 'col' }, ''));
    colWords.forEach(function (w, j) {
      hr.appendChild(el('th', { scope: 'col', class: opts.hotCol === j ? 'is-current' : '' }, w));
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el('tbody');
    rowWords.forEach(function (w, i) {
      var tr = el('tr');
      if (opts.current === i) tr.classList.add('is-current');
      if (opts.upTo !== undefined && i > opts.upTo) tr.classList.add('is-future');
      tr.appendChild(el('th', { scope: 'row' }, w));
      (weights[i] || []).forEach(function (x, j) {
        var td = el('td', { title: w + ' → ' + colWords[j] + ': ' + pct(x) }, Math.round(x * 100));
        td.style.background = 'rgba(224, 89, 42, ' + Math.min(1, x * 1.15).toFixed(3) + ')';
        if (x >= 0.5) { td.classList.add('is-strong'); td.style.color = '#fff'; }
        if (opts.onPick) td.addEventListener('click', function () { opts.onPick(i, j); });
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    host.appendChild(wrap);
  }

  function fmt(x, digits) {
    if (x === -Infinity) return '−∞';
    if (!isFinite(x)) return '—';
    var s = x.toFixed(digits === undefined ? 2 : digits);
    return s.replace('-', '−');
  }

  // A small matrix with row and column labels.
  function matrix(host, M, rowLabels, colLabels, opts) {
    opts = opts || {};
    host.textContent = '';
    var table = el('table', { class: 'att-matrix' });
    if (colLabels) {
      var hr = el('tr');
      hr.appendChild(el('th', { scope: 'col' }, ''));
      colLabels.forEach(function (c) { hr.appendChild(el('th', { scope: 'col' }, c)); });
      table.appendChild(hr);
    }
    M.forEach(function (row, i) {
      var tr = el('tr');
      tr.appendChild(el('th', { scope: 'row' }, rowLabels ? rowLabels[i] : ''));
      row.forEach(function (x) {
        var td = el('td', {}, fmt(x, opts.digits));
        if (x === -Infinity) td.classList.add('is-masked');
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    host.appendChild(table);
  }

  root.AttentionUI = { el: el, pct: pct, bars: bars, heatmap: heatmap, matrix: matrix, fmt: fmt };
}(typeof self !== 'undefined' ? self : this));
