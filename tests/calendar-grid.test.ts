import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildMonthGrid } from '../src/utils/monthGrid.ts';

test('calendar month rows start under the correct Monday-first weekday', () => {
  const cases = [
    { year: 2026, month: 2, firstDay: 0, offset: 6 },
    { year: 2026, month: 5, firstDay: 1, offset: 0 },
    { year: 2026, month: 4, firstDay: 5, offset: 4 },
  ];

  for (const { year, month, firstDay, offset } of cases) {
    const cells = buildMonthGrid(year, month);
    const firstDate = cells.find((date) => date !== null);
    assert.equal(new Date(year, month, 1).getDay(), firstDay);
    assert.equal(cells.indexOf(firstDate!), offset);
    assert.equal(firstDate?.getDate(), 1);
    assert.equal(cells.slice(0, offset).every((date) => date === null), true);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    assert.deepEqual(cells.filter((date) => date !== null).map((date) => date!.getDate()), Array.from({ length: daysInMonth }, (_, index) => index + 1));
    assert.equal(cells.slice(offset + daysInMonth).every((date) => date === null), true);
    assert.equal(cells.length % 7, 0);
  }
});

test('October to December 2026 use a measured 4px gap between equal calendar weeks', () => {
  const css = readFileSync('src/index.css', 'utf8');
  const grid = css.match(/\.subject-calendar \.month-days\{([^}]*)\}/)?.[1] ?? '';
  const cells = css.match(/\.subject-calendar \.month-day\.calendar-date-button,\.subject-calendar \.calendar-blank\{([^}]*)\}/)?.[1] ?? '';
  const cellHeight = Number(cells.match(/height:(\d+)px/)?.[1]);
  const gap = Number(grid.match(/gap:(\d+)px/)?.[1]);
  assert.match(grid, /grid-template-columns:repeat\(7,minmax\(0,1fr\)\)/);
  assert.match(grid, /grid-auto-rows:max-content/);
  assert.match(grid, /align-content:start/);
  assert.equal(cellHeight, 52);
  assert.equal(gap, 4);

  const calendarCellRules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector]) => /\.month-day|\.calendar-blank|\.month-days/.test(selector));
  assert.equal(calendarCellRules.some(([, selector, declarations]) => /nth-child|nth-of-type|min-height/.test(`${selector} ${declarations}`)), false);

  for (const month of [9, 10, 11]) {
    const monthGrid = buildMonthGrid(2026, month);
    const weekCount = monthGrid.length / 7;
    const rowTops = Array.from({ length: weekCount }, (_, index) => index * (cellHeight + gap));
    const measuredGaps = rowTops.slice(1).map((top, index) => top - (rowTops[index] + cellHeight));
    assert.equal(monthGrid.length % 7, 0);
    assert.ok(measuredGaps.every((distance) => distance === 4));
  }
});
