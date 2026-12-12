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
  const whole = value / SUN_PER_TRX
  const fraction = (value % SUN_PER_TRX).toString().padStart(6, '0').replace(/0+$/, '')
  return fraction ? `${whole}.${fraction} TRX` : `${whole} TRX`
}

const SOURCE_TEXT: Record<string, string> = {
  staked: 'covered by staked bandwidth',
  free: 'covered by free daily bandwidth',
  burn: 'paid by burning TRX'
}

export interface FeeLine {
  label: string
  value: string
  note?: string
}

/**
 * Rows for the result card. Every fee part that the total includes gets its
 * own row, so the rows add up to the total.
 */
export const buildFeeLines = (result: EstimateResponse): FeeLine[] => {
  const lines: FeeLine[] = [
    { label: 'Total fee', value: formatSunAsTrx(result.totalFeeSun) },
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
