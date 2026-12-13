import type { EstimateResponse } from '~/types/api'

const SUN_PER_TRX = BigInt(1000000)

const toSun = (value: string | undefined): bigint => {
  try {
    return BigInt(value || '0')
  } catch {
    return BigInt(0)
  }
}

/** Exact smallest-unit -> decimal text, e.g. ("335000", 6, "TRX") -> "0.335 TRX". */
export const formatUnits = (units: string | undefined, decimals: number, symbol: string): string => {
  const value = toSun(units)
  const negative = value < BigInt(0)
  const abs = negative ? -value : value
  const base = BigInt(10) ** BigInt(decimals)
  const whole = abs / base
  const fraction = decimals > 0 ? (abs % base).toString().padStart(decimals, '0').replace(/0+$/, '') : ''
  const text = fraction ? `${whole}.${fraction}` : `${whole}`
  return `${negative ? '-' : ''}${text} ${symbol}`
}

/** Exact sun -> TRX text, e.g. "335000" -> "0.335 TRX". */
export const formatSunAsTrx = (sun: string | undefined): string => formatUnits(sun, 6, 'TRX')

/** USDT (or another token) amount in its smallest unit, from the API's token block. */
const formatToken = (result: EstimateResponse, units: string | undefined): string =>
  formatUnits(units, result.token?.decimals ?? 6, result.token?.symbol ?? 'USDT')

/** 130285 -> "130,285" */
const formatCount = (value: string | undefined): string => toSun(value).toLocaleString('en-US')

const SOURCE_TEXT: Record<string, string> = {
  staked: 'covered by staked bandwidth',
  free: 'covered by free daily bandwidth',
  burn: 'paid by burning TRX'
}

export interface FeeLine {
  label: string
  value: string
  /** Raw amount in sun, for the USD hint */
  sun?: string
  note?: string
}

/**
 * Rows for the result card. Every fee part that the total includes gets its
 * own row, so the rows add up to the total.
 */
export const buildFeeLines = (result: EstimateResponse): FeeLine[] => {
  const lines: FeeLine[] = [
    { label: 'Total fee', value: formatSunAsTrx(result.totalFeeSun), sun: result.totalFeeSun }
  ]

  const energy = result.energy
  if (energy) {
    lines.push(
      {
        label: 'Energy needed',
        value: formatCount(energy.required),
        note: result.token && !result.token.recipientHasToken
          ? 'the recipient holds no USDT yet, so this transfer costs about twice the Energy'
          : 'to run the USDT transfer'
      },
      {
        label: 'Energy from your stake',
        value: formatCount(energy.fromStake),
        note: `${formatCount(energy.available)} staked or delegated Energy available`
      },
      {
        label: 'Energy fee',
        value: formatSunAsTrx(energy.burnSun),
        sun: energy.burnSun,
        note: toSun(energy.burned) > BigInt(0)
          ? `${formatCount(energy.burned)} Energy paid by burning TRX`
          : 'covered by your Energy'
      }
    )
  }

  lines.push(
    {
      label: 'Bandwidth used',
      value: `${result.bandwidth?.usedBytes ?? '0'} bytes`,
      note: result.bandwidth?.source ? SOURCE_TEXT[result.bandwidth.source] : undefined
    },
    { label: 'Bandwidth fee', value: formatSunAsTrx(result.bandwidth?.burnSun) }
  )

  if (toSun(result.multiSignFeeSun) > BigInt(0)) {
    lines.push({ label: 'Multi-signature fee', value: formatSunAsTrx(result.multiSignFeeSun) })
  }

  if (toSun(result.createAccountFeeSun) > BigInt(0)) {
    lines.push({
      label: 'Account activation fee',
      value: formatSunAsTrx(result.createAccountFeeSun),
      note: 'the recipient address is not activated yet'
    })
  }

  return lines
}

/** Rows about the sender's wallet: signatures and spendable balance. */
export const buildWalletLines = (result: EstimateResponse): FeeLine[] => {
  const lines: FeeLine[] = []
  const signatures = result.signatures

  if (signatures) {
    let note: string
    if (signatures.source === 'auto') {
      note = signatures.permissionId > 0
        ? `read from the wallet, "${signatures.permissionName}" permission`
        : 'read from the wallet permissions'
    } else {
      note = signatures.count === signatures.required
        ? 'set manually'
        : `set manually; the wallet needs ${signatures.required}`
    }
    lines.push({ label: 'Signatures', value: String(signatures.count), note })
  }

  if (result.token) {
    lines.push({
      label: 'Sender USDT balance',
      value: formatToken(result, result.token.senderBalanceUnits)
    })
  }

  if (result.sender) {
    lines.push({
      label: result.token ? 'Sender TRX balance' : 'Sender balance',
      value: formatSunAsTrx(result.sender.balanceSun),
      sun: result.sender.balanceSun,
      note: result.token
        ? 'pays the fee; staked TRX not included'
        : 'spendable TRX, staked TRX not included'
    })
  }

  return lines
}

export interface BalanceWarning {
  title: string
  text: string
}

/**
 * Filled only when the API says the sender is short: of TRX for amount + fee
 * (TRX) or for the fee (USDT), or of USDT for the amount.
 */
export const buildBalanceWarnings = (result: EstimateResponse): BalanceWarning[] => {
  const warnings: BalanceWarning[] = []
  const token = result.token

  if (token && !token.sufficientBalance) {
    warnings.push({
      title: 'Not enough USDT on the sender address.',
      text: `The wallet has ${formatToken(result, token.senderBalanceUnits)}, the transfer needs `
        + `${formatToken(result, token.amountUnits)}, short by ${formatToken(result, token.shortfallUnits)}. `
        + 'The transfer would fail.'
    })
  }

  const sender = result.sender
  if (sender && !sender.sufficientBalance) {
    warnings.push(token
      ? {
          title: 'Not enough TRX for the fee.',
          text: `The wallet has ${formatSunAsTrx(sender.balanceSun)}, the fee needs `
            + `${formatSunAsTrx(sender.totalDebitSun)}, short by ${formatSunAsTrx(sender.shortfallSun)}. `
            + 'The transfer would run out of Energy and fail, and the TRX it used would still be burned.'
        }
      : {
          title: 'Not enough TRX on the sender address.',
          text: `The wallet has ${formatSunAsTrx(sender.balanceSun)}, the transfer needs `
            + `${formatSunAsTrx(sender.totalDebitSun)} (amount + fee), short by `
            + `${formatSunAsTrx(sender.shortfallSun)}. The network would reject this transfer.`
        })
  }

  return warnings
}

/** Sun -> TRX as a number, for USD conversion only (display amounts use formatSunAsTrx). */
export const sunToTrxNumber = (sun: string | undefined): number => Number(toSun(sun)) / 1e6

export interface TransferSummary {
  /** What arrives at the recipient address */
  recipientGets: string
  /** TRX value of that, for the USD hint (TRX transfers only) */
  recipientGetsSun?: string
  /** Amount plus every fee the sender pays */
  walletDebit: string
  /** TRX that leaves the wallet, for the USD hint */
  walletDebitSun: string
}

/**
 * On TRON the sender pays the fee on top of the amount, so the recipient
 * gets the full amount and the sender's wallet loses amount + total fee.
 * For USDT the amount leaves in USDT and the fee in TRX.
 */
export const buildTransferSummary = (result: EstimateResponse): TransferSummary => {
  if (result.token) {
    const amount = formatToken(result, result.token.amountUnits)
    return {
      recipientGets: amount,
      walletDebit: `${amount} + ${formatSunAsTrx(result.totalFeeSun)}`,
      walletDebitSun: toSun(result.totalFeeSun).toString()
    }
  }

  const recipientGetsSun = toSun(result.amountSun).toString()
  const walletDebitSun = (toSun(result.amountSun) + toSun(result.totalFeeSun)).toString()
  return {
    recipientGets: formatSunAsTrx(recipientGetsSun),
    recipientGetsSun,
    walletDebit: formatSunAsTrx(walletDebitSun),
    walletDebitSun
  }
}

const TRON_ADDRESS = /^T[1-9A-HJ-NP-Za-km-z]{33}$/

/** Quick shape check before calling the API; the API still does the full checksum check. */
export const isTronAddress = (value: string): boolean => TRON_ADDRESS.test(value)
