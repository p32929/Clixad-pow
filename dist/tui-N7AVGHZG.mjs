#!/usr/bin/env node
import {
  AD_FORMATS,
  AuthError,
  DEFAULT_MAX_STEPS,
  DIRECT_ASK_TIMEOUT_MS,
  HOW_IT_WORKS,
  INIT_HINT,
  INIT_PROMPT,
  INTERRUPTED_CALL,
  LimitRefusalError,
  MAX_SESSIONS,
  MIN_BANNER_WIDTH,
  MODES,
  MODE_LABEL,
  MaintenanceError,
  McpHub,
  NO_PREMIUM_CREDITS,
  NO_SEARCH_INSTRUCTION,
  PaywallError,
  PremiumLockedError,
  PromptTooLongError,
  SPINNER_TICKS_PER_FRAME,
  SUMMARY_ACK,
  SUMMARY_LEAD,
  TERMS_NOTICE,
  TERMS_URL,
  TOOLS,
  TodoList,
  VERSION,
  VERSION_LABEL,
  accessColumn,
  accumulateToolCall,
  adsPerTaskLabel,
  autoModeOffered,
  autoModeUnavailable,
  budgetUntilLabel,
  collectContext,
  colorEnabled,
  compact,
  compactBanner,
  compactionCost,
  compactionHelps,
  contextTokensFor,
  conversationTokens,
  createPermit,
  createState,
  deleteSession,
  diffTint,
  earlyStopLines,
  effortLabel,
  effortRaised,
  effortsOf,
  estimateClause,
  estimateTask,
  estimateTokens,
  freeHelpLine,
  freeTierNotice,
  gatewayName,
  grantLabel,
  howItWorksLines,
  interruptedConversation,
  isNewerVersion,
  jsonBytes,
  listSessions,
  listWorkspaceFiles,
  loadHistory,
  loadMcpConfig,
  loadSession,
  maxStepsOf,
  mentionRoom,
  mergeReasoningDetails,
  messageText,
  modeInstruction,
  newSessionId,
  nextMode,
  openBrowser,
  packsFromClause,
  parseEffortArg,
  parseLoginArgs,
  parseSSE,
  parseSpendable,
  parseStepsArg,
  performLogin,
  pickReviewModel,
  preferencesInstruction,
  premiumHeadline,
  premiumLocked,
  premiumLowNotice,
  premiumShortNotice,
  premiumUnlockHint,
  redeemMessage,
  referLines,
  renderDiffRows,
  requestTokens,
  resolveEffort,
  rewardedAdLine,
  rowTaskHint,
  runAgent,
  safeDetail,
  safeResolve,
  saveConfig,
  saveEffort,
  saveHistory,
  saveSession,
  savedEffort,
  shells,
  shortCredits,
  shortLinkText,
  shortfallHeadline,
  shouldSuggestInit,
  sliceColumns,
  spendOn,
  spinnerFrames,
  sponsorPreference,
  stepsSummary,
  streakLabel,
  switchMode,
  taskVerdict,
  toolSchemaFor,
  usageEvent,
  usd,
  visibleLength,
  walletSummaryLines,
  webSearchCostLine,
  welcomeBanner,
  withCompactAdvice
} from "./chunk-HSQWD6JS.mjs";

// src/tui/index.tsx
import "react";
import { render } from "ink";

// src/tui/app.tsx
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Box as Box2, Static, Text as Text2, useApp, useInput, usePaste, useStdout } from "ink";

// src/direct.ts
var OPENROUTER_BASE = "https://openrouter.ai/api/v1";
var LOCAL_SERVERS = [
  { name: "Ollama", baseUrl: "http://127.0.0.1:11434/v1" },
  { name: "LM Studio", baseUrl: "http://127.0.0.1:1234/v1" }
];
var LOCAL_CONTEXT_TOKENS = 32768;
var PROBE_MS = 700;
function ownKeyOf(config) {
  return config.ownKey?.trim() || void 0;
}
function looksLikeOpenRouterKey(value) {
  return /^sk-or-[A-Za-z0-9_-]{20,}$/.test(value.trim());
}
function maskKey(key) {
  const k = key.trim();
  return k.length <= 12 ? "sk-or-\u2026" : `${k.slice(0, 9)}\u2026${k.slice(-4)}`;
}
function ownKeyBackend(key, model) {
  if (!model.openrouter_slug) return void 0;
  return {
    kind: "own_key",
    baseUrl: OPENROUTER_BASE,
    apiKey: key,
    model: model.openrouter_slug,
    label: `${model.id} on your key`,
    // The window Clixad serves the model under: it keeps a long prompt below
    // the size some providers bill at a higher price, on your bill as on ours.
    contextTokens: model.context_window ?? LOCAL_CONTEXT_TOKENS
  };
}
function localBackend(baseUrl, model, contextTokens = LOCAL_CONTEXT_TOKENS) {
  return { kind: "local", baseUrl, model, label: `${model} (local)`, contextTokens };
}
function localServers(env = process.env) {
  const custom = env.CLIXAD_LOCAL_URL?.trim().replace(/\/+$/, "");
  return custom && /^https?:\/\//.test(custom) ? [{ name: "your server", baseUrl: custom }, ...LOCAL_SERVERS] : [...LOCAL_SERVERS];
}
async function probeLocal(servers = localServers(), fetchImpl = fetch) {
  const found = await Promise.all(
    servers.map(async (s) => {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), PROBE_MS);
      try {
        const res = await fetchImpl(`${s.baseUrl}/models`, { signal: ac.signal });
        if (!res.ok) return void 0;
        const body = await res.json();
        const models = (body.data ?? []).map((m) => m.id).filter((id) => typeof id === "string" && id.length > 0);
        return models.length ? { ...s, models } : void 0;
      } catch {
        return void 0;
      } finally {
        clearTimeout(timer);
      }
    })
  );
  return found.filter((f) => f !== void 0);
}
var DirectClient = class {
  constructor(backend, balance, fetchImpl = (...args) => fetch(...args)) {
    this.backend = backend;
    this.balance = balance;
    this.fetchImpl = fetchImpl;
  }
  backend;
  balance;
  fetchImpl;
  used = { calls: 0, inputTokens: 0, outputTokens: 0 };
  /** What this client used since the last call to this, and start counting again. */
  takeUsage() {
    const u = this.used;
    this.used = { calls: 0, inputTokens: 0, outputTokens: 0 };
    return u;
  }
  async chatStream(messages, _model, opts = {}) {
    const b = this.backend;
    let res;
    try {
      res = await this.fetchImpl(`${b.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...b.apiKey ? { Authorization: `Bearer ${b.apiKey}` } : {},
          ...b.kind === "own_key" ? { "X-Title": "Clixad" } : {}
        },
        body: JSON.stringify({
          model: b.model,
          messages,
          ...opts.tools ? { tools: opts.tools } : {},
          stream: true,
          stream_options: { include_usage: true },
          ...b.kind === "own_key" ? { usage: { include: true } } : {}
        }),
        signal: opts.signal
      });
    } catch (err) {
      if (opts.signal?.aborted || err?.name === "AbortError") throw err;
      throw new Error(
        b.kind === "local" ? `The local model server at ${b.baseUrl} is not answering. Start it again, or /local off to go back to Clixad.` : `OpenRouter could not be reached (${err.message}). Nothing was charged by Clixad.`
      );
    }
    if (!res.ok || !res.body) throw new Error(await failure(b, res));
    let content = "";
    let finishReason = "stop";
    const calls = /* @__PURE__ */ new Map();
    const reasoning = [];
    let usage;
    let streamError;
    for await (const evt of parseSSE(res.body)) {
      if (evt === "[DONE]") break;
      let json;
      try {
        json = JSON.parse(evt);
      } catch {
        continue;
      }
      if (json.error) streamError = typeof json.error.message === "string" ? safeDetail(json.error.message) : "the model stream failed";
      const choice = json.choices?.[0];
      const delta = choice?.delta?.content;
      if (delta) {
        content += delta;
        opts.onDelta?.(delta);
      }
      for (const [index, part] of (choice?.delta?.tool_calls ?? []).entries()) accumulateToolCall(calls, part, index);
      mergeReasoningDetails(reasoning, choice?.delta?.reasoning_details);
      if (choice?.finish_reason) finishReason = choice.finish_reason;
      if (json.usage) usage = json.usage;
    }
    if (streamError) throw new Error(`${b.label}: ${streamError}`);
    this.used.calls += 1;
    this.used.inputTokens += usage?.prompt_tokens ?? 0;
    this.used.outputTokens += usage?.completion_tokens ?? 0;
    const message = { role: "assistant", content: content || null };
    if (calls.size > 0) {
      message.tool_calls = [...calls.entries()].sort(([a], [b2]) => a - b2).map(([, c]) => c);
      if (reasoning.length) message.reasoning_details = reasoning;
    }
    return { message, finishReason, creditsCharged: 0, balance: this.balance() };
  }
};
async function failure(b, res) {
  let detail = "";
  try {
    const text = await res.text();
    try {
      const j = JSON.parse(text);
      const m = typeof j.error === "string" ? j.error : j.error?.message;
      detail = typeof m === "string" ? safeDetail(m) : safeDetail(text);
    } catch {
      detail = safeDetail(text);
    }
  } catch {
    detail = "";
  }
  const tail = detail ? `: ${detail}` : "";
  if (b.kind === "own_key") {
    if (res.status === 401 || res.status === 403)
      return `OpenRouter refused your key (${res.status})${tail}. Check it with /key, or /key off to go back to Clixad.`;
    if (res.status === 402)
      return `Your OpenRouter account is out of credits (402)${tail}. Top it up at openrouter.ai, or /key off to go back to Clixad.`;
    return `OpenRouter answered ${res.status}${tail}. Nothing was charged by Clixad; /key off goes back to Clixad.`;
  }
  return `The local model server answered ${res.status}${tail}. /local off goes back to Clixad.`;
}
function directMeta(kind, used) {
  const tokens = used.inputTokens + used.outputTokens;
  const where = kind === "own_key" ? "your OpenRouter key" : "local model";
  return `[${where}${tokens > 0 ? ` \xB7 ${tokens.toLocaleString("en-US")} tokens` : ""} \xB7 no Clixad credits]`;
}
function savedDirectBackend(config, env = process.env) {
  const d = config.direct;
  if (!d || !d.model) return null;
  if (d.kind === "own_key") {
    const key = ownKeyOf(config);
    if (!key) return null;
    return { kind: "own_key", baseUrl: OPENROUTER_BASE, apiKey: key, model: d.model, label: `${d.model} on your key`, contextTokens: d.contextTokens ?? LOCAL_CONTEXT_TOKENS };
  }
  if (!d.baseUrl || !/^https?:\/\//.test(d.baseUrl)) return null;
  return localBackend(d.baseUrl, d.model, d.contextTokens ?? LOCAL_CONTEXT_TOKENS);
}
function valveLine(hasKey) {
  return hasKey ? "No credits needed either: carry on with your own OpenRouter key or a local model (press enter)." : "No credits needed either: /key <your OpenRouter key> or a local model (Ollama, LM Studio) keeps you going.";
}
var VALVE_HELP = "  Two ways on that use no Clixad credits:\n  \xB7 your own OpenRouter key: /key sk-or-\u2026 saves it and carries on with the same model, billed to your OpenRouter account.\n  \xB7 a model on your machine: start Ollama or LM Studio, then /local picks one of its models.\n  Either way the requests go from your machine to that provider, not through us. /key off or /local off goes back to Clixad.";
function directSwitchLine(b) {
  return b.kind === "own_key" ? `now on your OpenRouter key: ${b.model}, billed to your OpenRouter account` : `now on a local model: ${b.model} at ${b.baseUrl}${b.contextTokens === LOCAL_CONTEXT_TOKENS ? ` (kept under ${LOCAL_CONTEXT_TOKENS.toLocaleString("en-US")} tokens; a server set to less cuts prompts short)` : ""}`;
}
function directStartLine(b) {
  return `${directSwitchLine(b)}. ${b.kind === "own_key" ? "/key off" : "/local off"} goes back to Clixad.`;
}

// src/announcements.ts
var CREDIT_MODEL_NOTICE_ID = "credit-model-2026-11-14";
var CREDIT_MODEL_NOTICE = "Since 14 November the budget models are free every day up to a daily limit, and our own surveys and\n  the daily login streak raise that limit instead of adding credits. Credits you already have stay in\n  your balance and work as before.";
function creditModelNotice(config, streak, newAccount) {
  if (config.seenNotices?.includes(CREDIT_MODEL_NOTICE_ID)) return { text: null, markSeen: false };
  if (!streak?.freeAllowance) return { text: null, markSeen: false };
  return { text: newAccount ? null : CREDIT_MODEL_NOTICE, markSeen: true };
}
function withNoticeSeen(config, id) {
  config.seenNotices = [...config.seenNotices ?? [], id];
  return config;
}

// src/mentions.ts
var TRAILING = /[),;:]+$/;
var MAX_MENTION_CHARS = 12e4;
var MENTIONS_HEADING = "\n\n# Files the user referenced\n";
function findMentions(text) {
  const out = [];
  for (const match of text.matchAll(/(?:^|\s)@([^\s]+)/g)) {
    const path = match[1].replace(TRAILING, "");
    if (path && !out.includes(path)) out.push(path);
  }
  return out;
}
function expandMentions(text, root, limit = MAX_MENTION_CHARS) {
  const mentions = findMentions(text);
  if (mentions.length === 0) return { text, attached: [], partial: [], images: [] };
  const blocks = [];
  const attached = [];
  const partial = [];
  const images = [];
  let used = 0;
  for (const path of mentions) {
    if (used >= limit) break;
    let body;
    try {
      safeResolve(root, path);
      body = TOOLS.read_file({ root, room: limit - used, attach: (image) => images.push(image) }, { path });
    } catch {
      continue;
    }
    const room = limit - used;
    const clipped = jsonBytes(body) > room ? `${body.slice(0, room)}
\u2026 [attachment truncated \u2014 read the rest with read_file]` : body;
    used += jsonBytes(clipped);
    attached.push(path);
    const stops = /\n… showing lines (\d+)-(\d+) of (\d+)[.:]/.exec(clipped.slice(-300));
    if (stops) partial.push({ path, from: Number(stops[1]), to: Number(stops[2]), total: Number(stops[3]) });
    blocks.push(`--- ${path} ---
${clipped}`);
  }
  if (blocks.length === 0) return { text, attached: [], partial: [], images: [] };
  return {
    text: `${text}${MENTIONS_HEADING}Their contents are below, already read for you \u2014 do not call read_file on them again, except to read on where one says it stops.

` + blocks.join("\n\n"),
    attached,
    partial,
    images
  };
}

// src/update.ts
import { spawn } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
var UPDATE_COMMAND = "npm install -g https://github.com/p32929/Clixad-pow/archive/refs/heads/main.tar.gz";
function runningPackageDir() {
  const dir = fileURLToPath(new URL("..", import.meta.url));
  try {
    return realpathSync(dir);
  } catch {
    return dir;
  }
}
function readPackageVersion(dir) {
  try {
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    return typeof pkg.version === "string" ? pkg.version : void 0;
  } catch {
    return void 0;
  }
}
async function detectInstall(packageDir, npmRoot, exists = existsSync, platform = process.platform) {
  const p = packageDir.split(sep).join("/");
  if (p.includes("/_npx/")) return { kind: "npx" };
  if (!p.includes("/node_modules/")) return { kind: "source", dir: packageDir };
  if (p.includes("/.pnpm/") || p.includes("/pnpm/global/") || p.includes("/pnpm-global/")) return { kind: "manager", manager: "pnpm" };
  if (p.includes("/.bun/install/global/")) return { kind: "manager", manager: "bun" };
  if (p.includes("/yarn/global/") || p.includes("/.yarn/")) return { kind: "manager", manager: "yarn" };
  const prefix = globalPrefixOf(packageDir, exists, platform);
  if (prefix) return { kind: "npm", dir: dirname(packageDir), prefix };
  const root = await npmRoot();
  if (root) {
    const expected = join(root, "clixad");
    let real = expected;
    try {
      real = realpathSync(expected);
    } catch {
    }
    if (same(real, packageDir) || same(expected, packageDir)) return { kind: "npm", dir: root };
  }
  return { kind: "elsewhere", dir: packageDir };
}
function globalPrefixOf(packageDir, exists = existsSync, platform = process.platform) {
  const modules = dirname(packageDir);
  if (basename(packageDir) !== "clixad" || basename(modules) !== "node_modules") return void 0;
  if (platform === "win32") {
    const prefix2 = dirname(modules);
    return exists(join(prefix2, "clixad.cmd")) ? prefix2 : void 0;
  }
  const lib = dirname(modules);
  if (basename(lib) !== "lib") return void 0;
  const prefix = dirname(lib);
  return exists(join(prefix, "bin", "clixad")) ? prefix : void 0;
}
function same(a, b) {
  const norm = (s) => (process.platform === "win32" ? s.toLowerCase() : s).replace(/[\\/]+$/, "");
  return norm(a) === norm(b);
}
var VERSION2 = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
function installCommand(version2) {
  return `npm install -g clixad@${version2 && VERSION2.test(version2) ? version2 : "latest"}`;
}
function npmErrorCode(stderr) {
  return /npm (?:error|ERR!) code (\w+)/.exec(stderr)?.[1];
}
function npmErrorDetail(stderr) {
  for (const raw of stderr.split(/\r?\n/)) {
    const line2 = raw.replace(/\x1b\[[0-9;]*m/g, "").trim();
    const m = /^npm (?:error|ERR!)\s*(.*)$/.exec(line2);
    if (!m) continue;
    const text = m[1].trim();
    if (!text || /^(code|errno|syscall|path|dest|A complete log|Log files|\d{4}-)/.test(text)) continue;
    return text.length > 200 ? `${text.slice(0, 199)}\u2026` : text;
  }
  return void 0;
}
var PERMISSION = /* @__PURE__ */ new Set(["EACCES", "EPERM"]);
var NETWORK = /* @__PURE__ */ new Set(["ENOTFOUND", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ENETUNREACH", "EHOSTUNREACH"]);
var NOT_PUBLISHED = /* @__PURE__ */ new Set(["ETARGET", "E404"]);
async function runUpdate(deps, signal) {
  if (!signal.aborted) return { status: "fork", command: UPDATE_COMMAND };
  let npmMissing = false;
  const npmRoot = async () => {
    const r2 = await deps.npm(["root", "-g"], signal).catch(() => void 0);
    if (r2?.error?.code === "ENOENT") npmMissing = true;
    const out = r2 && r2.code === 0 ? r2.stdout.trim().split(/\r?\n/).pop()?.trim() : void 0;
    return out || void 0;
  };
  const install = await detectInstall(deps.packageDir, npmRoot, deps.exists, deps.platform);
  if (signal.aborted) return { status: "aborted", command: UPDATE_COMMAND };
  if (npmMissing) return { status: "failed", reason: "no-npm", command: UPDATE_COMMAND };
  if (install.kind !== "npm") return { status: "unsupported", install };
  const latest = await deps.latest(signal).catch(() => void 0) ?? deps.gatewayLatest;
  if (signal.aborted) return { status: "aborted", command: UPDATE_COMMAND };
  if (latest && VERSION2.test(latest) && !isNewerVersion(latest, deps.current)) {
    return { status: "current", version: deps.current };
  }
  const command2 = installCommand(latest);
  const target = latest && VERSION2.test(latest) ? latest : "latest";
  const r = await deps.npm(
    ["install", "-g", `clixad@${target}`, "--no-fund", "--no-audit", ...install.prefix ? ["--prefix", install.prefix] : []],
    signal
  );
  if (signal.aborted) return { status: "aborted", command: command2 };
  if (r.error) {
    return r.error.code === "ENOENT" ? { status: "failed", reason: "no-npm", command: command2 } : { status: "failed", reason: "other", command: command2, detail: r.error.message.slice(0, 200) };
  }
  if (r.code !== 0) {
    const code = npmErrorCode(r.stderr);
    if (code && PERMISSION.has(code)) return { status: "failed", reason: "permission", command: command2, dir: install.dir };
    if (code && NETWORK.has(code)) return { status: "failed", reason: "network", command: command2 };
    if (code && NOT_PUBLISHED.has(code)) return { status: "failed", reason: "not-published", command: command2 };
    const detail = npmErrorDetail(r.stderr);
    return { status: "failed", reason: "other", command: command2, ...detail ? { detail } : {} };
  }
  const now = deps.installedVersion(deps.packageDir) ?? (target === "latest" ? void 0 : target);
  if (!now || now === deps.current) {
    return {
      status: "failed",
      reason: "other",
      command: command2,
      detail: `npm finished, but the clixad in ${deps.packageDir} is still ${deps.current}`
    };
  }
  return { status: "updated", from: deps.current, to: now };
}
function updateLines(o) {
  switch (o.status) {
    case "fork":
      return {
        tone: "plain",
        lines: ["clixad-pow is installed from GitHub, not npm, so /update does not install it. To update, run this in a terminal:", `  ${o.command}`]
      };
    case "current":
      return { tone: "good", lines: [`clixad-pow ${o.version} is the newest version.`] };
    case "updated":
      return {
        tone: "good",
        lines: [
          `Updated clixad from ${o.from} to ${o.to}.`,
          "Restart it to use the new version: /exit, then `clixad-pow --continue` picks this conversation up again."
        ]
      };
    case "aborted":
      return {
        tone: "warn",
        lines: ["(stopped) npm was told to stop. If clixad does not start next time, run:", `  ${o.command}`]
      };
    case "unsupported": {
      const i = o.install;
      if (i.kind === "npx") {
        return { tone: "plain", lines: ["This clixad runs through npx. `npx clixad@latest` starts the newest version."] };
      }
      if (i.kind === "source") {
        return {
          tone: "plain",
          lines: [`This clixad runs from a source checkout (${i.dir}).`, "Update it with git pull and a rebuild; /update only updates an npm install."]
        };
      }
      if (i.kind === "manager") {
        const command2 = i.manager === "pnpm" ? "pnpm add -g clixad@latest" : i.manager === "bun" ? "bun add -g clixad@latest" : "yarn global add clixad@latest";
        return { tone: "plain", lines: [`This clixad was installed with ${i.manager}. Update it with:`, `  ${command2}`] };
      }
      return {
        tone: "warn",
        lines: [
          `This clixad is not in npm's global folder (${i.dir}), or npm could not be asked where that is.`,
          "Update it where you installed it, or install it globally with:",
          `  ${UPDATE_COMMAND}`
        ]
      };
    }
    case "failed": {
      const run = `  ${o.command}`;
      switch (o.reason) {
        case "permission":
          return {
            tone: "error",
            lines: [
              `The update did not go through: npm may not write to its global folder${o.dir ? ` (${o.dir})` : ""}.`,
              "Run it yourself in a terminal (on macOS or Linux, with sudo if your Node install needs it):",
              run
            ]
          };
        case "network":
          return {
            tone: "error",
            lines: ["The update did not go through: npm could not reach the registry. Check the connection and try /update again, or run:", run]
          };
        case "not-published":
          return {
            tone: "error",
            lines: ["The update did not go through: npm does not have that version yet. Try again in a few minutes, or run:", run]
          };
        case "no-npm":
          return {
            tone: "error",
            lines: ["npm was not found on this machine's PATH, so /update cannot run it. Update clixad the way you installed it."]
          };
        default:
          return {
            tone: "error",
            lines: [
              `The update did not go through${o.detail ? `: ${o.detail}` : "."}`,
              "Run it yourself to see npm's whole answer:",
              run
            ]
          };
      }
    }
  }
}
function runCommand(command2, args, signal) {
  return new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    const done = (r) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    const child = spawn(command2, [...args], {
      shell: process.platform === "win32",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NO_UPDATE_NOTIFIER: "1", npm_config_update_notifier: "false" }
    });
    child.stdout?.on("data", (d) => stdout += d.toString("utf8"));
    child.stderr?.on("data", (d) => stderr += d.toString("utf8"));
    child.on("error", (error) => done({ code: null, stdout, stderr, error }));
    child.on("close", (code) => done({ code, stdout, stderr }));
    const stop = () => child.kill("SIGINT");
    if (signal.aborted) stop();
    else signal.addEventListener("abort", stop, { once: true });
  });
}
async function registryLatest(signal) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 5e3);
  const forward = () => ac.abort();
  signal.addEventListener("abort", forward, { once: true });
  try {
    const res = await fetch("https://registry.npmjs.org/clixad/latest", {
      signal: ac.signal,
      headers: { accept: "application/json" }
    });
    if (!res.ok) return void 0;
    const body = await res.json();
    return typeof body.version === "string" && VERSION2.test(body.version) ? body.version : void 0;
  } catch {
    return void 0;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", forward);
  }
}
function realUpdateDeps(current, gatewayLatest) {
  return {
    packageDir: runningPackageDir(),
    current,
    npm: (args, signal) => runCommand("npm", args, signal),
    latest: registryLatest,
    installedVersion: readPackageVersion,
    gatewayLatest
  };
}
function updateNotice(latest, current, shown, today) {
  if (!latest || !isNewerVersion(latest, current)) return void 0;
  const mark = `${latest}@${today}`;
  if (shown === mark) return void 0;
  return { text: `clixad-pow ${latest} is out (you have ${current}). /update shows the install command.`, mark };
}

// src/tui/replay.ts
function shellNote(command2, output) {
  return `I ran \`${command2}\` in the workspace myself. Its output:

${output}`;
}
var SHELL_NOTE = /^I ran `([^\n]*)` in the workspace myself\. Its output:\n\n([\s\S]*)$/;
var IMAGE_NOTE = /^Here (?:is the image|are the images) you read \(/;
function failed(result) {
  return result.startsWith("error: ") || result === INTERRUPTED_CALL;
}
function typedText(text) {
  if (text.startsWith(SUMMARY_LEAD) || IMAGE_NOTE.test(text) || SHELL_NOTE.test(text)) return void 0;
  const cut = text.indexOf(MENTIONS_HEADING);
  const typed = (cut >= 0 ? text.slice(0, cut) : text).trim();
  return typed || void 0;
}
function isSummary(text) {
  return text.startsWith(SUMMARY_LEAD);
}
function shellCommand(text) {
  return SHELL_NOTE.exec(text)?.[1];
}
function parseToolArgs(raw) {
  return parseArgs(raw);
}
function parseArgs(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function replayItems(messages) {
  const answers = /* @__PURE__ */ new Map();
  for (const m of messages) {
    if (m.role === "tool" && m.tool_call_id) answers.set(m.tool_call_id, messageText(m));
  }
  const out = [];
  for (const m of messages) {
    if (m.role === "user") {
      const text = messageText(m);
      if (text.startsWith(SUMMARY_LEAD)) {
        out.push({ kind: "notice", text: "earlier messages were summarised to save context; the summary is what the model has" });
        continue;
      }
      if (IMAGE_NOTE.test(text)) continue;
      const shell = SHELL_NOTE.exec(text);
      if (shell) {
        out.push({ kind: "user", text: `!${shell[1]}` });
        out.push({ kind: "tool", name: "!", args: { command: shell[1] }, result: shell[2] ?? "", ok: true });
        continue;
      }
      const cut = text.indexOf(MENTIONS_HEADING);
      const typed = (cut >= 0 ? text.slice(0, cut) : text).trim();
      if (typed) out.push({ kind: "user", text: typed });
      continue;
    }
    if (m.role === "assistant") {
      const text = messageText(m).trim();
      if (text && text !== SUMMARY_ACK) out.push({ kind: "assistant", text });
      for (const call of m.tool_calls ?? []) {
        const result = answers.get(call.id) ?? INTERRUPTED_CALL;
        out.push({
          kind: "tool",
          name: call.function.name,
          args: parseArgs(call.function.arguments),
          result,
          ok: !failed(result)
        });
      }
    }
  }
  return out;
}

// src/undo.ts
var WRITES = /* @__PURE__ */ new Set(["write_file", "edit_file"]);
var COMMANDS = /* @__PURE__ */ new Set(["run_command", "kill_shell"]);
function planUndo(messages) {
  let at = -1;
  let summarised = false;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role !== "user") continue;
    const text = messageText(m);
    if (isSummary(text)) {
      summarised = true;
      break;
    }
    if (typedText(text) !== void 0) {
      at = i;
      break;
    }
  }
  if (at < 0) return { ok: false, reason: summarised ? "summarised" : "empty" };
  const undone = messages.slice(at);
  const results = /* @__PURE__ */ new Map();
  for (const m of undone) if (m.role === "tool" && m.tool_call_id) results.set(m.tool_call_id, messageText(m));
  const files = [];
  let commands = 0;
  let toolCalls = 0;
  for (const m of undone.slice(1)) {
    if (m.role === "user" && shellCommand(messageText(m)) !== void 0) commands++;
    if (m.role !== "assistant") continue;
    for (const call of m.tool_calls ?? []) {
      const result = results.get(call.id);
      if (result === void 0 || failed(result)) continue;
      const name = call.function.name;
      if (WRITES.has(name)) {
        const path = parseToolArgs(call.function.arguments).path;
        if (typeof path === "string" && path && !files.includes(path)) files.push(path);
      } else if (COMMANDS.has(name)) commands++;
      else if (name.startsWith("mcp__")) toolCalls++;
    }
  }
  return {
    ok: true,
    plan: { kept: messages.slice(0, at), text: typedText(messageText(messages[at])), files, commands, toolCalls }
  };
}
var count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function undoLines(plan) {
  const done = "Took back your last message. It is in the input box to edit and send again; the model no longer sees it or anything after it.";
  const what = [];
  if (plan.files.length) {
    const shown = plan.files.slice(0, 5).join(", ");
    what.push(`edited ${shown}${plan.files.length > 5 ? ` and ${plan.files.length - 5} more` : ""}`);
  }
  if (plan.commands) what.push(`ran ${count(plan.commands, "command", "commands")}`);
  if (plan.toolCalls) what.push(`made ${count(plan.toolCalls, "MCP tool call", "MCP tool calls")}`);
  const kept = what.length ? `Not undone: the credits it used, and the changes on disk. The agent ${what.join(", ")}; those stay as they are.` : "Not undone: the credits it used. The agent changed no files for it.";
  return { done, kept };
}
function nothingToUndo(reason) {
  return reason === "summarised" ? "Nothing to undo: your earlier messages were summarised to save context, and the summary cannot be taken apart." : "Nothing to undo: you have not sent a message in this conversation yet.";
}
var UNSENT_UNDO = "Your last message was refused or failed before the agent did anything, so it is not in the conversation and there was nothing to take back. It is in the input box again.";

// src/sponsor/counter.ts
function createTally() {
  return { shown: 0, byLine: {} };
}
function recordImpression(tally, lineId) {
  tally.shown += 1;
  tally.byLine[lineId] = (tally.byLine[lineId] ?? 0) + 1;
}

// src/sponsor/lines.ts
var HOUSE_LINES = [
  { id: "modes", text: "shift+tab cycles permission modes \u2014 plan mode is read-only" },
  { id: "interrupt", text: "esc stops a run mid-turn; tokens already generated are billed" },
  { id: "continue", text: "clixad --continue picks up the last session in this directory" },
  { id: "sessions", text: "clixad --resume lists your saved sessions" },
  { id: "context-files", text: "a CLIXAD.md or AGENTS.md in the repo root joins every prompt" },
  { id: "compaction", text: "long sessions compact themselves before the context fills up" },
  { id: "headless", text: 'clixad -p "\u2026" runs headless, with read-only tools' },
  { id: "model-switch", text: "/model switches model mid-session \u2014 the conversation carries over" },
  { id: "help", text: "/help lists every slash command" },
  // Placed here rather than at the end of the list on purpose: the rotation is
  // the list, and appending it would put three business-y lines (earn,
  // screenout, this) back to back at the close of every cycle — the one stretch
  // that would read as an ad break.
  { id: "referral", text: "pass it on: clixad.io" },
  { id: "wallet", text: "/wallet shows your balance and what you've earned today" },
  { id: "cheapest-first", text: "/model lists cheapest-turn-first" },
  { id: "model-cost", text: "current model: {ads_per_task}", needs: "ads_per_task" },
  { id: "earn", text: "/earn: offers pay {grant}", needs: "grant" },
  { id: "screenout", text: "a screenout pays nothing and is normal \u2014 just start another" }
];

// src/sponsor/provider.ts
function fill(line2, facts) {
  if (!line2.needs) return line2.text;
  const value = line2.needs === "grant" ? facts.grant : facts.adsPerTask;
  if (!value) return null;
  return line2.text.replace(`{${line2.needs}}`, value);
}
function houseSource(lines = HOUSE_LINES) {
  return {
    provider: "house",
    pick(index, previousId, facts) {
      if (lines.length === 0) return null;
      const start = (index % lines.length + lines.length) % lines.length;
      for (let step = 0; step < lines.length; step++) {
        const line2 = lines[(start + step) % lines.length];
        if (line2.id === previousId) continue;
        const text = fill(line2, facts);
        if (text) return { id: line2.id, text };
      }
      return null;
    }
  };
}
function sponsorSource(provider = "house") {
  switch (provider) {
    case "house":
      return houseSource();
  }
}

// src/sponsor/visibility.ts
var VisibilityClock = class {
  tracks = /* @__PURE__ */ new Map();
  /** The keys on screen as of `now`. Every key not in `onScreen` is off screen from `now`. */
  observe(onScreen, now) {
    const visible = new Set(onScreen);
    for (const [key, track] of this.tracks) {
      if (track.since !== null && !visible.has(key)) {
        track.done.push([track.since, now]);
        track.since = null;
      }
    }
    for (const key of visible) {
      const track = this.tracks.get(key) ?? { since: null, done: [] };
      if (track.since === null) track.since = now;
      this.tracks.set(key, track);
    }
  }
  /**
   * The longest unbroken stretch `key` was on screen up to `now`, counting
   * only time from `from` on (a place is measured from the moment a booked
   * line could first have been drawn in it). Zero for a key never seen.
   */
  longest(key, now, from = Number.NEGATIVE_INFINITY) {
    const track = this.tracks.get(key);
    if (!track) return 0;
    const stretches = track.since === null ? track.done : [...track.done, [track.since, now]];
    let best = 0;
    for (const [start, end] of stretches) best = Math.max(best, Math.min(end, now) - Math.max(start, from));
    return Math.max(0, best);
  }
  /** Forget everything: a new turn measures from nothing. */
  reset() {
    this.tracks.clear();
  }
};
function placeKey(format) {
  return `place:${format}`;
}

// src/sponsor/hyperlink.ts
function version(v) {
  const m = /^(\d+)(?:\.(\d+))?/.exec(v ?? "");
  return m ? [Number(m[1]), Number(m[2] ?? 0)] : [0, 0];
}
var atLeast = (v, major, minor) => v[0] > major || v[0] === major && v[1] >= minor;
function hyperlinksEnabled({ isTTY, env }) {
  const force = env.FORCE_HYPERLINK?.trim().toLowerCase();
  if (force !== void 0 && force !== "") return !(force === "0" || force === "false");
  if (!isTTY) return false;
  if (env.CI !== void 0 && env.CI !== "") return false;
  if (env.TERM === "dumb") return false;
  if (env.WT_SESSION) return true;
  switch (env.TERM_PROGRAM) {
    case "iTerm.app":
      return atLeast(version(env.TERM_PROGRAM_VERSION), 3, 1);
    case "WezTerm":
    case "ghostty":
      return true;
    case "vscode":
      return atLeast(version(env.TERM_PROGRAM_VERSION), 1, 72);
  }
  if (env.TERM === "xterm-kitty" || env.KITTY_WINDOW_ID) return true;
  if (env.KONSOLE_VERSION) return true;
  if (env.VTE_VERSION) return Number(env.VTE_VERSION) >= 5001;
  return false;
}
function osc8(text, url) {
  const safe = url.replace(/[\u0000-\u001f\u007f-\u009f]/g, "");
  return `\x1B]8;;${safe}\x07${text}\x1B]8;;\x07`;
}

// src/sponsor/render.ts
function sponsorEnabled({ isTTY, env, configEnabled }) {
  const flag = env.CLIXAD_SPONSOR?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off" || flag === "no") return false;
  const forced = flag === "1" || flag === "true" || flag === "on" || flag === "yes";
  if (!isTTY) return false;
  if (env.TERM === "dumb") return false;
  if (forced) return true;
  if (configEnabled === false) return false;
  if (env.NO_COLOR !== void 0 && env.NO_COLOR !== "") return false;
  if (env.CI !== void 0 && env.CI !== "") return false;
  return true;
}
var SPONSOR_SIGIL = "\u2726";
var SPONSOR_MARKER = `${SPONSOR_SIGIL} clixad \xB7`;
var AD_LABEL = "Ad";
var INDENT = "  ";
var HOUSE_MARKER_ROW = `${INDENT}${SPONSOR_MARKER} `;
var AD_MARKER_ROW = `${INDENT}${SPONSOR_SIGIL} `;
var LABEL_ROW = `${AD_LABEL} \xB7 `;
var MIN_BODY_COLS = 12;
var SHORT_AD_COLS = 29;
var AD_MIN_COLS = visibleLength(AD_MARKER_ROW) + visibleLength(LABEL_ROW) + SHORT_AD_COLS;
var AD_FULL_PREFIX_MIN_COLS = visibleLength(HOUSE_MARKER_ROW) + visibleLength(LABEL_ROW) + SHORT_AD_COLS;
function adFitsWidth(cols) {
  return cols >= AD_MIN_COLS;
}
var SIDEBAR_BODY_COLS = SHORT_AD_COLS + 9;
var SIDEBAR_RULE = "\u2502 ";
var SIDEBAR_CARD_COLS = visibleLength(SIDEBAR_RULE) + SIDEBAR_BODY_COLS;
var SIDEBAR_MIN_COLS = 50 + SIDEBAR_CARD_COLS;
function adFitsFormat(format, cols) {
  return format === "sidebar_card" ? cols >= SIDEBAR_MIN_COLS : adFitsWidth(cols);
}
var LINK_SEPARATOR = " \xB7 ";
function sidebarCard(line2, cols, linkText) {
  if (!adFitsFormat("sidebar_card", cols)) return null;
  const text = line2.trim();
  if (!text) return null;
  const body = visibleLength(text) <= SIDEBAR_BODY_COLS ? text : `${sliceColumns(text, SIDEBAR_BODY_COLS - 1).trimEnd()}\u2026`;
  const label = `${SPONSOR_SIGIL} ${AD_LABEL}`;
  const link = linkText && visibleLength(label) + visibleLength(LINK_SEPARATOR) + visibleLength(linkText) <= SIDEBAR_BODY_COLS ? linkText : null;
  return { rule: SIDEBAR_RULE, label, link, body };
}
function sponsorRow(line2, cols, origin, linkText, linkRequired = false) {
  const marker = origin === "house" || cols >= AD_FULL_PREFIX_MIN_COLS ? HOUSE_MARKER_ROW : AD_MARKER_ROW;
  const label = origin === "network" ? LABEL_ROW : null;
  if (origin === "network" && !adFitsWidth(cols)) return null;
  const room = cols - visibleLength(marker) - (label ? visibleLength(label) : 0);
  if (room < MIN_BODY_COLS) return null;
  if (origin === "network" && linkText) {
    const linkCols = visibleLength(LINK_SEPARATOR) + visibleLength(linkText);
    const whole = visibleLength(line2) + linkCols;
    if (whole <= room) return { marker, label, body: line2, link: linkText, origin };
    if (linkRequired && room - linkCols >= MIN_LINKED_COPY_COLS) {
      const copy = room - linkCols;
      return { marker, label, body: `${sliceColumns(line2, copy - 1).trimEnd()}\u2026`, link: linkText, origin };
    }
  }
  const body = visibleLength(line2) <= room ? line2 : `${sliceColumns(line2, room - 1).trimEnd()}\u2026`;
  return { marker, label, body, link: null, origin };
}
function wholeAdRow(line2, cols, linkText) {
  if (!adFitsWidth(cols)) return null;
  const marker = cols >= AD_FULL_PREFIX_MIN_COLS ? HOUSE_MARKER_ROW : AD_MARKER_ROW;
  const room = cols - visibleLength(marker) - visibleLength(LABEL_ROW);
  const width = visibleLength(line2);
  if (!line2 || width > room) return null;
  const withLink = linkText ? width + visibleLength(LINK_SEPARATOR) + visibleLength(linkText) <= room : false;
  return { marker, label: LABEL_ROW, body: line2, link: withLink ? linkText : null, origin: "network" };
}
var MIN_LINKED_COPY_COLS = 12;
function adColorEnabled({ isTTY, env }) {
  if (!colorEnabled({ isTTY, env })) return false;
  if (env.CI !== void 0 && env.CI !== "") return false;
  return true;
}

// src/tui/commands.ts
var COMMANDS2 = [
  { name: "help", desc: "list the commands" },
  { name: "model", desc: "switch model" },
  { name: "models", desc: "list models + prices" },
  // Deliberately *no* `args`, for `/model`'s reason: an arg hint makes enter
  // complete the command instead of running it, and the picker is the point.
  // `/effort low` still works when typed in full.
  { name: "effort", desc: "how long the model thinks (more thinking, more credits)" },
  // No `args` either: `/steps` alone says what the limit is and how to change
  // it, and `/steps 200` works typed in full.
  { name: "steps", desc: "how many model calls a task may make before it stops" },
  { name: "mode", args: "[name]", desc: "permission mode (or press shift+tab)" },
  { name: "wallet", desc: "balance & ads today" },
  // Not "watch an ad": nothing on the wall is a video. CPX serves sign-up
  // forms, surveys and app trials, and describing the top-up as a video costs
  // the user the one expectation that makes a screenout make sense.
  { name: "earn", desc: "open the offer wall to earn credits" },
  // Deliberately *no* `args`, for /login's reason: an arg hint makes enter
  // complete the command instead of running it, and printing the code is the
  // whole command.
  { name: "refer", desc: "your invite code, and what it has earned" },
  // This one *does* carry an `args` hint, unlike /refer and /login: the code is
  // the whole command, and `/redeem` on its own has nothing to do — so enter
  // completing to "/redeem " is the helpful outcome rather than the surprising
  // one.
  { name: "redeem", args: "<code>", desc: "spend a code you were given" },
  // The only purchase surface in the CLI. It used to be `clixad buy`, a
  // subcommand you had to quit the REPL to reach — and one nobody found, since
  // the REPL is the default entry point and never mentioned it. Deliberately
  // *no* `args` hint, for `/model`'s reason: an arg hint makes enter complete
  // the command instead of running it, and the pack picker is the point.
  { name: "buy", desc: "buy a credit pack (optional \u2014 offers are free)" },
  // The limit valve: carrying on without Clixad's credits. No `args` hints,
  // for `/model`'s reason: `/key` alone says what to do, and `/key sk-or-…`,
  // `/key off` and `/local off` work typed in full.
  { name: "key", desc: "carry on with your own OpenRouter key (no credits)" },
  { name: "local", desc: "carry on with a model on your machine (no credits)" },
  // Reachable from inside the REPL because that is where the 401 is printed.
  // "Run `clixad login` first" is not a runnable instruction at this prompt —
  // anything without a leading slash is a prompt, so it went to the model and
  // came back as the same 401.
  //
  // Deliberately *no* `args`, though `/login <email>` works: an arg hint makes
  // enter complete the command instead of running it, and this is the one
  // command whose whole job is to be the exit from a stuck REPL. The email form
  // is the dev shortcut, documented on `clixad login [email]`, not the path
  // somebody in a 401 loop needs.
  { name: "login", desc: "sign in, or switch account" },
  { name: "compact", desc: "summarise the conversation to free context" },
  // Takes the last message back into the input box. The edits the agent made
  // for it stay on disk and the credits it used stay spent, and the
  // description says the first of those where the choice is made.
  { name: "undo", desc: "take back your last message to edit it (file changes stay)" },
  { name: "clear", desc: "clear the screen and start a new session" },
  // Deliberately *no* `args` on /resume, for /login's reason: an arg hint makes
  // enter complete the command instead of running it, and the picker is the
  // point. `/resume <id>`, `/resume all` and `/resume delete <id>` work typed in full.
  { name: "resume", desc: "pick up or delete an earlier session (all: every directory)" },
  { name: "init", desc: "write a CLIXAD.md for this project" },
  // Deliberately *no* `args` on either, for /login's reason: an arg hint makes
  // enter complete the command instead of running it, and listing is what both
  // are for. `/bg kill <id>` still works when typed in full.
  { name: "bg", desc: "background commands the agent started" },
  { name: "mcp", desc: "MCP servers and their tools (approve: start one from this project)" },
  { name: "update", desc: "install the newest clixad version" },
  { name: "exit", desc: "quit clixad" }
];
function commandLabel(c) {
  return `/${c.name}${c.args ? ` ${c.args}` : ""}`;
}
function helpText(free) {
  const w = Math.max(...COMMANDS2.map((c) => commandLabel(c).length), free ? free.label.length : 0);
  return (free ? `  ${free.label.padEnd(w + 2)}${free.desc}

` : "") + // How the free limit and credits fit together, in the sentences every
  // other surface uses: one limit that can be raised, and credits.
  howItWorksLines().map((l) => `  ${l}`).join("\n") + "\n\n" + COMMANDS2.map((c) => `  ${commandLabel(c).padEnd(w + 2)}${c.desc}`).join("\n") + "\n\n" + [
    "  @path        attach a file to the message (tab completes)",
    "  !command     run a shell command yourself, no model call",
    "  shift+tab    cycle permission mode \xB7 esc  stop the current turn",
    "  ctrl+o       expand the newest collapsed tool output \xB7 ctrl+c twice  quit",
    "  \\ + enter    continue on a new line"
  ].join("\n");
}

// src/tui/editor.ts
var EMPTY = { lines: [""], row: 0, col: 0 };
function fromText(text, cursorAtEnd = true) {
  const lines = text.split("\n");
  const row = cursorAtEnd ? lines.length - 1 : 0;
  return { lines, row, col: cursorAtEnd ? lines[row].length : 0 };
}
function fromTextAt(text, cursor) {
  const before = text.slice(0, cursor).split("\n");
  return { lines: text.split("\n"), row: before.length - 1, col: before[before.length - 1].length };
}
function toText(state) {
  return state.lines.join("\n");
}
function isEmpty(state) {
  return state.lines.length === 1 && state.lines[0] === "";
}
function offset(state) {
  let n = 0;
  for (let i = 0; i < state.row; i++) n += state.lines[i].length + 1;
  return n + state.col;
}
function endsWithContinuation(state) {
  const line2 = state.lines[state.row] ?? "";
  return state.col === line2.length && /(^|[^\\])(\\\\)*\\$/.test(line2);
}
function apply(state, key) {
  if (key.ctrl) {
    switch (key.input) {
      case "a":
        return { ...state, col: 0 };
      case "e":
        return { ...state, col: line(state).length };
      case "k":
        return replaceLine(state, line(state).slice(0, state.col));
      case "u":
        return { ...replaceLine(state, line(state).slice(state.col)), col: 0 };
      case "w":
        return deleteWordLeft(state);
      default:
        break;
    }
  }
  if (key.meta && (key.name === "left" || key.name === "right")) {
    const col = key.name === "left" ? wordLeft(line(state), state.col) : wordRight(line(state), state.col);
    return { ...state, col };
  }
  switch (key.name) {
    case "left":
      if (state.col > 0) return { ...state, col: state.col - 1 };
      if (state.row > 0) return { ...state, row: state.row - 1, col: state.lines[state.row - 1].length };
      return state;
    case "right":
      if (state.col < line(state).length) return { ...state, col: state.col + 1 };
      if (state.row < state.lines.length - 1) return { ...state, row: state.row + 1, col: 0 };
      return state;
    case "up": {
      if (state.row === 0) return state;
      const row = state.row - 1;
      return { ...state, row, col: Math.min(state.col, state.lines[row].length) };
    }
    case "down": {
      if (state.row >= state.lines.length - 1) return state;
      const row = state.row + 1;
      return { ...state, row, col: Math.min(state.col, state.lines[row].length) };
    }
    case "home":
      return { ...state, col: 0 };
    case "end":
      return { ...state, col: line(state).length };
    case "backspace":
      return backspace(state);
    case "delete":
      return del(state);
    case "newline":
      return newline(state);
    default:
      break;
  }
  if (key.input && !key.ctrl && !key.meta) return insert(state, key.input);
  return state;
}
function insert(state, text) {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\t/g, "  ");
  const safe = [...clean].filter((ch) => ch === "\n" || isPrintable(ch)).join("");
  if (!safe) return state;
  const current = line(state);
  const head = current.slice(0, state.col) + safe;
  const tail = current.slice(state.col);
  const inserted = (head + tail).split("\n");
  const lines = [...state.lines.slice(0, state.row), ...inserted, ...state.lines.slice(state.row + 1)];
  const row = state.row + inserted.length - 1;
  const col = inserted[inserted.length - 1].length - tail.length;
  return { lines, row, col };
}
function newline(state) {
  const current = line(state);
  const lines = [
    ...state.lines.slice(0, state.row),
    current.slice(0, state.col),
    current.slice(state.col),
    ...state.lines.slice(state.row + 1)
  ];
  return { lines, row: state.row + 1, col: 0 };
}
function continueLine(state) {
  const current = line(state);
  const trimmed = { ...replaceLine(state, current.slice(0, -1)), col: current.length - 1 };
  return newline(trimmed);
}
function backspace(state) {
  if (state.col > 0) {
    const current = line(state);
    return { ...replaceLine(state, current.slice(0, state.col - 1) + current.slice(state.col)), col: state.col - 1 };
  }
  if (state.row === 0) return state;
  const prev = state.lines[state.row - 1];
  const lines = [
    ...state.lines.slice(0, state.row - 1),
    prev + line(state),
    ...state.lines.slice(state.row + 1)
  ];
  return { lines, row: state.row - 1, col: prev.length };
}
function del(state) {
  const current = line(state);
  if (state.col < current.length) {
    return replaceLine(state, current.slice(0, state.col) + current.slice(state.col + 1));
  }
  if (state.row >= state.lines.length - 1) return state;
  const lines = [
    ...state.lines.slice(0, state.row),
    current + state.lines[state.row + 1],
    ...state.lines.slice(state.row + 2)
  ];
  return { ...state, lines };
}
function deleteWordLeft(state) {
  if (state.col === 0) return backspace(state);
  const current = line(state);
  const start = wordLeft(current, state.col);
  return { ...replaceLine(state, current.slice(0, start) + current.slice(state.col)), col: start };
}
function wordLeft(text, col) {
  let i = col;
  while (i > 0 && isSep(text[i - 1])) i--;
  while (i > 0 && !isSep(text[i - 1])) i--;
  return i;
}
function wordRight(text, col) {
  let i = col;
  while (i < text.length && isSep(text[i])) i++;
  while (i < text.length && !isSep(text[i])) i++;
  return i;
}
function isPrintable(ch) {
  const code = ch.codePointAt(0) ?? 0;
  return code >= 32 && code !== 127;
}
function isSep(ch) {
  return /[\s/\\.,:;()[\]{}'"`]/.test(ch);
}
function line(state) {
  return state.lines[state.row] ?? "";
}
function replaceLine(state, text) {
  const lines = [...state.lines];
  lines[state.row] = text;
  return { ...state, lines, col: Math.min(state.col, text.length) };
}

// src/tui/suggest.ts
function findToken(text, cursor) {
  const upto = text.slice(0, cursor);
  const start = Math.max(upto.lastIndexOf(" "), upto.lastIndexOf("\n")) + 1;
  const token = upto.slice(start);
  if (token.startsWith("/")) {
    return start === 0 ? { kind: "command", start, term: token.slice(1) } : void 0;
  }
  if (token.startsWith("@")) return { kind: "file", start, term: token.slice(1) };
  return void 0;
}
var MAX_SUGGESTIONS = 10;
function suggestCommands(term) {
  const lower = term.toLowerCase();
  return COMMANDS2.filter((c) => c.name.startsWith(lower)).map(toSuggestion);
}
function toSuggestion(c) {
  return {
    kind: "command",
    value: `/${c.name}`,
    label: commandLabel(c),
    hint: c.desc,
    takesArgs: Boolean(c.args)
  };
}
function suggestFiles(term, files) {
  const lower = term.toLowerCase();
  const scored = [];
  for (const path of files) {
    const lowerPath = path.toLowerCase();
    const name = lowerPath.slice(lowerPath.lastIndexOf("/") + 1);
    let score;
    if (!lower) score = 2;
    else if (name.startsWith(lower)) score = 0;
    else if (lowerPath.startsWith(lower)) score = 1;
    else if (lowerPath.includes(lower)) score = 2;
    else continue;
    scored.push({ path, score });
  }
  scored.sort((a, b) => a.score - b.score || a.path.length - b.path.length || a.path.localeCompare(b.path));
  return scored.slice(0, MAX_SUGGESTIONS).map(({ path }) => ({
    kind: "file",
    value: `@${path}`,
    label: path.slice(path.lastIndexOf("/") + 1),
    hint: path
  }));
}
function suggest(query, sources) {
  return query.kind === "command" ? suggestCommands(query.term) : suggestFiles(query.term, sources.files());
}
function applySuggestion(text, cursor, query, choice) {
  const head = text.slice(0, query.start) + choice.value + " ";
  return { text: head + text.slice(cursor), cursor: head.length };
}

// src/tui/markdown.ts
import wrapAnsi from "wrap-ansi";

// src/tui/highlight.ts
var KEYWORD = "\x1B[38;2;255;123;114m";
var STRING = "\x1B[38;2;165;214;255m";
var NUMBER = "\x1B[38;2;121;192;255m";
var CONSTANT = "\x1B[38;2;121;192;255m";
var FUNC = "\x1B[38;2;210;168;255m";
var PROPERTY = "\x1B[38;2;126;231;135m";
var VARIABLE = "\x1B[38;2;255;166;87m";
var COMMENT = "\x1B[2m\x1B[3m";
var GREEN = "\x1B[32m";
var RED = "\x1B[31m";
var CYAN = "\x1B[36m";
var OFF = "\x1B[39m\x1B[23m\x1B[22m";
var words = (s) => new Set(s.split(/\s+/).filter(Boolean));
var JS_KEYWORDS = words(`
  abstract as async await break case catch class const continue debugger declare default delete do else enum
  export extends finally for from function get if implements import in infer instanceof interface is keyof let
  module namespace new of private protected public readonly return satisfies set static super switch this throw
  try type typeof var void while with yield`);
var C_KEYWORDS = words(`
  auto break case char const continue default do double else enum extern float for goto if inline int long
  register return short signed sizeof static struct switch typedef union unsigned void volatile while class
  namespace template typename public private protected virtual override final new delete this throw try catch
  using operator friend constexpr nullptr bool include define ifdef ifndef endif pragma`);
var JAVA_KEYWORDS = words(`
  abstract assert boolean break byte case catch char class const continue default do double else enum extends
  final finally float for goto if implements import instanceof int interface long native new package private
  protected public return short static strictfp super switch synchronized this throw throws transient try void
  volatile while var record sealed permits yield val fun when object companion data suspend override open
  internal lateinit`);
var GO_KEYWORDS = words(`
  break case chan const continue default defer else fallthrough for func go goto if import interface map package
  range return select struct switch type var`);
var RUST_KEYWORDS = words(`
  as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut
  pub ref return self Self static struct super trait type unsafe use where while`);
var PY_KEYWORDS = words(`
  and as assert async await break class continue def del elif else except finally for from global if import in
  is lambda nonlocal not or pass raise return try while with yield match case`);
var SH_KEYWORDS = words(`
  if then else elif fi for while until do done case esac in function return local export readonly declare unset
  set source alias exit break continue`);
var SQL_KEYWORDS = words(`
  select from where and or not insert into values update set delete create table index view drop alter add
  column primary key foreign references join left right inner outer full on as group by order having limit
  offset union all distinct case when then else end is null in exists between like returning with begin commit
  rollback grant revoke function returns language replace if default unique constraint check cascade`);
var CSS_KEYWORDS = words(`important media import supports keyframes font-face`);
var C_CONSTANTS = words(`true false null undefined NaN Infinity nil None True False`);
var FAMILIES = [
  [
    ["ts", "tsx", "typescript", "js", "jsx", "javascript", "mjs", "cjs", "mts", "cts"],
    { line: ["//"], block: [["/*", "*/"]], quotes: `'"\``, keywords: JS_KEYWORDS, constants: C_CONSTANTS }
  ],
  [
    ["c", "h", "cpp", "cc", "cxx", "hpp", "c++", "cs", "csharp", "objc", "swift", "dart", "php", "scala"],
    { line: ["//"], block: [["/*", "*/"]], quotes: `'"`, keywords: C_KEYWORDS, constants: C_CONSTANTS, dollarVars: true }
  ],
  [
    ["java", "kotlin", "kt", "kts", "groovy", "gradle"],
    { line: ["//"], block: [["/*", "*/"]], quotes: `'"`, keywords: JAVA_KEYWORDS, constants: C_CONSTANTS }
  ],
  [["go", "golang"], { line: ["//"], block: [["/*", "*/"]], quotes: `'"\``, keywords: GO_KEYWORDS, constants: C_CONSTANTS }],
  [["rs", "rust"], { line: ["//"], block: [["/*", "*/"]], quotes: `"`, keywords: RUST_KEYWORDS, constants: C_CONSTANTS }],
  [
    ["py", "python", "python3", "pyi"],
    { line: ["#"], triple: [`"""`, `'''`], quotes: `'"`, keywords: PY_KEYWORDS, constants: C_CONSTANTS }
  ],
  [
    ["sh", "bash", "zsh", "shell", "console", "shellscript", "fish", "ps1", "powershell", "dockerfile", "makefile", "make"],
    { line: ["#"], quotes: `'"`, keywords: SH_KEYWORDS, constants: words("true false"), hashAtBoundary: true, dollarVars: true }
  ],
  [["json", "jsonc", "json5"], { line: ["//"], quotes: `"`, keywords: words(""), constants: words("true false null"), keys: true }],
  [["yaml", "yml", "toml", "ini", "env"], { line: ["#"], quotes: `'"`, keywords: words(""), constants: words("true false null yes no on off"), keys: true, hashAtBoundary: true }],
  [["css", "scss", "sass", "less"], { line: ["//"], block: [["/*", "*/"]], quotes: `'"`, keywords: CSS_KEYWORDS, constants: words("") }],
  [["sql", "psql", "pgsql", "postgres", "mysql", "sqlite"], { line: ["--"], block: [["/*", "*/"]], quotes: `'`, keywords: SQL_KEYWORDS, constants: words("true false null"), caseless: true }],
  [["lua"], { line: ["--"], quotes: `'"`, keywords: words("and break do else elseif end for function goto if in local not or repeat return then until while"), constants: words("true false nil") }],
  [["rb", "ruby"], { line: ["#"], quotes: `'"`, keywords: words("alias and begin break case class def do else elsif end ensure for if in module next not or redo rescue retry return self super then unless until when while yield require attr_accessor"), constants: words("true false nil") }]
];
var SPECS = /* @__PURE__ */ new Map();
for (const [names, spec] of FAMILIES) for (const name of names) SPECS.set(name, spec);
var MARKUP = /* @__PURE__ */ new Set(["html", "htm", "xml", "svg", "vue", "svelte", "jsx-html", "xhtml", "astro"]);
var paint = (style, text) => text ? `${style}${text}${OFF}` : "";
function highlightLine(line2, lang, state = {}) {
  const l = lang.toLowerCase();
  if (l === "diff" || l === "patch") return { text: diffLine(line2), state: {} };
  if (MARKUP.has(l)) return markupLine(line2, state);
  const spec = SPECS.get(l);
  if (!spec) return { text: line2, state: {} };
  return codeLine(line2, spec, state);
}
function diffLine(line2) {
  if (line2.startsWith("+++") || line2.startsWith("---")) return paint("\x1B[1m", line2);
  if (line2.startsWith("+")) return paint(GREEN, line2);
  if (line2.startsWith("-")) return paint(RED, line2);
  if (line2.startsWith("@@")) return paint(CYAN, line2);
  return line2;
}
var IDENT = /^[A-Za-z_$][\w$]*/;
var NUM = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)[a-zA-Z]*/;
function codeLine(line2, spec, state) {
  let out = "";
  let i = 0;
  let open = state.open;
  if (open) {
    const end = line2.indexOf(open.close);
    const style = open.kind === "comment" ? COMMENT : STRING;
    if (end === -1) return { text: paint(style, line2), state: { open } };
    out += paint(style, line2.slice(0, end + open.close.length));
    i = end + open.close.length;
    open = void 0;
  }
  while (i < line2.length) {
    const rest = line2.slice(i);
    const ch = line2[i];
    const prev = i > 0 ? line2[i - 1] : " ";
    const block = spec.block?.find(([o]) => rest.startsWith(o));
    if (block) {
      const end = line2.indexOf(block[1], i + block[0].length);
      if (end === -1) {
        out += paint(COMMENT, rest);
        return { text: out, state: { open: { close: block[1], kind: "comment" } } };
      }
      out += paint(COMMENT, line2.slice(i, end + block[1].length));
      i = end + block[1].length;
      continue;
    }
    const lineComment = spec.line?.find((c) => rest.startsWith(c));
    if (lineComment && (!spec.hashAtBoundary || lineComment !== "#" || /\s/.test(prev) || i === 0)) {
      out += paint(COMMENT, rest);
      break;
    }
    const triple = spec.triple?.find((t) => rest.startsWith(t));
    if (triple) {
      const end = line2.indexOf(triple, i + 3);
      if (end === -1) {
        out += paint(STRING, rest);
        return { text: out, state: { open: { close: triple, kind: "string" } } };
      }
      out += paint(STRING, line2.slice(i, end + 3));
      i = end + 3;
      continue;
    }
    if (spec.quotes.includes(ch)) {
      let j = i + 1;
      while (j < line2.length && line2[j] !== ch) j += line2[j] === "\\" ? 2 : 1;
      const str2 = line2.slice(i, Math.min(line2.length, j + 1));
      const after = line2.slice(j + 1);
      const isKey = spec.keys && /^\s*:/.test(after);
      out += paint(isKey ? PROPERTY : STRING, str2);
      i = j + 1;
      continue;
    }
    if (spec.dollarVars && ch === "$") {
      const m = /^\$(?:\{[^}]*\}|[A-Za-z_][\w]*|[0-9@#?$!*-])/.exec(rest);
      if (m) {
        out += paint(VARIABLE, m[0]);
        i += m[0].length;
        continue;
      }
    }
    if (/\d/.test(ch) && !/[\w$]/.test(prev)) {
      const m = NUM.exec(rest);
      if (m) {
        out += paint(NUMBER, m[0]);
        i += m[0].length;
        continue;
      }
    }
    const ident = IDENT.exec(rest);
    if (ident && !/[\w$]/.test(prev)) {
      const word = ident[0];
      const key = spec.caseless ? word.toLowerCase() : word;
      const after = line2.slice(i + word.length);
      if (spec.keys && /^\s*:(?!:)/.test(after) && /^\s*$/.test(line2.slice(0, i).replace(/^[\s-]*/, ""))) {
        out += paint(PROPERTY, word);
      } else if (spec.keywords.has(key)) {
        out += paint(KEYWORD, word);
      } else if (spec.constants.has(word)) {
        out += paint(CONSTANT, word);
      } else if (/^\s*\(/.test(after) && !spec.keys) {
        out += paint(FUNC, word);
      } else {
        out += word;
      }
      i += word.length;
      continue;
    }
    out += ch;
    i++;
  }
  return { text: out, state: open ? { open } : {} };
}
function markupLine(line2, state) {
  let out = "";
  let i = 0;
  if (state.open) {
    const end = line2.indexOf("-->");
    if (end === -1) return { text: paint(COMMENT, line2), state };
    out += paint(COMMENT, line2.slice(0, end + 3));
    i = end + 3;
  }
  while (i < line2.length) {
    const rest = line2.slice(i);
    if (rest.startsWith("<!--")) {
      const end = line2.indexOf("-->", i + 4);
      if (end === -1) {
        out += paint(COMMENT, rest);
        return { text: out, state: { open: { close: "-->", kind: "comment" } } };
      }
      out += paint(COMMENT, line2.slice(i, end + 3));
      i = end + 3;
      continue;
    }
    const tag = /^<\/?[A-Za-z][\w:.-]*/.exec(rest);
    if (tag) {
      out += paint(KEYWORD, tag[0]);
      i += tag[0].length;
      continue;
    }
    const attr = /^([A-Za-z_:@][\w:.-]*)(=)("[^"]*"|'[^']*')?/.exec(rest);
    if (attr && /\s/.test(line2[i - 1] ?? "")) {
      out += paint(PROPERTY, attr[1]) + attr[2] + (attr[3] ? paint(STRING, attr[3]) : "");
      i += attr[0].length;
      continue;
    }
    out += line2[i];
    i++;
  }
  return { text: out, state: {} };
}

// src/tui/markdown.ts
var R = "\x1B[0m";
var BOLD = "\x1B[1m";
var BOLD_OFF = "\x1B[22m";
var DIM = "\x1B[2m";
var ITALIC = "\x1B[3m";
var ITALIC_OFF = "\x1B[23m";
var UNDERLINE = "\x1B[4m";
var UNDERLINE_OFF = "\x1B[24m";
var STRIKE = "\x1B[9m";
var STRIKE_OFF = "\x1B[29m";
var FG_OFF = "\x1B[39m";
var MANGO = "\x1B[38;2;245;184;65m";
var CODE = "\x1B[38;2;150;200;255m";
var CODE_INDENT = "  ";
var BULLETS = ["\u2022", "\u25E6", "\u25AA"];
function renderMarkdown(text, cols = Number.POSITIVE_INFINITY, state = {}) {
  return renderMarkdownState(text, cols, state).text;
}
function fenceOpen(line2) {
  const m = /^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/.exec(line2);
  if (!m) return void 0;
  if (m[1][0] === "`" && line2.slice(m[0].length).includes("`")) return void 0;
  return { marker: m[1], lang: m[2] ?? "" };
}
function fenceCloses(line2, marker) {
  const m = /^\s{0,3}(`{3,}|~{3,})\s*$/.exec(line2);
  return Boolean(m && m[1][0] === marker[0] && m[1].length >= marker.length);
}
var TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
function tableAt(lines, i) {
  const sep2 = lines[i + 1];
  return lines[i].includes("|") && sep2 !== void 0 && sep2.includes("|") && TABLE_SEP.test(sep2);
}
function renderMarkdownState(text, cols = Number.POSITIVE_INFINITY, state = {}) {
  const width = Number.isFinite(cols) ? Math.max(1, Math.floor(cols)) : Number.POSITIVE_INFINITY;
  const lines = text.split("\n");
  const out = [];
  let fence = state.fence ? { ...state.fence } : void 0;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (fence) {
      if (fenceCloses(raw, fence.marker)) {
        fence = void 0;
        continue;
      }
      const lit = highlightLine(raw, fence.lang, fence.hl);
      fence.hl = lit.state;
      const body = fence.lang && lit.text !== raw ? lit.text : `${CODE}${raw}${FG_OFF}`;
      out.push(...wrapBlock(body, CODE_INDENT, CODE_INDENT, width, false));
      continue;
    }
    const open = fenceOpen(raw);
    if (open) {
      fence = { lang: open.lang, marker: open.marker, hl: {} };
      continue;
    }
    if (tableAt(lines, i)) {
      let end = i + 2;
      while (end < lines.length && lines[end].trim() !== "" && lines[end].includes("|")) end++;
      out.push(...renderTable(lines[i], lines[i + 1], lines.slice(i + 2, end), width));
      i = end - 1;
      continue;
    }
    if (raw.trim() === "") {
      if (out.length > 0 && out[out.length - 1] !== "") out.push("");
      else if (out.length === 0) out.push("");
      continue;
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(raw);
    if (heading) {
      const style = heading[1].length <= 2 ? BOLD + MANGO : BOLD;
      out.push(...wrapBlock(`${style}${inline(heading[2], style)}${R}`, "", "", width));
      continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) {
      out.push(`${DIM}${"\u2500".repeat(Math.min(width, 40))}${R}`);
      continue;
    }
    const bullet = /^(\s*)[-*+]\s+(.*)$/.exec(raw);
    if (bullet) {
      const indent = bullet[1].replace(/\t/g, "  ");
      const task = /^\[([ xX])\]\s+(.*)$/.exec(bullet[2]);
      if (task) {
        const done = task[1] !== " ";
        const glyph = done ? `${MANGO}\u2612${R}` : `${MANGO}\u2610${R}`;
        const body = done ? `${DIM}${inline(task[2], DIM)}${R}` : inline(task[2]);
        out.push(...wrapBlock(body, `${indent}${glyph} `, `${indent}  `, width));
      } else {
        const glyph = BULLETS[Math.floor(indent.length / 2) % BULLETS.length];
        out.push(...wrapBlock(inline(bullet[2]), `${indent}${MANGO}${glyph}${R} `, `${indent}  `, width));
      }
      continue;
    }
    const ordered = /^(\s*)(\d{1,9})([.)])\s+(.*)$/.exec(raw);
    if (ordered) {
      const indent = ordered[1].replace(/\t/g, "  ");
      const label = `${ordered[2]}${ordered[3]}`;
      out.push(
        ...wrapBlock(
          inline(ordered[4]),
          `${indent}${MANGO}${label}${R} `,
          `${indent}${" ".repeat(label.length + 1)}`,
          width
        )
      );
      continue;
    }
    const quote = /^\s*>\s?(.*)$/.exec(raw);
    if (quote) {
      out.push(...wrapBlock(`${DIM}${ITALIC}${inline(quote[1], DIM + ITALIC)}${R}`, `${DIM}\u258F${R} `, `${DIM}\u258F${R} `, width));
      continue;
    }
    const lead = /^\s*/.exec(raw)[0].replace(/\t/g, "  ");
    out.push(...wrapBlock(inline(raw.trimStart()), lead, lead, width));
  }
  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return { text: out.join("\n"), state: fence ? { fence } : {} };
}
function wrapBlock(content, first, rest, width, trim = true) {
  if (!Number.isFinite(width)) return [first + content];
  const room = Math.max(1, width - Math.max(visibleLength(first), visibleLength(rest)));
  const rows = wrapAnsi(content, room, { hard: true, trim, wordWrap: true }).split("\n");
  return rows.map((row, k) => (k === 0 ? first : rest) + row);
}
function inline(text, restore = "") {
  let out = "";
  let i = 0;
  while (i < text.length) {
    const tick = text.indexOf("`", i);
    if (tick === -1) {
      out += emphasis(text.slice(i), restore);
      break;
    }
    let run = 1;
    while (text[tick + run] === "`") run++;
    const fence = "`".repeat(run);
    const close = text.indexOf(fence, tick + run);
    if (close === -1) {
      out += emphasis(text.slice(i), restore);
      break;
    }
    out += emphasis(text.slice(i, tick), restore);
    const code = text.slice(tick + run, close).replace(/^ (.+) $/, "$1");
    out += `${CODE}${code}${FG_OFF}${restore}`;
    i = close + run;
  }
  return out;
}
function emphasis(text, restore) {
  if (!text) return text;
  return text.replace(
    /\[([^\]]+)\]\((\S+?)(?:\s+"[^"]*")?\)/g,
    (_m, label, url) => label === url ? `${UNDERLINE}${url}${UNDERLINE_OFF}` : `${UNDERLINE}${label}${UNDERLINE_OFF}${DIM} (${url})${BOLD_OFF}${restore}`
  ).replace(/<(https?:\/\/[^>\s]+)>/g, (_m, url) => `${UNDERLINE}${url}${UNDERLINE_OFF}`).replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*|__(?=\S)(.+?)(?<=\S)__/g, (_m, a, b) => `${BOLD}${a ?? b}${BOLD_OFF}${restore}`).replace(/~~(?=\S)(.+?)(?<=\S)~~/g, (_m, s) => `${STRIKE}${s}${STRIKE_OFF}`).replace(/(^|[^\w*])\*(?=[^\s*])([^*]*?[^\s*])\*(?![\w*])/g, (_m, pre, s) => `${pre}${ITALIC}${s}${ITALIC_OFF}`).replace(/(^|[^\w_])_(?=[^\s_])([^_]*?[^\s_])_(?![\w_])/g, (_m, pre, s) => `${pre}${ITALIC}${s}${ITALIC_OFF}`);
}
function tableCells(line2) {
  let s = line2.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, "|"));
}
function pad(text, width, align) {
  const gap = Math.max(0, width - visibleLength(text));
  if (align === "right") return " ".repeat(gap) + text;
  if (align === "center") return " ".repeat(Math.floor(gap / 2)) + text + " ".repeat(Math.ceil(gap / 2));
  return text + " ".repeat(gap);
}
function renderTable(header, sep2, body, width) {
  const head = tableCells(header);
  const n = head.length;
  const aligns = tableCells(sep2).map(
    (cell) => cell.startsWith(":") && cell.endsWith(":") ? "center" : cell.endsWith(":") ? "right" : "left"
  );
  const rows = body.map((line2) => {
    const cells = tableCells(line2);
    return Array.from({ length: n }, (_, k) => inline(cells[k] ?? ""));
  });
  const heads = head.map((cell) => inline(cell, BOLD));
  const widths = heads.map((cell, k) => Math.max(visibleLength(cell), ...rows.map((row) => visibleLength(row[k])), 1));
  const total = widths.reduce((a, b) => a + b, 0) + 3 * n + 1;
  if (total <= width) {
    const rule = (l, m, r) => `${DIM}${l}${widths.map((w) => "\u2500".repeat(w + 2)).join(m)}${r}${R}`;
    const row = (cells, bold = false) => `${DIM}\u2502${R}` + cells.map((cell, k) => ` ${bold ? BOLD : ""}${pad(cell, widths[k], aligns[k] ?? "left")}${bold ? R : ""} ${DIM}\u2502${R}`).join("");
    return [rule("\u250C", "\u252C", "\u2510"), row(heads, true), rule("\u251C", "\u253C", "\u2524"), ...rows.map((r) => row(r)), rule("\u2514", "\u2534", "\u2518")];
  }
  const out = [];
  for (const row of rows) {
    row.forEach((cell, k) => {
      const label = `${DIM}${head[k] ?? ""}:${R} ${cell}`;
      out.push(...wrapBlock(label, k === 0 ? `${MANGO}\u2022${R} ` : "  ", "  ", width));
    });
  }
  return out;
}

// src/tui/stream.ts
function splitStable(text, state) {
  const lastNewline = text.lastIndexOf("\n");
  if (lastNewline === -1) return { stable: "", lines: 0, rest: text };
  const complete = text.slice(0, lastNewline).split("\n");
  const tail = text.slice(lastNewline + 1);
  const inFence = [];
  let marker = state.fence?.marker;
  for (const line2 of complete) {
    if (marker) {
      inFence.push(true);
      if (fenceCloses(line2, marker)) marker = void 0;
      continue;
    }
    inFence.push(false);
    const open = fenceOpen(line2);
    if (open) marker = open.marker;
  }
  let cut = complete.length;
  for (; ; ) {
    const k = cut - 1;
    if (k < 0 || inFence[k]) break;
    const line2 = complete[k];
    if (line2.trim() === "" || line2.includes("|") || fenceOpen(line2)) {
      cut = k;
      continue;
    }
    break;
  }
  if (cut === 0) return { stable: "", lines: 0, rest: text };
  const kept = complete.slice(cut);
  return {
    stable: complete.slice(0, cut).join("\n"),
    lines: cut,
    rest: kept.map((line2) => `${line2}
`).join("") + tail
  };
}
function trimLeadingBlankLines(text) {
  return text.replace(/^(?:[ \t]*\n)+/, "");
}

// src/tui/views.tsx
import "react";
import { Box, Text } from "ink";
import wrapAnsi2 from "wrap-ansi";
import { jsx, jsxs } from "react/jsx-runtime";
var MANGO2 = "#f5b841";
var MANGO_BRIGHT = "#ffcf6b";
var SLATE = "#8b98ae";
var AD_TEXT = "#8a80b4";
var AD_MARK = "#6b6390";
var MODE_STYLE = {
  normal: { color: SLATE, glyph: "\u23F5" },
  acceptEdits: { color: "#7ee787", glyph: "\u23F5\u23F5" },
  plan: { color: "#79c0ff", glyph: "\u23F8" },
  auto: { color: "#f778ba", glyph: "\u23F5\u23F5\u23F5" }
};
var WRAP_LIKE_INK = { trim: false, hard: true };
function wrapRows(text, cols) {
  return wrapAnsi2(text, Math.max(1, cols), WRAP_LIKE_INK).split("\n");
}
function lineCount(text, cols) {
  return wrapRows(text, cols).length;
}
function tailRows(text, cols, max) {
  if (max <= 0) return "";
  const rows = wrapRows(text, cols);
  if (rows.length <= max) return text;
  return rows.slice(-max).join("\n");
}
function fitRow(text, cols) {
  const width = Math.max(0, cols);
  if (width === 0) return "";
  if (visibleLength(text) <= width) return text;
  if (width === 1) return "\u2026";
  return `${sliceColumns(text, width - 1)}\u2026`;
}
function pickHint(variants, cols) {
  for (const variant of variants) if (visibleLength(variant) <= cols) return variant;
  return fitRow(variants[variants.length - 1] ?? "", cols);
}
function padColumns(text, width) {
  return text + " ".repeat(Math.max(0, width - visibleLength(text)));
}
var DIALOG_CHROME_COLS = 4;
function dialogInner(cols) {
  return Math.max(1, cols - DIALOG_CHROME_COLS);
}
function headRows(text, cols, max) {
  if (max <= 0) return "";
  const rows = wrapRows(text, cols);
  if (rows.length <= max) return text;
  return rows.slice(0, max).join("\n");
}
var ERROR_NOTICE_ROWS = 12;
var ERROR_NOTICE_CHARS = 2400;
function errorNotice(message, rows = ERROR_NOTICE_ROWS, indent = "") {
  const clean = message.replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)?/g, " ").replace(/\u001b\[[0-9;?]*[ -\/]*[@-~]/g, " ").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, " ");
  const lines = clean.split("\n");
  const kept = [];
  let left = ERROR_NOTICE_CHARS;
  for (const line2 of lines.slice(0, rows)) {
    if (line2.length > left) {
      kept.push(`${line2.slice(0, Math.max(0, left - 1))}\u2026`);
      break;
    }
    kept.push(line2);
    left -= line2.length;
  }
  if (lines.length > kept.length) kept.push(`\u2026 +${lines.length - kept.length} more lines`);
  return kept.join(`
${indent}`);
}
var TOOL_BODY_INDENT = 5;
var RESULT_LEAD = "  \u23BF  ";
var BODY_LEAD = " ".repeat(TOOL_BODY_INDENT);
var ANSWER_MARKER = "\u23FA ";
function assistantBlock(text, cols, opts) {
  const body = renderMarkdown(opts.marker ? trimLeadingBlankLines(text) : text, Math.max(1, cols - 2), opts.state ?? {});
  if (!body) return "";
  return body.split("\n").map((row, i) => (i === 0 && opts.marker ? ANSWER_MARKER : "  ") + row).join("\n");
}
function toolResultRow(entry) {
  const hint = entry.expandable && !entry.more ? " (ctrl+o to expand)" : "";
  return `${RESULT_LEAD}${entry.line ?? ""}${hint}`;
}
function toolBody(entry, cols) {
  const room = Math.max(1, cols - TOOL_BODY_INDENT);
  return (entry.body ?? "").split("\n").map((row) => `${BODY_LEAD}${cutBodyRow(row, room)}`).join("\n");
}
function cutBodyRow(row, room) {
  if (visibleLength(row) <= room) return row;
  const text = row.replace(/\x1b\[[0-9;]*m/g, "").trimEnd();
  return visibleLength(text) <= room ? sliceColumns(row, room) : fitRow(row, room);
}
function moreRow(more) {
  return `${BODY_LEAD}\u2026 +${more} line${more === 1 ? "" : "s"} (ctrl+o to expand)`;
}
function liveToolBlock(head, output, cols, opts) {
  const dot = opts.dotOn ? "\x1B[2m\u23FA\x1B[22m " : "  ";
  const title = `${dot}\x1B[1m${head.verb}\x1B[22m${head.target}`;
  const lines = output.split("\n").filter((l) => l.trim() !== "");
  const shown = lines.slice(-opts.maxRows).map((l, i) => {
    const lead = i === 0 ? RESULT_LEAD : BODY_LEAD;
    return `\x1B[2m${lead}${fitRow(l.replace(/\t/g, "  "), Math.max(1, cols - TOOL_BODY_INDENT))}\x1B[22m`;
  });
  return [title, ...shown].join("\n");
}
function entryHeight(entry, cols) {
  switch (entry.kind) {
    case "banner":
      return lineCount(entry.draw ? entry.draw(cols) : entry.text, cols);
    case "assistant": {
      const block = assistantBlock(entry.text, cols, { marker: !entry.cont, state: entry.md });
      return (entry.cont ? 0 : 1) + (block ? lineCount(block, cols) : 0) + (entry.meta ? lineCount(`  ${entry.meta}`, cols) : 0);
    }
    case "tool":
      return 1 + lineCount(`\u23FA ${entry.verb}${entry.target}`, cols) + (entry.line !== void 0 ? lineCount(toolResultRow(entry), cols) : 0) + (entry.body ? lineCount(toolBody(entry, cols), cols) : 0) + (entry.more ? lineCount(moreRow(entry.more), cols) : 0);
    case "user":
      return 1 + lineCount(entry.text, Math.max(1, cols - 2));
    default:
      return 1 + lineCount(entry.text, cols);
  }
}
var DOT = { ok: "green", error: "red", denied: "yellow" };
function EntryView({ entry, cols }) {
  switch (entry.kind) {
    case "banner":
      return /* @__PURE__ */ jsx(Text, { children: entry.draw ? entry.draw(cols) : entry.text });
    case "user":
      return /* @__PURE__ */ jsxs(Box, { marginTop: 1, children: [
        /* @__PURE__ */ jsx(Text, { color: MANGO_BRIGHT, children: "\u276F " }),
        /* @__PURE__ */ jsx(Text, { bold: true, children: entry.text })
      ] });
    case "assistant": {
      const block = assistantBlock(entry.text, cols, { marker: !entry.cont, state: entry.md });
      return /* @__PURE__ */ jsxs(Box, { flexDirection: "column", marginTop: entry.cont ? 0 : 1, children: [
        block ? /* @__PURE__ */ jsx(Text, { children: block }) : null,
        entry.meta ? /* @__PURE__ */ jsx(Text, { dimColor: true, children: `  ${entry.meta}` }) : null
      ] });
    }
    case "tool":
      return /* @__PURE__ */ jsxs(Box, { flexDirection: "column", marginTop: 1, children: [
        /* @__PURE__ */ jsxs(Text, { children: [
          /* @__PURE__ */ jsx(Text, { color: DOT[entry.status], children: "\u23FA " }),
          /* @__PURE__ */ jsx(Text, { bold: true, children: entry.verb }),
          entry.target
        ] }),
        entry.line !== void 0 ? /* @__PURE__ */ jsxs(Text, { children: [
          /* @__PURE__ */ jsx(Text, { dimColor: true, children: RESULT_LEAD }),
          entry.status === "ok" ? /* @__PURE__ */ jsx(Text, { dimColor: true, children: entry.line }) : /* @__PURE__ */ jsx(Text, { color: entry.status === "error" ? "red" : "yellow", children: entry.line }),
          entry.expandable && !entry.more ? /* @__PURE__ */ jsx(Text, { dimColor: true, children: " (ctrl+o to expand)" }) : null
        ] }) : null,
        entry.body ? /* @__PURE__ */ jsx(Text, { dimColor: !entry.plain, children: toolBody(entry, cols) }) : null,
        entry.more ? /* @__PURE__ */ jsx(Text, { dimColor: true, children: moreRow(entry.more) }) : null
      ] });
    default:
      return /* @__PURE__ */ jsx(Box, { marginTop: 1, children: /* @__PURE__ */ jsx(
        Text,
        {
          color: entry.tone === "error" ? "red" : entry.tone === "warn" ? "yellow" : entry.tone === "good" ? "green" : void 0,
          dimColor: !entry.tone,
          children: entry.text
        }
      ) });
  }
}

// src/tui/present.ts
var OUTPUT_ROWS = 4;
var DIFF_ROWS = 16;
var CREATED_ROWS = 8;
var str = (v) => typeof v === "string" ? v : "";
var oneLine = (s) => s.replace(/\s+/g, " ").trim();
var plural = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
var nonEmpty = (s) => s.split("\n").filter((l) => l.trim() !== "");
function toolHead(name, args) {
  switch (name) {
    case "read_file": {
      const from = typeof args.offset === "number" ? args.offset : void 0;
      const count2 = typeof args.limit === "number" ? args.limit : void 0;
      const range = from || count2 ? ` \xB7 lines ${from ?? 1}${count2 ? `-${(from ?? 1) + count2 - 1}` : "+"}` : "";
      return { verb: "Read", target: str(args.path) + range };
    }
    case "write_file":
      return { verb: "Write", target: str(args.path) };
    case "edit_file":
      return { verb: "Update", target: str(args.path) };
    case "list_dir":
      return { verb: "List", target: str(args.path) || "." };
    case "glob":
      return { verb: "Glob", target: str(args.pattern) };
    case "grep":
      return {
        verb: "Search",
        target: `pattern: "${str(args.pattern)}"${args.path ? `, path: "${str(args.path)}"` : ""}`
      };
    case "run_command":
      return { verb: "Bash", target: oneLine(str(args.command)) + (args.background === true ? " \xB7 background" : "") };
    case "!":
      return { verb: "Bash", target: oneLine(str(args.command)) };
    case "read_output":
      return { verb: "BashOutput", target: str(args.shell_id) };
    case "kill_shell":
      return { verb: "KillShell", target: str(args.shell_id) };
    case "web_search":
      return { verb: "Web Search", target: `"${str(args.query)}"` };
    case "web_fetch":
      return { verb: "Fetch", target: str(args.url) };
    case "task":
      return { verb: "Task", target: str(args.description) };
    case "todo_write":
      return { verb: "Update Todos", target: "" };
    case "ask_user":
      return { verb: "Ask", target: str(args.question) };
    case "exit_plan_mode":
      return { verb: "Plan", target: "" };
    default:
      if (name.startsWith("mcp__")) {
        const [server = "", ...tool] = name.split("__").slice(1);
        return { verb: `${server} \xB7 ${tool.join("__")}`, target: firstValue(args) };
      }
      return { verb: name, target: firstValue(args) };
  }
}
function firstValue(args) {
  for (const value of Object.values(args)) {
    if (typeof value === "string" && value.trim()) return oneLine(value);
  }
  return "";
}
function headText(head, cols) {
  const verb = fitRow(head.verb, Math.max(1, cols));
  if (!head.target) return { verb, target: "" };
  const room = cols - visibleLength(verb) - 2;
  if (room < 4) return { verb, target: "" };
  return { verb, target: `(${fitRow(head.target, room)})` };
}
function presentResult(input, width, tint = diffTint()) {
  const w = Math.max(10, width);
  const fit = (s) => fitRow(s, w);
  const rows = (lines, max = OUTPUT_ROWS) => ({
    body: lines.slice(0, max).map(fit),
    more: Math.max(0, lines.length - max)
  });
  const { name, args, result, ok } = input;
  if (input.display !== void 0) {
    const said = input.display.trim();
    return { status: "denied", line: fit(said.charAt(0).toUpperCase() + said.slice(1)), body: [], more: 0, plain: false };
  }
  if (!ok) {
    const lines = nonEmpty(result.replace(/^error:\s*/, ""));
    const { body, more } = rows(lines.slice(1));
    return {
      status: "error",
      line: fit(lines[0] ?? "failed"),
      body,
      more,
      plain: false,
      ...more > 0 ? { expand: result } : {}
    };
  }
  switch (name) {
    case "read_file": {
      const numbered = result.split("\n").filter((l) => /^\s*\d+\t/.test(l)).length;
      if (numbered === 0) return simple(fit(nonEmpty(result)[0] ?? "Read nothing"));
      const range = /showing lines (\d+)-(\d+) of (\d+)/.exec(result);
      return expandable(
        fit(range ? `Read lines ${range[1]}-${range[2]} of ${range[3]}` : `Read ${plural(numbered, "line")}`),
        result
      );
    }
    case "list_dir": {
      const n = nonEmpty(result).filter((l) => !l.startsWith("\u2026")).length;
      return expandable(fit(`Listed ${plural(n, "entry", "entries")}`), result);
    }
    case "glob": {
      if (/^no files match/.test(result)) return simple(fit(result.trim()));
      const n = nonEmpty(result).filter((l) => !l.startsWith("\u2026")).length;
      return expandable(fit(`Found ${plural(n, "file")}`), result);
    }
    case "grep": {
      if (/^no matches for/.test(result)) return simple(fit(result.trim()));
      const n = nonEmpty(result).filter((l) => !l.startsWith("\u2026")).length;
      const capped = /\[capped at/.test(result) ? "+" : "";
      return expandable(fit(`Found ${n.toLocaleString("en-US")}${capped} ${n === 1 && !capped ? "match" : "matches"}`), result);
    }
    case "edit_file":
    case "write_file": {
      const view = input.view;
      if (!view) return simple(fit(nonEmpty(result)[0] ?? "done"));
      const measure = { measure: visibleLength, cut: (s, c) => fitRow(s, c), tint };
      if (view.created) {
        const asContext = { ...view, rows: view.rows.map((r) => r.kind === "add" ? { ...r, kind: "ctx" } : r) };
        const shown2 = renderDiffRows(asContext, w, { ...measure, maxRows: CREATED_ROWS });
        const lines = view.added;
        return {
          status: "ok",
          line: fit(`Wrote ${plural(lines, "line")} to ${view.path}`),
          body: shown2.rows,
          more: Math.max(0, lines - shown2.rows.length),
          plain: false,
          ...lines > shown2.rows.length ? { expand: renderDiffRows(asContext, w, measure).rows.join("\n") } : {}
        };
      }
      const what = view.added + view.removed === 0 ? `No changes to ${view.path}` : `Updated ${view.path} with ${plural(view.added, "addition")} and ${plural(view.removed, "removal")}`;
      const shown = renderDiffRows(view, w, { ...measure, maxRows: DIFF_ROWS });
      return {
        status: "ok",
        line: fit(what),
        body: shown.rows,
        more: shown.more,
        plain: true,
        ...shown.more > 0 ? { expand: renderDiffRows(view, w, measure).rows.join("\n") } : {}
      };
    }
    case "run_command":
    case "!":
      return command(result, fit, rows);
    case "read_output": {
      const [notes = "", ...rest] = result.split("\n\n");
      const out = nonEmpty(rest.join("\n\n")).filter((l) => l !== "(nothing new since the last read)");
      const { body, more } = rows(out);
      const failed2 = /\] (exited with code (?!0\b)\d+|failed|killed)/.test(notes);
      return {
        status: failed2 ? "error" : "ok",
        line: fit(nonEmpty(notes)[0] ?? "read"),
        body,
        more,
        plain: false,
        ...more > 0 ? { expand: result } : {}
      };
    }
    case "web_search": {
      const found = /^(\d+) result\(s\)/.exec(result);
      const line2 = found ? `Found ${plural(Number(found[1]), "result")}` : /^no results for/.test(result) ? "No results" : nonEmpty(result)[0] ?? "searched";
      return found ? expandable(fit(line2 + (input.charge ?? "")), result) : simple(fit(line2 + (input.charge ?? "")));
    }
    case "web_fetch": {
      const head = nonEmpty(result)[0] ?? "";
      const status = / — HTTP (\d{3})/.exec(head);
      const body = result.slice(result.indexOf("\n\n") + 2);
      const kb = (body.length / 1024).toFixed(1);
      return status ? { status: "error", line: fit(`HTTP ${status[1]}`), body: [], more: 0, plain: false, expand: result } : expandable(fit(`Received ${kb} KB`), result);
    }
    case "todo_write":
      return todos(args, fit, w);
    case "ask_user":
      return simple(fit(result.replace(/^The user chose: /, "Answered: ")));
    default: {
      const lines = nonEmpty(result);
      const { body, more } = rows(lines.slice(1));
      return {
        status: "ok",
        line: fit(lines[0] ?? "done"),
        body,
        more,
        plain: false,
        ...more > 0 ? { expand: result } : {}
      };
    }
  }
}
function simple(line2) {
  return { status: "ok", line: line2, body: [], more: 0, plain: false };
}
function expandable(line2, full) {
  return { status: "ok", line: line2, body: [], more: 0, plain: false, expand: full };
}
function command(result, fit, rows) {
  const [head = "", ...rest] = result.split("\n");
  if (head.startsWith("Started in the background as ")) {
    const id = /as ([\w-]+)\./.exec(head)?.[1] ?? "";
    return simple(fit(`Running in the background${id ? ` as ${id}` : ""}`));
  }
  const out = rest.filter((l) => l.trim() !== "" && l !== "(no output)");
  const exit = /^exit (-?\d+)$/.exec(head);
  const code = exit ? Number(exit[1]) : void 0;
  if (code === 0) {
    const { body, more: more2 } = rows(out.slice(1));
    return {
      status: "ok",
      line: fit(out[0] ?? "(No output)"),
      body,
      more: more2,
      plain: false,
      ...more2 > 0 ? { expand: out.join("\n") } : {}
    };
  }
  const line2 = code !== void 0 ? `Exit code ${code}` : head;
  const shown = out.slice(-OUTPUT_ROWS);
  const more = out.length - shown.length;
  return {
    status: "error",
    line: fit(line2),
    body: [...more > 0 ? [fit(`\u2026 ${plural(more, "earlier line")}`)] : [], ...shown.map(fit)],
    more: 0,
    plain: false,
    ...more > 0 ? { expand: out.join("\n") } : {}
  };
}
var TODO_GLYPH = {
  completed: "\x1B[2m\u2612 ",
  in_progress: "\x1B[1m\x1B[38;2;245;184;65m\u25D0 ",
  pending: "\u2610 "
};
function todos(args, fit, width) {
  const items = Array.isArray(args.todos) ? args.todos.filter((t) => typeof t?.content === "string") : [];
  const done = items.filter((t) => t.status === "completed").length;
  const body = items.map((t) => {
    const status = typeof t.status === "string" && t.status in TODO_GLYPH ? t.status : "pending";
    const text = oneLine(String(t.content));
    const strike = status === "completed" ? `\x1B[9m${text}\x1B[29m` : text;
    return `${TODO_GLYPH[status]}${fitRow(strike, Math.max(1, width - 2))}\x1B[0m`;
  });
  return {
    status: "ok",
    line: fit(items.length ? `${done}/${items.length} done` : "the list is empty"),
    body,
    more: 0,
    plain: true
  };
}
function askWords(req) {
  const path = req.path ?? "";
  const base = path.split("/").pop() || path;
  switch (req.tool) {
    case "edit_file":
      return {
        title: "Edit file",
        target: path,
        question: `Do you want to make this edit to ${base}?`,
        always: `Yes, and don't ask again for ${base} this session`
      };
    case "write_file": {
      const creating = req.summary.startsWith("create");
      return {
        title: creating ? "Create file" : "Overwrite file",
        target: path,
        question: creating ? `Do you want to create ${base}?` : `Do you want to overwrite ${base}?`,
        always: `Yes, and don't ask again for ${base} this session`
      };
    }
    case "run_command":
      return {
        title: req.summary.startsWith("run in the background") ? "Run in the background" : "Run command",
        question: "Do you want to run this command?",
        always: "Yes, and don't ask again for this command this session"
      };
    case "kill_shell":
      return {
        title: "Stop a background command",
        target: req.summary.replace(/^stop background command\s*/, ""),
        question: "Do you want to stop it?",
        always: "Yes, and don't ask again for it this session"
      };
    default:
      return {
        title: req.summary.charAt(0).toUpperCase() + req.summary.slice(1),
        question: "Do you want to allow this?",
        always: "Yes, and don't ask again for this tool this session"
      };
  }
}

// src/tui/app.tsx
import { Fragment, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var WORKING = "working\u2026";
var WAITING_FOR_REWARD = "waiting for the offer\u2026";
var LOADING = "loading\u2026";
var COMPACTING = "compacting\u2026";
var SIGNING_IN = "signing in\u2026";
var RUNNING = "running\u2026";
var SENDING_FEEDBACK = "sending\u2026";
var WAITING_FOR_PAYMENT = "waiting for the payment\u2026";
var UPDATING = "updating clixad\u2026";
var FEEDBACK_TURN_INTERVAL = 50;
var NOT_SIGNED_IN = "  Not signed in, or the stored token isn't valid for this gateway.\n  Run /login to sign in.";
var KEPT_AFTER_ERROR = "  The work done before this error is kept. Send a message to carry on from there,\n  now or after a restart with clixad --continue.";
var LIVE_OUTPUT_LINES = 5;
var DELTA_FLUSH_MS = 50;
var PASTE_ENTER_MS = 30;
var KEPT_OUTPUT_CHARS = 2e6;
var MAX_INPUT_ROWS = 10;
var MAX_PICKER_ROWS = 12;
var MAX_QUEUE_ROWS = 3;
var QUEUE_MARKER = "\u23F3";
var PICKER_CURRENT = "  \u2190 current";
var MIN_PICKER_LABEL_COLS = 8;
var PICKER_CHROME = 8;
var PICKER_CHROME_COMPACT = 5;
var MENU_CHROME = 4;
var ASK_CHROME = 4;
var ASK_MENU_CHROME = 9;
var ASK_ANSWERS = ["once", "always", "deny"];
var PLAN_CHROME = 6;
var BUY_CHROME = 7;
var BUY_CHROME_COMPACT = 5;
var ASK_MENU_HINT = [
  "\u2191\u2193 choose \xB7 \u23CE confirm \xB7 y/a/n \xB7 esc stops the turn",
  "\u23CE confirm \xB7 esc stops the turn",
  "\u23CE \xB7 esc stops"
];
var ASK_HINT = [
  "[y/\u23CE] once \xB7 [a] always \xB7 [n] no \xB7 esc stops the turn",
  "y once \xB7 a always \xB7 n no \xB7 esc stops",
  "y/a/n \xB7 esc"
];
var PLAN_HINT = [
  "[y/\u23CE] yes, ask before edits \xB7 [a] yes, auto-accept edits \xB7 [u] yes, auto mode \xB7 [n] keep planning \xB7 esc stops the turn",
  "y ask first \xB7 a auto-accept \xB7 u auto mode \xB7 n keep planning \xB7 esc stops",
  "y/a/u/n \xB7 esc"
];
var PLAN_HINT_NO_AUTO = [
  "[y/\u23CE] yes, ask before edits \xB7 [a] yes, auto-accept edits \xB7 [n] keep planning \xB7 esc stops the turn",
  "y ask first \xB7 a auto-accept \xB7 n keep planning \xB7 esc stops",
  "y/a/n \xB7 esc"
];
var BUY_HINT = [
  "type yes and press \u23CE to open Stripe Checkout \xB7 esc cancels \u2014 nothing is charged either way",
  "type yes + \u23CE to continue \xB7 esc cancels \u2014 nothing is charged",
  "yes + \u23CE \xB7 esc"
];
var BUY_CONFIRM_WORD = "yes";
var BUY_TYPED_MAX = 8;
function buyDeclarationLines(pack) {
  return [
    `${pack.label} \u2014 ${pack.credits.toLocaleString("en-US")} credits for $${pack.price_usd.toFixed(2)}`,
    "",
    "Before you pay, please confirm:",
    "  \xB7 You request that we deliver the credits immediately, before the 14-day withdrawal period has expired.",
    "  \xB7 You acknowledge that your right of withdrawal lapses once they have been delivered."
  ].join("\n");
}
function buyConfirmLines(pack) {
  return [
    buyDeclarationLines(pack),
    "",
    "One purchase. No subscription, nothing to cancel.",
    `Terms: ${TERMS_URL}`
  ].join("\n");
}
var BUY_TOO_SHORT = "Make this terminal taller \u2014 the confirmation has to be readable before you can agree to it.";
var EXPAND_MAX_LINES = 400;
var CLEAR_SCREEN_AND_SCROLLBACK = "\x1B[2J\x1B[3J\x1B[H";
var RESIZE_REDRAW_MS = 150;
var FALLBACK_ROWS = 24;
var FALLBACK_COLS = 80;
function utcDay(t = Date.now()) {
  return new Date(t).toISOString().slice(0, 10);
}
function useTerminalSize() {
  const { stdout } = useStdout();
  const snapshot = useRef({
    rows: stdout.rows ?? FALLBACK_ROWS,
    cols: stdout.columns ?? FALLBACK_COLS
  });
  const subscribe = useCallback(
    (onChange) => {
      stdout.prependListener("resize", onChange);
      return () => {
        stdout.off("resize", onChange);
      };
    },
    [stdout]
  );
  const getSnapshot = useCallback(() => {
    const rows = stdout.rows ?? FALLBACK_ROWS;
    const cols = stdout.columns ?? FALLBACK_COLS;
    if (rows !== snapshot.current.rows || cols !== snapshot.current.cols) {
      snapshot.current = { rows, cols };
    }
    return snapshot.current;
  }, [stdout]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
var INIT_HINT_AFTER_TURNS = 3;
var freshStream = () => ({ text: "", md: {}, committed: false, streamed: false });
var EARN_ROW = "\0earn";
var OWN_KEY_ROW = "\0own-key";
var LOCAL_ROW = "\0local:";
var VALVE_HELP_ROW = "\0valve-help";
var BUY_ROW = "\0buy";
var PICKER_DELETE_CONFIRM = "Press d again to delete it for good \xB7 any other key keeps it";
function App({
  client,
  config,
  localProbe = probeLocal,
  wallet,
  streak,
  session,
  newAccount,
  initialTask,
  notices,
  sponsorDirect,
  sponsorImpression,
  initHint,
  preferences,
  update
}) {
  const { exit } = useApp();
  const preferencesText = preferencesInstruction(preferences);
  const { stdout, write: writeToStdout } = useStdout();
  const idRef = useRef(1);
  const { rows, cols } = useTerminalSize();
  const root = process.cwd();
  const [entries, setEntries] = useState(() => {
    const opts = {
      name: config.login ?? config.email?.split("@")[0],
      ...newAccount ? { newAccount: true } : {},
      model: config.model,
      // Undefined when the wallet could not be read: the banner says so
      // rather than drawing "0 credits", which reads as an empty account.
      balance: wallet?.balance,
      adsToday: wallet?.ads_today ?? 0,
      earnedUsdToday: wallet?.earned_usd_today ?? 0,
      maxRewardUsd: wallet?.max_reward_usd_per_day ?? 0,
      cwd: process.cwd(),
      version: VERSION_LABEL,
      tipIndex: Math.floor(Math.random() * 1e3)
    };
    const draw = (width) => (width >= MIN_BANNER_WIDTH ? welcomeBanner : compactBanner)({ ...opts, width });
    return [{ id: 0, kind: "banner", text: draw(cols), draw }];
  });
  const [staticEpoch, setStaticEpoch] = useState(0);
  const [messages, setMessages] = useState(session?.messages ?? []);
  const [editor, setEditorState] = useState(EMPTY);
  const editorRef = useRef(EMPTY);
  const setEditor = useCallback((next) => {
    const value = typeof next === "function" ? next(editorRef.current) : next;
    editorRef.current = value;
    setEditorState(value);
  }, []);
  const lastTextAtRef = useRef(0);
  const pendingSendRef = useRef(void 0);
  useEffect(
    () => () => {
      clearTimeout(pendingSendRef.current);
      pendingSendRef.current = void 0;
    },
    []
  );
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(null);
  const [balance, setBalance] = useState(wallet?.balance);
  const [spent, setSpent] = useState(0);
  const [freeTier, setFreeTier] = useState(wallet?.free_tier);
  const [model, setModel] = useState(config.model);
  const [effortBy, setEffortBy] = useState(() => config.effort ?? {});
  const modelRef = useRef(config.model);
  const [mode, setMode] = useState("normal");
  const directRef = useRef(savedDirectBackend(config));
  const [direct, setDirectState] = useState(directRef.current);
  const balanceNowRef = useRef(wallet?.balance);
  balanceNowRef.current = balance;
  const setDirect = useCallback((next) => {
    directRef.current = next;
    setDirectState(next);
    config.direct = next ? { kind: next.kind, model: next.model, ...next.kind === "local" ? { baseUrl: next.baseUrl } : {}, contextTokens: next.contextTokens } : void 0;
    saveConfig(config);
  }, [config]);
  const directSaidRef = useRef(false);
  useEffect(() => {
    if (directSaidRef.current || !directRef.current) return;
    directSaidRef.current = true;
    push({ kind: "notice", tone: "warn", text: `  ${directStartLine(directRef.current)}` });
  }, []);
  const switchModel = useCallback((id) => {
    if (directRef.current) {
      const was = directRef.current;
      setDirect(null);
      push({ kind: "notice", text: `  back on Clixad (was ${was.label})` });
    }
    modelRef.current = id;
    setModel(id);
    if (permRef.current.mode === "auto" && !autoModeOffered(catalogRef.current, id)) {
      switchMode(permRef.current, "normal");
      setMode("normal");
      push({ kind: "notice", tone: "warn", text: `  ${autoModeUnavailable(catalogRef.current, id)} \xB7 mode \u2192 ${MODE_LABEL.normal}` });
    }
    void client.saveSettings?.({ model: id });
  }, [client, setDirect]);
  const [hist, setHist] = useState(() => loadHistory());
  const [histIdx, setHistIdx] = useState(-1);
  const [sel, setSel] = useState(0);
  const [menuOff, setMenuOff] = useState(false);
  const [ask, setAsk] = useState(null);
  const [plan, setPlan] = useState(null);
  const [picker, setPicker] = useState(null);
  const [pickerSel, setPickerSel] = useState(0);
  const [pickerArmed, setPickerArmed] = useState(null);
  const [pickerNote, setPickerNote] = useState(null);
  const [buy, setBuy] = useState(null);
  const [tick, setTick] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [quitHint, setQuitHint] = useState(false);
  const [busyLabel, setBusyLabel] = useState(WORKING);
  const [sponsor, setSponsor] = useState(null);
  const [adSlots, setAdSlots] = useState({});
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const busyRef = useRef(false);
  busyRef.current = busy;
  const queueRef = useRef([]);
  const [queueView, setQueueView] = useState([]);
  const permRef = useRef(createState("normal"));
  const abortRef = useRef(null);
  const busyAbortRef = useRef(null);
  const filesRef = useRef(null);
  const ctrlCRef = useRef(0);
  const sessionRef = useRef(
    session ?? { id: newSessionId(), started: (/* @__PURE__ */ new Date()).toISOString() }
  );
  const runStartedAtRef = useRef(Date.now());
  const contextRef = useRef(collectContext(root));
  const catalogRef = useRef([]);
  const [, setCatalogArrived] = useState(0);
  const searchRef = useRef(false);
  const searchCostToldRef = useRef(false);
  const searchChargesRef = useRef(/* @__PURE__ */ new Map());
  const premiumShortRef = useRef(void 0);
  const premiumCheckedRef = useRef(false);
  const premiumLowToldRef = useRef(false);
  const outputsRef = useRef([]);
  const keptOutputCharsRef = useRef(0);
  const droppedOutputsRef = useRef(false);
  const expandedRef = useRef(/* @__PURE__ */ new Set());
  const keepOutput = useCallback((kept) => {
    const outputs = outputsRef.current;
    outputs.push(kept);
    keptOutputCharsRef.current += kept.output.length;
    while (keptOutputCharsRef.current > KEPT_OUTPUT_CHARS && outputs.length > 1) {
      const gone = outputs.shift();
      keptOutputCharsRef.current -= gone.output.length;
      expandedRef.current.delete(gone.id);
      droppedOutputsRef.current = true;
    }
  }, []);
  const pickerWindowRef = useRef({ from: 0, count: 0 });
  const buyFitsRef = useRef(false);
  const [askSel, setAskSel] = useState(0);
  const askSelRef = useRef(0);
  const askMenuRef = useRef(false);
  const spinnerRef = useRef(spinnerFrames());
  const runningToolRef = useRef(null);
  const pendingTaskRef = useRef(null);
  const pendingFreeRef = useRef([]);
  const pendingGrantRef = useRef(0);
  const pendingBalanceRef = useRef(void 0);
  const pendingPremiumRef = useRef(null);
  const pendingLocalRef = useRef([]);
  const [premium, setPremiumState] = useState(wallet?.premium);
  const premiumRef = useRef(wallet?.premium);
  const setPremium = useCallback((next) => {
    premiumRef.current = next;
    setPremiumState(next);
  }, []);
  const refreshPremium = useCallback(() => {
    void client.wallet(void 0, { premium: true }).then((w) => setPremium(w.premium)).catch(() => void 0);
  }, [client, setPremium]);
  const initialSpendable = useMemo(() => {
    const figures = parseSpendable(wallet?.spendable);
    return figures && wallet ? { figures, balance: wallet.balance, day: utcDay() } : void 0;
  }, []);
  const [spendable, setSpendableState] = useState(initialSpendable);
  const spendableRef = useRef(initialSpendable);
  const takeSpendable = useCallback(
    (figures, balance2) => {
      const next = { figures, balance: balance2, day: utcDay() };
      spendableRef.current = next;
      setSpendableState(next);
      setBalance(balance2);
      const p = premiumRef.current;
      if (p) setPremium({ ...p, credits: figures.premium });
    },
    [setPremium]
  );
  const balanceSeqRef = useRef(0);
  const spendableInFlightRef = useRef(false);
  const spendableAskedRef = useRef(null);
  const refreshSpendable = useCallback(() => {
    if (spendableInFlightRef.current) return;
    spendableInFlightRef.current = true;
    const seq = balanceSeqRef.current;
    void client.wallet(void 0, { premium: true }).then((w) => {
      if (balanceSeqRef.current !== seq) return;
      const figures = parseSpendable(w.spendable);
      if (figures) takeSpendable(figures, w.balance);
      else setBalance(w.balance);
      if (w.premium) setPremium(w.premium);
    }).catch(() => void 0).finally(() => {
      spendableInFlightRef.current = false;
    });
  }, [client, setPremium, takeSpendable]);
  const [dayTick, setDayTick] = useState(0);
  useEffect(() => {
    const now = Date.now();
    const next = Date.UTC(
      new Date(now).getUTCFullYear(),
      new Date(now).getUTCMonth(),
      new Date(now).getUTCDate() + 1
    );
    const timer = setTimeout(() => setDayTick((t) => t + 1), next - now + 1e3);
    timer.unref?.();
    return () => clearTimeout(timer);
  }, [dayTick]);
  const mcpRef = useRef(McpHub.empty());
  const todosRef = useRef(new TodoList());
  const lastTurnRef = useRef(null);
  const turnKeptRef = useRef(false);
  const unsentRef = useRef(null);
  const freeSpentNoticeRef = useRef(false);
  const emptyNoticeRef = useRef(false);
  const initHintedRef = useRef(false);
  const sessionTurnsRef = useRef(0);
  const turnCountRef = useRef(config.turns ?? 0);
  const deltaBufRef = useRef("");
  const deltaTimerRef = useRef(null);
  const streamRef = useRef(freshStream());
  const turnCharsRef = useRef(0);
  const sponsorRef = useRef(sponsorSource());
  const sponsorIdxRef = useRef(0);
  const sponsorPrevRef = useRef(void 0);
  const sponsorCallRef = useRef(0);
  const pendingDirectRef = useRef(/* @__PURE__ */ new Map());
  const pendingFallbackRef = useRef(/* @__PURE__ */ new Map());
  const pendingGravityRef = useRef(null);
  const directSupportedRef = useRef(true);
  const drawnRef = useRef(/* @__PURE__ */ new Set());
  const visibilityRef = useRef(new VisibilityClock());
  const linkModeRef = useRef(/* @__PURE__ */ new Map());
  const measureRef = useRef(null);
  const colsRef = useRef(cols);
  colsRef.current = cols;
  const modalOpenRef = useRef(false);
  const tallyRef = useRef(createTally());
  const heightCacheRef = useRef({ cols: 0, heights: /* @__PURE__ */ new Map() });
  const screenRef = useRef(
    null
  );
  const writeRef = useRef(writeToStdout);
  writeRef.current = writeToStdout;
  useEffect(() => {
    let seen = stdout.columns ?? FALLBACK_COLS;
    let timer;
    const onResize = () => {
      const now = stdout.columns ?? FALLBACK_COLS;
      if (now === seen && timer === void 0) return;
      seen = now;
      if (timer !== void 0) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = void 0;
        writeRef.current(CLEAR_SCREEN_AND_SCROLLBACK);
        setStaticEpoch((n) => n + 1);
      }, RESIZE_REDRAW_MS);
    };
    stdout.on("resize", onResize);
    return () => {
      stdout.off("resize", onResize);
      if (timer !== void 0) clearTimeout(timer);
    };
  }, [stdout]);
  const push = useCallback((e) => {
    const id = idRef.current++;
    setEntries((prev) => [...prev, { ...e, id }]);
    return id;
  }, []);
  const syncQueue = useCallback(() => setQueueView([...queueRef.current]), []);
  const enqueue = useCallback(
    (line2) => {
      queueRef.current.push(line2);
      syncQueue();
    },
    [syncQueue]
  );
  const dequeue = useCallback(() => {
    const next = queueRef.current.shift();
    if (next !== void 0) syncQueue();
    return next;
  }, [syncQueue]);
  const advanceStream = useCallback(
    (final) => {
      const s = streamRef.current;
      const text2 = s.committed ? s.text : trimLeadingBlankLines(s.text);
      let stable;
      let lines;
      let rest;
      if (final) {
        stable = text2.replace(/\s+$/, "");
        lines = stable ? 1 : 0;
        rest = "";
      } else {
        ({ stable, lines, rest } = splitStable(text2, s.md));
      }
      if (lines > 0) {
        const rendered = renderMarkdownState(stable, Number.POSITIVE_INFINITY, s.md);
        if (rendered.text !== "") {
          push({
            kind: "assistant",
            text: stable,
            ...s.committed ? { cont: true } : {},
            ...s.md.fence ? { md: s.md } : {}
          });
          s.committed = true;
        }
        s.md = rendered.state;
      }
      s.text = rest;
    },
    [push]
  );
  const flushDelta = useCallback(() => {
    if (deltaTimerRef.current) {
      clearTimeout(deltaTimerRef.current);
      deltaTimerRef.current = null;
    }
    const buffered = deltaBufRef.current;
    if (!buffered) return;
    deltaBufRef.current = "";
    const s = streamRef.current;
    s.text += buffered;
    s.streamed = true;
    advanceStream(false);
    setLive((l) => ({ ...l ?? { text: "" }, text: s.text, md: s.md, cont: s.committed }));
  }, [advanceStream]);
  const finishStream = useCallback(
    (whole) => {
      const s = streamRef.current;
      if (!s.streamed && whole) s.text = whole;
      advanceStream(true);
      streamRef.current = freshStream();
    },
    [advanceStream]
  );
  const dropDelta = useCallback(() => {
    if (deltaTimerRef.current) {
      clearTimeout(deltaTimerRef.current);
      deltaTimerRef.current = null;
    }
    deltaBufRef.current = "";
  }, []);
  useEffect(() => dropDelta, [dropDelta]);
  useEffect(() => {
    if (wallet) return;
    const ctl = new AbortController();
    void client.wallet(ctl.signal, { premium: true }).then((w) => {
      setBalance((current) => current ?? w.balance);
      setFreeTier((current) => current ?? w.free_tier);
      if (premiumRef.current === void 0) setPremium(w.premium);
    }).catch(() => void 0);
    return () => ctl.abort();
  }, []);
  useEffect(() => {
    client.onNotice = (text2) => push({ kind: "notice", tone: "warn", text: text2 });
    for (const text2 of notices ?? []) push({ kind: "notice", tone: "warn", text: `  ${text2}` });
    const files = contextRef.current.files;
    if (files.length) push({ kind: "notice", text: `  context: ${files.join(", ")}` });
    if (!wallet) {
      push({
        kind: "notice",
        tone: "warn",
        text: `  ${gatewayName(config.gatewayUrl)} did not answer, so the balance is unknown for now. It fills in once a request gets through.`
      });
    }
    const announce = creditModelNotice(config, streak, Boolean(newAccount));
    if (announce.text) push({ kind: "notice", tone: "good", text: `  ${announce.text}` });
    if (announce.markSeen) saveConfig(withNoticeSeen(config, CREDIT_MODEL_NOTICE_ID));
    const streakLine = streak && streak.claimed ? streakLabel(streak) : null;
    if (streakLine) push({ kind: "notice", tone: "good", text: `  ${streakLine}` });
    const freeLine = freeTierNotice({
      model: config.model,
      balance: wallet?.balance ?? 0,
      free: wallet?.free_tier,
      cheapestPackUsd: client.premiumUnlockUsd
    });
    if (freeLine) {
      push({ kind: "notice", tone: (wallet?.balance ?? 0) <= 0 ? "warn" : "good", text: `  ${freeLine}` });
    }
    if (initHint?.returning) {
      initHintedRef.current = true;
      push({ kind: "notice", text: `  ${INIT_HINT}` });
    }
    client.models().then((m) => {
      catalogRef.current = m;
      setCatalogArrived((n) => n + 1);
      searchRef.current = client.capabilities?.web_search === true;
      const onFree = m.find((x) => x.id === modelRef.current)?.free === true;
      const searchLine = searchRef.current && freeLine && onFree ? webSearchCostLine(client.webSearchCredits, true) : void 0;
      if (searchLine) {
        searchCostToldRef.current = true;
        push({ kind: "notice", text: `  ${searchLine}` });
      }
      const successor = client.retiredModels[modelRef.current];
      if (successor) {
        const from = modelRef.current;
        config.model = successor;
        saveConfig(config);
        switchModel(successor);
        push({
          kind: "notice",
          text: `  ${from} was retired; now using its successor, ${successor}. /model picks another.`
        });
      }
      const notice = updateNotice(client.latestCli, VERSION, config.updateNotified, utcDay());
      if (notice) {
        config.updateNotified = notice.mark;
        saveConfig(config);
        push({ kind: "notice", text: `  ${notice.text}` });
      }
    }).catch(() => void 0);
  }, []);
  const reportMcpStarted = useCallback(
    (started) => {
      const ready = started.filter((s) => s.state === "ready");
      const failed2 = started.filter((s) => s.state === "failed");
      if (ready.length) {
        push({
          kind: "notice",
          text: `  mcp: ${ready.map((s) => `${s.name} (${s.toolCount} tools)`).join(", ")}`
        });
      }
      for (const server of failed2) {
        push({ kind: "notice", tone: "warn", text: `  mcp: ${server.name} did not start \u2014 ${server.error}` });
      }
    },
    [push]
  );
  const askMcpApproval = useCallback(
    (hub, pending) => {
      if (!pending.length) return;
      const files = [...new Set(pending.map((p) => p.file))].join(" and ");
      push({
        kind: "notice",
        tone: "warn",
        text: `  ${files} in this project ${pending.length === 1 ? "wants to start an MCP server" : `wants to start ${pending.length} MCP servers`}. A server is a program that runs on this machine; nothing has been started.
` + pending.map(
          (p) => `    ${p.name}
` + p.display.split("\n").map((line2) => `      ${line2}`).join("\n") + `
      environment it gets: ${p.variables.length ? p.variables.join(", ") : "none beyond PATH, HOME and the locale"}`
        ).join("\n")
      });
      const names = pending.map((p) => p.name);
      setPickerSel(1);
      setPicker({
        title: pending.length === 1 ? `Start the MCP server "${names[0]}"?` : `Start these ${pending.length} MCP servers?`,
        subtitle: "Only if you trust this project \xB7 esc: not now",
        items: [
          { value: "approve", label: "Yes, start", hint: "and remember it for this project until the config changes" },
          { value: "later", label: "Not now", hint: "ask again next time \xB7 /mcp approve starts them" },
          { value: "decline", label: "No", hint: "and don't ask again until the config changes" }
        ],
        onPick: (choice) => {
          if (choice.value === "approve") {
            push({ kind: "notice", text: `  mcp: starting ${names.join(", ")}` });
            void hub.approve(names, { remember: true }).then(reportMcpStarted);
          } else if (choice.value === "decline") {
            hub.decline(names);
            push({ kind: "notice", text: `  mcp: not starting ${names.join(", ")} \xB7 /mcp approve starts them` });
          } else {
            push({ kind: "notice", text: "  mcp: not started \xB7 /mcp approve starts them" });
          }
        },
        onCancel: () => push({ kind: "notice", text: "  mcp: not started \xB7 /mcp approve starts them" })
      });
    },
    [push, reportMcpStarted]
  );
  useEffect(() => {
    const loaded = loadMcpConfig(root);
    for (const problem of loaded.errors) push({ kind: "notice", tone: "warn", text: `  mcp config \u2014 ${problem}` });
    if (Object.keys(loaded.servers).length === 0) return;
    const hub = McpHub.fromConfig(loaded, { root });
    mcpRef.current = hub;
    let cancelled = false;
    void hub.startReleased().then((started) => {
      if (!cancelled) reportMcpStarted(started);
    });
    askMcpApproval(hub, hub.pending());
    return () => {
      cancelled = true;
      void hub.close();
    };
  }, []);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setTick((n) => n + 1), 120);
    return () => clearInterval(t);
  }, [busy]);
  const contextWindow = useCallback(
    (id) => catalogRef.current.find((m) => m.id === id)?.context_window ?? contextTokensFor(id),
    []
  );
  const nextSponsor = useCallback(
    (modelId) => {
      const call = ++sponsorCallRef.current;
      visibilityRef.current.reset();
      linkModeRef.current = /* @__PURE__ */ new Map();
      measureRef.current = null;
      pendingGravityRef.current = null;
      if (!sponsorEnabled({
        isTTY: stdout.isTTY,
        env: process.env,
        configEnabled: sponsorPreference(config, preferences)
      })) {
        setSponsor(null);
        setAdSlots({});
        return;
      }
      const est = catalogRef.current.find((m) => m.id === modelId)?.est_ads_per_task;
      const facts = {
        grant: wallet?.grant_per_ad ? grantLabel(wallet.grant_per_ad) : void 0,
        adsPerTask: est === void 0 ? void 0 : adsPerTaskLabel(est)
      };
      const picked = sponsorRef.current.pick(sponsorIdxRef.current++, sponsorPrevRef.current, facts);
      if (picked) {
        sponsorPrevRef.current = picked.id;
        recordImpression(tallyRef.current, picked.id);
        setSponsor({ text: picked.text, origin: "house" });
      } else {
        setSponsor(null);
      }
      const paintDirect = (line2) => {
        const { format } = line2;
        if (call !== sponsorCallRef.current) return;
        if (!adFitsFormat(format, colsRef.current)) return;
        if (format !== "top_bar" && modalOpenRef.current) return;
        const drawnId = `direct:${call}:${format}`;
        const link = line2.clickUrl;
        const linkable2 = hyperlinksEnabled({ isTTY: stdout.isTTY, env: process.env });
        const linkText = !linkable2 && line2.shortUrl ? shortLinkText(line2.shortUrl) : void 0;
        const extra = linkText ? { link, linkText, linkRequired: true } : { link };
        if (format === "top_bar") {
          if (!sponsorRow(line2.text, colsRef.current, "network", linkText, true)) return;
          setSponsor({ text: line2.text, origin: "network", impressionId: drawnId, ...extra });
        } else {
          setAdSlots((slots) => ({ ...slots, [format]: { text: line2.text, impressionId: drawnId, ...extra } }));
        }
        pendingDirectRef.current.set(format, { call, serveToken: line2.serveToken, drawnId });
      };
      const paintFallback = (line2) => {
        const { format } = line2;
        if (call !== sponsorCallRef.current) return;
        if (!adFitsFormat(format, colsRef.current)) return;
        if (format !== "top_bar" && modalOpenRef.current) return;
        const drawnId = `fallback:${call}:${format}`;
        const link = line2.clickUrl;
        const linkText = shortLinkText(link);
        const extra = linkText ? { link, linkText } : { link };
        if (format === "top_bar") {
          if (!sponsorRow(line2.text, colsRef.current, "network", linkText)) return;
          setSponsor({ text: line2.text, origin: "network", impressionId: drawnId, ...extra });
        } else {
          setAdSlots((slots) => ({ ...slots, [format]: { text: line2.text, impressionId: drawnId, ...extra } }));
        }
        pendingFallbackRef.current.set(format, { call, serveToken: line2.serveToken, drawnId });
      };
      const paintGravity = (ad) => {
        if (call !== sponsorCallRef.current) return false;
        const linkable2 = hyperlinksEnabled({ isTTY: stdout.isTTY, env: process.env });
        const linkText = !linkable2 && ad.shortUrl ? shortLinkText(ad.shortUrl) : void 0;
        if (!wholeAdRow(ad.text, colsRef.current, linkText)) return false;
        let link;
        try {
          link = ad.clickPath ? new URL(ad.clickPath, config.gatewayUrl).toString() : void 0;
        } catch {
          link = void 0;
        }
        const drawnId = `gravity:${call}`;
        setAdSlots({});
        setSponsor({
          text: ad.text,
          origin: "network",
          impressionId: drawnId,
          whole: true,
          ...link ? { link } : {},
          ...linkText ? { linkText } : {}
        });
        pendingGravityRef.current = { call, drawnId, path: ad.impressionPath, fired: false };
        return true;
      };
      const fitting = AD_FORMATS.filter((format) => adFitsFormat(format, colsRef.current));
      if (!directSupportedRef.current || fitting.length === 0) return;
      void (async () => {
        const ask2 = sponsorDirect ?? ((formats, cols2, signal) => client.directSponsor(formats, cols2, signal));
        let answer;
        try {
          answer = await ask2(fitting, colsRef.current, AbortSignal.timeout(DIRECT_ASK_TIMEOUT_MS));
        } catch {
          answer = { supported: true, lines: [], failed: true };
        }
        if (!answer.supported) directSupportedRef.current = false;
        const direct2 = answer.lines;
        const fallbacks = answer.fallbacks ?? [];
        if (answer.measure && call === sponsorCallRef.current) {
          measureRef.current = { call, token: answer.measure, answeredAt: Date.now(), formats: [...fitting] };
        }
        if (call !== sponsorCallRef.current) return;
        if (answer.gravity && direct2.length === 0 && paintGravity(answer.gravity)) return;
        for (const format of AD_FORMATS) {
          if (!adFitsFormat(format, colsRef.current)) continue;
          const booked = direct2.find((line2) => line2.format === format);
          if (booked && "hold" in booked) continue;
          if (booked) paintDirect(booked);
          else {
            const fallback = fallbacks.find((line2) => line2.format === format);
            if (fallback) paintFallback(fallback);
          }
        }
      })();
    },
    [config.sponsor, config.gatewayUrl, stdout, wallet, client, sponsorDirect]
  );
  const reportSponsor = useCallback(() => {
    const pendingDirect = [...pendingDirectRef.current.entries()];
    const pendingFallback = [...pendingFallbackRef.current.entries()];
    const drawn = drawnRef.current;
    const clock = visibilityRef.current;
    const linkModes = linkModeRef.current;
    const measure = measureRef.current;
    const at = Date.now();
    pendingDirectRef.current = /* @__PURE__ */ new Map();
    pendingFallbackRef.current = /* @__PURE__ */ new Map();
    pendingGravityRef.current = null;
    drawnRef.current = /* @__PURE__ */ new Set();
    measureRef.current = null;
    const directReports = pendingDirect.filter(([, p]) => p.call === sponsorCallRef.current && drawn.has(p.drawnId)).map(([format, p]) => ({
      format,
      serveToken: p.serveToken,
      visibleMs: clock.longest(p.drawnId, at),
      link: linkModes.get(p.drawnId) ?? "none"
    }));
    if (directReports.length > 0) void client.reportDirectImpressions(directReports);
    if (measure && measure.call === sponsorCallRef.current) {
      const places = measure.formats.map((format) => ({
        format,
        visibleMs: clock.longest(placeKey(format), at, measure.answeredAt)
      }));
      void client.reportSponsorViews(measure.token, places);
    }
    const fallbackReports = pendingFallback.filter(([, p]) => p.call === sponsorCallRef.current && drawn.has(p.drawnId)).map(([format, p]) => ({ format, serveToken: p.serveToken }));
    if (fallbackReports.length > 0) void client.reportAffiliateImpressions(fallbackReports);
  }, [client]);
  const askUser = useCallback(
    (req, note) => new Promise((resolve) => {
      if (note) push({ kind: "notice", tone: "warn", text: `  auto mode ${note}` });
      askSelRef.current = 0;
      setAskSel(0);
      setAsk({ req, resolve });
    }),
    [push]
  );
  const permit = useMemo(() => createPermit(() => permRef.current, askUser), [askUser]);
  const approvePlan = useCallback(
    (proposed) => new Promise((resolve) => {
      setPlan({
        plan: proposed,
        resolve: (decision) => {
          if (decision !== "keepPlanning") {
            switchMode(permRef.current, decision);
            setMode(decision);
          }
          resolve(decision);
        }
      });
    }),
    []
  );
  const cycleMode = useCallback(() => {
    const next = nextMode(permRef.current.mode, autoModeOffered(catalogRef.current, modelRef.current));
    switchMode(permRef.current, next);
    setMode(next);
  }, []);
  const askQuestion = useCallback(
    (req) => new Promise((resolve) => {
      setPickerSel(0);
      setPicker({
        title: req.question,
        subtitle: "The agent is waiting for your answer \xB7 esc stops the turn",
        items: req.options.map((option) => ({
          value: option.label,
          label: option.label,
          hint: option.description ?? ""
        })),
        onPick: (choice) => {
          push({ kind: "notice", tone: "good", text: `  answered: ${choice.value}` });
          resolve(choice.value);
        },
        onCancel: () => {
          resolve("nothing \u2014 the user dismissed the question. Do not ask it again.");
          stopCurrent();
        }
      });
    }),
    // `stopCurrent` is declared below and is stable; naming it here would be a
    // use-before-declaration in the dependency array rather than in the body.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [push]
  );
  const commitTool = useCallback(
    (name, args, r) => {
      const head = headText(toolHead(name, args), Math.max(1, cols - 2));
      const shown = presentResult({ name, args, ...r }, Math.max(10, cols - TOOL_BODY_INDENT));
      const id = push({
        kind: "tool",
        verb: head.verb,
        target: head.target,
        status: shown.status,
        line: shown.line,
        ...shown.body.length ? { body: shown.body.join("\n") } : {},
        ...shown.plain ? { plain: true } : {},
        ...shown.more ? { more: shown.more } : {},
        ...shown.expand !== void 0 && !shown.more ? { expandable: true } : {}
      });
      if (shown.expand !== void 0) keepOutput({ id, label: `${head.verb}${head.target}`, output: shown.expand });
    },
    [cols, keepOutput, push]
  );
  const replayConversation = useCallback(
    (stored) => {
      const title = stored.title ? ` \xB7 ${stored.title}` : "";
      push({
        kind: "notice",
        tone: "good",
        text: `  resumed session ${stored.id} (${stored.messages.length} messages)${title}`
      });
      for (const item of replayItems(stored.messages)) {
        if (item.kind === "tool") commitTool(item.name, item.args, { result: item.result, ok: item.ok });
        else if (item.kind === "notice") push({ kind: "notice", text: `  ${item.text}` });
        else push(item);
      }
      push({ kind: "notice", text: "  the agent has all of this conversation; carry on below" });
    },
    [commitTool, push]
  );
  useEffect(() => {
    if (session?.messages.length) replayConversation(session);
  }, []);
  const handleEvent = useCallback(
    (event) => {
      if (event.type === "delta") {
        turnCharsRef.current += event.text.length;
        deltaBufRef.current += event.text;
        if (!deltaTimerRef.current) deltaTimerRef.current = setTimeout(flushDelta, DELTA_FLUSH_MS);
        return;
      }
      flushDelta();
      switch (event.type) {
        case "message":
          finishStream(event.content);
          setLive((l) => ({ ...l ?? { text: "" }, text: "", md: {}, cont: false }));
          return;
        case "tool_call": {
          if (event.name === "web_search" && !searchCostToldRef.current) {
            const onFree = catalogRef.current?.find((x) => x.id === modelRef.current)?.free === true;
            const line2 = webSearchCostLine(client.webSearchCredits, onFree);
            if (line2) {
              searchCostToldRef.current = true;
              push({ kind: "notice", text: `  ${line2}` });
            }
          }
          const head = toolHead(event.name, event.args);
          turnCharsRef.current += JSON.stringify(event.args).length;
          runningToolRef.current = { name: event.name, args: event.args };
          const title = headText(head, Math.max(1, cols - 2));
          setLive((l) => ({ ...l ?? { text: "" }, tool: { ...title, output: "" } }));
          return;
        }
        case "tool_output":
          setLive(
            (l) => l?.tool ? { ...l, tool: { ...l.tool, output: tailLines(l.tool.output + event.chunk, LIVE_OUTPUT_LINES) } } : l
          );
          return;
        case "tool_result": {
          const charge = event.name === "web_search" ? searchChargesRef.current.get(event.id) : void 0;
          searchChargesRef.current.delete(event.id);
          const args = runningToolRef.current?.args ?? {};
          runningToolRef.current = null;
          setLive((l) => l ? { ...l, tool: void 0 } : l);
          const interrupted = event.display !== void 0 && abortRef.current?.signal.aborted === true;
          commitTool(event.name, args, {
            result: event.result,
            ok: event.ok,
            display: interrupted ? "interrupted \xB7 esc stopped the turn" : event.display,
            view: event.view,
            charge: charge ? searchChargeLabel(charge) : void 0
          });
          return;
        }
        case "compacted": {
          const where = event.history ? "compacted context" : event.why === "window" ? "compacted context part way through the task" : "compacted context part way through the task, to fit the model";
          push({
            kind: "notice",
            text: `  ${where}: ~${Math.round(event.before / 1e3)}k \u2192 ~${Math.round(event.after / 1e3)}k tokens (${compactionCost(event.creditsCharged, event.creditsWaived)})`
          });
          return;
        }
        case "attachment":
          push({ kind: "notice", text: `  showing the model: ${event.labels.join(", ")}` });
          return;
        case "usage":
          balanceSeqRef.current++;
          setBalance(event.balance);
          if (event.spendable) {
            takeSpendable(event.spendable, event.balance);
          } else if (event.creditsCharged > 0 && premiumRef.current) {
            const p = premiumRef.current;
            setPremium({
              ...p,
              credits: Math.max(0, p.unlocked ? event.balance : Math.min(event.balance, p.credits - event.creditsCharged))
            });
          }
          setSpent((s) => s + event.creditsCharged);
          if (event.free) {
            setFreeTier(
              (f) => f ? { ...f, credits_left: event.freeCreditsLeft ?? f.credits_left } : f
            );
          }
          return;
        case "search":
          if (!searchCostToldRef.current) {
            const onFree = catalogRef.current?.find((x) => x.id === modelRef.current)?.free === true;
            const line2 = webSearchCostLine(client.webSearchCredits, onFree);
            if (line2) {
              searchCostToldRef.current = true;
              push({ kind: "notice", text: `  ${line2}` });
            }
          }
          if (event.id) searchChargesRef.current.set(event.id, event);
          if (event.balance !== void 0) {
            balanceSeqRef.current++;
            setBalance(event.balance);
          }
          if (event.creditsCharged) setSpent((s) => s + event.creditsCharged);
          return;
        default:
          return;
      }
    },
    [client, cols, commitTool, finishStream, flushDelta, push, setPremium, takeSpendable]
  );
  useEffect(() => {
    if (balance === void 0) return;
    const s = spendableRef.current;
    const day = utcDay();
    if (s && s.balance === balance && s.day === day) return;
    const key = `${balance}|${day}`;
    if (spendableAskedRef.current === key) return;
    spendableAskedRef.current = key;
    refreshSpendable();
  }, [balance, spendable, dayTick, refreshSpendable]);
  const runTurn = useCallback(
    async (task, images = []) => {
      pendingFreeRef.current = [];
      pendingPremiumRef.current = null;
      turnKeptRef.current = false;
      const model2 = modelRef.current;
      const ac = new AbortController();
      abortRef.current = ac;
      setBusy(true);
      setStartedAt(Date.now());
      streamRef.current = freshStream();
      turnCharsRef.current = 0;
      setLive({ text: "" });
      nextSponsor(model2);
      let history = messagesRef.current;
      const persist = (conversation) => {
        sessionRef.current.title ??= (task.split("\n")[0] || task).slice(0, 80);
        saveSession({
          id: sessionRef.current.id,
          started: sessionRef.current.started,
          updated: (/* @__PURE__ */ new Date()).toISOString(),
          cwd: root,
          model: model2,
          title: sessionRef.current.title,
          messages: conversation
        });
      };
      const directNow = directRef.current;
      const directClient = directNow ? new DirectClient(directNow, () => balanceNowRef.current ?? 0) : void 0;
      const searchNow = directNow ? false : searchRef.current;
      try {
        const result = await runAgent(directClient ?? client, task, {
          model: model2,
          // Read now rather than from the render, for `modelRef`'s reason: a
          // setting chosen in the same tick as this turn starts is in `config`
          // already and not yet in any state.
          effort: savedEffort(config, model2),
          root,
          history,
          attachments: images,
          // The ceiling on model calls this turn may make (`/steps`), read now
          // for the same reason as the effort: a change takes effect on the
          // next turn without waiting for a render.
          maxSteps: maxStepsOf(config),
          // The mode is read at the moment the turn starts and appended to the
          // project context, so the model is told the rule instead of paying a
          // round-trip to discover it. Rebuilt per turn: shift+tab, `/mode` and
          // an approved plan all move it mid-conversation.
          // The mode, and — only where it applies — what to do instead of
          // searching. A deployment that has a search key must not pay for the
          // paragraph explaining that it does not.
          systemPrompt: `${contextRef.current.systemPrompt}

${modeInstruction(permRef.current.mode)}` + (searchNow ? "" : `

${NO_SEARCH_INSTRUCTION}`) + // The account's name and instructions, set in the
          // browser or on the account page, said on every turn.
          (preferencesText ? `

${preferencesText}` : ""),
          permit,
          // Auto mode's reviewer: this turn's model, at the cheapest setting
          // the catalog lists for it (see `pickReviewModel` for why not a
          // cheaper model of somebody else's).
          review: pickReviewModel(catalogRef.current, model2),
          approvePlan,
          askUser: askQuestion,
          // Bound here rather than passed as the client: the tool takes a
          // function, so a test can drive the agent loop without a gateway.
          webSearch: (query2, options) => client.webSearch(query2, options),
          // A search goes through the gateway and costs credits, so a turn on
          // the user's own key or a local model has none.
          webSearchAvailable: searchNow,
          todos: todosRef.current,
          mcp: mcpRef.current,
          // Asked per model call, not once: approving a plan restores the write
          // tools in the middle of a turn — and an MCP server that finished
          // connecting mid-turn brings its tools with it.
          tools: () => toolSchemaFor(permRef.current.mode, mcpRef.current.toolSchemas(), {
            webSearch: searchNow
          }),
          signal: ac.signal,
          // The window the conversation is kept inside, at the start of the
          // turn and part way through: compaction happens in the run, so a
          // long task carries on instead of stopping at the line, and a large
          // new message on a long session is weighed with what came before it.
          contextTokens: directNow?.contextTokens ?? contextWindow(model2),
          onEvent: (event) => {
            if (event.type === "compacted" && event.history) {
              history = event.history;
              setMessages(history);
              persist(history);
            }
            handleEvent(event);
          },
          // Without the system prompt, which is rebuilt per run.
          onCheckpoint: (conversation) => persist(conversation.slice(1))
        });
        const directUsed = directClient?.takeUsage();
        if (directNow && directUsed && directUsed.calls > 0) {
          void client.reportExternal?.(directNow.kind, directNow.model, directUsed);
        }
        const metaOf = (r) => directNow && directUsed ? directMeta(directNow.kind, directUsed) : turnMeta(r);
        const next = result.messages.slice(1);
        setMessages(next);
        persist(next);
        turnKeptRef.current = true;
        unsentRef.current = null;
        if (result.stopped === "aborted") {
          if (streamRef.current.streamed) finishStream();
          push({ kind: "notice", tone: "warn", text: "  (stopped)" });
          const w = await client.wallet().catch(() => void 0);
          if (w) setBalance(w.balance);
        } else if (result.stopped === "max_steps" || result.stopped === "repeating") {
          if (streamRef.current.streamed) finishStream();
          push({
            kind: "notice",
            tone: "warn",
            text: earlyStopLines(result.stopped, { steps: result.steps, limit: maxStepsOf(config), repl: true }).map((line2) => `  ${line2}`).join("\n")
          });
          push({ kind: "notice", text: `  ${metaOf(result)}` });
        } else if (result.content) {
          finishStream(result.content);
          push({ kind: "assistant", text: "", meta: metaOf(result), cont: true });
          if (result.cutOff) {
            push({
              kind: "notice",
              tone: "warn",
              text: '  The answer reached the output limit and was cut off. Type "continue" for the rest.'
            });
          }
          let spentNotice = false;
          if (freeTier?.models.includes(model2) && result.creditsWaived === 0 && result.creditsCharged > 0 && (result.freeCreditsLeft ?? freeTier.credits_left) === 0 && !freeSpentNoticeRef.current) {
            freeSpentNoticeRef.current = true;
            spentNotice = true;
            push({
              kind: "notice",
              tone: "warn",
              text: `  Today's free turns are used up. This one cost ${result.creditsCharged.toLocaleString("en-US")} credits.
  The free allowance resets at midnight UTC. /earn tops up before then.`
            });
          }
          if (result.creditsCharged > 0 && result.balance <= 0 && !spentNotice && !emptyNoticeRef.current) {
            emptyNoticeRef.current = true;
            const on = model2;
            void client.wallet().then((w) => {
              setFreeTier(w.free_tier);
              const line2 = freeTierNotice({
                model: on,
                balance: w.balance,
                free: w.free_tier,
                cheapestPackUsd: client.premiumUnlockUsd
              });
              if (line2) push({ kind: "notice", tone: "warn", text: `  ${line2}` });
            }).catch(() => void 0);
          }
          const info2 = catalogRef.current.find((m) => m.id === model2);
          const shape2 = client.taskShape;
          if (info2?.access === "premium" && shape2 && result.balance > 0) {
            const s = spendableRef.current;
            const { credits } = spendOn(info2, {
              balance: result.balance,
              ...s && s.balance === result.balance && s.day === utcDay() ? { figures: s.figures } : {},
              premium: premiumRef.current
            });
            const schema = estimateTokens(
              JSON.stringify(
                toolSchemaFor(permRef.current.mode, mcpRef.current.toolSchemas(), { webSearch: searchRef.current })
              )
            );
            const { low } = estimateTask(
              info2,
              conversationTokens([{ role: "system", content: contextRef.current.systemPrompt }, ...next]) + schema,
              shape2
            );
            if (credits >= low) premiumLowToldRef.current = false;
            else if (!premiumLowToldRef.current) {
              premiumLowToldRef.current = true;
              push({
                kind: "notice",
                tone: "warn",
                text: premiumLowNotice({ model: model2, credits, low, unlockUsd: client.premiumUnlockUsd })
              });
            }
          }
          lastTurnRef.current = {
            turn: turnCountRef.current,
            model: model2,
            prompt: task,
            response: result.content,
            steps: result.steps,
            // Whether the free tier paid for it. Sent with the rating, where it
            // can only ever lower the grant — see `FeedbackReport.free`. A turn
            // that was partly free counts as free: we funded some of it, and of
            // the two roundings this is the one that is ours to absorb.
            free: result.creditsWaived > 0
          };
          turnCountRef.current += 1;
          config.turns = turnCountRef.current;
          saveConfig(config);
          sessionTurnsRef.current += 1;
          if (initHint && !initHintedRef.current && sessionTurnsRef.current >= INIT_HINT_AFTER_TURNS && shouldSuggestInit(root)) {
            initHintedRef.current = true;
            push({ kind: "notice", text: `  ${INIT_HINT}` });
          }
        }
      } catch (err) {
        if (streamRef.current.streamed) finishStream();
        const kept = interruptedConversation(err)?.slice(1);
        if (kept) {
          setMessages(kept);
          persist(kept);
          turnKeptRef.current = true;
          unsentRef.current = null;
        }
        const compactAdvised = err instanceof PromptTooLongError && kept !== void 0 && compactionHelps([{ role: "system", content: contextRef.current.systemPrompt }, ...kept], contextWindow(model2));
        if ((err instanceof LimitRefusalError || err instanceof PremiumLockedError) && err.spendable) {
          balanceSeqRef.current++;
          takeSpendable(err.spendable.figures, err.spendable.balance);
        }
        if (err instanceof PremiumLockedError) {
          pendingTaskRef.current = { task, images };
          pendingPremiumRef.current = err;
          setPremium({ unlocked: false, credits: err.premiumCredits });
          const short = err.premiumCredits > 0 ? `  This turn needs about ${err.neededCredits.toLocaleString("en-US")} of those credits, and you have ${err.premiumCredits.toLocaleString("en-US")}.
` : `  ${NO_PREMIUM_CREDITS}
`;
          push({
            kind: "notice",
            tone: "warn",
            text: `  ${premiumHeadline(err.unlockUsd)}
  ${err.model} is a premium model. It runs on credits from offer-wall surveys or purchases.
` + short + "  Budget models are free each day, and any bonus credits you hold work on them too.\n" + rewardedAdLine(err.rewardedAd) + "  Press enter to unlock it or to switch to a budget model. Your request is kept."
          });
        } else if (err instanceof PaywallError) {
          pendingTaskRef.current = { task, images };
          pendingFreeRef.current = err.freeModels;
          pendingLocalRef.current = [];
          void localProbe().then((found) => {
            pendingLocalRef.current = found;
          });
          pendingGrantRef.current = err.grantPerAd;
          pendingBalanceRef.current = err.balance;
          const free = err.freeModels[0];
          const own = err.ownSurvey ? err.ownSurvey.freeAllowance ? `  Each of our own surveys raises your free limit by ${err.ownSurvey.credits.toLocaleString("en-US")}, and nobody is screened out (${err.ownSurvey.leftToday} left today). They are first on the wall.
` : `  Our own surveys pay ${err.ownSurvey.credits.toLocaleString("en-US")} credits each and nobody is screened out (${err.ownSurvey.leftToday} left today). They are first on the wall.
` : "";
          const ad = rewardedAdLine(err.rewardedAd);
          push({
            kind: "notice",
            tone: "warn",
            text: free ? `  ${shortfallHeadline(err, model2)}
` + own + ad + `  Press enter \u2014 ${free.id} is still free today (~${free.turnsLeft} turn${free.turnsLeft === 1 ? "" : "s"} left), or take an offer instead.
  Your request is kept either way, so you will not have to type it again.
  Offers you are screened out of pay nothing; that is normal, just start another.
  /buy is there too${packsFromClause(err.cheapestPackUsd)}, if you would rather pay than do an offer.` : `  ${shortfallHeadline(err, model2)}
` + own + ad + `  Press enter to choose: the ad wall (offers pay ${grantLabel(err.grantPerAd)}), your own key or a local model.
  I'll continue automatically. Offers you are screened out of pay nothing;
  that is normal, just start another.
` + // A wallet that is short rather than empty has a third way on,
            // and it is the cheapest: the same credits on a smaller model.
            // It names the command and no figure, since what a model costs
            // is the gateway's to say and `/model` says it.
            (err.balance > 0 ? `  Or pick a cheaper model with /model, which shows what each one costs.
` : "") + // One clause, last, and it stays last. The wall is how this product
            // is meant to be paid for and the offer is free; naming /buy here
            // is discoverability rather than a pitch, and it is the moment
            // somebody actually wants to know the command exists. The
            // cheapest pack's price rides along, the gateway's figure: the
            // median refusal is a couple of thousand credits short, and the
            // smallest pack is what fits that.
            `  /buy is there too${packsFromClause(err.cheapestPackUsd)}, if you would rather pay than do an offer.`
          });
          push({ kind: "notice", text: `  ${valveLine(ownKeyOf(config) !== void 0)}` });
        } else if (err instanceof AuthError) {
          push({ kind: "notice", tone: "error", text: NOT_SIGNED_IN });
        } else if (err instanceof MaintenanceError) {
          push({ kind: "notice", tone: "warn", text: `  ${errorNotice(err.message, void 0, "  ")}` });
        } else if (compactAdvised) {
          push({ kind: "notice", tone: "error", text: `  error: ${errorNotice(withCompactAdvice(err.message), void 0, "  ")}` });
        } else {
          push({ kind: "notice", tone: "error", text: `  error: ${errorNotice(err.message, void 0, "  ")}` });
        }
        if (kept && !(err instanceof PaywallError) && !(err instanceof PremiumLockedError) && !compactAdvised) {
          push({ kind: "notice", text: KEPT_AFTER_ERROR });
        }
      } finally {
        abortRef.current = null;
        dropDelta();
        streamRef.current = freshStream();
        setLive(null);
        setBusy(false);
        reportSponsor();
        sponsorCallRef.current++;
        setSponsor(null);
        setAdSlots({});
      }
    },
    [
      approvePlan,
      askQuestion,
      client,
      contextWindow,
      dropDelta,
      finishStream,
      handleEvent,
      model,
      reportSponsor,
      nextSponsor,
      permit,
      push,
      root,
      takeSpendable
    ]
  );
  const stopCurrent = useCallback(() => {
    abortRef.current?.abort();
    busyAbortRef.current?.abort();
  }, []);
  const runBusy = useCallback(
    async (label, fn) => {
      const ac = new AbortController();
      busyAbortRef.current = ac;
      setBusy(true);
      setBusyLabel(label);
      setStartedAt(Date.now());
      try {
        await fn(ac.signal);
      } catch (err) {
        if (ac.signal.aborted) push({ kind: "notice", tone: "warn", text: "  (stopped)" });
        else if (err instanceof AuthError) push({ kind: "notice", tone: "error", text: NOT_SIGNED_IN });
        else if (err instanceof MaintenanceError)
          push({ kind: "notice", tone: "warn", text: `  ${errorNotice(err.message, void 0, "  ")}` });
        else push({ kind: "notice", tone: "error", text: `  ${errorNotice(err.message, void 0, "  ")}` });
      } finally {
        busyAbortRef.current = null;
        setBusyLabel(WORKING);
        setBusy(false);
      }
    },
    [push]
  );
  const runLogin = useCallback(
    async (arg) => {
      const args = parseLoginArgs(arg.split(/\s+/).filter(Boolean));
      push({ kind: "notice", text: TERMS_NOTICE });
      await runBusy(SIGNING_IN, async (signal) => {
        const outcome = await performLogin(
          client,
          config,
          args,
          {
            verify: (start) => push({
              kind: "notice",
              text: `  Open ${start.verification_uri}
  and enter the code: ${start.user_code}
  Waiting for GitHub \u2014 esc to cancel.`
            })
          },
          signal
        );
        switch (outcome.status) {
          case "ok": {
            const { account } = outcome;
            setBalance(account.balance);
            push({
              kind: "notice",
              tone: "good",
              text: `  signed in as ${account.login ?? account.email ?? "you"} \xB7 balance ${account.balance.toLocaleString("en-US")} credits` + // No signup bonus since 2026-11-14: a new account starts at 0
              // with the day's free allowance, and only an older gateway's
              // bonus is named.
              (account.created && account.balance > 0 ? " (signup bonus)" : "")
            });
            if (account.model) {
              switchModel(account.model);
              push({ kind: "notice", text: `  model \u2192 ${account.model} (the default for new accounts)` });
            }
            const claimed = await client.claimStreak(signal);
            const line2 = claimed?.claimed ? streakLabel(claimed) : null;
            if (claimed?.claimed) setBalance(claimed.balance);
            if (line2) push({ kind: "notice", tone: "good", text: `  ${line2}` });
            const w = await client.wallet(signal).catch(() => void 0);
            if (w) {
              setBalance(w.balance);
              setFreeTier(w.free_tier);
              const freeLine = freeTierNotice({
                model: modelRef.current,
                balance: w.balance,
                free: w.free_tier,
                cheapestPackUsd: client.premiumUnlockUsd
              });
              if (freeLine) push({ kind: "notice", tone: w.balance <= 0 ? "warn" : "good", text: `  ${freeLine}` });
            }
            return;
          }
          case "closed":
            push({
              kind: "notice",
              tone: "warn",
              text: `  Clixad isn't open yet.
  ${outcome.message}` + (outcome.hadInvite ? "\n  That invite code wasn't accepted \u2014 check it for typos." : "")
            });
            return;
          case "timeout":
            push({ kind: "notice", tone: "warn", text: "  login timed out \u2014 /login to try again." });
            return;
          case "aborted":
            push({ kind: "notice", tone: "warn", text: "  (stopped) \u2014 /login to try again." });
            return;
          default:
            push({ kind: "notice", tone: "error", text: `  login failed: ${outcome.error}` });
        }
      });
    },
    [client, config, push, runBusy]
  );
  const runAdWall = useCallback(async () => {
    const pending = pendingTaskRef.current;
    pendingTaskRef.current = null;
    const premiumNeed = pendingPremiumRef.current;
    let toldBonus = false;
    let before = balance ?? (await client.wallet().catch(() => void 0))?.balance;
    const code = await client.handoffCode();
    const base = config.dashboardUrl.replace(/\/+$/, "");
    openBrowser(code ? `${base}/?c=${encodeURIComponent(code)}` : base);
    push({
      kind: "notice",
      text: (code ? `  opened ${base} (signed in) \u2014 waiting for the reward\u2026
` : `  opened ${base} \u2014 paste your token there; waiting for the reward\u2026
`) + `  Credits land on completion; being screened out of an offer pays nothing and is normal.`
    });
    let credited = false;
    let stopped = false;
    await runBusy(WAITING_FOR_REWARD, async (signal) => {
      const deadline = Date.now() + 5 * 6e4;
      while (Date.now() < deadline && !credited && !signal.aborted) {
        await sleep(3e3, signal);
        if (signal.aborted) break;
        const w = await client.wallet(signal).catch(() => void 0);
        if (w && before === void 0) {
          before = w.balance;
          setBalance(w.balance);
        } else if (w && before !== void 0 && w.balance > before) {
          setBalance(w.balance);
          if (!premiumNeed) {
            credited = true;
            continue;
          }
          const p = (await client.wallet(signal, { premium: true }).catch(() => void 0))?.premium;
          if (!p || p.unlocked || p.credits >= premiumNeed.neededCredits) {
            credited = true;
          } else {
            before = w.balance;
            if (!toldBonus) {
              toldBonus = true;
              push({
                kind: "notice",
                text: "  bonus credits landed. They pay for budget models; this premium request is still\n  waiting for credits from an offer-wall survey."
              });
            }
          }
        }
      }
      stopped = signal.aborted;
    });
    if (!credited) pendingTaskRef.current = pending;
    if (stopped)
      return push({
        kind: "notice",
        tone: "warn",
        text: "  stopped waiting. A reward still lands whenever the offer clears \u2014\n  /wallet checks the balance, /earn opens the wall again." + (pending ? "\n  Your last request is still queued: press enter to retry it." : "")
      });
    if (!credited)
      return push({
        kind: "notice",
        tone: "warn",
        text: "  no credit yet \u2014 offers take a while to confirm, and a screenout pays nothing.\n  That is normal: start another with /earn, or check /wallet later."
      });
    push({ kind: "notice", tone: "good", text: "  credits added \u2014 continuing" });
    refreshPremium();
    if (pending) await runTurn(pending.task, pending.images);
  }, [balance, client, config.dashboardUrl, push, refreshPremium, runBusy, runTurn]);
  const runPaywallChoice = useCallback(() => {
    const free = pendingFreeRef.current.filter((m) => m.id !== EARN_ROW);
    const key = ownKeyOf(config);
    const info2 = catalogRef.current.find((m) => m.id === model);
    const ownKey = key && info2 ? ownKeyBackend(key, info2) : void 0;
    const locals = pendingLocalRef.current.flatMap((srv) => srv.models.slice(0, 3).map((m) => ({ srv, m })));
    const valveRows = [
      ...ownKey ? [{ value: OWN_KEY_ROW, label: "your OpenRouter key", hint: `${model} on your OpenRouter account, no Clixad credits` }] : [],
      // Labels no wider than the wall's, so its figure is never the part cut.
      ...locals.map(({ srv, m }) => ({
        value: `${LOCAL_ROW}${srv.baseUrl}|${m}`,
        label: m.length > 13 ? `local: ${m.slice(0, 12)}\u2026` : `local: ${m}`,
        hint: `${m} on ${srv.name}, on your machine, no credits`
      })),
      ...!ownKey && locals.length === 0 ? [{ value: VALVE_HELP_ROW, label: "own key or local", hint: "how to carry on without Clixad credits" }] : []
    ];
    if (free.length === 0 && valveRows.length === 0) return void runAdWall();
    const items = [
      ...free.map((m) => ({
        value: m.id,
        label: m.id,
        hint: `free: ~${m.turnsLeft} turn${m.turnsLeft === 1 ? "" : "s"} left today`,
        current: m.id === model
      })),
      ...valveRows,
      {
        value: EARN_ROW,
        label: "earn credits instead",
        // The wall keeps its figure here: this row is the one that costs time,
        // and what it pays is the only thing that makes the time worth it.
        hint: `opens the ad wall \u2014 offers pay ${grantLabel(pendingGrantRef.current)}`
      }
    ];
    setPickerSel(0);
    setPicker({
      title: (pendingBalanceRef.current ?? 0) > 0 ? "Not enough credits" : "Out of credits",
      subtitle: free.length ? "Pick a free model to carry on with, your own key or a local model, or earn credits at the wall." : "Carry on with your own key or a local model, or earn credits at the wall.",
      items,
      onPick: (choice) => {
        if (choice.value === EARN_ROW) return void runAdWall();
        if (choice.value === VALVE_HELP_ROW) return void push({ kind: "notice", text: VALVE_HELP });
        if (choice.value === OWN_KEY_ROW || choice.value.startsWith(LOCAL_ROW)) {
          const backend = choice.value === OWN_KEY_ROW ? ownKey : localBackend(choice.value.slice(LOCAL_ROW.length).split("|")[0], choice.value.split("|").slice(1).join("|"));
          if (!backend) return;
          const pending2 = pendingTaskRef.current;
          pendingTaskRef.current = null;
          pendingFreeRef.current = [];
          setDirect(backend);
          push({ kind: "notice", tone: "good", text: `  ${directSwitchLine(backend)} \u2014 continuing where you left off` });
          if (pending2) void runTurn(pending2.task, pending2.images);
          return;
        }
        const pending = pendingTaskRef.current;
        pendingTaskRef.current = null;
        pendingFreeRef.current = [];
        config.model = choice.value;
        saveConfig(config);
        switchModel(choice.value);
        push({
          kind: "notice",
          tone: "good",
          text: `  model \u2192 ${choice.value} (free today) \u2014 continuing where you left off`
        });
        if (pending) void runTurn(pending.task, pending.images);
      }
    });
  }, [config, model, push, runAdWall, runTurn, setDirect, switchModel]);
  const runBuy = useCallback(async () => {
    await runBusy(LOADING, async (signal) => {
      const { enabled, packs } = await client.creditPacks(signal);
      if (!enabled || !packs.length) {
        return void push({
          kind: "notice",
          tone: "warn",
          text: "  buying credits isn't enabled on this gateway \u2014 /earn tops up the wallet for free."
        });
      }
      const items = packs.map((pack) => ({
        value: pack.id,
        label: pack.label,
        hint: `${pack.credits.toLocaleString("en-US")} credits   $${pack.price_usd.toFixed(2)}`
      }));
      setPickerSel(0);
      setPicker({
        title: "Buy credits",
        subtitle: "Optional \u2014 everything here can be paid for with credits you earn.",
        items,
        // No `onCancel`: nothing is awaiting this. Closing it is the end of it,
        // exactly as with `/model`.
        onPick: (choice) => {
          const pack = packs.find((x) => x.id === choice.value);
          if (pack) setBuy({ pack, typed: "" });
        }
      });
    });
  }, [client, push, runBusy]);
  const runPremiumChoice = useCallback(() => {
    const refusal = pendingPremiumRef.current;
    if (!refusal) return void runPaywallChoice();
    const items = [
      {
        value: EARN_ROW,
        label: "complete an offer-wall survey",
        // The label already says where; the hint is what an offer pays, and
        // at 100 columns the longer phrasing cut the figure in half.
        hint: `offers pay ${grantLabel(refusal.grantPerAd)}`
      },
      ...refusal.unlockUsd ? [
        {
          value: BUY_ROW,
          label: `buy credits from ${usd(refusal.unlockUsd)}`,
          hint: "bought credits work on every model"
        }
      ] : [],
      ...refusal.freeModels.filter((m) => m.id !== EARN_ROW && m.id !== BUY_ROW).map((m) => ({
        value: m.id,
        label: m.id,
        hint: `budget, free: ~${m.turnsLeft} turn${m.turnsLeft === 1 ? "" : "s"} left today`
      }))
    ];
    setPickerSel(0);
    setPicker({
      title: premiumHeadline(refusal.unlockUsd),
      subtitle: "Unlock premium, or carry on with a budget model.",
      items,
      onPick: (choice) => {
        if (choice.value === EARN_ROW) return void runAdWall();
        if (choice.value === BUY_ROW) return void runBuy();
        const pending = pendingTaskRef.current;
        pendingTaskRef.current = null;
        pendingPremiumRef.current = null;
        config.model = choice.value;
        saveConfig(config);
        switchModel(choice.value);
        push({ kind: "notice", tone: "good", text: `  model \u2192 ${choice.value} (budget) \xB7 continuing where you left off` });
        if (pending) void runTurn(pending.task, pending.images);
      }
    });
  }, [config, push, runAdWall, runBuy, runPaywallChoice, runTurn, switchModel]);
  const runCheckout = useCallback(
    async (pack) => {
      let before = balance ?? (await client.wallet().catch(() => void 0))?.balance;
      let credited = false;
      let stopped = false;
      await runBusy(WAITING_FOR_PAYMENT, async (signal) => {
        const checkout = await client.checkout(
          pack.id,
          {
            requestImmediatePerformance: true,
            acknowledgeLossOfWithdrawal: true,
            at: (/* @__PURE__ */ new Date()).toISOString()
          },
          signal
        );
        openBrowser(checkout.url);
        push({
          kind: "notice",
          text: `  opened Stripe Checkout \u2014 ${checkout.credits.toLocaleString("en-US")} credits for $${checkout.price_usd.toFixed(2)}
  ${checkout.url}`
        });
        const deadline = Date.now() + 5 * 6e4;
        while (Date.now() < deadline && !credited && !signal.aborted) {
          await sleep(3e3, signal);
          if (signal.aborted) break;
          const w = await client.wallet(signal).catch(() => void 0);
          if (w && before === void 0) {
            before = w.balance;
            setBalance(w.balance);
          } else if (w && before !== void 0 && w.balance > before) {
            setBalance(w.balance);
            credited = true;
          }
        }
        stopped = signal.aborted;
      });
      if (credited) {
        push({
          kind: "notice",
          tone: "good",
          text: "  credits added \u2014 an invoice is on its way to the address on the payment."
        });
        refreshPremium();
        const pending = pendingPremiumRef.current ? pendingTaskRef.current : null;
        if (pending) {
          pendingTaskRef.current = null;
          pendingPremiumRef.current = null;
          push({ kind: "notice", tone: "good", text: "  premium is unlocked \xB7 continuing where you left off" });
          await runTurn(pending.task, pending.images);
        }
        return;
      }
      push({
        kind: "notice",
        tone: "warn",
        text: stopped ? "  stopped waiting. Credits still land when the payment clears \u2014 /wallet checks the balance." : "  no credits yet \u2014 the payment may still be clearing. /wallet checks the balance."
      });
    },
    [balance, client, push, refreshPremium, runBusy, runTurn]
  );
  const modelTaskHints = useCallback(
    (balanceNow, o) => {
      if (balanceNow === void 0) return () => void 0;
      const context = conversationTokens([{ role: "system", content: contextRef.current.systemPrompt }, ...messagesRef.current]) + estimateTokens(
        JSON.stringify(toolSchemaFor(permRef.current.mode, mcpRef.current.toolSchemas(), { webSearch: searchRef.current }))
      );
      return (m) => rowTaskHint(m, {
        shape: client.taskShape,
        contextTokens: context,
        spend: {
          balance: balanceNow,
          ...o.figures ? { figures: o.figures } : {},
          ...o.premium ? { premium: o.premium } : {},
          ...o.free ? { free: o.free } : {}
        },
        floor: effortRaised(m, resolveEffort(m, config.effort?.[m.id]))
      });
    },
    [client, config]
  );
  const runCommand2 = useCallback(
    async (line2) => {
      const [cmd, ...rest] = line2.slice(1).split(" ");
      const arg = rest.join(" ").trim();
      switch (cmd) {
        case "exit":
        case "quit":
          exit();
          return;
        case "help":
          push({
            kind: "notice",
            text: helpText(freeHelpLine(freeTier, searchRef.current ? client.webSearchCredits : void 0))
          });
          return;
        // Clears both halves of what "clear" means: the model's context *and*
        // the screen. It used to drop only the context, so nothing visibly
        // happened and the transcript of a conversation the agent could no
        // longer remember stayed sitting there.
        case "clear":
          setMessages([]);
          setEntries([]);
          setStaticEpoch((n) => n + 1);
          outputsRef.current = [];
          keptOutputCharsRef.current = 0;
          droppedOutputsRef.current = false;
          expandedRef.current = /* @__PURE__ */ new Set();
          heightCacheRef.current = { cols: 0, heights: /* @__PURE__ */ new Map() };
          todosRef.current = new TodoList();
          lastTurnRef.current = null;
          sessionRef.current = { id: newSessionId(), started: (/* @__PURE__ */ new Date()).toISOString() };
          writeToStdout(CLEAR_SCREEN_AND_SCROLLBACK);
          push({ kind: "notice", text: "  cleared \u2014 new session, empty context" });
          return;
        case "mode": {
          const wanted = MODES.find((m) => m.toLowerCase() === arg.toLowerCase().replace(/[-\s]/g, ""));
          if (arg && !wanted) {
            push({ kind: "notice", tone: "warn", text: `  unknown mode: ${arg} \u2014 try ${MODES.join(", ")}` });
            return;
          }
          if (wanted === "auto" && !autoModeOffered(catalogRef.current, modelRef.current)) {
            push({ kind: "notice", tone: "warn", text: `  ${autoModeUnavailable(catalogRef.current, modelRef.current)}` });
            return;
          }
          if (wanted) {
            switchMode(permRef.current, wanted);
            setMode(wanted);
          } else {
            cycleMode();
          }
          push({ kind: "notice", text: `  mode \u2192 ${MODE_LABEL[permRef.current.mode]}` });
          return;
        }
        // Model calls like any other, so esc has to stop them like any other.
        // Stopping leaves the conversation as it was, since the summary only
        // replaces it once every call has come back whole; a summary that took
        // several calls has been charged for the ones already finished.
        case "compact":
          await runBusy(COMPACTING, async (signal) => {
            let waived = 0;
            const res = await compact(
              client,
              model,
              [{ role: "system", content: contextRef.current.systemPrompt }, ...messagesRef.current],
              contextWindow(model),
              {
                signal,
                effort: savedEffort(config, model),
                // Each summary call metered as a turn's are: the balance, the
                // spend, and on a free model what is left of the allowance.
                onCall: (turn) => {
                  waived += turn.creditsWaived ?? 0;
                  handleEvent(usageEvent(turn));
                }
              }
            );
            if (!res) return void push({ kind: "notice", text: "  nothing to compact yet" });
            setMessages(res.messages.slice(1));
            push({
              kind: "notice",
              text: `  compacted: ~${Math.round(res.before / 1e3)}k \u2192 ~${Math.round(res.after / 1e3)}k tokens (${compactionCost(res.creditsCharged, waived)})`
            });
          });
          return;
        // The last typed message back into the input box, and the conversation
        // cut before it, on disk as well as in memory (`undo.ts`). What the
        // turn did to files and the credits it used stay, and the notice says
        // which files.
        case "undo": {
          const unsent = unsentRef.current;
          if (unsent !== null) {
            unsentRef.current = null;
            setEditor(fromText(unsent));
            push({ kind: "notice", text: `  ${UNSENT_UNDO}` });
            return;
          }
          const result = planUndo(messagesRef.current);
          if (!result.ok) {
            push({ kind: "notice", tone: "warn", text: `  ${nothingToUndo(result.reason)}` });
            return;
          }
          const { plan: plan2 } = result;
          messagesRef.current = plan2.kept;
          setMessages(plan2.kept);
          lastTurnRef.current = null;
          if (plan2.kept.length) {
            saveSession({
              id: sessionRef.current.id,
              started: sessionRef.current.started,
              updated: (/* @__PURE__ */ new Date()).toISOString(),
              cwd: root,
              model: modelRef.current,
              title: sessionRef.current.title ?? (plan2.text.split("\n")[0] || plan2.text).slice(0, 80),
              messages: plan2.kept
            });
          } else {
            deleteSession(sessionRef.current.id);
            sessionRef.current = { id: sessionRef.current.id, started: sessionRef.current.started };
          }
          setEditor(fromText(plan2.text));
          const lines = undoLines(plan2);
          push({ kind: "notice", text: `  ${lines.done}` });
          push({ kind: "notice", tone: "warn", text: `  ${lines.kept}` });
          return;
        }
        // npm, run for the person rather than printed for them to copy. Only
        // an npm global install is updated; anything else is told what to run
        // (`update.ts`). The new version takes over at the next start.
        case "update":
          await runBusy(UPDATING, async (signal) => {
            const outcome = await (update ?? ((sig) => runUpdate(realUpdateDeps(VERSION, client.latestCli), sig)))(signal);
            const { tone, lines } = updateLines(outcome);
            push({
              kind: "notice",
              ...tone === "plain" ? {} : { tone },
              text: lines.map((l) => `  ${l}`).join("\n")
            });
          });
          return;
        case "init":
          initHintedRef.current = true;
          await runTurn(INIT_PROMPT);
          return;
        // Always the picker — an id you have to remember and type is exactly
        // what a picker is for. A typed id only preselects a row.
        case "model":
          await runBusy(LOADING, async (signal) => {
            const models = catalogRef.current.length ? catalogRef.current : await client.models(signal);
            catalogRef.current = models;
            if (!models.length) return void push({ kind: "notice", tone: "error", text: "  could not load the model list" });
            if (arg && !models.some((m) => m.id === arg)) {
              push({ kind: "notice", tone: "warn", text: `  unknown model: ${arg}` });
            }
            let read;
            const free = await client.wallet(signal, { premium: true }).then((w) => {
              read = w;
              setBalance(w.balance);
              setFreeTier(w.free_tier);
              setPremium(w.premium);
              return w.free_tier;
            }).catch(() => {
              setPremium(void 0);
              return freeTier;
            });
            const premium2 = premiumRef.current;
            const unlockUsd = client.premiumUnlockUsd;
            const rowTask = modelTaskHints(read?.balance ?? balance, {
              figures: parseSpendable(read?.spendable),
              premium: premium2,
              free
            });
            const items = models.map((m) => ({
              value: m.id,
              label: m.id,
              hint: accessColumn(m, premium2) + (m.access === "premium" && premiumLocked(premium2) ? [rowTask(m), premiumUnlockHint(unlockUsd)].filter(Boolean).join(" \xB7 ") : modelHint(m, free, rowTask(m))),
              current: m.id === model
            }));
            const preselect = items.findIndex((i) => i.value === arg);
            setPickerSel(preselect >= 0 ? preselect : Math.max(0, items.findIndex((i) => i.current)));
            setPicker({
              title: "Select model",
              subtitle: "Applies to this session and is saved as your default.",
              items,
              onPick: (choice) => {
                config.model = choice.value;
                saveConfig(config);
                switchModel(choice.value);
                push({ kind: "notice", text: `  model \u2192 ${choice.value}` });
                const picked = models.find((m) => m.id === choice.value);
                if (picked?.access === "premium" && premiumLocked(premium2)) {
                  push({
                    kind: "notice",
                    tone: "warn",
                    text: `  ${premiumHeadline(unlockUsd)}
  ${choice.value} runs on credits from offer-wall surveys or purchases.
  /earn opens the offer walls` + (unlockUsd ? `, /buy sells credits from ${usd(unlockUsd)} that work on every model.` : ".") + " Your bonus credits work on budget models."
                  });
                }
              }
            });
          });
          return;
        // How long the model thinks, saved per model. The picker offers only
        // what the current model takes, so a stored setting is always one it
        // has; a typed level it does not have moves to the nearest one below,
        // the gateway's rule, and says so. Every figure about cost stays in
        // words: what a setting costs depends on the task, and the meta line
        // under each turn already shows what it did cost.
        // The limit valve (2026-11-21): the user's own OpenRouter key. `/key`
        // alone says what is set; `/key sk-or-…` saves it and carries on with
        // the same model on it; `/key off` goes back to Clixad and keeps the key.
        case "key": {
          if (arg === "off") {
            if (directRef.current?.kind === "own_key") {
              setDirect(null);
              return void push({ kind: "notice", tone: "good", text: `  back on Clixad: ${model}` });
            }
            return void push({ kind: "notice", text: "  not on your own key; nothing to switch off" });
          }
          if (arg === "forget") {
            delete config.ownKey;
            saveConfig(config);
            if (directRef.current?.kind === "own_key") setDirect(null);
            return void push({ kind: "notice", text: "  your OpenRouter key is no longer kept here" });
          }
          if (arg && !looksLikeOpenRouterKey(arg)) {
            return void push({ kind: "notice", tone: "warn", text: "  that does not look like an OpenRouter key (they start with sk-or-)" });
          }
          if (arg) {
            config.ownKey = arg;
            saveConfig(config);
          }
          const key = ownKeyOf(config);
          if (!key) return void push({ kind: "notice", text: VALVE_HELP });
          await runBusy(LOADING, async (signal) => {
            const models = catalogRef.current.length ? catalogRef.current : await client.models(signal);
            catalogRef.current = models;
            const info2 = models.find((m) => m.id === model);
            const backend = info2 ? ownKeyBackend(key, info2) : void 0;
            if (!backend) {
              return void push({ kind: "notice", tone: "warn", text: `  this gateway does not say ${model}'s OpenRouter name; pick another model with /model first` });
            }
            setDirect(backend);
            push({ kind: "notice", tone: "good", text: `  ${directSwitchLine(backend)} (key ${maskKey(key)}). /key off goes back to Clixad.` });
            const pending = pendingTaskRef.current;
            if (pending) {
              pendingTaskRef.current = null;
              pendingFreeRef.current = [];
              await runTurn(pending.task, pending.images);
            }
          });
          return;
        }
        // A model on this machine: the local servers that answer, and their
        // models in the picker. `/local off` goes back to Clixad.
        case "local":
          if (arg === "off") {
            if (directRef.current?.kind === "local") {
              setDirect(null);
              return void push({ kind: "notice", tone: "good", text: `  back on Clixad: ${model}` });
            }
            return void push({ kind: "notice", text: "  not on a local model; nothing to switch off" });
          }
          await runBusy(LOADING, async () => {
            const found = await localProbe();
            if (!found.length) {
              return void push({
                kind: "notice",
                text: "  No local model server answered (Ollama on port 11434, LM Studio on 1234).\n  Start one and run /local again, or set CLIXAD_LOCAL_URL to another OpenAI-compatible server."
              });
            }
            const items = found.flatMap(
              (srv) => srv.models.map((m) => ({
                value: `${srv.baseUrl}|${m}`,
                label: m,
                hint: `${srv.name}, on your machine, no credits`,
                current: directRef.current?.kind === "local" && directRef.current.model === m
              }))
            );
            setPickerSel(0);
            setPicker({
              title: "Local models",
              subtitle: "Runs on your machine and uses no credits. /local off goes back to Clixad.",
              items,
              onPick: (choice) => {
                const [baseUrl, ...rest2] = choice.value.split("|");
                const backend = localBackend(baseUrl, rest2.join("|"));
                setDirect(backend);
                push({ kind: "notice", tone: "good", text: `  ${directSwitchLine(backend)}. /local off goes back to Clixad.` });
                const pending = pendingTaskRef.current;
                if (pending) {
                  pendingTaskRef.current = null;
                  pendingFreeRef.current = [];
                  void runTurn(pending.task, pending.images);
                }
              }
            });
          });
          return;
        case "effort":
          await runBusy(LOADING, async (signal) => {
            const models = catalogRef.current.length ? catalogRef.current : await client.models(signal);
            catalogRef.current = models;
            const info2 = models.find((m) => m.id === model);
            const name = info2?.label ?? model;
            const levels = effortsOf(info2);
            const fallback = info2?.default_effort;
            if (!info2 || levels.length === 0) {
              const why = info2?.efforts === void 0 ? "this gateway does not offer effort settings" : fallback === "on" ? `${name} always thinks before it answers, and has no setting for how long` : `${name} has no effort setting`;
              return void push({ kind: "notice", text: `  ${why}` });
            }
            const defaultWords = fallback ? effortLabel(fallback) : "its default";
            const apply2 = (choice, note = "") => {
              saveEffort(config, model, choice);
              void client.saveSettings?.({ efforts: { [model]: choice ?? "auto" } });
              setEffortBy({ ...config.effort ?? {} });
              const now = choice ? effortLabel(choice) : `auto (${defaultWords})`;
              push({ kind: "notice", text: `  ${name}: ${now}${note}` });
            };
            if (arg) {
              const wanted = parseEffortArg(arg);
              if (!wanted) {
                return void push({
                  kind: "notice",
                  tone: "warn",
                  text: `  unknown effort: ${arg}. ${name} takes ${["auto", ...levels].join(", ")}`
                });
              }
              if (wanted === "auto") return apply2(void 0);
              const resolved = resolveEffort(info2, wanted);
              if (!resolved) return apply2(void 0, `. ${name} can only switch its thinking off`);
              return apply2(resolved, resolved === wanted ? "" : `. It has no ${wanted}, so this is the nearest below`);
            }
            const current = resolveEffort(info2, savedEffort(config, model));
            const items = [
              { value: "auto", label: "auto", hint: `the model's default (${defaultWords})`, current: !current },
              ...levels.map((level) => ({
                value: level,
                label: level,
                hint: level === fallback ? "same as auto" : effortRaised(info2, level) ? "more thinking, more credits" : "less thinking, fewer credits",
                current: current === level
              }))
            ];
            setPickerSel(Math.max(0, items.findIndex((i) => i.current)));
            setPicker({
              title: `Effort for ${name}`,
              subtitle: "Saved for this model. Thinking is billed as output, like the answer.",
              items,
              onPick: (choice) => apply2(choice.value === "auto" ? void 0 : choice.value)
            });
          });
          return;
        // How many model calls one turn may make before it stops and asks to
        // be continued (`steps.ts`). Saved for the install; the next turn
        // runs with it.
        case "steps": {
          if (!arg) return void push({ kind: "notice", text: stepsSummary(config) });
          const wanted = parseStepsArg(arg);
          if ("error" in wanted) return void push({ kind: "notice", tone: "warn", text: `  ${wanted.error}` });
          config.maxSteps = "reset" in wanted ? void 0 : wanted.steps;
          saveConfig(config);
          const now = maxStepsOf(config);
          return void push({
            kind: "notice",
            text: `  A task may now make up to ${now} model calls before it stops` + (now === DEFAULT_MAX_STEPS && config.maxSteps === void 0 ? " (the default)." : ".")
          });
        }
        case "models":
          await runBusy(LOADING, async (signal) => {
            const ms = await client.models(signal);
            catalogRef.current = ms;
            const rowTask = modelTaskHints(balance, {
              ...spendableRef.current && spendableRef.current.balance === balance && spendableRef.current.day === utcDay() ? { figures: spendableRef.current.figures } : {},
              premium,
              free: freeTier
            });
            push({
              kind: "notice",
              text: ms.map((m) => `  ${m.id.padEnd(24)} ${accessColumn(m, premium)}${modelHint(m, freeTier, rowTask(m))}`).join("\n")
            });
          });
          return;
        case "wallet":
          await runBusy(LOADING, async (signal) => {
            const streakNow = await client.claimStreak(signal);
            const w = await client.wallet(signal, { premium: true });
            const figures = parseSpendable(w.spendable);
            balanceSeqRef.current++;
            if (figures) takeSpendable(figures, w.balance);
            else setBalance(w.balance);
            if (w.premium) setPremium(w.premium);
            const usableNow = figures ? walletUsableLines(w.balance, figures) : [];
            const reversals = w.ledger.filter((e) => e.reason === "ad_reversal");
            const reversed = reversals.reduce((sum, e) => sum + Math.abs(e.delta), 0);
            const screenouts = w.screenouts_today ?? 0;
            const screenoutCredits = w.screenout_credits_today ?? 0;
            const streakLine = streakNow && streakLabel(streakNow);
            if (w.free_tier) setFreeTier(w.free_tier);
            push({
              kind: "notice",
              text: walletSummaryLines({ balance: w.balance, free: w.free_tier, premium: w.premium }).map((l) => `  ${l}`).join("\n") + `
  ${w.ads_today} offers today \xB7 $${w.earned_usd_today.toFixed(2)}/$${w.max_reward_usd_per_day.toFixed(2)} earned` + usableNow.map((l) => `
  ${l}`).join("") + (screenouts ? `
  plus ${screenoutCredits.toLocaleString("en-US")} credits from ${screenouts} screenout bonus${screenouts === 1 ? "" : "es"} \u2014 attempts that didn't qualify, which CPX pays a little for anyway.` : "") + (streakLine ? `
  ${streakLine}` : "") + (reversals.length ? `
  recently: ${reversed.toLocaleString("en-US")} credits from ${reversals.length} offer${reversals.length === 1 ? "" : "s"} were reversed by the provider. Run \`clixad wallet\` for the full ledger.` : "") + `
  ${HOW_IT_WORKS.order} /help says more.`
            });
          });
          return;
        // The same browser handoff the paywall takes, rather than a second way of
        // doing it: two ways to earn is how one of them stops working unnoticed.
        // Resuming without leaving the REPL. `--continue` and `--resume` have
        // always existed as flags, which means the only way to pick up an
        // earlier conversation was to quit the one you were in.
        case "resume":
        case "sessions": {
          const [verb, target] = arg.split(/\s+/);
          if (verb === "delete" || verb === "rm") {
            if (!target) {
              push({ kind: "notice", tone: "warn", text: "  /resume delete <id>, or press d twice on a row in /resume" });
              return;
            }
            if (target === sessionRef.current.id) {
              push({ kind: "notice", tone: "warn", text: `  ${target} is the conversation you are in. /clear starts a new one first.` });
              return;
            }
            push(
              deleteSession(target) ? { kind: "notice", tone: "good", text: `  deleted session ${target}` } : { kind: "notice", tone: "error", text: `  no such session: ${target}` }
            );
            return;
          }
          const everywhere = verb === "all";
          const metas = listSessions(everywhere ? void 0 : root, MAX_SESSIONS);
          const load = (id) => {
            const found = loadSession(id);
            if (!found) {
              push({ kind: "notice", tone: "error", text: `  no such session: ${id}` });
              return;
            }
            setMessages(found.messages);
            sessionRef.current = { id: found.id, started: found.started, title: found.title };
            todosRef.current = new TodoList();
            lastTurnRef.current = null;
            replayConversation(found);
          };
          if (arg && !everywhere) return load(arg);
          if (!metas.length) {
            const elsewhere = everywhere ? 0 : listSessions(void 0, MAX_SESSIONS).length;
            push({
              kind: "notice",
              tone: "warn",
              text: elsewhere ? `  no saved sessions in this directory yet. ${elsewhere} in other directories: /resume all lists them.` : "  no saved sessions yet"
            });
            return;
          }
          const items = metas.map((m) => ({
            value: m.id,
            label: m.updated.slice(0, 16).replace("T", " "),
            hint: `${m.title.slice(0, 60)} \xB7 ${m.messageCount} messages${everywhere ? ` \xB7 ${m.cwd}` : ""}`,
            current: m.id === sessionRef.current.id
          }));
          setPickerSel(0);
          setPickerArmed(null);
          setPickerNote(null);
          setPicker({
            title: everywhere ? "Resume a session from any directory" : "Resume a session",
            subtitle: "Replaces the current conversation; nothing on screen is lost. d twice deletes one.",
            items,
            onPick: (choice) => load(choice.value),
            onDelete: (choice) => {
              if (choice.value === sessionRef.current.id) {
                return "That is the conversation you are in. /clear starts a new one first.";
              }
              if (!deleteSession(choice.value)) return "It could not be deleted.";
              push({ kind: "notice", tone: "good", text: `  deleted session ${choice.value}` });
              return void 0;
            }
          });
          return;
        }
        // What the agent left running, and the way to stop it. The model can
        // see its own background commands through read_output; without this the
        // person whose port 3000 is occupied could not.
        case "bg": {
          const [verb, target] = arg.split(/\s+/);
          if (verb === "kill") {
            const running = shells.list().filter((s) => s.status === "running");
            const doomed = target === "all" ? running : running.filter((s) => s.id === target);
            if (!doomed.length) {
              push({ kind: "notice", tone: "warn", text: `  nothing running${target ? ` as ${target}` : ""}` });
              return;
            }
            for (const s of doomed) shells.kill(s.id);
            push({ kind: "notice", text: `  stopped ${doomed.map((s) => s.id).join(", ")}` });
            return;
          }
          const list = shells.list();
          if (!list.length) {
            push({ kind: "notice", text: "  no background commands have been started" });
            return;
          }
          push({
            kind: "notice",
            text: list.map(
              (s) => (
                // A command is arbitrary text, so it is cut in columns like
                // everything else that is measured against the width.
                fitRow(
                  `  ${s.id.padEnd(8)} ${s.status.padEnd(8)} ${Math.round(s.runningMs / 1e3)}s  ${s.command}`,
                  Math.max(28, cols)
                )
              )
            ).join("\n").concat("\n  /bg kill <id> \xB7 /bg kill all")
          });
          return;
        }
        case "mcp": {
          const hub = mcpRef.current;
          const [verb, ...targets] = arg.split(/\s+/).filter(Boolean);
          if (verb === "approve") {
            const held = hub.pending({ includeDeclined: true });
            if (!held.length) {
              push({ kind: "notice", text: "  no MCP servers waiting for approval" });
              return;
            }
            if (!targets.length || targets.includes("all")) return askMcpApproval(hub, held);
            const unknown = targets.filter((t) => !held.some((h) => h.name === t));
            if (unknown.length) {
              push({
                kind: "notice",
                tone: "warn",
                text: `  not waiting for approval: ${unknown.join(", ")} \xB7 waiting: ${held.map((h) => h.name).join(", ")}`
              });
              return;
            }
            return askMcpApproval(hub, held.filter((h) => targets.includes(h.name)));
          }
          const status = hub.status();
          if (!status.length) {
            push({
              kind: "notice",
              text: '  no MCP servers configured\n  Add them to .mcp.json or ~/.clixad/mcp.json as { "mcpServers": { "name": { "command": "\u2026" } } }'
            });
            return;
          }
          const label = { unapproved: "not approved", declined: "declined" };
          const anyHeld = status.some((s) => s.state === "unapproved" || s.state === "declined");
          push({
            kind: "notice",
            text: status.map((s) => {
              const head = `  ${s.name.padEnd(16)} ${(label[s.state] ?? s.state).padEnd(12)} ${s.transport}`;
              if (s.state === "ready") return `${head}  ${s.toolCount} tool${s.toolCount === 1 ? "" : "s"}`;
              return s.error ? `${head}
    ${s.error.split("\n").join("\n    ")}` : head;
            }).join("\n") + (anyHeld ? "\n  /mcp approve shows what a server runs and starts it" : "")
          });
          return;
        }
        case "earn":
          await runAdWall();
          return;
        // Through `runBusy` like every other gateway call: the free instance can
        // cold-start for the better part of a minute, and the box says "esc to
        // stop" whenever it is locked.
        case "refer":
          await runBusy(LOADING, async (signal) => {
            const info2 = await client.referral(signal);
            push({ kind: "notice", text: referLines(info2).map((line3) => `  ${line3}`).join("\n") });
          });
          return;
        case "buy":
          await runBuy();
          return;
        case "redeem": {
          if (!arg) {
            push({ kind: "notice", tone: "warn", text: "  usage: /redeem <code>" });
            return;
          }
          await runBusy(LOADING, async (signal) => {
            const result = await client.redeem(arg, signal);
            const { ok, text: text2 } = redeemMessage(result);
            if (ok) setBalance(result.balance);
            push({
              kind: "notice",
              tone: ok ? "good" : "warn",
              text: ok ? `  ${text2} \xB7 balance ${result.balance.toLocaleString("en-US")}` : `  ${text2}`
            });
          });
          return;
        }
        case "login":
          await runLogin(arg);
          return;
        default:
          push({ kind: "notice", tone: "warn", text: `  unknown command: /${cmd} \u2014 try /help` });
      }
    },
    [askMcpApproval, client, cols, config, cycleMode, exit, handleEvent, model, modelTaskHints, premium, push, replayConversation, root, runAdWall, runBusy, runBuy, runLogin, runTurn, setPremium, update, writeToStdout]
  );
  const runShell = useCallback(
    async (command2) => {
      push({ kind: "user", text: `!${command2}` });
      let output = "";
      await runBusy(RUNNING, async (signal) => {
        output = await TOOLS.run_command(
          {
            root,
            signal,
            onOutput: (chunk) => setLive((l) => ({
              text: l?.text ?? "",
              tool: {
                ...headText(toolHead("!", { command: command2 }), Math.max(1, cols - 2)),
                output: tailLines((l?.tool?.output ?? "") + chunk, LIVE_OUTPUT_LINES)
              }
            }))
          },
          { command: command2 }
        );
        commitTool("!", { command: command2 }, { result: output, ok: true });
      });
      setLive(null);
      if (output) {
        setMessages((prev) => [
          ...prev,
          { role: "user", content: shellNote(command2, output) }
        ]);
      }
    },
    [cols, commitTool, push, root, runBusy]
  );
  const dispatchLine = useCallback(
    async (line2) => {
      if (line2.startsWith("!")) {
        const command2 = line2.slice(1).trim();
        if (!command2) return;
        return runShell(command2);
      }
      push({ kind: "user", text: line2 });
      if (line2.startsWith("/")) return runCommand2(line2);
      const { text: task, attached, partial, images } = expandMentions(
        line2,
        root,
        Math.min(MAX_MENTION_CHARS, mentionRoom(contextWindow(modelRef.current)))
      );
      if (attached.length) {
        push({ kind: "notice", text: `  attached ${attached.join(", ")}` });
      }
      for (const p of partial) {
        push({
          kind: "notice",
          tone: "warn",
          text: `  ${p.path}: lines ${p.from}-${p.to} of ${p.total.toLocaleString("en-US")} attached, as much as one message carries on this model. The agent reads the rest as it needs.`
        });
      }
      await runTurn(task, images);
      if (!turnKeptRef.current) unsentRef.current = line2;
    },
    [contextWindow, push, root, runCommand2, runShell, runTurn]
  );
  const askFeedback = useCallback(async () => {
    const turn = lastTurnRef.current;
    if (!turn) return;
    lastTurnRef.current = null;
    const amount = turn.free ? wallet?.rewards?.feedback_credits_free ?? wallet?.rewards?.feedback_credits : wallet?.rewards?.feedback_credits;
    const pay = amount ? `Both answers pay ${amount.toLocaleString("en-US")} credits` : "Both answers pay the same";
    const choice = await new Promise((resolve) => {
      setPickerSel(0);
      setPicker({
        title: "Was that last answer any good?",
        subtitle: `${pay} \xB7 we keep that exchange to test against \xB7 esc skips`,
        items: [
          { value: "up", label: "yes \u2014 that worked", hint: "" },
          { value: "down", label: "no \u2014 that missed", hint: "" },
          { value: "skip", label: "skip", hint: "nothing is sent, nothing is stored" }
        ],
        onPick: (item) => resolve(item.value),
        // Esc and "skip" are the same outcome and must stay that way: a skip
        // that cost something is a prompt people stop reading.
        onCancel: () => resolve(null)
      });
    });
    if (choice !== "up" && choice !== "down") return;
    await runBusy(SENDING_FEEDBACK, async (signal) => {
      const outcome = await client.sendFeedback(
        { ...turn, session: sessionRef.current.id, rating: choice },
        signal
      );
      if (!outcome) return;
      if (outcome.credited > 0) setBalance(outcome.balance);
      push({
        kind: "notice",
        tone: "good",
        text: outcome.credited > 0 ? `  thanks \u2014 +${outcome.credited.toLocaleString("en-US")} credits` : (
          // Recorded and unpaid: the daily ceiling, or a turn already rated.
          // Worth saying, because the offer of credits was made a moment ago.
          "  thanks \u2014 noted (today's feedback credits are already in)"
        )
      });
    });
  }, [client, push, runBusy, wallet]);
  const runSerially = useCallback(
    async (line2) => {
      await dispatchLine(line2);
      for (let next = dequeue(); next !== void 0; next = dequeue()) {
        await dispatchLine(next);
      }
      if (lastTurnRef.current && !directRef.current && turnCountRef.current % FEEDBACK_TURN_INTERVAL === 0) {
        await askFeedback();
      }
    },
    [askFeedback, dequeue, dispatchLine]
  );
  const submit = useCallback(
    async (raw) => {
      const line2 = raw.trim();
      const short = premiumShortRef.current;
      if (short && line2 && !busyRef.current && !premiumCheckedRef.current && !/^[/!]/.test(line2)) {
        premiumCheckedRef.current = true;
        push({
          kind: "notice",
          tone: "warn",
          text: premiumShortNotice({ ...short, unlockUsd: client.premiumUnlockUsd })
        });
        return;
      }
      setEditor(EMPTY);
      setHistIdx(-1);
      setMenuOff(false);
      if (!line2) return;
      setHist((h) => {
        const next = [line2, ...h.filter((x) => x !== line2)].slice(0, 200);
        saveHistory(next);
        return next;
      });
      if (busyRef.current) return void enqueue(line2);
      return runSerially(line2);
    },
    [client, enqueue, push, runSerially]
  );
  useEffect(() => {
    if (!initialTask) return;
    void runSerially(initialTask);
  }, []);
  const text = toText(editor);
  const cursor = offset(editor);
  const query = useMemo(() => findToken(text, cursor), [text, cursor]);
  const matches = useMemo(
    () => query ? suggest(query, {
      files: () => filesRef.current ??= listWorkspaceFiles(root)
    }) : [],
    [query, root]
  );
  const menu = menuOff || ask || picker || plan || buy ? [] : matches;
  useEffect(() => {
    setSel(0);
    setMenuOff(false);
  }, [text]);
  const accept = useCallback(
    (choice) => {
      if (!query) return;
      const { text: nextText, cursor: nextCursor } = applySuggestion(text, cursor, query, choice);
      setEditor(fromTextAt(nextText, nextCursor));
    },
    [cursor, query, text]
  );
  usePaste((text2) => {
    if (ask || picker || plan || buy) return;
    setEditor((state) => insert(state, text2));
    lastTextAtRef.current = Date.now();
    setHistIdx(-1);
  });
  const dismissModals = useCallback(() => {
    if (plan) {
      setPlan(null);
      plan.resolve("keepPlanning");
    }
    if (ask) {
      setAsk(null);
      ask.resolve("deny");
    }
    if (picker) {
      const cancel = picker.onCancel;
      setPicker(null);
      cancel?.();
    }
    if (buy) setBuy(null);
  }, [ask, buy, picker, plan]);
  useInput((ch, key) => {
    if (pendingSendRef.current !== void 0) {
      clearTimeout(pendingSendRef.current);
      pendingSendRef.current = void 0;
      setEditor(newline);
      lastTextAtRef.current = Date.now();
    }
    if (key.ctrl && ch === "c") {
      if (busy) {
        dismissModals();
        return stopCurrent();
      }
      if (!isEmpty(editorRef.current)) return setEditor(EMPTY);
      if (Date.now() - ctrlCRef.current < 2e3) return exit();
      ctrlCRef.current = Date.now();
      setQuitHint(true);
      return;
    }
    if (quitHint) setQuitHint(false);
    if (plan) {
      const decision = ch === "y" || ch === "j" || key.return ? "normal" : ch === "a" ? "acceptEdits" : ch === "u" && autoModeOffered(catalogRef.current, modelRef.current) ? "auto" : ch === "n" ? "keepPlanning" : void 0;
      if (key.escape) {
        setPlan(null);
        plan.resolve("keepPlanning");
        stopCurrent();
        return;
      }
      if (!decision) return;
      setPlan(null);
      plan.resolve(decision);
      push({
        kind: "notice",
        tone: decision === "keepPlanning" ? "warn" : "good",
        text: decision === "keepPlanning" ? "  keeping plan mode on \u2014 say what you'd like changed" : `  plan approved \xB7 mode \u2192 ${MODE_LABEL[decision]}`
      });
      return;
    }
    if (ask) {
      if (key.escape) {
        setAsk(null);
        ask.resolve("deny");
        stopCurrent();
        return;
      }
      if (askMenuRef.current && (key.upArrow || key.downArrow)) {
        const next = (askSelRef.current + (key.downArrow ? 1 : ASK_ANSWERS.length - 1)) % ASK_ANSWERS.length;
        askSelRef.current = next;
        setAskSel(next);
        return;
      }
      const answer = ch === "y" || ch === "j" ? "once" : ch === "a" ? "always" : ch === "n" ? "deny" : askMenuRef.current && /^[1-3]$/.test(ch) ? ASK_ANSWERS[Number(ch) - 1] : key.return ? askMenuRef.current ? ASK_ANSWERS[askSelRef.current] : "once" : void 0;
      if (!answer) return;
      setAsk(null);
      ask.resolve(answer);
      return;
    }
    if (picker) {
      const n = picker.items.length;
      if (picker.onDelete && (ch === "d" || ch === "D") && !key.ctrl && !key.meta) {
        const item = picker.items[Math.min(pickerSel, n - 1)];
        if (!item) return;
        setPickerNote(null);
        if (pickerArmed !== item.value) return setPickerArmed(item.value);
        setPickerArmed(null);
        const refused = picker.onDelete(item);
        if (refused) return setPickerNote(refused);
        const rest = picker.items.filter((i) => i !== item);
        if (!rest.length) return setPicker(null);
        setPicker({ ...picker, items: rest });
        setPickerSel((sel2) => Math.min(sel2, rest.length - 1));
        return;
      }
      if (pickerArmed !== null) setPickerArmed(null);
      if (pickerNote !== null) setPickerNote(null);
      if (key.escape) {
        const cancel = picker.onCancel;
        setPicker(null);
        cancel?.();
        return;
      }
      if (key.upArrow) return setPickerSel((s) => (s - 1 + n) % n);
      if (key.downArrow) return setPickerSel((s) => (s + 1) % n);
      if (/^[1-9]$/.test(ch)) {
        const { from, count: count2 } = pickerWindowRef.current;
        const row = Number(ch);
        if (row > count2) return;
        const choice = picker.items[from + row - 1];
        if (!choice) return;
        setPicker(null);
        return picker.onPick(choice);
      }
      if (key.return) {
        const choice = picker.items[Math.min(pickerSel, n - 1)];
        setPicker(null);
        if (choice) picker.onPick(choice);
      }
      return;
    }
    if (buy) {
      const cancelled = () => push({ kind: "notice", tone: "warn", text: "  cancelled \u2014 you have not been charged." });
      if (key.escape) {
        setBuy(null);
        cancelled();
        return;
      }
      if (key.return) {
        const confirmed = buy.typed.trim().toLowerCase() === BUY_CONFIRM_WORD;
        if (confirmed && !buyFitsRef.current) {
          return void push({
            kind: "notice",
            tone: "warn",
            text: "  the confirmation does not fit on this terminal \u2014 make it taller, then answer."
          });
        }
        const { pack } = buy;
        setBuy(null);
        if (!confirmed) return void cancelled();
        void runCheckout(pack);
        return;
      }
      if (key.backspace || key.delete) {
        setBuy((b) => b ? { ...b, typed: b.typed.slice(0, -1) } : b);
        return;
      }
      if (ch && !key.ctrl && !key.meta && /^[\x20-\x7e]+$/.test(ch)) {
        setBuy((b) => b ? { ...b, typed: (b.typed + ch).slice(0, BUY_TYPED_MAX) } : b);
      }
      return;
    }
    if (busy && key.escape) {
      const dropped = queueRef.current;
      if (dropped.length) {
        queueRef.current = [];
        syncQueue();
        push({
          kind: "notice",
          tone: "warn",
          text: `  not sent:
${dropped.map((l) => `  \xB7 ${l}`).join("\n")}`
        });
      }
      stopCurrent();
      return;
    }
    if (key.tab && key.shift) return cycleMode();
    if (key.ctrl && ch === "o") {
      const next = [...outputsRef.current].reverse().find((o) => !expandedRef.current.has(o.id));
      if (!next) {
        push({
          kind: "notice",
          text: droppedOutputsRef.current ? "  nothing left to expand \u2014 older output is not kept this far back" : "  nothing left to expand"
        });
        return;
      }
      expandedRef.current.add(next.id);
      const lines = next.output.split("\n");
      const shown = lines.slice(0, EXPAND_MAX_LINES);
      const dropped = lines.length - shown.length;
      push({
        kind: "notice",
        text: `  ${next.label}
` + shown.map((l) => `  ${l}`).join("\n") + (dropped > 0 ? `
  \u2026 +${dropped} more lines (not shown)` : "")
      });
      return;
    }
    if (key.return && !key.meta && !key.shift && Date.now() - lastTextAtRef.current < PASTE_ENTER_MS) {
      lastTextAtRef.current = Date.now();
      return setEditor(newline);
    }
    if (menu.length > 0) {
      if (key.upArrow) return setSel((s) => (s - 1 + menu.length) % menu.length);
      if (key.downArrow) return setSel((s) => (s + 1) % menu.length);
      if (key.escape) return setMenuOff(true);
      if (key.return || key.tab) {
        const choice = menu[Math.min(sel, menu.length - 1)];
        if (key.tab || choice.takesArgs || choice.kind === "file") return accept(choice);
        return void submit(choice.value);
      }
    }
    if (key.return) {
      if (key.meta || key.shift) return setEditor(newline);
      if (endsWithContinuation(editorRef.current)) return setEditor(continueLine);
      if (!busy && pendingTaskRef.current && isEmpty(editorRef.current)) {
        return void (pendingPremiumRef.current ? runPremiumChoice() : runPaywallChoice());
      }
      const timer = setTimeout(() => {
        setImmediate(() => {
          if (pendingSendRef.current !== timer) return;
          pendingSendRef.current = void 0;
          void submit(toText(editorRef.current));
        });
      }, PASTE_ENTER_MS);
      pendingSendRef.current = timer;
      return;
    }
    if (key.ctrl && ch === "j") return setEditor(newline);
    if (key.upArrow && editorRef.current.row === 0) {
      const n = Math.min(histIdx + 1, hist.length - 1);
      const v = hist[n];
      if (v !== void 0) {
        setHistIdx(n);
        setEditor(fromText(v));
      }
      return;
    }
    if (key.downArrow && editorRef.current.row === editorRef.current.lines.length - 1 && histIdx >= 0) {
      const n = histIdx - 1;
      setHistIdx(n < 0 ? -1 : n);
      setEditor(n < 0 ? EMPTY : fromText(hist[n] ?? ""));
      return;
    }
    const editorKey = toEditorKey(ch, key);
    if (editorKey.input && !key.ctrl && !key.meta) lastTextAtRef.current = Date.now();
    setEditor((state) => apply(state, editorKey));
  });
  const elapsed = busy && startedAt ? Math.floor((Date.now() - startedAt) / 1e3) : 0;
  const spinner = spinnerRef.current[Math.floor(tick / SPINNER_TICKS_PER_FRAME) % spinnerRef.current.length];
  const sponsorLine = busy && sponsor ? sponsor.whole ? wholeAdRow(sponsor.text, cols, sponsor.linkText) : sponsorRow(sponsor.text, cols, sponsor.origin, sponsor.linkText, sponsor.linkRequired === true) : null;
  const adColor = adColorEnabled({ isTTY: stdout.isTTY, env: process.env });
  const linkable = hyperlinksEnabled({ isTTY: stdout.isTTY, env: process.env });
  const modalOpen = Boolean(picker || ask || plan || buy);
  modalOpenRef.current = modalOpen;
  const card = busy && !modalOpen && adSlots.sidebar_card ? sidebarCard(adSlots.sidebar_card.text, cols, adSlots.sidebar_card.linkText) : null;
  const statusBarLine = busy && !modalOpen && adSlots.status_bar ? sponsorRow(adSlots.status_bar.text, cols, "network", adSlots.status_bar.linkText, adSlots.status_bar.linkRequired === true) : null;
  const viewport = Math.max(1, rows - 1);
  const inputRows = Math.max(1, Math.min(MAX_INPUT_ROWS, editor.lines.length));
  const inputFrom = windowStart(editor.row, editor.lines.length, inputRows);
  const menuRoom = Math.max(0, viewport - inputRows);
  const menuHeight = Math.min(
    menu.length,
    MAX_SUGGESTIONS,
    Math.max(Math.min(1, menuRoom), menuRoom - MENU_CHROME - (busy ? 2 : 0))
  );
  const menuSel = Math.min(sel, Math.max(0, menu.length - 1));
  const menuFrom = windowStart(menuSel, menu.length, menuHeight);
  const queuedRows = [
    ...queueView.slice(0, MAX_QUEUE_ROWS).map((line2) => line2.replace(/\s+/g, " ")),
    ...queueView.length > MAX_QUEUE_ROWS ? [`+${queueView.length - MAX_QUEUE_ROWS} more queued`] : []
  ].map((line2) => fitRow(`  ${QUEUE_MARKER} ${line2}`, cols));
  const inner = dialogInner(cols);
  const buyEssential = buy ? lineCount(buyDeclarationLines(buy.pack), inner) : 0;
  const modalFloor = picker ? PICKER_CHROME_COMPACT + 1 : ask ? ASK_CHROME + 1 : plan ? PLAN_CHROME + 1 : buy ? BUY_CHROME + buyEssential : 0;
  let slack = Math.max(0, viewport - inputRows - modalFloor - menuHeight);
  const grant = (want) => {
    if (want <= 0 || want > slack) return 0;
    slack -= want;
    return want;
  };
  const inputBorder = grant(2) > 0;
  const busyHeight = grant(busy ? 2 : 0);
  const showStatus = grant(2) > 0;
  const queueRows = grant(queuedRows.length) > 0 ? queuedRows : [];
  const showSponsor = grant(sponsorLine ? 1 : 0) > 0;
  const showStatusBar = grant(statusBarLine && showStatus && !quitHint && menu.length === 0 ? 1 : 0) > 0;
  const showCard = busyHeight > 0 && card !== null;
  const inputBoxHeight = inputRows + (inputBorder ? 2 : 0);
  const chromeHeight = inputBoxHeight + (showStatus ? 2 : 0) + (showSponsor ? 1 : 0) + (showStatusBar ? 1 : 0) + queueRows.length;
  const drawnKey = [
    showSponsor && sponsorLine?.origin === "network" ? sponsor?.impressionId : void 0,
    showCard ? adSlots.sidebar_card?.impressionId : void 0,
    showStatusBar ? adSlots.status_bar?.impressionId : void 0
  ].filter(Boolean).join(" ");
  const placesKey = [
    showSponsor && sponsorLine ? placeKey("top_bar") : void 0,
    showCard ? placeKey("sidebar_card") : void 0,
    showStatusBar ? placeKey("status_bar") : void 0
  ].filter(Boolean).join(" ");
  if (showSponsor && sponsorLine && sponsor?.impressionId?.startsWith("direct:")) {
    linkModeRef.current.set(sponsor.impressionId, linkable ? "link" : sponsorLine.link ? "address" : "none");
  }
  if (showCard && card && adSlots.sidebar_card?.impressionId.startsWith("direct:")) {
    linkModeRef.current.set(adSlots.sidebar_card.impressionId, linkable ? "link" : card.link ? "address" : "none");
  }
  if (showStatusBar && statusBarLine && adSlots.status_bar?.impressionId.startsWith("direct:")) {
    linkModeRef.current.set(adSlots.status_bar.impressionId, linkable ? "link" : statusBarLine.link ? "address" : "none");
  }
  useEffect(() => {
    for (const id of drawnKey.split(" ")) if (id) drawnRef.current.add(id);
    visibilityRef.current.observe([...drawnKey.split(" "), ...placesKey.split(" ")].filter(Boolean), Date.now());
    const gravity = pendingGravityRef.current;
    if (gravity && !gravity.fired && gravity.call === sponsorCallRef.current && drawnRef.current.has(gravity.drawnId)) {
      gravity.fired = true;
      const fire = sponsorImpression ?? ((path) => client.networkImpression(path));
      void Promise.resolve().then(() => fire(gravity.path)).catch(() => false);
    }
  }, [drawnKey, placesKey]);
  let budget = Math.max(0, viewport - chromeHeight - menuHeight - busyHeight);
  const pickerCompact = Boolean(picker) && budget < PICKER_CHROME + 1;
  const pickerChrome = pickerCompact ? PICKER_CHROME_COMPACT : PICKER_CHROME;
  const pickerRows = picker ? Math.max(1, Math.min(MAX_PICKER_ROWS, picker.items.length, budget - pickerChrome)) : 0;
  const pickerFrom = picker ? windowStart(pickerSel, picker.items.length, pickerRows) : 0;
  const pickerItems = picker ? picker.items.slice(pickerFrom, pickerFrom + pickerRows) : [];
  const pickerHeight = picker ? pickerItems.length + pickerChrome : 0;
  pickerWindowRef.current = { from: pickerFrom, count: pickerItems.length };
  const pickerLabelW = picker ? Math.min(
    Math.max(1, Math.floor(inner * 0.6)),
    picker.items.reduce((w, i) => Math.max(w, visibleLength(i.label)), 0)
  ) : 0;
  const pickerViewRows = pickerItems.map((item, i) => {
    const index = pickerFrom + i;
    const marker = item.current ? PICKER_CURRENT : "";
    const markerW = Math.min(visibleLength(marker), Math.max(0, inner - MIN_PICKER_LABEL_COLS));
    const head = fitRow(
      `${index === pickerSel ? "\u276F " : "  "}${i + 1}. ${padColumns(item.label, pickerLabelW + 2)}`,
      Math.max(1, inner - markerW)
    );
    const room = inner - visibleLength(head) - markerW;
    return {
      key: item.value,
      selected: index === pickerSel,
      head,
      hint: room > 1 ? fitRow(item.hint, room) : "",
      marker: markerW >= visibleLength(marker) ? marker : ""
    };
  });
  const pickerTitle = picker ? fitRow(picker.title, inner) : "";
  const pickerSubtitle = picker ? fitRow(pickerArmed !== null ? PICKER_DELETE_CONFIRM : pickerNote ?? picker.subtitle, inner) : "";
  const pickerDelete = picker?.onDelete ? " \xB7 d delete" : "";
  const pickerHint = picker ? pickHint(
    picker.items.length > pickerItems.length ? [
      `\u2191\u2193 choose (${pickerFrom + 1}-${pickerFrom + pickerItems.length} of ${picker.items.length}) \xB7 1-${pickerItems.length} jump \xB7 \u23CE confirm${pickerDelete} \xB7 esc cancel`,
      `\u2191\u2193 ${pickerFrom + 1}-${pickerFrom + pickerItems.length}/${picker.items.length} \xB7 \u23CE confirm${pickerDelete} \xB7 esc cancel`,
      picker.onDelete ? "\u2191\u2193 \xB7 \u23CE \xB7 d \xB7 esc" : "\u2191\u2193 \xB7 \u23CE \xB7 esc"
    ] : [
      `\u2191\u2193 choose \xB7 1-${Math.min(9, pickerItems.length)} jump straight to a row \xB7 \u23CE confirm${pickerDelete} \xB7 esc cancel`,
      `\u2191\u2193 choose \xB7 1-${Math.min(9, pickerItems.length)} jump \xB7 \u23CE confirm${pickerDelete} \xB7 esc cancel`,
      picker.onDelete ? "\u2191\u2193 \xB7 \u23CE \xB7 d \xB7 esc" : "\u2191\u2193 \xB7 \u23CE \xB7 esc"
    ],
    inner
  ) : "";
  budget -= pickerHeight;
  const askInfo = ask ? askWords(ask.req) : void 0;
  const askView = ask?.req.view;
  const askHasPreview = Boolean(askView?.rows.length || ask?.req.preview);
  const askMenu = Boolean(ask) && budget >= ASK_MENU_CHROME + (askHasPreview ? 4 : 1);
  askMenuRef.current = askMenu;
  let askSummary = "";
  let askPreview = "";
  let askHeight = 0;
  if (ask && askMenu && askInfo) {
    const stat = askView && !askView.created ? `  \x1B[32m+${askView.added}\x1B[39m \x1B[31m\u2212${askView.removed}\x1B[39m` : "";
    askSummary = askInfo.target ? fitRow(`${askInfo.target}${stat}`, inner) : "";
    const room = Math.max(0, budget - ASK_MENU_CHROME - (askSummary ? 1 : 0));
    if (askView && askView.rows.length > 0) {
      const drawn = renderDiffRows(askView, inner, {
        maxRows: room,
        tint: diffTint(),
        measure: visibleLength,
        cut: (t, c) => fitRow(t, c)
      });
      const rows2 = drawn.more > 0 && drawn.rows.length > 0 ? [...drawn.rows.slice(0, -1), `\x1B[2m${fitRow(`   \u2026 +${drawn.more + 1} more lines`, inner)}\x1B[22m`] : drawn.rows;
      askPreview = rows2.join("\n");
    } else if (ask.req.preview && ask.req.preview !== ask.req.summary) {
      askPreview = headRows(ask.req.preview, inner, room);
    }
    askHeight = ASK_MENU_CHROME + (askSummary ? 1 : 0) + (askPreview ? lineCount(askPreview, inner) : 0);
  } else if (ask) {
    askSummary = headRows(ask.req.summary, inner, Math.max(1, budget - ASK_CHROME));
    const askSummaryRows = lineCount(askSummary, inner);
    askPreview = ask.req.preview ? headRows(ask.req.preview, inner, Math.max(0, budget - ASK_CHROME - askSummaryRows)) : "";
    askHeight = askSummaryRows + (askPreview ? lineCount(askPreview, inner) : 0) + ASK_CHROME;
  }
  budget -= askHeight;
  const planBlock = plan ? headRows(renderMarkdown(plan.plan, inner), inner, Math.max(1, budget - PLAN_CHROME)) : "";
  const planHeight = plan ? lineCount(planBlock, inner) + PLAN_CHROME : 0;
  budget -= planHeight;
  const buyCompact = Boolean(buy) && budget < BUY_CHROME + 1;
  const buyChrome = buyCompact ? BUY_CHROME_COMPACT : BUY_CHROME;
  const buyRoom = Math.max(1, budget - buyChrome);
  const buyFits = Boolean(buy) && buyRoom >= buyEssential;
  const buyBlock = buy ? headRows(buyFits ? buyConfirmLines(buy.pack) : BUY_TOO_SHORT, inner, buyRoom) : "";
  const buyHeight = buy ? lineCount(buyBlock, inner) + buyChrome : 0;
  budget -= buyHeight;
  buyFitsRef.current = buyFits;
  const liveRaw = [
    live?.text ? assistantBlock(live.text, cols, { marker: !live.cont, state: live.md }) : "",
    live?.tool ? liveToolBlock(live.tool, live.tool.output, cols, {
      // The dot blinks while the call runs: on for four ticks, off for four.
      dotOn: Math.floor(tick / 4) % 2 === 0,
      maxRows: LIVE_OUTPUT_LINES
    }) : ""
  ].filter(Boolean).join("\n");
  const liveBlock = tailRows(liveRaw, cols, Math.max(0, budget - 1));
  const liveHeight = liveBlock ? lineCount(liveBlock, cols) + 1 : 0;
  const printed = useMemo(() => {
    if (heightCacheRef.current.cols !== cols) heightCacheRef.current = { cols, heights: /* @__PURE__ */ new Map() };
    const cache = heightCacheRef.current.heights;
    return entries.reduce((n, e) => {
      let h = cache.get(e.id);
      if (h === void 0) {
        h = entryHeight(e, cols);
        cache.set(e.id, h);
      }
      return n + h;
    }, 0);
  }, [entries, cols]);
  const used = chromeHeight + menuHeight + pickerHeight + askHeight + planHeight + buyHeight + busyHeight + liveHeight;
  const lastScreen = screenRef.current;
  const freshScreen = !lastScreen || lastScreen.epoch !== staticEpoch || lastScreen.rows !== rows || lastScreen.cols !== cols || printed < lastScreen.printed;
  const onScreen = Math.max(
    0,
    Math.min(freshScreen ? printed : lastScreen.onScreen + (printed - lastScreen.printed), viewport - used)
  );
  const spacer = Math.max(0, viewport - onScreen - used);
  useLayoutEffect(() => {
    screenRef.current = { epoch: staticEpoch, rows, cols, printed, onScreen };
  });
  const labelW = Math.min(
    Math.max(1, Math.floor(cols * 0.5)),
    menu.reduce((w, c) => Math.max(w, visibleLength(c.label)), 0)
  );
  const conversationUsed = useMemo(
    () => conversationTokens([{ role: "system", content: contextRef.current.systemPrompt }, ...messages]),
    [messages]
  );
  const contextPct = useMemo(() => {
    const window = contextWindow(model);
    if (!window) return 0;
    return requestTokens([{ role: "system", content: contextRef.current.systemPrompt }, ...messages]) / window;
  }, [contextWindow, messages, model]);
  const schemaTokens = useMemo(
    () => estimateTokens(
      JSON.stringify(toolSchemaFor(mode, mcpRef.current.toolSchemas(), { webSearch: searchRef.current }))
    ),
    [mode]
  );
  const typed = toText(editor);
  let estimate;
  premiumShortRef.current = void 0;
  const info = catalogRef.current.find((m) => m.id === model);
  const figuresNow = spendable && balance !== void 0 && spendable.balance === balance && spendable.day === utcDay() ? spendable.figures : void 0;
  const usable = (() => {
    const s = spendable;
    if (!s || balance === void 0 || s.balance !== balance || s.day !== utcDay() || !info?.access) return void 0;
    const credits = Math.max(0, Math.min(balance, info.access === "premium" ? s.figures.premium : s.figures.budget));
    return {
      kind: info.access,
      credits,
      locked: Math.max(0, balance - credits),
      afterReset: Math.max(credits, Math.min(balance, s.figures.budgetAfterReset))
    };
  })();
  const effortNow = info ? resolveEffort(info, effortBy[model]) : effortBy[model];
  const shape = client.taskShape;
  if (!busy && info && shape && balance !== void 0 && typed.trim() !== "" && !/^[/!]/.test(typed.trimStart())) {
    const raised = effortRaised(info, resolveEffort(info, effortBy[model]));
    const range = estimateTask(info, conversationUsed + schemaTokens + estimateTokens(typed), shape);
    const spend = spendOn(info, { balance, figures: figuresNow, premium, free: freeTier });
    const verdict = taskVerdict(raised ? { low: range.low, high: range.low } : range, {
      balance: spend.credits,
      ...spend.freeLeft !== void 0 ? { freeLeft: spend.freeLeft } : {}
    });
    const against = info.access === "premium" && !usable && spend.credits < balance ? `${shortCredits(spend.credits, "down")} premium` : void 0;
    estimate = estimateClause(range, verdict, spend.freeLeft === void 0 && (freeTier?.credits_left ?? 0) > 0, {
      floor: raised,
      ...against ? { against } : {}
    });
    if (info.access === "premium" && verdict === "short" && spend.credits > 0) {
      premiumShortRef.current = { model, range, credits: spend.credits, floor: raised };
    }
  }
  const modeText = `  ${MODE_STYLE[mode].glyph} ${MODE_LABEL[mode]}`;
  const statusText = fitRow(
    `  ${statusLine(
      {
        // On the user's own key or a local model the row says so where the
        // model goes, and drops what is about Clixad's credits.
        model: direct ? direct.label : model,
        ...effortNow && !direct ? { effort: effortNow } : {},
        balance,
        ...usable ? { usable } : {},
        spent,
        contextPct,
        minutes: (Date.now() - runStartedAtRef.current) / 6e4,
        // Only while a free model is selected: on a premium one the allowance
        // is real but irrelevant, and a countdown that has nothing to do with
        // the next turn is a number that teaches people to stop reading the row.
        ...freeTier?.models.includes(model) && !direct ? { freeLeft: freeTier.credits_left } : {},
        ...estimate && !direct ? { estimate: estimate.variants } : {}
      },
      Math.max(1, cols - visibleLength(modeText) - 2)
    )}`,
    Math.max(0, cols - visibleLength(modeText))
  );
  const statusParts = (() => {
    const shown = estimate?.warn ? estimate.variants.find((v) => statusText.includes(v)) : void 0;
    if (shown === void 0) return { before: statusText, after: "" };
    const at = statusText.indexOf(shown);
    return { before: statusText.slice(0, at), warn: shown, after: statusText.slice(at + shown.length) };
  })();
  const menuAt = menu.length > menuHeight ? ` (${menuSel + 1}/${menu.length})` : "";
  const hintText = quitHint ? fitRow("  press ctrl+c again to quit", cols) : `  ${pickHint(
    [
      `\u2191\u2193 choose${menuAt} \xB7 \u23CE run \xB7 tab complete \xB7 esc close`,
      `\u2191\u2193${menuAt} \xB7 \u23CE run \xB7 tab \xB7 esc`,
      `\u2191\u2193${menuAt} \u23CE tab esc`
    ],
    Math.max(1, cols - 2)
  )}`;
  const menuRows = menu.slice(menuFrom, menuFrom + menuHeight).map((item, i) => {
    const selected = menuFrom + i === menuSel;
    const head = fitRow(`${selected ? "  \u276F " : "    "}${padColumns(item.label, labelW + 2)}`, cols);
    const room = cols - visibleLength(head);
    return { key: item.value, selected, head, hint: room > 1 ? fitRow(item.hint, room) : "" };
  });
  const busyCols = showCard ? cols - SIDEBAR_CARD_COLS : cols;
  const turnLabel = busyLabel !== WORKING ? busyLabel : ask || plan || picker ? "waiting for your answer\u2026" : live?.tool?.verb === "Bash" ? RUNNING : WORKING;
  const tokens = busyLabel === WORKING && turnCharsRef.current >= 40 ? ` \xB7 \u2193 ${shortCount(turnCharsRef.current / 4)} tokens` : "";
  const busyText = fitRow(
    `${turnLabel} ${elapsed}s${tokens} \xB7 esc to stop`,
    Math.max(1, busyCols - visibleLength(`${spinner} `))
  );
  return /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", children: [
    /* @__PURE__ */ jsx2(Static, { items: entries, children: (entry) => /* @__PURE__ */ jsx2(EntryView, { entry, cols }, entry.id) }, staticEpoch),
    spacer > 0 ? /* @__PURE__ */ jsx2(Box2, { height: spacer }) : null,
    liveBlock ? /* @__PURE__ */ jsx2(Box2, { marginTop: 1, children: /* @__PURE__ */ jsx2(Text2, { children: liveBlock }) }) : null,
    busyHeight > 0 && showCard && card ? (
      /*
        The working line with the sidebar card beside it. Two columns, two
        rows: the working line and the blank row under it on the left, the
        card on the right. The blank row is the one the block below would
        otherwise have spent on its margin, so the frame is exactly as tall
        with the card as without it — the input box does not move when a card
        arrives or goes, and the budget above never had to count it.
      */
      /* @__PURE__ */ jsxs2(Box2, { marginTop: 1, children: [
        /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", width: busyCols, children: [
          /* @__PURE__ */ jsxs2(Box2, { children: [
            /* @__PURE__ */ jsxs2(Text2, { color: MANGO2, children: [
              spinner,
              " "
            ] }),
            /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: busyText })
          ] }),
          /* @__PURE__ */ jsx2(Text2, { children: " " })
        ] }),
        /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", width: SIDEBAR_CARD_COLS, children: [
          /* @__PURE__ */ jsxs2(Box2, { children: [
            /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: card.rule }),
            /* @__PURE__ */ jsx2(Text2, { ...adColor ? { color: AD_MARK } : { dimColor: true }, wrap: "truncate-end", children: card.label }),
            card.link ? /* @__PURE__ */ jsxs2(Text2, { ...adColor ? { color: AD_TEXT } : { dimColor: true }, wrap: "truncate-end", children: [
              LINK_SEPARATOR,
              /* @__PURE__ */ jsx2(Text2, { underline: adColor, children: linkable && adSlots.sidebar_card?.link ? osc8(card.link, adSlots.sidebar_card.link) : card.link })
            ] }) : null
          ] }),
          /* @__PURE__ */ jsxs2(Box2, { children: [
            /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: card.rule }),
            /* @__PURE__ */ jsx2(Text2, { ...adColor ? { color: AD_TEXT } : { dimColor: true }, wrap: "truncate-end", children: linkable && adSlots.sidebar_card?.link ? osc8(card.body, adSlots.sidebar_card.link) : card.body })
          ] })
        ] })
      ] })
    ) : busyHeight > 0 ? /* @__PURE__ */ jsxs2(Box2, { marginTop: 1, children: [
      /* @__PURE__ */ jsxs2(Text2, { color: MANGO2, children: [
        spinner,
        " "
      ] }),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: busyText })
    ] }) : null,
    ask && askMenu && askInfo ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: 1, borderStyle: "round", borderColor: "yellow", paddingX: 1, children: [
      /* @__PURE__ */ jsx2(Text2, { bold: true, color: "yellow", wrap: "truncate-end", children: fitRow(askInfo.title, inner) }),
      askSummary ? /* @__PURE__ */ jsx2(Text2, { wrap: "truncate-end", children: askSummary }) : null,
      askPreview ? /* @__PURE__ */ jsx2(Text2, { children: askPreview }) : null,
      /* @__PURE__ */ jsx2(Text2, { wrap: "truncate-end", children: fitRow(askInfo.question, inner) }),
      ["Yes", askInfo.always, "No"].map((label, i) => /* @__PURE__ */ jsx2(Text2, { color: i === askSel ? MANGO_BRIGHT : void 0, bold: i === askSel, wrap: "truncate-end", children: fitRow(`${i === askSel ? "\u276F" : " "} ${i + 1}. ${label}`, inner) }, label)),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: pickHint(ASK_MENU_HINT, inner) })
    ] }) : ask ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: 1, borderStyle: "round", borderColor: "yellow", paddingX: 1, children: [
      /* @__PURE__ */ jsx2(Text2, { bold: true, color: "yellow", children: askSummary }),
      askPreview ? /* @__PURE__ */ jsx2(Text2, { children: askPreview }) : null,
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: pickHint(ASK_HINT, inner) })
    ] }) : null,
    plan ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: 1, borderStyle: "round", borderColor: MODE_STYLE.plan.color, paddingX: 1, children: [
      /* @__PURE__ */ jsx2(Text2, { bold: true, color: MODE_STYLE.plan.color, wrap: "truncate-end", children: fitRow(`${MODE_STYLE.plan.glyph} Ready to act on this plan?`, inner) }),
      /* @__PURE__ */ jsx2(Box2, { height: 1 }),
      /* @__PURE__ */ jsx2(Text2, { children: planBlock }),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: pickHint(autoModeOffered(catalogRef.current, model) ? PLAN_HINT : PLAN_HINT_NO_AUTO, inner) })
    ] }) : null,
    buy ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: 1, borderStyle: "round", borderColor: MANGO2, paddingX: 1, children: [
      buyCompact ? null : /* @__PURE__ */ jsx2(Text2, { bold: true, color: MANGO_BRIGHT, wrap: "truncate-end", children: fitRow("Buy credits", inner) }),
      buyCompact ? null : /* @__PURE__ */ jsx2(Box2, { height: 1 }),
      /* @__PURE__ */ jsx2(Text2, { children: buyBlock }),
      /* @__PURE__ */ jsxs2(Box2, { children: [
        /* @__PURE__ */ jsx2(Text2, { color: MANGO_BRIGHT, children: "\u276F " }),
        /* @__PURE__ */ jsx2(Text2, { bold: true, wrap: "truncate-end", children: fitRow(buy.typed, Math.max(1, inner - 2)) })
      ] }),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: pickHint(BUY_HINT, inner) })
    ] }) : null,
    picker ? /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: 1, borderStyle: "round", borderColor: MANGO2, paddingX: 1, children: [
      /* @__PURE__ */ jsx2(Text2, { bold: true, color: MANGO_BRIGHT, children: pickerTitle }),
      pickerCompact ? null : /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: pickerSubtitle }),
      pickerCompact ? null : /* @__PURE__ */ jsx2(Box2, { height: 1 }),
      pickerViewRows.map((row) => /* @__PURE__ */ jsxs2(Box2, { children: [
        /* @__PURE__ */ jsx2(Text2, { color: row.selected ? MANGO_BRIGHT : void 0, bold: row.selected, wrap: "truncate-end", children: row.head }),
        row.hint ? /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: row.hint }) : null,
        row.marker ? /* @__PURE__ */ jsx2(Text2, { color: "green", children: row.marker }) : null
      ] }, row.key)),
      pickerCompact ? null : /* @__PURE__ */ jsx2(Box2, { height: 1 }),
      /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: pickerHint })
    ] }) : null,
    /* @__PURE__ */ jsxs2(Box2, { flexDirection: "column", marginTop: showCard ? 0 : 1, children: [
      queueRows.map((line2, i) => /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: line2 }, i)),
      showSponsor && sponsorLine ? /* @__PURE__ */ jsx2(SponsorRowView, { row: sponsorLine, adColor, link: linkable ? sponsor?.link : void 0 }) : null,
      inputBorder ? (
        // A rule above and below rather than a box around it, Claude Code's
        // shape: the same two rows, four more columns to type in.
        /* @__PURE__ */ jsxs2(Box2, { borderStyle: "single", borderColor: SLATE, borderLeft: false, borderRight: false, children: [
          /* @__PURE__ */ jsx2(Text2, { color: MANGO_BRIGHT, children: "\u276F " }),
          /* @__PURE__ */ jsx2(Text2, { children: renderInput(editor, inputFrom, inputRows) })
        ] })
      ) : /* @__PURE__ */ jsxs2(Box2, { children: [
        /* @__PURE__ */ jsx2(Text2, { color: MANGO_BRIGHT, children: "\u276F " }),
        /* @__PURE__ */ jsx2(Text2, { children: renderInput(editor, inputFrom, inputRows) })
      ] }),
      menuRows.map((row) => /* @__PURE__ */ jsxs2(Box2, { children: [
        /* @__PURE__ */ jsx2(Text2, { color: row.selected ? MANGO_BRIGHT : MANGO2, bold: row.selected, wrap: "truncate-end", children: row.head }),
        row.hint ? /* @__PURE__ */ jsx2(Text2, { dimColor: !row.selected, wrap: "truncate-end", children: row.hint }) : null
      ] }, row.key)),
      !showStatus ? null : quitHint || menu.length > 0 ? /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: hintText }) : /* @__PURE__ */ jsxs2(Box2, { children: [
        /* @__PURE__ */ jsx2(Text2, { color: MODE_STYLE[mode].color, bold: true, wrap: "truncate-end", children: modeText }),
        statusParts.warn === void 0 ? /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: statusText }) : /* @__PURE__ */ jsxs2(Fragment, { children: [
          /* @__PURE__ */ jsx2(Text2, { dimColor: true, children: statusParts.before }),
          /* @__PURE__ */ jsx2(Text2, { color: "yellow", children: statusParts.warn }),
          /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: statusParts.after })
        ] })
      ] }),
      showStatusBar && statusBarLine ? /* @__PURE__ */ jsx2(SponsorRowView, { row: statusBarLine, adColor, link: linkable ? adSlots.status_bar?.link : void 0 }) : null
    ] })
  ] });
}
function SponsorRowView({ row, adColor, link }) {
  return /* @__PURE__ */ jsxs2(Box2, { children: [
    /* @__PURE__ */ jsx2(Text2, { dimColor: true, wrap: "truncate-end", children: row.marker }),
    row.label ? /* @__PURE__ */ jsx2(Text2, { ...adColor ? { color: AD_MARK } : { dimColor: true }, wrap: "truncate-end", children: row.label }) : null,
    /* @__PURE__ */ jsxs2(Text2, { ...adColor && row.origin === "network" ? { color: AD_TEXT } : { dimColor: true }, wrap: "truncate-end", children: [
      link && row.origin === "network" ? osc8(row.body, link) : row.body,
      row.link ? /* @__PURE__ */ jsxs2(Fragment, { children: [
        LINK_SEPARATOR,
        /* @__PURE__ */ jsx2(Text2, { underline: adColor, children: link ? osc8(row.link, link) : row.link })
      ] }) : null
    ] })
  ] });
}
function sleep(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}
function renderInput(state, from, rows) {
  return state.lines.slice(from, from + rows).map((line2, i) => {
    const row = from + i;
    const prefix = i === 0 ? "" : "\n";
    if (row !== state.row) return /* @__PURE__ */ jsx2(Text2, { children: prefix + line2 }, row);
    const before = line2.slice(0, state.col);
    const at = line2.slice(state.col, state.col + 1) || " ";
    const after = line2.slice(state.col + 1);
    return /* @__PURE__ */ jsxs2(Text2, { children: [
      prefix + before,
      /* @__PURE__ */ jsx2(Text2, { inverse: true, children: at }),
      after
    ] }, row);
  });
}
function modelHint(m, free, task) {
  const until = budgetUntilLabel(m);
  const effort = (until ? `${until} \xB7 ` : "") + (task ?? adsPerTaskLabel(m.est_ads_per_task));
  if (!m.free || !free?.models.includes(m.id)) return effort;
  const turns = free.turns_left[m.id] ?? 0;
  if (turns <= 0) return `free: none left today \xB7 ${effort}`;
  return `free: ~${turns} turn${turns === 1 ? "" : "s"} left \xB7 ${effort}`;
}
function turnMeta(result) {
  const n = (v) => v.toLocaleString("en-US");
  const balance = `balance ${n(result.balance)}`;
  const search = result.searchCredits && result.searchCredits > 0 ? ` \xB7 web search ${n(result.searchCredits)} credits` : "";
  if (result.creditsWaived <= 0) return `[${n(result.creditsCharged)} credits${search} \xB7 ${balance}]`;
  const left = result.freeCreditsLeft === void 0 ? "" : ` \xB7 free limit: ${n(result.freeCreditsLeft)} left`;
  if (result.creditsCharged > 0) {
    return `[free: ${n(result.creditsWaived)} credits \xB7 then ${n(result.creditsCharged)} charged${search} \xB7 ${balance}]`;
  }
  return search ? `[free \xB7 ${n(result.creditsWaived)} credits waived${left}${search} \xB7 ${balance}]` : `[free \xB7 ${n(result.creditsWaived)} credits waived${left}]`;
}
function searchChargeLabel(charge) {
  if (charge.cached) return " \xB7 cached, no charge";
  if (charge.creditsCharged === void 0) return "";
  return ` \xB7 ${charge.creditsCharged.toLocaleString("en-US")} credits`;
}
function lockedPhrasings(u) {
  if (!u || u.locked <= 0) return [];
  const n = (v) => v.toLocaleString("en-US");
  const locked = `${n(u.locked)} bonus locked`;
  if (u.kind === "premium") return [`${locked} on premium`, locked];
  const back = u.afterReset - u.credits;
  return back >= u.locked ? [`${locked} until 00:00 UTC`, locked] : back > 0 ? [`${locked}, ${n(back)} usable from 00:00 UTC`, locked] : [locked];
}
function walletUsableLines(balance, f) {
  const n = (v) => Math.max(0, v).toLocaleString("en-US");
  const budget = Math.min(balance, f.budget);
  const premium = Math.min(balance, f.premium);
  if (budget >= balance && premium >= balance) return [];
  const lines = [`usable now: ${n(budget)} credits on budget models, ${n(premium)} on premium models`];
  const locked = balance - budget;
  if (locked > 0) {
    const back = Math.min(balance, Math.max(budget, f.budgetAfterReset)) - budget;
    lines.push(
      back >= locked ? `${n(locked)} bonus credits are over today's limit for bonus credits and become usable at 00:00 UTC` : back > 0 ? `${n(locked)} bonus credits are over today's limit for bonus credits: ${n(back)} become usable at 00:00 UTC, the rest on later days` : `${n(locked)} bonus credits are over today's limit for bonus credits`
    );
  }
  return lines;
}
var CONTEXT_NOTICE_AT = 0.6;
var KEEP_ALWAYS = Number.POSITIVE_INFINITY;
function statusLine(o, cols) {
  const phrasings = o.estimate === void 0 ? [] : typeof o.estimate === "string" ? [o.estimate] : [...o.estimate];
  const locked = lockedPhrasings(o.usable);
  for (const estimate of [...phrasings, void 0]) {
    for (const held of [...locked, void 0]) {
      const line2 = statusRow(o, estimate, held, cols);
      if (visibleLength(line2) <= cols) return line2;
    }
  }
  return fitRow(statusRow(o, void 0, void 0, cols), cols);
}
function statusRow(o, estimate, locked, cols) {
  const burn = o.spent > 0 && o.minutes >= 1 ? `${Math.round(o.spent / o.minutes).toLocaleString("en-US")} cr/min` : void 0;
  const clauses = [
    { text: o.model, rank: KEEP_ALWAYS },
    // Beside the model it qualifies, and given up with the free allowance.
    { text: o.effort === void 0 ? void 0 : effortLabel(o.effort), rank: 4 },
    {
      // "? cr" rather than "0 cr": unknown is not empty, and an empty-looking
      // wallet is the one misreading on this row that frightens somebody.
      // With part of the balance held back, what can be spent takes its place:
      // "33,396 cr" over a wallet the gateway refused to spend from was how
      // this row came to be read as a fault (2026-10-12).
      text: o.balance === void 0 ? "? cr" : o.usable && o.usable.locked > 0 ? `${o.usable.credits.toLocaleString("en-US")} cr usable` : `${o.balance.toLocaleString("en-US")} cr`,
      rank: KEEP_ALWAYS
    },
    // Never dropped inside a row: `statusLine` tries its shorter phrasings,
    // then none, as it does for the preview.
    { text: locked, rank: 5 },
    // Above the context warning, below the balance. It is the second number
    // deciding whether the next turn costs anything, and unlike the spend it is
    // *news* — it only exists while a free model is selected and it counts down.
    {
      text: o.freeLeft === void 0 ? void 0 : `free ${o.freeLeft.toLocaleString("en-US")}`,
      rank: 4
    },
    { text: estimate, rank: 5 },
    { text: o.spent > 0 ? `\u2212${o.spent.toLocaleString("en-US")}` : void 0, rank: 2 },
    { text: burn, rank: 1 },
    {
      text: o.contextPct >= CONTEXT_NOTICE_AT ? `context ${Math.round(o.contextPct * 100)}%` : void 0,
      rank: 3
    },
    { text: "/help", rank: 0 }
  ].filter((c) => Boolean(c.text));
  const join2 = (minRank) => clauses.filter((c) => c.rank >= minRank).map((c) => c.text).join(" \xB7 ");
  let line2 = join2(0);
  for (let minRank = 1; minRank <= 5 && visibleLength(line2) > cols; minRank++) line2 = join2(minRank);
  return line2;
}
function windowStart(sel, total, size) {
  if (total <= size) return 0;
  return Math.max(0, Math.min(total - size, sel - Math.floor(size / 2)));
}
function toEditorKey(ch, key) {
  const name = key.leftArrow ? "left" : key.rightArrow ? "right" : key.upArrow ? "up" : key.downArrow ? "down" : key.backspace ? "backspace" : key.delete ? "delete" : void 0;
  return {
    input: name || key.escape || key.tab ? void 0 : ch,
    name,
    ctrl: key.ctrl,
    meta: key.meta
  };
}
function shortCount(n) {
  if (n < 1e3) return String(Math.round(n));
  if (n < 1e4) return `${(n / 1e3).toFixed(1)}k`;
  return `${Math.round(n / 1e3)}k`;
}
function tailLines(text, max) {
  const lines = text.split("\n");
  return lines.length <= max ? text : lines.slice(-max).join("\n");
}

// src/tui/index.tsx
import { jsx as jsx3 } from "react/jsx-runtime";
async function startTui(props) {
  const { waitUntilExit } = render(/* @__PURE__ */ jsx3(App, { ...props }), { patchConsole: false });
  try {
    await waitUntilExit();
  } finally {
    shells.killAll();
  }
}
export {
  startTui
};
