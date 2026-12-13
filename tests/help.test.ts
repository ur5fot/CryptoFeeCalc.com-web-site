import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildFeeLines, buildWalletLines } from '../utils/fee.ts'
import { FAQ, LINE_HELP, addressProblem, buildCalculationSteps, buildTips } from '../utils/help.ts'

// The 100 USDT transfer to an address with no USDT from the sender's real history.
const usdt = (overrides: Record<string, any> = {}): any => ({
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

// A free 100 TRX transfer (268 bytes, free bandwidth).
const trxFree = (overrides: Record<string, any> = {}): any => ({
  ...usdt(),
  asset: 'TRX',
  amountSun: '100000000',
  token: undefined,
  energy: undefined,
  bandwidth: { available: '600', usedBytes: '268', priceSunPerByte: '1000', source: 'free', burnSun: '0' },
  sender: { balanceSun: '309222015', totalDebitSun: '100000000', sufficientBalance: true, shortfallSun: '0' },
  totalFeeSun: '0',
  totalFeeTrx: 0,
  ...overrides
})

test('every result row has an explanation', () => {
  const rows = [
    ...buildFeeLines(usdt()),
    ...buildWalletLines(usdt()),
    ...buildFeeLines(trxFree({ createAccountFeeSun: '1100000', multiSignFeeSun: '1000000' })),
    ...buildWalletLines(trxFree())
  ]
  for (const row of rows) assert.ok(LINE_HELP[row.label], `no help for "${row.label}"`)
})

test('flags what cannot be a TRON address while typing', () => {
  assert.equal(addressProblem(''), '')
  assert.equal(addressProblem('TLfvnnx1aVFkErFiJ6dBkRSEwmGQcDs9Nh'), '')
  assert.equal(addressProblem('0xabc'), 'A TRON address starts with T.')
  assert.equal(addressProblem('TLfvnnx'), 'A TRON address has 34 characters, this one has 7.')
  assert.match(addressProblem('TLfvnnx1aVFkErFiJ6dBkRSEwmGQcDs9N0'), /never use/)
})

test('calculation steps add up the USDT fee', () => {
  assert.deepEqual(buildCalculationSteps(usdt()), [
    'Energy: 130,285 needed − 52,023 from your stake = 78,262 to pay for.',
    '78,262 Energy × 100 sun = 7.8262 TRX.',
    'Bandwidth: 345 bytes, covered by your free daily bandwidth, so 0 TRX.',
    'Total fee: 7.8262 TRX.'
  ])
})

test('calculation steps for burned bandwidth, activation and multi-signature', () => {
  const steps = buildCalculationSteps(trxFree({
    bandwidth: { available: '0', usedBytes: '268', priceSunPerByte: '1000', source: 'burn', burnSun: '268000' },
    createAccountFeeSun: '1100000',
    multiSignFeeSun: '1000000',
    totalFeeSun: '2368000'
  }))
  assert.deepEqual(steps, [
    'Bandwidth: 268 bytes × 1,000 sun = 0.268 TRX.',
    'Multi-signature fee: 1 TRX.',
    'Account activation: 1.1 TRX.',
    'Total fee: 2.368 TRX.'
  ])
})

test('tips for a USDT transfer to an address with no USDT, partly staked', () => {
  const tips = buildTips(usdt())
  assert.equal(tips.length, 2)
  assert.match(tips[0], /holds no USDT yet/)
  assert.equal(tips[1], 'Your stake covered 39% of the Energy. More staked or rented Energy would cut the 7.8262 TRX you burn.')
})

test('tips when there is no Energy, or the stake covers all of it', () => {
  const none = buildTips(usdt({
    token: { ...usdt().token, recipientHasToken: true },
    energy: { ...usdt().energy, available: '0', fromStake: '0', burned: '130285', burnSun: '13028500' }
  }))
  assert.deepEqual(none.length, 1)
  assert.match(none[0], /no Energy/)

  const covered = buildTips(usdt({
    token: { ...usdt().token, recipientHasToken: true },
    energy: { ...usdt().energy, available: '200000', fromStake: '130285', burned: '0', burnSun: '0' }
  }))
  assert.match(covered[0], /covers this transfer/)
})

test('tips for TRX: free transfer, burned bandwidth, activation', () => {
  assert.deepEqual(buildTips(trxFree()), [
    'This transfer is free: your bandwidth covers it and the recipient is already activated.'
  ])
  const paid = buildTips(trxFree({
    bandwidth: { available: '0', usedBytes: '268', priceSunPerByte: '1000', source: 'burn', burnSun: '268000' },
    createAccountFeeSun: '1100000',
    totalFeeSun: '1368000'
  }))
  assert.equal(paid.length, 2)
  assert.match(paid[0], /paid in TRX/)
  assert.match(paid[1], /activates it/)
})

test('FAQ has questions and answers', () => {
  assert.ok(FAQ.length >= 6)
  for (const item of FAQ) {
    assert.ok(item.question.endsWith('?'))
    assert.ok(item.answer.length > 40)
  }
})
