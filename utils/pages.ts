/** Pages linked from every calculator page, so people and search engines find them. */
export interface GuidePage {
  path: string
  label: string
}

export const GUIDE_PAGES: GuidePage[] = [
  { path: '/', label: 'TRON fee calculator for TRX and USDT' },
  { path: '/usdt-trc20-fee', label: 'USDT (TRC-20) transfer fee' },
  { path: '/tron-energy-calculator', label: 'TRON Energy calculator for USDT' },
  { path: '/tron-multisig-fee', label: 'Multi-signature transfer fee on TRON' },
  { path: '/why-usdt-fee-doubles', label: 'Why a USDT transfer sometimes costs twice as much' }
]

/** The MCP server for AI agents (code in the API repo) and its public listing on Glama. */
export const MCP_SERVER = {
  endpoint: 'https://api.cryptofeecalc.com/mcp',
  listing: 'https://glama.ai/mcp/connectors/io.github.ur5fot/cryptofeecalc'
}
