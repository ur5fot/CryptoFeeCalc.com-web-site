<script setup lang="ts">
import type { FaqItem } from '~/utils/help'

const faq: FaqItem[] = [
  {
    question: 'Will the second transfer to the same address be cheaper?',
    answer: 'Yes, as long as the recipient still holds some USDT. Once their balance exists, the contract only updates it, which needs about half the Energy.'
  },
  {
    question: 'Does the amount I send change the fee?',
    answer: 'No. Sending 10 USDT and 10,000 USDT needs the same Energy. What changes the fee is the recipient’s balance, your Energy and bandwidth, and the network’s prices.'
  }
]
</script>

<template>
  <FeeCalculatorPage
    path="/why-usdt-fee-doubles"
    title="Why a USDT TRC-20 Transfer Sometimes Costs Twice as Much | CryptoFeeCalc"
    meta-description="Sent USDT on TRON twice and paid about double the second time? Here is why: the recipient holds no USDT, you ran out of Energy, or the network price changed."
    heading="Why a USDT transfer sometimes costs twice as much"
    subtitle="You send the same USDT on TRON twice and the fee is about double the second time. Here are the reasons, and how to see the fee before you send."
    default-asset="USDT"
    :faq="faq"
    faq-title="Questions"
    og-type="article"
  >
    <h2>1. The recipient holds no USDT yet</h2>
    <p>
      This is the most common reason. The USDT contract keeps a balance for every address that holds USDT. If the
      recipient has never held USDT, or has sent all of it away, the contract has to create their balance first.
      That needs about 130,000 Energy instead of about 65,000, so the fee in TRX is about twice as high.
    </p>
    <p>
      This is why sending to a fresh exchange deposit address or a brand-new wallet often costs double, while the next
      transfer to the same address is cheaper.
    </p>

    <h2>2. Your Energy ran out</h2>
    <p>
      Staked or rented Energy is used first and costs nothing. If the first transfer used it up, the second one pays
      for all its Energy by burning TRX. Energy from staking refills over 24 hours.
    </p>

    <h2>3. Your free bandwidth ran out</h2>
    <p>
      Bandwidth is a smaller part of the fee, but once the free daily bandwidth is spent, every transfer pays for its
      bytes in TRX as well.
    </p>

    <h2>4. The network changed its prices</h2>
    <p>
      The price of Energy in TRX is set by a vote of TRON’s super representatives and can change. In August 2025 the
      network cut it by more than half, so older guides that quote fixed numbers may be out of date.
    </p>

    <h2>Check before you send</h2>
    <p>
      The calculator above reads the recipient’s address, your Energy and bandwidth, and the current prices, and shows
      which of these cases applies to your transfer. For the full breakdown, see
      <NuxtLink to="/usdt-trc20-fee">USDT (TRC-20) transfer fee</NuxtLink>.
    </p>
  </FeeCalculatorPage>
</template>
