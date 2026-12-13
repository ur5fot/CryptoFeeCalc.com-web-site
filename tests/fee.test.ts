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

import {
  buildBalanceWarnings,
  buildFeeLines,
  buildTransferSummary,
  buildWalletLines,
  formatUnits
} from '../utils/fee.ts'

const usdtResult = (overrides: Record<string, any> = {}): any => ({
  chain: 'tron',
  asset: 'USDT',
  amount: '100',
  amountSun: '0',
  from: 'TA',
  to: 'TB',
  token: {
    symbol: 'USDT',
    contract: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    decimals: 6,
    amountUnits: '100000000',
    senderBalanceUnits: '250500000',
    recipientBalanceUnits: '0',
    recipientHasToken: false,
    sufficientBalance: true,
    shortfallUnits: '0'
  },
  energy: {
    required: '130285',
    penalty: '65000',
    available: '52023',
    fromStake: '52023',
    burned: '78262',
    priceSunPerEnergy: '100',
    burnSun: '7826200'
  },
  bandwidth: { available: '600', usedBytes: '345', priceSunPerByte: '1000', source: 'free', burnSun: '0' },
  signatures: { count: 1, source: 'auto', required: 1, permissionId: 0, permissionName: 'owner' },
  sender: { balanceSun: '309222015', totalDebitSun: '7826200', sufficientBalance: true, shortfallSun: '0' },
  recipientActivated: true,
  createAccountFeeSun: '0',
  multiSignFeeSun: '0',
  totalFeeSun: '7826200',
  totalFeeTrx: 7.8262,
  ...overrides
})

test('formats token units with their own decimals', () => {
  assert.equal(formatUnits('250500000', 6, 'USDT'), '250.5 USDT')
  assert.equal(formatUnits('5', 0, 'X'), '5 X')
})

test('USDT summary: recipient gets USDT, the wallet pays USDT plus the TRX fee', () => {
  const summary = buildTransferSummary(usdtResult())
  assert.equal(summary.recipientGets, '100 USDT')
  assert.equal(summary.recipientGetsSun, undefined)
  assert.equal(summary.walletDebit, '100 USDT + 7.8262 TRX')
  assert.equal(summary.walletDebitSun, '7826200')
})

test('TRX summary stays amount + fee in TRX', () => {
  const summary = buildTransferSummary({ ...usdtResult(), asset: 'TRX', token: undefined, energy: undefined, amountSun: '100000000', totalFeeSun: '1100000' })
  assert.equal(summary.recipientGets, '100 TRX')
  assert.equal(summary.walletDebit, '101.1 TRX')
})

test('USDT fee lines show the Energy split and say why it is high', () => {
  const lines = buildFeeLines(usdtResult())
  const byLabel = Object.fromEntries(lines.map((line) => [line.label, line]))
  assert.equal(byLabel['Total fee'].value, '7.8262 TRX')
  assert.equal(byLabel['Energy needed'].value, '130,285')
  assert.match(byLabel['Energy needed'].note ?? '', /holds no USDT yet/)
  assert.equal(byLabel['Energy from your stake'].value, '52,023')
  assert.equal(byLabel['Energy fee'].value, '7.8262 TRX')
  assert.match(byLabel['Energy fee'].note ?? '', /78,262 Energy paid by burning TRX/)
  assert.equal(byLabel['Bandwidth used'].value, '345 bytes')
  assert.equal(byLabel['Account activation fee'], undefined)
})

test('TRX fee lines have no Energy rows', () => {
  const lines = buildFeeLines({ ...usdtResult(), asset: 'TRX', token: undefined, energy: undefined })
  assert.ok(!lines.some((line) => line.label.startsWith('Energy')))
})

test('USDT wallet lines show both balances', () => {
  const lines = buildWalletLines(usdtResult())
  assert.deepEqual(lines.map((line) => [line.label, line.value]), [
    ['Signatures', '1'],
    ['Sender USDT balance', '250.5 USDT'],
    ['Sender TRX balance', '309.222015 TRX']
  ])
})

test('warns about missing USDT and missing TRX separately', () => {
  assert.deepEqual(buildBalanceWarnings(usdtResult()), [])
  const warnings = buildBalanceWarnings(usdtResult({
    token: { ...usdtResult().token, sufficientBalance: false, senderBalanceUnits: '40000000', shortfallUnits: '60000000' },
    sender: { balanceSun: '1000000', totalDebitSun: '7826200', sufficientBalance: false, shortfallSun: '6826200' }
  }))
  assert.equal(warnings.length, 2)
  assert.equal(warnings[0].title, 'Not enough USDT on the sender address.')
  assert.match(warnings[0].text, /has 40 USDT, the transfer needs 100 USDT, short by 60 USDT/)
  assert.equal(warnings[1].title, 'Not enough TRX for the fee.')
  assert.match(warnings[1].text, /short by 6.8262 TRX/)
})

test('a TRX transfer keeps its own balance warning', () => {
  const warnings = buildBalanceWarnings({
    ...usdtResult(),
    asset: 'TRX',
    token: undefined,
    energy: undefined,
    sender: { balanceSun: '-5', totalDebitSun: '101100000', sufficientBalance: false, shortfallSun: '101100005' }
  })
  assert.equal(warnings.length, 1)
  assert.match(warnings[0].text, /has -0.000005 TRX, the transfer needs 101.1 TRX \(amount \+ fee\)/)
})
