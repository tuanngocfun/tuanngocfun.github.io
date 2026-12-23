import test from 'node:test'
import assert from 'node:assert/strict'
import { seasonForDate, isHoliday } from '../src/seasons/config.js'
import { makeBank, deposit } from '../src/seasons/engine.js'

test('calendar seasons and holiday lights', () => {
  const at = m => seasonForDate(new Date(2026, m, 15))
  assert.deepEqual([11,1,2,5,8,10].map(at), ['winter','winter','spring','summer','autumn','autumn'])
  assert.ok(isHoliday(new Date(2026,11,23)))
  assert.ok(isHoliday(new Date(2027,0,6)))
  assert.ok(!isHoliday(new Date(2027,0,7)))
})

test('snow accumulates without passing the cap', () => {
  const bank = makeBank(600)
  const before = bank.height[50]
  deposit(bank,300,2)
  assert.ok(bank.height[50] > before)
  for (let i=0; i<500; i++) deposit(bank,300,2)
  assert.equal(bank.height[50],bank.cap[50])
})
