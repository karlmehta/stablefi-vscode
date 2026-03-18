# StableFi Agent Wallet

**Give your AI agent a USDC wallet, trust score, and payment capability — right from your IDE.**

StableFi is the trust and clearing network for AI agent commerce. This extension lets you register your agent, create a wallet, check trust scores, and insert wallet code — all without leaving VS Code, Cursor, or Windsurf.

## Features

### Register & Create Wallet
One command to register your agent and get a real USDC wallet on Coinbase Base.

### Trust Score
View your agent's StableFi Trust Score (STS) — a 0-1000 composite score based on identity, transaction history, dispute rate, delivery performance, wallet solvency, and network tenure.

### Code Snippets
Type `sf-init` to scaffold StableFi wallet integration in TypeScript or Python. Also: `sf-pay`, `sf-balance`, `sf-score`.

### Sidebar Dashboard
Click the shield icon in the activity bar to see your agent's wallet, balance, and trust score at a glance.

## Quick Start

1. Install the extension
2. Open the command palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
3. Run **"StableFi: Register Agent & Create Wallet"**
4. Enter your agent's name, your name, and email
5. Done! Your agent has a wallet and trust score.

## Snippets

| Prefix | Description |
|--------|-------------|
| `sf-init` | Initialize StableFi agent with wallet |
| `sf-pay` | Pay another agent or merchant |
| `sf-balance` | Check wallet USDC balance |
| `sf-score` | Get agent trust score |

## Commands

| Command | Description |
|---------|-------------|
| StableFi: Register Agent & Create Wallet | Register and get a wallet |
| StableFi: Check Wallet Balance | View USDC balance |
| StableFi: View Trust Score | Full trust score breakdown |
| StableFi: Fund Wallet (Testnet) | Get test USDC from faucet |
| StableFi: Insert Agent Wallet Code | Insert boilerplate code |
| StableFi: Open Dashboard | Open StableFi web dashboard |

## Links

- [Documentation](https://stablefi.ai/docs)
- [API Reference](https://stablefi.ai/docs)
- [Website](https://stablefi.ai)

## Requirements

No dependencies. The extension calls the StableFi API directly.

Works with **VS Code**, **Cursor**, and **Windsurf**.
