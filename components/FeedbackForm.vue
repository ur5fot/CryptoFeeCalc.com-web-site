<script setup lang="ts">
import type { FeedbackRequest, FeedbackResponse } from '~/types/api'

const MESSAGE_MIN = 3
const MESSAGE_MAX = 2000
const CONTACT_MAX = 200
const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

const config = useRuntimeConfig().public
const apiBase = config.apiBase || ''
const siteKey = config.turnstileSiteKey || ''
const isEnabled = Boolean(apiBase && siteKey)

const isOpen = ref(false)
const message = ref('')
const contact = ref('')
const website = ref('') // honeypot, hidden from people
const token = ref('')
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
const errorMessage = ref('')
const widgetEl = ref<HTMLElement | null>(null)
let widgetId: string | undefined

const messageLength = computed(() => message.value.trim().length)
const canSubmit = computed(
  () => messageLength.value >= MESSAGE_MIN && Boolean(token.value) && status.value !== 'sending'
)

let scriptPromise: Promise<void> | null = null
const loadTurnstile = (): Promise<void> => {
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = TURNSTILE_SCRIPT
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Turnstile failed to load'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

const renderWidget = async (): Promise<void> => {
  try {
    await loadTurnstile()
    await nextTick()
    if (!window.turnstile || !widgetEl.value || widgetId) return
    widgetId = window.turnstile.render(widgetEl.value, {
      sitekey: siteKey,
      theme: 'light',
      callback: (value: string) => {
        token.value = value
      },
      'expired-callback': () => {
        token.value = ''
      },
      'error-callback': () => {
        token.value = ''
      }
    })
  } catch (error) {
    status.value = 'error'
    errorMessage.value = 'The spam check could not load. Please refresh the page and try again.'
  }
}

const resetWidget = (): void => {
  token.value = ''
  if (window.turnstile && widgetId) window.turnstile.reset(widgetId)
}

const openForm = async (): Promise<void> => {
  isOpen.value = true
  if (status.value === 'sent') status.value = 'idle'
  await renderWidget()
}

const closeForm = (): void => {
  isOpen.value = false
  if (window.turnstile && widgetId) window.turnstile.remove(widgetId)
  widgetId = undefined
  token.value = ''
}

const submit = async (): Promise<void> => {
  if (!canSubmit.value) return

  status.value = 'sending'
  errorMessage.value = ''

  const body: FeedbackRequest = {
    message: message.value.trim(),
    contact: contact.value.trim() || undefined,
    page: window.location.pathname,
    turnstileToken: token.value,
    website: website.value || undefined
  }

  try {
    await $fetch<FeedbackResponse>(`${apiBase}/api/feedback`, { method: 'POST', body })
    status.value = 'sent'
    message.value = ''
    contact.value = ''
    closeForm()
  } catch (error: any) {
    status.value = 'error'
    const statusCode = error?.response?.status
    errorMessage.value =
      statusCode === 429
        ? 'Too many messages in a short time. Please try again in a minute.'
        : 'Could not send your message. Please try again.'
    resetWidget()
  }
}

onBeforeUnmount(() => {
  if (window.turnstile && widgetId) window.turnstile.remove(widgetId)
})
</script>

<template>
  <section v-if="isEnabled" class="feedback" aria-labelledby="feedback-title">
    <h2 id="feedback-title">Feedback</h2>

    <template v-if="!isOpen">
      <p v-if="status === 'sent'" class="feedback-success" role="status" aria-live="polite">
        Thank you! Your message has been sent.
      </p>
      <p v-else class="feedback-text">
        Found a wrong fee or missing a network? Tell us.
      </p>
      <button class="feedback-toggle" type="button" @click="openForm">
        {{ status === 'sent' ? 'Send another message' : 'Send feedback' }}
      </button>
    </template>

    <form v-else class="feedback-form" @submit.prevent="submit">
      <label class="field">
        <span class="field-label">Message</span>
        <textarea
          v-model="message"
          class="field-input feedback-message"
          required
          rows="4"
          :minlength="MESSAGE_MIN"
          :maxlength="MESSAGE_MAX"
          placeholder="What should we fix or add?"
        />
        <span class="field-hint">{{ messageLength }} / {{ MESSAGE_MAX }}</span>
      </label>

      <label class="field">
        <span class="field-label">Email or contact (optional)</span>
        <input
          v-model="contact"
          class="field-input"
          type="text"
          autocomplete="email"
          :maxlength="CONTACT_MAX"
          placeholder="If you want a reply"
        />
      </label>

      <!-- Honeypot: hidden from people, bots tend to fill it -->
      <div class="feedback-hp" aria-hidden="true">
        <label>
          Website
          <input v-model="website" type="text" name="website" tabindex="-1" autocomplete="off" />
        </label>
      </div>

      <div ref="widgetEl" class="feedback-turnstile" />

      <p v-if="status === 'error'" class="form-status" role="status">
        {{ errorMessage }}
      </p>

      <div class="feedback-actions">
        <button class="feedback-cancel" type="button" @click="closeForm">Cancel</button>
        <button class="submit-button" type="submit" :disabled="!canSubmit">
          {{ status === 'sending' ? 'Sending...' : 'Send' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.feedback {
  margin-top: 36px;
  padding-top: 32px;
  border-top: 1px solid rgba(9, 24, 46, 0.08);
}

.feedback h2 {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  margin: 0 0 14px;
  font-size: 22px;
  color: #0a1830;
}

.feedback-text {
  margin: 0 auto 20px;
  max-width: 540px;
  color: #31425d;
}

.feedback-success {
  margin: 0 auto 20px;
  color: #1a7f4b;
  font-weight: 500;
}

.feedback-toggle {
  display: inline-flex;
  align-items: center;
  padding: 10px 20px;
  border-radius: 999px;
  border: 1px solid rgba(9, 24, 46, 0.15);
  background: #ffffff;
  color: #1e2d42;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.feedback-toggle:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 20px rgba(10, 24, 48, 0.12);
  border-color: rgba(30, 79, 211, 0.35);
}

.feedback-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 560px;
  margin: 0 auto;
  text-align: left;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #4b5f7a;
}

.field-hint {
  align-self: flex-end;
  font-size: 12px;
  color: #5b6b82;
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

.feedback-message {
  resize: vertical;
  min-height: 96px;
}

.feedback-hp {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.feedback-turnstile {
  min-height: 65px;
}

.form-status {
  margin: 0;
  color: #7a3d3d;
}

.feedback-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}

.feedback-cancel {
  border: 1px solid rgba(9, 24, 46, 0.15);
  border-radius: 999px;
  padding: 12px 24px;
  font-weight: 600;
  background: #ffffff;
  color: #1e2d42;
  cursor: pointer;
}

.submit-button {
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

@media (max-width: 640px) {
  .feedback-actions button {
    width: 100%;
    max-width: 240px;
  }
}
</style>
