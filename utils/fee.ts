import type { EstimateResponse } from '~/types/api'

const SUN_PER_TRX = BigInt(1000000)

const toSun = (value: string | undefined): bigint => {
  try {
    return BigInt(value || '0')
  } catch {
    return BigInt(0)
  }
}

/** Exact sun -> TRX text, e.g. "335000" -> "0.335 TRX". */
export const formatSunAsTrx = (sun: string | undefined): string => {
  const value = toSun(sun)
  const negative = value < BigInt(0)
  const abs = negative ? -value : value
  const whole = abs / SUN_PER_TRX
  const fraction = (abs % SUN_PER_TRX).toString().padStart(6, '0').replace(/0+$/, '')
  const text = fraction ? `${whole}.${fraction}` : `${whole}`
  return `${negative ? '-' : ''}${text} TRX`
}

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
    { label: 'Total fee', value: formatSunAsTrx(result.totalFeeSun), sun: result.totalFeeSun },
    {
      label: 'Bandwidth used',
      value: `${result.bandwidth?.usedBytes ?? '0'} bytes`,
      note: result.bandwidth?.source ? SOURCE_TEXT[result.bandwidth.source] : undefined
    },
    { label: 'Bandwidth fee', value: formatSunAsTrx(result.bandwidth?.burnSun) }
  ]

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

  if (result.sender) {
    lines.push({
      label: 'Sender balance',
      value: formatSunAsTrx(result.sender.balanceSun),
      sun: result.sender.balanceSun,
      note: 'spendable TRX, staked TRX not included'
    })
  }

  return lines
}

export interface BalanceWarning {
  balanceSun: string
  neededSun: string
  shortfallSun: string
}

/** Filled only when the API says the sender can't cover amount + fee. */
export const buildBalanceWarning = (result: EstimateResponse): BalanceWarning | null => {
  const sender = result.sender
  if (!sender || sender.sufficientBalance) return null
  return {
    balanceSun: sender.balanceSun,
    neededSun: sender.totalDebitSun,
    shortfallSun: sender.shortfallSun
  }
}

/** Sun -> TRX as a number, for USD conversion only (display amounts use formatSunAsTrx). */
export const sunToTrxNumber = (sun: string | undefined): number => Number(toSun(sun)) / 1e6

export interface TransferSummary {
  /** What arrives at the recipient address */
  recipientGetsSun: string
  /** Amount plus every fee the sender pays */
  walletDebitSun: string
}

/**
 * On TRON the sender pays the fee on top of the amount, so the recipient
 * gets the full amount and the sender's wallet loses amount + total fee.
 */
export const buildTransferSummary = (result: EstimateResponse): TransferSummary => ({
  recipientGetsSun: toSun(result.amountSun).toString(),
  walletDebitSun: (toSun(result.amountSun) + toSun(result.totalFeeSun)).toString()
})

const TRON_ADDRESS = /^T[1-9A-HJ-NP-Za-km-z]{33}$/

/** Quick shape check before calling the API; the API still does the full checksum check. */
export const isTronAddress = (value: string): boolean => TRON_ADDRESS.test(value)
