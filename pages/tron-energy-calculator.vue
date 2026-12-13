<script setup lang="ts">
import type { FaqItem } from '~/utils/help'

const faq: FaqItem[] = [
  {
    question: 'How much Energy does a USDT transfer need?',
    answer: 'About 65,000 Energy when the recipient already holds USDT and about 130,000 when they don’t. The calculator reads the exact number for your transfer.'
  },
  {
    question: 'How fast does Energy refill?',
    answer: 'Energy from staking is used first and refills gradually over 24 hours after you use it.'
  },
  {
    question: 'What happens if I have some Energy but not enough?',
    answer: 'Your Energy covers part of the transfer and the rest is paid by burning TRX at the network’s current price. The calculator shows both parts.'
  },
  {
    question: 'Does a TRX transfer need Energy?',
    answer: 'No. A plain TRX transfer uses only bandwidth. Energy is needed for smart contracts such as USDT.'
  }
]
</script>

<template>
  <FeeCalculatorPage
    path="/tron-energy-calculator"
    title="TRON Energy Calculator for USDT Transfers | CryptoFeeCalc"
    meta-description="How much TRON Energy does your USDT transfer need, how much your stake covers and how much TRX you burn for the rest. Free calculator using live network data."
    heading="TRON Energy Calculator"
    subtitle="Find out how much Energy your USDT (TRC-20) transfer needs, how much your staked or delegated Energy covers, and how much TRX the rest costs."
    default-asset="USDT"
    :faq="faq"
    faq-title="Questions about TRON Energy"
  >
    <h2>What TRON Energy is</h2>
    <p>
      Energy is the TRON resource that pays for running smart contracts, such as the USDT contract. Unlike bandwidth,
      there is no free daily Energy. You get it by staking TRX, by someone delegating it to you, or by renting it.
      Any Energy you don’t have is paid by burning TRX at a price the network sets by vote.
    </p>

    <h2>Energy for a USDT transfer</h2>
    <table>
      <thead>
        <tr><th>Recipient</th><th>Energy needed</th></tr>
      </thead>
      <tbody>
        <tr><td>Already holds USDT</td><td>about 65,000</td></tr>
        <tr><td>Holds no USDT yet</td><td>about 130,000</td></tr>
      </tbody>
    </table>
    <p>
      The second case needs about twice as much because the USDT contract has to create the recipient’s balance.
      The calculator above checks which case applies and shows how much of the Energy your stake covers.
    </p>

    <h2>Stake or rent?</h2>
    <ul>
      <li><strong>Staking</strong> suits regular senders: the Energy refills every 24 hours, and unstaking takes a 14-day wait.</li>
      <li><strong>Renting</strong> suits a few transfers: you pay a rental service for Energy delegated to your address for a short time. Compare its price with the TRX the calculator says you would burn.</li>
    </ul>
    <p>
      More on the fee itself: <NuxtLink to="/usdt-trc20-fee">USDT (TRC-20) transfer fee</NuxtLink>.
    </p>
  </FeeCalculatorPage>
</template>
