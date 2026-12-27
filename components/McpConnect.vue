<script setup lang="ts">
import { CLAUDE_CODE_COMMAND, CURSOR_INSTALL_URL, GLAMA_LISTING, MCP_ENDPOINT, VSCODE_INSTALL_URL } from '~/utils/mcp'

/** How to connect the calculator's MCP server to an AI agent. */
type CopyTarget = 'address' | 'command'

const copied = ref<CopyTarget | null>(null)
const status = ref('')
const addressEl = ref<HTMLElement | null>(null)
const commandEl = ref<HTMLElement | null>(null)
let copyTimer: number | undefined

const copy = async (target: CopyTarget): Promise<void> => {
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(target === 'address' ? MCP_ENDPOINT : CLAUDE_CODE_COMMAND)
    copied.value = target
    status.value = target === 'address' ? 'Server address copied.' : 'Command copied.'
    copyTimer = window.setTimeout(() => {
      copied.value = null
      status.value = ''
    }, 2000)
  } catch {
    // The browser refused clipboard access: select the text, so it can be copied by hand.
    const element = target === 'address' ? addressEl.value : commandEl.value
    if (element) window.getSelection()?.selectAllChildren(element)
    copied.value = null
    status.value = 'Could not copy. The text is selected, copy it by hand.'
  }
}

onBeforeUnmount(() => clearTimeout(copyTimer))
</script>

<template>
  <section class="mcp" aria-labelledby="mcp-title">
    <h2 id="mcp-title">Use it from an AI agent</h2>
    <p>
      AI agents can ask this calculator for a fee through its MCP server.
      It needs no key or sign-in, takes public addresses only and cannot send anything.
    </p>

    <h3>Server address</h3>
    <div class="copy-row">
      <code ref="addressEl">{{ MCP_ENDPOINT }}</code>
      <button type="button" aria-label="Copy the server address" @click="copy('address')">
        {{ copied === 'address' ? 'Copied' : 'Copy' }}
      </button>
    </div>

    <h3>Cursor and VS Code</h3>
    <div class="install-row">
      <a class="install" :href="CURSOR_INSTALL_URL">Add to Cursor</a>
      <a class="install" :href="VSCODE_INSTALL_URL">Add to VS Code</a>
    </div>
    <p class="note">Opens the app, which asks you to confirm. The app has to be installed.</p>

    <h3>Claude Code</h3>
    <div class="copy-row">
      <code ref="commandEl">{{ CLAUDE_CODE_COMMAND }}</code>
      <button type="button" aria-label="Copy the Claude Code command" @click="copy('command')">
        {{ copied === 'command' ? 'Copied' : 'Copy' }}
      </button>
    </div>

    <h3>Claude</h3>
    <p>
      Open Customize &gt; Connectors, choose “Add custom connector” and paste the server address.
      On Team and Enterprise plans an Owner adds it.
    </p>

    <p class="listing">
      <a :href="GLAMA_LISTING" target="_blank" rel="noopener">CryptoFeeCalc MCP server on Glama</a>
    </p>

    <p class="status" role="status" aria-live="polite">{{ status }}</p>
  </section>
</template>

<style scoped>
.mcp {
  margin-top: 40px;
  text-align: left;
  line-height: 1.6;
  color: #2c3c55;
}

.mcp h2 {
  font-family: 'Space Grotesk', 'IBM Plex Sans', sans-serif;
  margin: 0 0 12px;
  font-size: 22px;
  color: #0a1830;
}

.mcp h3 {
  margin: 16px 0 6px;
  font-size: 15px;
  font-weight: 600;
  color: #0a1830;
}

.mcp p {
  margin: 0;
}

.copy-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.copy-row code {
  flex: 1;
  min-width: 0;
  font-family: 'IBM Plex Mono', monospace;
  font-size: 14px;
  line-height: 1.5;
  padding: 9px 14px;
  border-radius: 12px;
  background: #f1f5ff;
  border: 1px solid rgba(9, 24, 46, 0.12);
  color: #12233a;
  overflow-wrap: anywhere;
}

.copy-row button {
  flex-shrink: 0;
  min-width: 84px;
  border: none;
  border-radius: 999px;
  padding: 10px 18px;
  font-weight: 600;
  background: #1e4fd3;
  color: #ffffff;
  cursor: pointer;
}

.install-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.install {
  padding: 9px 18px;
  border-radius: 999px;
  border: 1px solid rgba(9, 24, 46, 0.2);
  background: #ffffff;
  color: #1e2d42;
  font-weight: 600;
  text-decoration: none;
}

.install:hover {
  border-color: rgba(30, 79, 211, 0.5);
}

.copy-row button:focus-visible,
.install:focus-visible {
  outline: 3px solid rgba(30, 79, 211, 0.45);
  outline-offset: 2px;
}

.mcp .note {
  margin-top: 6px;
  font-size: 13px;
  color: #526480;
}

.mcp .listing {
  margin-top: 16px;
}

.mcp .listing a {
  color: #1e4fd3;
}

.mcp .status {
  min-height: 1.6em;
  margin-top: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #1a7f4b;
}
</style>
