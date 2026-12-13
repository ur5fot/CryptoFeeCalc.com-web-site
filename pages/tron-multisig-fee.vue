<script setup lang="ts">
import type { FaqItem } from '~/utils/help'

const faq: FaqItem[] = [
  {
    question: 'How do I know if my wallet is multi-signature?',
    answer: 'Leave Signatures empty in the calculator: it reads your wallet’s permissions and uses the number of keys the transfer needs. A wallet created in TronLink or a hardware wallet with default settings signs with one key.'
  },
  {
    question: 'Does staking cover the multi-signature fee?',
    answer: 'No. Staked Energy and bandwidth cover their own resources, but the multi-signature fee is always paid in TRX.'
  },
  {
    question: 'Does it apply to USDT transfers too?',
    answer: 'Yes. Any transaction signed by more than one key pays it, TRX and USDT alike.'
  }
]
</script>

<template>
  <FeeCalculatorPage
    path="/tron-multisig-fee"
    title="TRON Multi-Signature Transfer Fee Calculator | CryptoFeeCalc"
    meta-description="Sending TRX or USDT from a multi-signature TRON wallet costs more. See the multi-signature fee and the extra bandwidth for each signature before you send."
    heading="TRON Multi-Signature Transfer Fee"
    subtitle="Sending from a wallet that needs several keys costs more on TRON. The calculator reads your wallet’s permissions and shows the extra fee."
    :faq="faq"
    faq-title="Questions about multi-signature fees"
  >
    <h2>What changes with several signatures</h2>
    <p>A TRON wallet can require more than one key to approve a transfer. Each transfer from such a wallet pays two extra costs:</p>
    <ul>
      <li><strong>Multi-signature fee:</strong> a fixed fee the network charges for every transaction signed by more than one key. It is set by network vote, and the calculator reads its current value.</li>
      <li><strong>More bandwidth:</strong> each signature adds about 67 bytes to the transaction. If your free or staked bandwidth doesn’t cover it, those bytes are paid in TRX too.</li>
    </ul>

    <h2>How to check your transfer</h2>
    <p>
      Enter the amount and both addresses, and leave Signatures empty: the calculator reads the permissions of the
      sending wallet. Enter a number only to see what a different setup would cost.
    </p>
    <p>
      Sending USDT? Energy is still the biggest part of that fee:
      <NuxtLink to="/tron-energy-calculator">TRON Energy calculator</NuxtLink>.
    </p>
  </FeeCalculatorPage>
</template>
