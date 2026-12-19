'use strict';

const assert = require('node:assert/strict');
const { assess } = require('./assess');

const cases = [
  ['yes', [], 'protect'],
  ['no', [], 'urgent'],
  ['unsure', [], 'urgent'],
  [null, [], 'urgent'],
  ['yes', ['physical', 'payment'], 'urgent'],
  ['yes', ['child'], 'prompt'],
  ['yes', ['intimate'], 'prompt'],
  ['yes', ['account'], 'prompt'],
  ['yes', ['payment'], 'prompt'],
  ['yes', ['threat'], 'prompt'],
  ['no', ['child', 'account'], 'urgent'],
];

for (const [safety, events, expected] of cases) {
  assert.equal(assess(safety, events).tier, expected);
}

assert.equal(assess('yes', ['child']).child, true);
assert.equal(assess('yes', ['payment']).payment, true);
assert.equal(assess('yes', ['account']).account, true);
assert.equal(assess('yes', ['intimate']).intimate, true);
assert.equal(assess('yes', []).account, false);
assert.equal(assess('yes', ['threat', 'threat']).tier, 'prompt');

console.log(`${cases.length + 6} routing checks passed`);
