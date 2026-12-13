<script setup lang="ts">
import type { FaqItem } from '~/utils/help'

const faq: FaqItem[] = [
  {
    question: 'Is the USDT fee paid in USDT?',
    answer: 'No. On TRON the fee for a USDT transfer is paid in TRX. The recipient gets the full USDT amount, and your wallet needs enough TRX (or Energy) to cover the fee.'
  },
  {
    question: 'Why did my USDT transfer fail with "out of energy"?',
    answer: 'The wallet set a fee limit lower than the Energy the transfer needed, or there was not enough TRX to burn for it. The TRX burned for the failed attempt is not returned. Check the fee here first and keep that much TRX on the sending address.'
  },
  {
    question: 'Do exchanges charge the same fee?',
    answer: 'No. An exchange sets its own withdrawal fee for USDT on TRON. This calculator shows the network fee for a transfer from your own wallet.'
  }
]
</script>

<template>
  <FeeCalculatorPage
    path="/usdt-trc20-fee"
    title="USDT TRC-20 Transfer Fee Calculator (TRON) | CryptoFeeCalc"
    meta-description="How much does it cost to send USDT on TRON? Enter both addresses and see the real TRC-20 fee in TRX: Energy, bandwidth and whether the recipient already holds USDT."
    heading="USDT TRC-20 Transfer Fee Calculator"
    subtitle="See how much TRX a USDT transfer on TRON will cost before you send it. The calculator reads both wallets and the network’s current prices."
    default-asset="USDT"
    :faq="faq"
    faq-title="Questions about USDT fees"
  >
    <h2>What a USDT transfer on TRON costs</h2>
    <p>
      USDT on TRON is a TRC-20 token, so sending it runs the USDT smart contract. That needs two network
      resources, and whatever your wallet doesn’t have is paid by burning TRX:
    </p>
    <ul>
      <li><strong>Energy</strong> pays for running the contract. It is the biggest part of the fee: about 65,000 Energy when the recipient already holds USDT, and about 130,000 when they don’t.</li>
      <li><strong>Bandwidth</strong> pays for the size of the transaction. Every activated address gets some free bandwidth each day.</li>
      <li><strong>Multi-signature fee</strong>, only if your wallet signs with more than one key.</li>
    </ul>
    <p>
      The calculator checks your Energy and bandwidth, your balances and the recipient’s address, then multiplies
      what is missing by the network’s current price. The result is what leaves your wallet, in TRX.
    </p>

    <h2>How to pay less for USDT transfers</h2>
    <ul>
      <li>Send to an address that already holds USDT when you can: it needs about half the Energy.</li>
      <li>Stake TRX for Energy. Energy you get from staking is used first and refills over 24 hours.</li>
      <li>Rent Energy for a single transfer from an Energy rental service. CryptoFeeCalc doesn’t sell Energy, so the numbers here are neutral.</li>
      <li>Group payments: one larger transfer costs the same Energy as one small one.</li>
    </ul>
    <p>
      Not sure why the same transfer cost different amounts?
      <NuxtLink to="/why-usdt-fee-doubles">Why a USDT transfer sometimes costs twice as much</NuxtLink>.
    </p>
  </FeeCalculatorPage>
</template>
