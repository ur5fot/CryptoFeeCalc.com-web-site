<script setup lang="ts">
import type { EstimateRequest, EstimateResponse } from '~/types/api'
import {
  buildBalanceWarning,
  buildFeeLines,
  buildTransferSummary,
  buildWalletLines,
  formatSunAsTrx,
  isTronAddress,
  sunToTrxNumber
} from '~/utils/fee'

const walletAddress = 'TGrzqMjhZH85X8q3EkUfFdXUB3zSW8oDH7'
const qrCodeImage = '/qr-code-walet.jpeg'
const copied = ref(false)
let copyTimer: number | undefined

const title = `TRON (TRX) Fee Calculator \u2014 real transfer fee | CryptoFeeCalc`
const metaDescription =
  'Calculate the real TRON (TRX) transfer fee before you send: bandwidth, multi-signature and account activation costs, what the recipient gets and what leaves your wallet.'

const leadText =
  'CryptoFeeCalc is a service for estimating real crypto transfer fees. We are building precise'
  + ' on-chain calculators that show the net amount after fees. The first release focuses on TRON,'
  + ' with BTC, ETH, and other networks next.'

useHead({
  title,
  meta: [{ name: 'description', content: metaDescription }],
  link: [{ rel: 'canonical', href: 'https://cryptofeecalc.com/' }],
  htmlAttrs: { lang: 'en' }
})

const apiBase = useRuntimeConfig().public?.apiBase || ''
const isApiConfigured = Boolean(apiBase)

const form = reactive<EstimateRequest>({
  chain: 'tron',
  asset: 'TRX',
  amount: '',
  from: '',
  to: '',
  // Empty = let the API read the count from the sender's wallet permissions
  signatureCount: undefined
})

const result = ref<EstimateResponse | null>(null)
const errorMessage = ref<string>('')
const isLoading = ref<boolean>(false)
const feeLines = computed(() => (result.value ? buildFeeLines(result.value) : []))
const summary = computed(() => (result.value ? buildTransferSummary(result.value) : null))
const walletLines = computed(() => (result.value ? buildWalletLines(result.value) : []))
const balanceWarning = computed(() => (result.value ? buildBalanceWarning(result.value) : null))

/** A manual signature count, or undefined to use the wallet's own (input left empty). */
const manualSignatureCount = (): number | undefined => {
  const value = Number(form.signatureCount)
  return form.signatureCount !== undefined && String(form.signatureCount) !== '' && Number.isInteger(value) && value >= 1
    ? value
    : undefined
}

// TRX price in USD for the "≈ $" hints. Optional: if the price can't be loaded, the hints stay hidden.
const PRICE_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=tron&vs_currencies=usd'
const trxUsd = ref<number | null>(null)

const loadTrxPrice = async (): Promise<void> => {
  try {
    const data = await $fetch<{ tron?: { usd?: number } }>(PRICE_URL)
    const price = data?.tron?.usd
    trxUsd.value = typeof price === 'number' && price > 0 ? price : null
  } catch {
    trxUsd.value = null
  }
}

onMounted(loadTrxPrice)

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

/** "≈ $1.23" for an amount in sun, or '' while the price is unknown. */
const toUsd = (sun: string | undefined): string => {
  if (!trxUsd.value) return ''
  const usd = sunToTrxNumber(sun) * trxUsd.value
  if (usd > 0 && usd < 0.01) return '≈ <$0.01'
  return `≈ ${usdFormatter.format(usd)}`
}

/** Checks the API would reject anyway, caught here so the message is specific. */
const validateForm = (): string => {
  if (!isTronAddress(form.from)) return 'The "From" address does not look like a TRON address. It should start with T and have 34 characters.'
  if (!isTronAddress(form.to)) return 'The "To" address does not look like a TRON address. It should start with T and have 34 characters.'
  if (form.from === form.to) return 'The "From" and "To" addresses are the same. TRON does not allow sending TRX to the same address.'
  return ''
}

/** The API answers errors as { error: "..." }; show that text when it is there. */
const apiErrorMessage = (error: unknown): string => {
  const data = (error as { data?: { error?: unknown } })?.data
  if (data && typeof data.error === 'string' && data.error) return data.error
  const status = (error as { statusCode?: number })?.statusCode
  if (status === 429) return 'Too many requests. Please wait a minute and try again.'
  return 'Unable to calculate the fee right now. Please try again later.'
}

const copyAddress = async (): Promise<void> => {
  copied.value = false

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(walletAddress)
    } else {
      // Fallback for older browsers without the Clipboard API.
      const textarea = document.createElement('textarea')
      textarea.value = walletAddress
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'absolute'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }

    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = window.setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch (error) {
    copied.value = false
  }
}

const estimateFee = async (): Promise<void> => {
  errorMessage.value = ''
  result.value = null

  const formError = validateForm()
  if (formError) {
    errorMessage.value = formError
    return
  }

  if (!isApiConfigured) {
    errorMessage.value = 'API endpoint is not configured yet. This preview will go live soon.'
    return
  }

  isLoading.value = true

  try {
    const response = await $fetch<EstimateResponse>(`${apiBase}/api/estimate`, {
      method: 'POST',
      body: {
        chain: form.chain,
        asset: form.asset,
        amount: form.amount,
        from: form.from,
        to: form.to,
        signatureCount: manualSignatureCount()
      }
    })

    result.value = response
  } catch (error) {
    errorMessage.value = apiErrorMessage(error)
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <main class="page">
    <div class="frame">
      <header class="hero">
        <p class="brand">CryptoFeeCalc</p>
        <h1 id="estimator-title">TRON (TRX) Fee Calculator</h1>
        <p class="subtitle">
          Enter the amount and both addresses to see the real fee before you send. Calculated from live TRON network data.
        </p>
      </header>

      <section class="estimator" aria-labelledby="estimator-title">

        <form class="form" @submit.prevent="estimateFee">
          <div class="field-grid">
            <label class="field">
              <span class="field-label">Network</span>
              <select v-model="form.chain" class="field-input">
                <option value="tron">TRON</option>
              </select>
            </label>

            <label class="field">
              <span class="field-label">Asset</span>
              <select v-model="form.asset" class="field-input">
                <option value="TRX">TRX</option>
              </select>
            </label>

            <label class="field">
              <span class="field-label">Amount</span>
              <input v-model.trim="form.amount" class="field-input" required type="number" placeholder="100..." min="0.000000001" />
            </label>

            <label class="field">
              <span class="field-label">Signatures</span>
              <input
                v-model.number="form.signatureCount"
                class="field-input"
                type="number"
                min="1"
                step="1"
                placeholder="Auto"
                aria-describedby="signatures-hint"
              />
              <span id="signatures-hint" class="field-hint">
                Leave empty: we read it from the sender's wallet. Enter a number only to override.
              </span>
            </label>

            <label class="field field-wide">
              <span class="field-label">From address</span>
              <input v-model.trim="form.from" class="field-input" type="text" required  placeholder="T..." />
            </label>

            <label class="field field-wide">
              <span class="field-label">To address</span>
              <input v-model.trim="form.to" class="field-input" type="text" required placeholder="T..." />
            </label>
          </div>

          <button class="submit-button" type="submit" :disabled="isLoading">
            {{ isLoading ? 'Calculating...' : 'Estimate fee' }}
          </button>
        </form>

        <p v-if="errorMessage" class="form-status" role="status">
          {{ errorMessage }}
        </p>

        <div class="result-card">
          <p class="result-title">Estimated fee</p>
          <div v-if="balanceWarning" class="balance-warning" role="alert">
            <strong>Not enough TRX on the sender address.</strong>
            The wallet has {{ formatSunAsTrx(balanceWarning.balanceSun) }}, the transfer needs
            {{ formatSunAsTrx(balanceWarning.neededSun) }} (amount + fee), short by
            {{ formatSunAsTrx(balanceWarning.shortfallSun) }}. The network would reject this transfer.
          </div>
          <div v-if="result && summary" class="result-summary">
            <div class="summary-item">
              <span class="result-label">Recipient gets</span>
              <span class="summary-value">{{ formatSunAsTrx(summary.recipientGetsSun) }}</span>
              <span v-if="toUsd(summary.recipientGetsSun)" class="result-note">{{ toUsd(summary.recipientGetsSun) }}</span>
            </div>
            <div class="summary-item">
              <span class="result-label">Taken from your wallet</span>
              <span class="summary-value">{{ formatSunAsTrx(summary.walletDebitSun) }}</span>
              <span class="result-note">
                amount + fee<template v-if="toUsd(summary.walletDebitSun)">, {{ toUsd(summary.walletDebitSun) }}</template>
              </span>
            </div>
          </div>
          <div v-if="result" class="result-grid">
            <div v-for="line in feeLines" :key="line.label">
              <span class="result-label">{{ line.label }}</span>
              <span class="result-value">{{ line.value }}</span>
              <span v-if="line.sun && toUsd(line.sun)" class="result-note">{{ toUsd(line.sun) }}</span>
              <span v-if="line.note" class="result-note">{{ line.note }}</span>
            </div>
            <div v-for="line in walletLines" :key="line.label">
              <span class="result-label">{{ line.label }}</span>
              <span class="result-value">{{ line.value }}</span>
              <span v-if="line.sun && toUsd(line.sun)" class="result-note">{{ toUsd(line.sun) }}</span>
              <span v-if="line.note" class="result-note">{{ line.note }}</span>
            </div>
          </div>
          <p v-else class="result-placeholder">
            Enter a transfer above to see the fee and what the recipient gets.
          </p>
        </div>
      </section>

      <FeedbackForm />

      <section class="support" aria-labelledby="support-title">
        <div class="support-wrapper">
          <div class="support-content">
            <h2 id="support-title">Support the project</h2>
            <p class="support-text">
              Support keeps the calculator free and helps add new networks.
            </p>
            <div class="donation">
              <span class="label"><strong>USDT (TRC-20)</strong> donation address:</span>
              <div class="address-row">
                <code class="address">{{ walletAddress }}</code>
                <button class="copy-button" type="button" @click="copyAddress">
                  Copy address
                </button>
              </div>
              <p v-if="copied" class="copy-status" role="status" aria-live="polite">
                Address copied to clipboard.
              </p>
            </div>
          </div>
          <img :src="qrCodeImage" alt="Donation wallet QR code" class="qr-code" />
        </div>
      </section>

      <section class="about" aria-labelledby="about-title">
        <h2 id="about-title">About CryptoFeeCalc</h2>
        <p class="lead">
          {{ leadText }}
        </p>
        <div class="social">
          <a
            class="x-link"
            href="https://x.com/cryptofeecalc"
            target="_blank"
            rel="noopener noreferrer"
          >
            Follow updates on X
          </a>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&family=IBM+Plex+Sans:wght@400;500&family=Space+Grotesk:wght@500;600&display=swap');

:global(body) {
  margin: 0;
  min-height: 100vh;
  background:
    radial-gradient(circle at top, rgba(72, 160, 255, 0.18), transparent 55%),
    linear-gradient(140deg, #f5f7fb 0%, #f0f5ff 45%, #f9fafc 100%);
  color: #0b1523;
  font-family: 'IBM Plex Sans', 'Space Grotesk', sans-serif;
}

:global(*) {
  box-sizing: border-box;
}

.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 72px 20px;
}

.frame {
  width: min(860px, 100%);
  text-align: center;
  padding: 48px 42px;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 28px;
  box-shadow: 0 32px 80px rgba(15, 30, 60, 0.12);
  border: 1px solid rgba(9, 24, 46, 0.08);
  backdrop-filter: blur(12px);
}

.brand {
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.28em;
  font-weight: 600;
  color: #2a4a7b;
  margin: 0 0 20px;
}

.hero h1 {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  font-size: clamp(28px, 4vw, 40px);
  margin: 0 0 12px;
  line-height: 1.2;
  color: #0a1830;
}

.subtitle {
  margin: 0 auto;
  max-width: 640px;
  line-height: 1.5;
  font-size: 17px;
  color: #2b3b53;
}

.lead {
  margin: 0 auto 24px;
  max-width: 640px;
  line-height: 1.6;
  font-size: 16px;
  color: #2b3b53;
}

.social {
  display: flex;
  justify-content: center;
}

.about {
  margin-top: 36px;
  padding-top: 32px;
  border-top: 1px solid rgba(9, 24, 46, 0.08);
}

.about h2 {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  margin: 0 0 14px;
  font-size: 22px;
  color: #0a1830;
}

.x-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  border-radius: 999px;
  border: 1px solid rgba(9, 24, 46, 0.15);
  background: #ffffff;
  color: #1e2d42;
  font-weight: 600;
  text-decoration: none;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.x-link:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 20px rgba(10, 24, 48, 0.12);
  border-color: rgba(30, 79, 211, 0.35);
}

.support {
  margin-top: 36px;
  padding-top: 32px;
  border-top: 1px solid rgba(9, 24, 46, 0.08);
}

.support h2 {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  margin: 0 0 14px;
  font-size: 22px;
  color: #0a1830;
}

.support-text {
  margin: 0 auto 24px;
  max-width: 540px;
  color: #31425d;
}

.donation {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}

.label {
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #41597c;
}

.address-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  align-items: center;
}

.address {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 15px;
  padding: 10px 14px;
  border-radius: 12px;
  background: #f1f5ff;
  border: 1px solid rgba(9, 24, 46, 0.12);
  color: #12233a;
}

.copy-button {
  border: none;
  border-radius: 999px;
  padding: 10px 18px;
  font-weight: 600;
  background: #1e4fd3;
  color: #ffffff;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.copy-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 18px rgba(30, 79, 211, 0.25);
}

.copy-button:active {
  transform: translateY(0);
  box-shadow: none;
}

.copy-status {
  margin: 0;
  color: #1a7f4b;
  font-weight: 500;
}

.estimator {
  margin-top: 8px;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 24px;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.field-wide {
  grid-column: span 2;
}

.field-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #4b5f7a;
}

.field-input {
  border: 1px solid rgba(9, 24, 46, 0.12);
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 14px;
  font-family: 'IBM Plex Sans', sans-serif;
  background: #ffffff;
  color: #12233a;
}

.field-input:focus {
  outline: 2px solid rgba(30, 79, 211, 0.25);
  border-color: rgba(30, 79, 211, 0.35);
}

.submit-button {
  align-self: center;
  border: none;
  border-radius: 999px;
  padding: 12px 28px;
  font-weight: 600;
  background: #0f2f8a;
  color: #ffffff;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.submit-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 20px rgba(15, 47, 138, 0.2);
}

.submit-button:disabled {
  cursor: not-allowed;
  opacity: 0.7;
  box-shadow: none;
}

:global(button) {
  font: inherit;
}

.field-hint {
  font-size: 12px;
  color: #526480;
}

.result-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(9, 24, 46, 0.1);
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-value {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  font-size: 24px;
  font-weight: 600;
  color: #0a1830;
}

.balance-warning {
  margin: 0 0 16px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #fff1f0;
  border: 1px solid rgba(160, 40, 30, 0.25);
  color: #7a2a22;
  font-size: 14px;
  line-height: 1.5;
}

.form-status {
  margin: 0;
  color: #7a3d3d;
}

.result-card {
  margin-top: 24px;
  padding: 20px;
  border-radius: 18px;
  background: #f5f7ff;
  border: 1px solid rgba(9, 24, 46, 0.1);
  text-align: left;
}

.result-title {
  margin: 0 0 12px;
  font-weight: 600;
  color: #0a1830;
}

.result-grid {
  display: grid;
  gap: 12px;
}

.result-label {
  display: block;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #526480;
}

.result-value {
  font-size: 16px;
  font-weight: 600;
  color: #0a1830;
}

.result-note {
  display: block;
  font-size: 12px;
  color: #5b6b82;
}

.result-placeholder {
  margin: 0;
  color: #4f5f79;
}

.support-wrapper {
  display: flex;
  gap: 32px;
  align-items: flex-start;
  justify-content: center;
  flex-wrap: wrap;
}

.qr-code {
  width: 180px;
  height: 180px;
  border-radius: 16px;
  border: 1px solid rgba(9, 24, 46, 0.12);
  background: #fff;
  flex-shrink: 0;
}

.support-content {
  flex: 1;
  max-width: 600px;
  text-align: center;
}

.support-content h2 {
  margin-top: 0;
}

@media (max-width: 640px) {
  .page {
    padding: 24px 14px;
  }

  .brand {
    margin-bottom: 12px;
  }

  .subtitle {
    font-size: 16px;
  }

  .frame {
    padding: 36px 22px;
    border-radius: 22px;
  }

  .address-row {
    flex-direction: column;
  }

  .address {
    font-size: 14px;
  }

  .copy-button {
    width: 100%;
    max-width: 240px;
  }

  .field-grid {
    grid-template-columns: 1fr;
  }

  .result-summary {
    grid-template-columns: 1fr;
  }

  .field-wide {
    grid-column: span 1;
  }

  .submit-button {
    width: 100%;
    max-width: 240px;
  }

  .support-wrapper {
    flex-direction: column;
    align-items: center;
  }

  .qr-code {
    width: 140px;
    height: 140px;
  }
}
</style>
