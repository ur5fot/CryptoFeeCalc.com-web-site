import type { EstimateResponse } from '~/types/api'

/**
 * Plain-language help for the calculator: what to enter, what each result row
 * means, how the total was worked out, tips for this transfer and the FAQ.
 * Kept here (not in the page) so it can be tested.
 */

const toBig = (value: string | undefined): bigint => {
  try {
    return BigInt(value || '0')
  } catch {
    return BigInt(0)
  }
}

const count = (value: bigint | string | undefined): string =>
  (typeof value === 'bigint' ? value : toBig(value)).toLocaleString('en-US')

const trx = (sun: bigint): string => {
  const negative = sun < BigInt(0)
  const abs = negative ? -sun : sun
  const whole = abs / BigInt(1000000)
  const fraction = (abs % BigInt(1000000)).toString().padStart(6, '0').replace(/0+$/, '')
  return `${negative ? '-' : ''}${fraction ? `${whole}.${fraction}` : whole} TRX`
}

export const FIELD_HINTS = {
  network: 'The blockchain the transfer goes through. Only TRON for now.',
  asset: 'TRX is the network’s own coin. USDT (TRC-20) is the Tether token on TRON: it needs Energy and costs more to send.',
  amountTrx: 'How much TRX the recipient should get. The fee is paid on top of it.',
  amountUsdt: 'How much USDT the recipient should get. The fee is paid separately, in TRX.',
  from: 'Your wallet address, the one you send from. Starts with T, 34 characters. We read its balance, stake and permissions; no private key is needed.',
  to: 'The address you send to. We check whether it is activated and whether it already holds USDT, because both change the fee.'
} as const

/** Shown under an address field while what was typed can't be a TRON address. */
export const addressProblem = (value: string): string => {
  const text = value.trim()
  if (!text) return ''
  if (!text.startsWith('T')) return 'A TRON address starts with T.'
  if (text.length !== 34) return `A TRON address has 34 characters, this one has ${text.length}.`
  if (/[^1-9A-HJ-NP-Za-km-z]/.test(text)) return 'This address has a character TRON addresses never use (0, O, I or l, or a symbol).'
  return ''
}

/** The ⓘ text for each result row, by its label. */
export const LINE_HELP: Record<string, string> = {
  'Total fee': 'All TRX the network burns for this transfer. It is paid on top of the amount and never reaches the recipient.',
  'Energy needed': 'Energy pays for running a smart contract, here the USDT contract. A plain TRX transfer needs none. A transfer to an address that holds no USDT yet needs about twice as much, because the contract creates its balance.',
  'Energy from your stake': 'Energy you get by staking TRX, or that someone delegated to you. It is used first and costs nothing. It refills over 24 hours.',
  'Energy fee': 'Energy your stake did not cover is paid by burning TRX at the network’s current price.',
  'Bandwidth used': 'Bandwidth pays for the size of the transaction in bytes. Every activated address gets free bandwidth each day; staked bandwidth is used before it.',
  'Bandwidth fee': 'TRX burned for bandwidth when neither your staked nor your free daily bandwidth covers the whole transaction. The network does not mix the two.',
  'Multi-signature fee': 'An extra network fee for a transaction signed by more than one key.',
  'Account activation fee': 'A new TRON address has to be activated by its first TRX transfer. The sender pays this once; later transfers to it don’t.',
  'Signatures': 'How many keys sign the transaction. Each signature adds about 67 bytes of bandwidth. We read it from the wallet’s permissions.',
  'Sender USDT balance': 'USDT on your address now. It has to cover the amount.',
  'Sender TRX balance': 'TRX you can spend now. It has to cover the fee; staked TRX can’t be spent.',
  'Sender balance': 'TRX you can spend now. It has to cover the amount plus the fee; staked TRX can’t be spent.'
}

/** "How we calculated", one line per fee part, ending with the total. */
export const buildCalculationSteps = (result: EstimateResponse): string[] => {
  const steps: string[] = []
  const energy = result.energy

  if (energy) {
    const burned = toBig(energy.burned)
    const price = toBig(energy.priceSunPerEnergy)
    steps.push(
      `Energy: ${count(energy.required)} needed − ${count(energy.fromStake)} from your stake = ${count(burned)} to pay for.`,
      burned > BigInt(0)
        ? `${count(burned)} Energy × ${count(price)} sun = ${trx(toBig(energy.burnSun))}.`
        : 'Your Energy covers all of it, so no TRX is burned for Energy.'
    )
  }

  const bw = result.bandwidth
  if (bw) {
    const used = toBig(bw.usedBytes)
    if (bw.source === 'burn') {
      steps.push(`Bandwidth: ${count(used)} bytes × ${count(bw.priceSunPerByte)} sun = ${trx(toBig(bw.burnSun))}.`)
    } else {
      const from = bw.source === 'staked' ? 'your staked bandwidth' : 'your free daily bandwidth'
      steps.push(`Bandwidth: ${count(used)} bytes, covered by ${from}, so 0 TRX.`)
    }
  }

  const multiSign = toBig(result.multiSignFeeSun)
  if (multiSign > BigInt(0)) steps.push(`Multi-signature fee: ${trx(multiSign)}.`)

  const activation = toBig(result.createAccountFeeSun)
  if (activation > BigInt(0)) steps.push(`Account activation: ${trx(activation)}.`)

  steps.push(`Total fee: ${trx(toBig(result.totalFeeSun))}.`)
  return steps
}

/** Advice for this exact result: why it costs what it costs and how to pay less. */
export const buildTips = (result: EstimateResponse): string[] => {
  const tips: string[] = []
  const energy = result.energy
  const token = result.token

  if (token && !token.recipientHasToken) {
    tips.push('The recipient holds no USDT yet, so this first transfer needs about twice the Energy. Once they hold USDT, the next transfer to them costs about half as much.')
  }

  if (energy) {
    const required = toBig(energy.required)
    const fromStake = toBig(energy.fromStake)
    const burned = toBig(energy.burned)
    if (burned > BigInt(0) && fromStake > BigInt(0) && required > BigInt(0)) {
      const percent = Number((fromStake * BigInt(100)) / required)
      tips.push(`Your stake covered ${percent}% of the Energy. More staked or rented Energy would cut the ${trx(toBig(energy.burnSun))} you burn.`)
    } else if (burned > BigInt(0)) {
      tips.push('You have no Energy, so all of it is paid by burning TRX. Staking TRX for Energy, or renting Energy, makes USDT transfers much cheaper.')
    } else if (required > BigInt(0)) {
      tips.push('Your Energy covers this transfer, so it burns no TRX for Energy. Energy you used refills over 24 hours.')
    }
  }

  const bw = result.bandwidth
  if (bw?.source === 'burn') {
    tips.push('Your bandwidth doesn’t cover this transaction, so it is paid in TRX. Free bandwidth refills over 24 hours; staking TRX for bandwidth also helps.')
  } else if (!token && toBig(result.totalFeeSun) === BigInt(0)) {
    tips.push('This transfer is free: your bandwidth covers it and the recipient is already activated.')
  }

  if (toBig(result.createAccountFeeSun) > BigInt(0)) {
    tips.push('The recipient address is new, so this TRX transfer also activates it. Later transfers to it won’t pay this.')
  }

  if (toBig(result.multiSignFeeSun) > BigInt(0)) {
    tips.push('This wallet signs with several keys, which adds a multi-signature fee to every transfer.')
  }

  return tips
}

export interface FaqItem {
  question: string
  answer: string
}

export const FAQ: FaqItem[] = [
  {
    question: 'What do I need to enter?',
    answer: 'The asset (TRX or USDT), the amount, your address (From) and the recipient’s address (To). Leave Signatures empty: we read it from your wallet. Only public addresses are used; never enter a private key or seed phrase anywhere.'
  },
  {
    question: 'What are Energy and Bandwidth?',
    answer: 'They are the two resources a TRON transaction uses. Bandwidth pays for the size of the transaction and every address gets some free each day. Energy pays for running smart contracts like USDT and has no free allowance. Whatever your resources don’t cover is paid by burning TRX.'
  },
  {
    question: 'Why does sending USDT to a new address cost more?',
    answer: 'If the recipient holds no USDT, the USDT contract has to create their balance, which needs about twice the Energy, roughly 130,000 instead of 65,000. The calculator checks the recipient and shows which case applies.'
  },
  {
    question: 'Why is my TRX transfer free?',
    answer: 'A plain TRX transfer needs only bandwidth, about 270 bytes, and every activated address gets free bandwidth each day. If the recipient is not activated yet, the first transfer also pays an activation fee.'
  },
  {
    question: 'Why does my wallet show a slightly different number?',
    answer: 'Wallets such as TronLink show an estimate with a small margin, for example 279 bandwidth where the network uses 268 bytes. We calculate the same way the network does, from your wallet’s current state.'
  },
  {
    question: 'How can I pay less?',
    answer: 'Stake TRX for Energy and bandwidth, or rent Energy before a USDT transfer. Send USDT to addresses that already hold it when you can. Free bandwidth refills over 24 hours, so spreading small TRX transfers out helps too.'
  },
  {
    question: 'Is the result final?',
    answer: 'It is calculated from the network and your wallets right now. Staking, other transfers or a change in network prices can move it, so check again just before you send.'
  }
]
