import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { checkWork } from '../assets/js/office/tutor.mjs';
import { TEMPLATES,fromTemplate,newSlide } from '../assets/js/office/deck.mjs';

test('Writer needs real heading, developed paragraph and emphasis', () => {
  const page = new JSDOM('<h1>Flights</h1><p>We flew a <strong>paper</strong> plane.</p>').window.document.body;
  assert.deepEqual(checkWork('writer', page),[true,true,true]);
  page.innerHTML = '<p><b>Title</b></p>';
  assert.deepEqual(checkWork('writer',page),[false,false,false]);
});
test('workbook checks formula references and recalculation, not typed results', () => {
  const cells = { E1:'Total', E2:'14', B2:'4' };
  assert.deepEqual(checkWork('studio',{ cells,total:14 }),[true,false,false]);
  cells.E2 = '=B2*C2';
  assert.deepEqual(checkWork('studio',{ cells,total:14 }),[true,true,false]);
  cells.B2 = '6';
  assert.deepEqual(checkWork('studio',{ cells,total:21 }),[true,false,true]);
});
test('Slides distinguishes placeholders from student text and notes', () => {
  const deck = fromTemplate(TEMPLATES[0]);
  assert.deepEqual(checkWork('slides',deck),[false,false,false]);
  deck.slides[0].elements[0].text = 'Flight';
  deck.slides[0].notes = 'We tried three wing shapes.';
  deck.slides.push(newSlide('title'));
  assert.deepEqual(checkWork('slides',deck),[true,true,true]);
});
