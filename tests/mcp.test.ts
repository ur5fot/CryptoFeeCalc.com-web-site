import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CLAUDE_CODE_COMMAND, CURSOR_INSTALL_URL, MCP_ENDPOINT, VSCODE_INSTALL_URL } from '../utils/mcp.ts'

test('Cursor link carries the name and the base64 config', () => {
  const url = new URL(CURSOR_INSTALL_URL)
  assert.equal(url.protocol, 'cursor:')
  assert.equal(url.host + url.pathname, 'anysphere.cursor-deeplink/mcp/install')
  assert.equal(url.searchParams.get('name'), 'cryptofeecalc')
  assert.deepEqual(JSON.parse(atob(url.searchParams.get('config') ?? '')), { url: MCP_ENDPOINT })
})

test('VS Code link carries the server as encoded JSON', () => {
  const [head, query] = VSCODE_INSTALL_URL.split('?')
  assert.equal(head, 'vscode:mcp/install')
  assert.deepEqual(JSON.parse(decodeURIComponent(query)), { name: 'cryptofeecalc', type: 'http', url: MCP_ENDPOINT })
})

test('Claude Code command', () => {
  assert.equal(CLAUDE_CODE_COMMAND, 'claude mcp add --transport http cryptofeecalc https://api.cryptofeecalc.com/mcp')
})
