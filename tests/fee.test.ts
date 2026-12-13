import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatSunAsTrx } from '../utils/fee.ts'

test('formats positive sun amounts', () => {
  assert.equal(formatSunAsTrx('335000'), '0.335 TRX')
  assert.equal(formatSunAsTrx('1100000'), '1.1 TRX')
  assert.equal(formatSunAsTrx('100000000'), '100 TRX')
  assert.equal(formatSunAsTrx('1'), '0.000001 TRX')
})

test('formats zero and missing values', () => {
  assert.equal(formatSunAsTrx('0'), '0 TRX')
  assert.equal(formatSunAsTrx(undefined), '0 TRX')
  assert.equal(formatSunAsTrx('not-a-number'), '0 TRX')
})

test('formats negative sun amounts with one leading minus', () => {
  assert.equal(formatSunAsTrx('-335000'), '-0.335 TRX')
  assert.equal(formatSunAsTrx('-1100000'), '-1.1 TRX')
  assert.equal(formatSunAsTrx('-5000000'), '-5 TRX')
  assert.equal(formatSunAsTrx('-9222875799430268928'), '-9222875799430.268928 TRX')
})
