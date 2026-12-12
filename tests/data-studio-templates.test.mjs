import test from 'node:test';
import assert from 'node:assert/strict';
import {templates} from '../assets/js/lessons/data-studio-templates.mjs';
import {rowsToCells, sheetRows} from '../assets/js/lessons/data-studio-core.mjs';
import {renderChartSvg} from '../assets/js/lessons/data-studio-charts.mjs';
import {analyze} from '../assets/js/lessons/data-studio-analysis.mjs';

for (const t of templates) {
  test('Data Studio template · ' + t.name, () => {
    const [headers, ...rows] = sheetRows(rowsToCells(t.rows));
    assert(rows.every(row => Number.isFinite(row[t.yCol])));
    const plot = renderChartSvg({...t, headers, rows});
    assert.match(plot.svg, /<svg/);
    assert.doesNotMatch(plot.svg, /NaN|Infinity/);
    if (t.group) {
      const [group,method] = t.group;
      const result = analyze([headers,...rows], {group,method,metric:t.yCol,sort:-1});
      assert.deepEqual(result.body.map(row => row[1]), t.name === 'World Cup 2022' ? [28,10,5,3,6] : method === 'sum' ? [96,170,226] : [12,9,11]);
    }
  });
}
