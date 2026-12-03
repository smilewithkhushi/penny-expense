import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createExpense, validExpense, selectExpenses, summarize, sixMonths, toCSV} from '../dist/model.mjs';
const make=(amount,date='2026-12-03',category='Groceries',description='Milk')=>createExpense({amount,date,category,description},`${amount}-${date}`);
test('adds exact cents, trims descriptions, and rejects invalid entries',()=>{
 assert.equal(make('12.30').cents,1230); assert.equal(make('1',undefined,undefined,' Milk ').description,'Milk');
 for(const amount of ['0','-2','1.001','NaN','1e3','1000000000']) assert.throws(()=>make(amount));
 assert.throws(()=>make('1','2026-02-30')); assert.throws(()=>make('1','2026-12-03','Unknown')); assert.throws(()=>make('1',undefined,undefined,'  ')); assert.equal(validExpense(null),false);
});
test('monthly totals, all-time totals, categories, and leap-year averages',()=>{
 const entries=[make('0.10'),make('0.20'),make('20','2026-11-30','Transport')];
 const result=summarize(entries,'2026-12'); assert.equal(result.total,30); assert.equal(result.all,2030); assert.equal(result.count,2); assert.equal(result.categories[0].total,30); assert.equal(result.average,30/31); assert.equal(summarize([make('29','2024-02-01')],'2024-02').average,100);
});
test('filters, search, deletion recalculation, and empty months',()=>{
 const entries=[make('10'),make('20','2026-12-02','Transport','Train'),make('30','2026-11-01')];
 assert.equal(selectExpenses(entries,'2026-12','Transport','TRAIN').length,1); assert.equal(selectExpenses(entries,'2026-12','','milk').length,1); assert.equal(summarize(entries.filter(e=>e!==entries[0]),'2026-12').total,2000); assert.equal(summarize(entries,'2020-01').total,0);
});
test('six-month history crosses year boundary',()=>{ assert.deepEqual(sixMonths('2026-02'),['2025-09','2025-10','2025-11','2025-12','2026-01','2026-02']); });
test('CSV quotes special characters and neutralizes formulas',()=>{ const csv=toCSV([make('2.50',undefined,undefined,'=SUM(1,2)"')]); assert.ok(csv.includes('"\'=SUM(1,2)"""')); assert.ok(csv.includes('"2.50"')); });
