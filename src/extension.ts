import * as vscode from "vscode";
import * as https from "https";

const API_BASE = "https://stablefi.ai/api";

// ─── HTTP Helper ────────────────────────────────────────────────────────

function apiCall(
  method: string,
  path: string,
  body?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const url = new URL(`${API_BASE}${path}`);
    const data = body ? JSON.stringify(body) : undefined;

    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method,
      headers: {
        "Content-Type": "application/json",
        ...(data ? { "Content-Length": Buffer.byteLength(data) } : {}),
      },
    };

    const req = https.request(options, (res) => {
      let responseData = "";
      res.on("data", (chunk) => (responseData += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(responseData));
        } catch {
          reject(new Error(`Invalid JSON: ${responseData}`));
        }
      });
    });

    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

// ─── Sidebar Webview ────────────────────────────────────────────────────

class StableFiSidebarProvider implements vscode.WebviewViewProvider {
  constructor(private readonly _extensionUri: vscode.Uri) {}

  resolveWebviewView(webviewView: vscode.WebviewView) {
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this._getHtml(webviewView.webview);

    webviewView.webview.onDidReceiveMessage(async (message) => {
      switch (message.command) {
        case "register":
          await vscode.commands.executeCommand("stablefi.registerAgent");
          webviewView.webview.html = this._getHtml(webviewView.webview);
          break;
        case "balance":
          await vscode.commands.executeCommand("stablefi.checkBalance");
          break;
        case "trustScore":
          await vscode.commands.executeCommand("stablefi.trustScore");
          break;
        case "fund":
          await vscode.commands.executeCommand("stablefi.fundWallet");
          webviewView.webview.html = this._getHtml(webviewView.webview);
          break;
        case "snippet":
          await vscode.commands.executeCommand("stablefi.insertSnippet");
          break;
        case "openDocs":
          vscode.env.openExternal(vscode.Uri.parse("https://stablefi.ai/docs"));
          break;
      }
    });
  }

  _getHtml(_webview: vscode.Webview): string {
    const config = vscode.workspace.getConfiguration("stablefi");
    const agentId = config.get<string>("agentId") || "";
    const walletId = config.get<string>("walletId") || "";
    const hasAgent = agentId.length > 0;

    return `<!DOCTYPE html>
<html>
<head>
<style>
  body {
    font-family: var(--vscode-font-family);
    color: var(--vscode-foreground);
    padding: 12px;
    font-size: 13px;
  }
  .logo {
    font-size: 16px;
    font-weight: 700;
    margin-bottom: 16px;
  }
  .logo span { color: #3b82f6; }
  .card {
    background: var(--vscode-editor-background);
    border: 1px solid var(--vscode-panel-border);
    border-radius: 8px;
    padding: 14px;
    margin-bottom: 10px;
  }
  .label {
    font-size: 11px;
    color: var(--vscode-descriptionForeground);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  .value {
    font-family: var(--vscode-editor-font-family);
    font-size: 12px;
    word-break: break-all;
  }
  .score {
    font-size: 32px;
    font-weight: 700;
    background: linear-gradient(135deg, #3b82f6, #10b981);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .tier {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 11px;
    font-weight: 600;
    background: rgba(59,130,246,0.1);
    color: #60a5fa;
  }
  button {
    width: 100%;
    padding: 10px;
    border: none;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    margin-bottom: 6px;
    font-family: var(--vscode-font-family);
  }
  .btn-primary {
    background: #3b82f6;
    color: white;
  }
  .btn-primary:hover { background: #2563eb; }
  .btn-secondary {
    background: var(--vscode-button-secondaryBackground);
    color: var(--vscode-button-secondaryForeground);
  }
  .btn-secondary:hover {
    background: var(--vscode-button-secondaryHoverBackground);
  }
  .divider {
    border-top: 1px solid var(--vscode-panel-border);
    margin: 14px 0;
  }
  .link {
    color: #3b82f6;
    text-decoration: none;
    font-size: 12px;
    cursor: pointer;
  }
  .link:hover { text-decoration: underline; }
</style>
</head>
<body>
  <div class="logo">Stable<span>Fi</span></div>

  ${
    hasAgent
      ? `
    <div class="card">
      <div class="label">Agent ID</div>
      <div class="value">${agentId}</div>
    </div>
    ${
      walletId
        ? `
    <div class="card">
      <div class="label">Wallet</div>
      <div class="value">${walletId}</div>
    </div>
    `
        : ""
    }
    <button class="btn-secondary" onclick="post('balance')">Check Balance</button>
    <button class="btn-secondary" onclick="post('trustScore')">View Trust Score</button>
    <button class="btn-secondary" onclick="post('fund')">Fund Wallet (Testnet)</button>
    <div class="divider"></div>
    <button class="btn-primary" onclick="post('snippet')">Insert Wallet Code</button>
  `
      : `
    <div class="card">
      <div style="text-align:center;padding:20px 0">
        <div style="font-size:28px;margin-bottom:8px">🛡️</div>
        <div style="font-weight:600;margin-bottom:4px">No agent registered</div>
        <div style="font-size:12px;color:var(--vscode-descriptionForeground)">
          Register your agent to get a USDC wallet and trust score
        </div>
      </div>
    </div>
    <button class="btn-primary" onclick="post('register')">Register Agent & Create Wallet</button>
  `
  }

  <div class="divider"></div>
  <div style="text-align:center">
    <span class="link" onclick="post('openDocs')">Read the docs</span>
    <span style="margin:0 8px;color:var(--vscode-descriptionForeground)">·</span>
    <span class="link" onclick="post('openDocs')">stablefi.ai</span>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    function post(cmd) {
      vscode.postMessage({ command: cmd });
    }
  </script>
</body>
</html>`;
  }
}

// ─── Commands ───────────────────────────────────────────────────────────

async function registerAgent() {
  const name = await vscode.window.showInputBox({
    prompt: "Agent name",
    placeHolder: "My AI Agent",
  });
  if (!name) return;

  const ownerName = await vscode.window.showInputBox({
    prompt: "Your name or organization",
    placeHolder: "Your Name",
  });
  if (!ownerName) return;

  const ownerEmail = await vscode.window.showInputBox({
    prompt: "Your email",
    placeHolder: "you@company.com",
  });
  if (!ownerEmail) return;

  const capsInput = await vscode.window.showInputBox({
    prompt: "Agent capabilities (comma-separated)",
    placeHolder: "data-analysis, research, coding",
  });
  const capabilities = capsInput
    ? capsInput.split(",").map((c) => c.trim())
    : [];

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: "StableFi: Registering agent...",
    },
    async () => {
      try {
        // Step 1: Register agent
        const agent = (await apiCall("POST", "/agents", {
          name,
          ownerName,
          ownerEmail,
          capabilities,
        })) as { id: string; error?: string };

        if (agent.error) {
          vscode.window.showErrorMessage(`StableFi: ${agent.error}`);
          return;
        }

        // Save agent ID
        const config = vscode.workspace.getConfiguration("stablefi");
        await config.update("agentId", agent.id, vscode.ConfigurationTarget.Global);

        // Step 2: Create wallet
        const wallet = (await apiCall("POST", "/wallets", {
          agentId: agent.id,
        })) as {
          walletId: string;
          address: string;
          onChain: boolean;
          error?: string;
        };

        if (wallet.error) {
          vscode.window.showWarningMessage(
            `Agent registered (${agent.id}) but wallet creation failed: ${wallet.error}`
          );
          return;
        }

        await config.update("walletId", wallet.walletId, vscode.ConfigurationTarget.Global);

        const onChainMsg = wallet.onChain
          ? "Real Coinbase wallet on Base!"
          : "Wallet created.";

        vscode.window.showInformationMessage(
          `✅ StableFi: Agent registered!\n\n` +
            `Agent: ${agent.id}\n` +
            `Wallet: ${wallet.address}\n` +
            `${onChainMsg}`,
          "Copy Agent ID",
          "Insert Code"
        ).then((selection) => {
          if (selection === "Copy Agent ID") {
            vscode.env.clipboard.writeText(agent.id);
          } else if (selection === "Insert Code") {
            insertSnippetForAgent(agent.id);
          }
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        vscode.window.showErrorMessage(`StableFi: ${msg}`);
      }
    }
  );
}

async function checkBalance() {
  const config = vscode.workspace.getConfiguration("stablefi");
  const walletId = config.get<string>("walletId");

  if (!walletId) {
    vscode.window.showWarningMessage(
      "StableFi: No wallet registered. Run 'StableFi: Register Agent' first."
    );
    return;
  }

  try {
    const wallet = (await apiCall("GET", `/wallets/${walletId}`)) as {
      balance_usdc: string;
      address: string;
      agent_name: string;
      trust_score: number;
      trust_tier: string;
      error?: string;
    };

    if (wallet.error) {
      vscode.window.showErrorMessage(`StableFi: ${wallet.error}`);
      return;
    }

    vscode.window.showInformationMessage(
      `💰 ${wallet.agent_name}\n` +
        `Balance: ${wallet.balance_usdc} USDC\n` +
        `Address: ${wallet.address}\n` +
        `Trust: ${wallet.trust_score} (${wallet.trust_tier})`
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    vscode.window.showErrorMessage(`StableFi: ${msg}`);
  }
}

async function viewTrustScore() {
  const config = vscode.workspace.getConfiguration("stablefi");
  const agentId = config.get<string>("agentId");

  if (!agentId) {
    vscode.window.showWarningMessage(
      "StableFi: No agent registered. Run 'StableFi: Register Agent' first."
    );
    return;
  }

  try {
    const score = (await apiCall("GET", `/trust-score/${agentId}`)) as {
      agentName: string;
      score: number;
      tier: string;
      maxScore: number;
      factors: Record<string, { score: number; maxScore: number }>;
      error?: string;
    };

    if (score.error) {
      vscode.window.showErrorMessage(`StableFi: ${score.error}`);
      return;
    }

    const factors = Object.entries(score.factors)
      .map(([k, v]) => `  ${k}: ${v.score}/${v.maxScore}`)
      .join("\n");

    const panel = vscode.window.createWebviewPanel(
      "stablefiTrustScore",
      `Trust Score: ${score.agentName}`,
      vscode.ViewColumn.One,
      {}
    );

    panel.webview.html = `<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: system-ui; padding: 40px; background: #0a0b14; color: #e8eaed; }
  .score { font-size: 72px; font-weight: 700; background: linear-gradient(135deg, #3b82f6, #10b981); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .tier { display: inline-block; padding: 4px 16px; border-radius: 20px; font-size: 14px; font-weight: 600; background: rgba(59,130,246,0.1); color: #60a5fa; margin-top: 8px; }
  .bar-bg { height: 8px; background: #1f2937; border-radius: 4px; margin: 6px 0; }
  .bar { height: 8px; border-radius: 4px; background: linear-gradient(90deg, #3b82f6, #10b981); }
  .factor { display: flex; align-items: center; gap: 16px; padding: 12px 0; border-bottom: 1px solid #1f2937; }
  .factor-name { width: 200px; font-size: 14px; }
  .factor-bar { flex: 1; }
  .factor-score { width: 80px; text-align: right; font-family: monospace; font-size: 14px; color: #60a5fa; }
  h1 { margin: 0; font-size: 18px; color: #9ca3af; }
</style>
</head>
<body>
  <h1>${score.agentName}</h1>
  <div class="score">${score.score}</div>
  <div class="tier">${score.tier.toUpperCase()}</div>
  <div style="margin-top: 8px; font-size: 13px; color: #6b7280;">out of ${score.maxScore}</div>

  <div style="margin-top: 32px;">
    ${Object.entries(score.factors)
      .map(
        ([name, val]) => `
      <div class="factor">
        <div class="factor-name">${name.replace(/([A-Z])/g, " $1").trim()}</div>
        <div class="factor-bar">
          <div class="bar-bg"><div class="bar" style="width: ${(val.score / val.maxScore) * 100}%"></div></div>
        </div>
        <div class="factor-score">${val.score} / ${val.maxScore}</div>
      </div>`
      )
      .join("")}
  </div>
</body>
</html>`;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    vscode.window.showErrorMessage(`StableFi: ${msg}`);
  }
}

async function fundWallet() {
  const config = vscode.workspace.getConfiguration("stablefi");
  const walletId = config.get<string>("walletId");

  if (!walletId) {
    vscode.window.showWarningMessage("StableFi: No wallet. Register first.");
    return;
  }

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: "StableFi: Requesting testnet USDC from faucet...",
    },
    async () => {
      try {
        const result = (await apiCall("POST", `/wallets/${walletId}/fund`, {
          source: "faucet",
        })) as { newBalance: string; txHash: string; error?: string };

        if (result.error) {
          vscode.window.showErrorMessage(`StableFi: ${result.error}`);
          return;
        }

        vscode.window.showInformationMessage(
          `✅ Funded! New balance: ${result.newBalance} USDC\nTx: ${result.txHash}`
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        vscode.window.showErrorMessage(`StableFi: ${msg}`);
      }
    }
  );
}

function insertSnippetForAgent(agentId?: string) {
  const config = vscode.workspace.getConfiguration("stablefi");
  const id = agentId || config.get<string>("agentId") || "YOUR_AGENT_ID";

  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showWarningMessage("StableFi: Open a file first.");
    return;
  }

  const lang = editor.document.languageId;
  let snippet: string;

  if (lang === "python") {
    snippet = `from stablefi import StableFi
import os

sf = StableFi(api_key=os.environ["STABLEFI_API_KEY"])
agent = sf.agents.get("${id}")

# Your agent can now transact with USDC
# balance = agent.wallet.balance()
# agent.wallet.pay(to="agt_seller_id", amount="10.00")
`;
  } else {
    snippet = `import { StableFi } from '@stablefi/sdk';

const sf = new StableFi({ apiKey: process.env.STABLEFI_API_KEY! });
const agent = await sf.agents.get('${id}');

// Your agent can now transact with USDC
// const balance = await agent.wallet.balance();
// await agent.wallet.pay({ to: 'agt_seller_id', amount: '10.00' });
`;
  }

  editor.insertSnippet(new vscode.SnippetString(snippet));
}

async function insertSnippet() {
  insertSnippetForAgent();
}

function openDashboard() {
  const config = vscode.workspace.getConfiguration("stablefi");
  const agentId = config.get<string>("agentId");
  if (agentId) {
    vscode.env.openExternal(
      vscode.Uri.parse(`https://stablefi.ai/agents/${agentId}`)
    );
  } else {
    vscode.env.openExternal(vscode.Uri.parse("https://stablefi.ai/docs"));
  }
}

// ─── Activation ─────────────────────────────────────────────────────────

export function activate(context: vscode.ExtensionContext) {
  // Register sidebar
  const sidebarProvider = new StableFiSidebarProvider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("stablefi.sidebar", sidebarProvider)
  );

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand("stablefi.registerAgent", registerAgent),
    vscode.commands.registerCommand("stablefi.checkBalance", checkBalance),
    vscode.commands.registerCommand("stablefi.trustScore", viewTrustScore),
    vscode.commands.registerCommand("stablefi.fundWallet", fundWallet),
    vscode.commands.registerCommand("stablefi.insertSnippet", insertSnippet),
    vscode.commands.registerCommand("stablefi.openDashboard", openDashboard)
  );

  // Show welcome message on first install
  const hasShownWelcome = context.globalState.get("stablefi.welcomed");
  if (!hasShownWelcome) {
    vscode.window
      .showInformationMessage(
        "StableFi: Give your AI agent a USDC wallet! Click the shield icon in the sidebar to get started.",
        "Open StableFi",
        "Read Docs"
      )
      .then((selection) => {
        if (selection === "Open StableFi") {
          vscode.commands.executeCommand("stablefi.sidebar.focus");
        } else if (selection === "Read Docs") {
          vscode.env.openExternal(
            vscode.Uri.parse("https://stablefi.ai/docs")
          );
        }
      });
    context.globalState.update("stablefi.welcomed", true);
  }
}

export function deactivate() {}
