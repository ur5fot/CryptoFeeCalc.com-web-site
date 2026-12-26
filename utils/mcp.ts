/**
 * Ways to connect the CryptoFeeCalc MCP server (code in the API repo) to an AI agent.
 * Link formats come from the clients' own docs:
 * - Cursor: name + base64 of the mcp.json entry (cursor.com/docs/mcp/install-links)
 * - VS Code: URL-encoded JSON with the name inside (code.visualstudio.com/api/extension-guides/ai/mcp)
 */
export const MCP_ENDPOINT = 'https://api.cryptofeecalc.com/mcp'
export const MCP_NAME = 'cryptofeecalc'
/** Public listing; the awesome-remote-mcp-servers list on GitHub requires this link on the site. */
export const GLAMA_LISTING = 'https://glama.ai/mcp/connectors/io.github.ur5fot/cryptofeecalc'

export const CLAUDE_CODE_COMMAND = `claude mcp add --transport http ${MCP_NAME} ${MCP_ENDPOINT}`

export const CURSOR_INSTALL_URL =
  `cursor://anysphere.cursor-deeplink/mcp/install?name=${MCP_NAME}`
  + `&config=${encodeURIComponent(btoa(JSON.stringify({ url: MCP_ENDPOINT })))}`

export const VSCODE_INSTALL_URL =
  `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: MCP_NAME, type: 'http', url: MCP_ENDPOINT }))}`
