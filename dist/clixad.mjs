#!/usr/bin/env node
import {
  AuthError,
  GatewayClient,
  HOW_IT_WORKS,
  IDENTITY_KEYS,
  MaintenanceError,
  McpHub,
  NO_PREMIUM_CREDITS,
  NO_SEARCH_INSTRUCTION,
  PaywallError,
  PremiumLockedError,
  TERMS_NOTICE,
  TodoList,
  VERSION,
  accessColumn,
  adsPerTaskLabel,
  allowAll,
  budgetUntilLabel,
  clearScreen,
  collectContext,
  compactionCost,
  configPath,
  contextTokensFor,
  conversationTokens,
  earlyStopLines,
  effortRaised,
  estimateTokens,
  freeAlternativeLine,
  freeModelToName,
  gatewayName,
  grantLabel,
  hasSessionIn,
  latestSession,
  ledgerReasonLabel,
  listSessions,
  loadConfig,
  loadMcpFile,
  loadSession,
  maxStepsOf,
  openBrowser,
  packsFromClause,
  palette,
  parseLoginArgs,
  parseSpendable,
  performLogin,
  premiumHeadline,
  premiumLocked,
  redeemMessage,
  referLines,
  resolveEffort,
  rowTaskHint,
  runAgent,
  runKimiCode,
  sameDirectory,
  saveConfig,
  savedEffort,
  shells,
  shortfallHeadline,
  shouldSuggestInit,
  streakLabel,
  syncPreferences,
  takeConfigNotices,
  toolSchemaFor,
  usd,
  walletSummaryLines
} from "./chunk-HSQWD6JS.mjs";

// src/tui/load.ts
import * as nodeModule from "node:module";
var INK_TEXT_CACHE_LIMIT = 1024;
var BoundedCache = class extends Map {
  constructor(limit) {
    super();
    this.limit = limit;
  }
  limit;
  get(key) {
    if (!super.has(key)) return void 0;
    const value = super.get(key);
    super.delete(key);
    super.set(key, value);
    return value;
  }
  set(key, value) {
    if (super.has(key)) super.delete(key);
    else if (this.size >= this.limit) super.delete(this.keys().next().value);
    return super.set(key, value);
  }
};
var CACHE_FACTORY = /* @__PURE__ */ Symbol.for("clixad.inkTextCache");
var CACHE_EXPR = `(globalThis[Symbol.for("clixad.inkTextCache")]?.() ?? new Map())`;
var created = [];
var PATCHES = {
  "/ink/build/measure-text.js": [["const cache = new Map();", `const cache = ${CACHE_EXPR};`]],
  "/ink/build/wrap-text.js": [
    ["const cache = {};", `const cache = ${CACHE_EXPR};`],
    ["const cachedText = cache[cacheKey];", "const cachedText = cache.get(cacheKey);"],
    ["cache[cacheKey] = wrappedText;", "cache.set(cacheKey, wrappedText);"]
  ]
};
function boundInkSource(url, source) {
  const file = Object.keys(PATCHES).find((suffix) => url.endsWith(suffix));
  if (!file) return void 0;
  let out = source;
  for (const [from, to] of PATCHES[file]) {
    if (out.split(from).length !== 2) return void 0;
    out = out.replace(from, to);
  }
  return out;
}
var hooked = false;
function boundInkCaches() {
  if (hooked) return true;
  const registerHooks2 = nodeModule.registerHooks;
  if (typeof registerHooks2 !== "function") return false;
  globalThis[CACHE_FACTORY] = () => {
    const cache = new BoundedCache(INK_TEXT_CACHE_LIMIT);
    created.push(cache);
    return cache;
  };
  registerHooks2({
    load(url, context, nextLoad) {
      const result = nextLoad(url, context);
      if (!url.includes("/ink/build/") || result.source == null) return result;
      const text = typeof result.source === "string" ? result.source : Buffer.from(result.source).toString("utf8");
      const patched = boundInkSource(url, text);
      return patched === void 0 ? result : { ...result, source: patched };
    }
  });
  hooked = true;
  return true;
}
async function withProductionReact(load) {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    return await load();
  } finally {
    if (before === void 0) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}
function loadTui() {
  boundInkCaches();
  return withProductionReact(() => import("./tui-N7AVGHZG.mjs"));
}

// src/title.ts
var APP_TITLE = "Clixad";
function titleEnabled({ isTTY, env }) {
  const flag = env.CLIXAD_TITLE?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off" || flag === "no") return false;
  if (!isTTY) return false;
  if (env.TERM === "dumb") return false;
  if (env.CI !== void 0 && env.CI !== "") return false;
  return true;
}
function titleSequence(title) {
  return `\x1B]0;${title.replace(/[\x00-\x1f\x7f]/g, " ").trim()}\x07`;
}
function titleStream(streams = [process.stdout, process.stderr]) {
  return streams.find((s) => s?.isTTY);
}
function setTerminalTitle(title = APP_TITLE, out = titleStream()) {
  process.title = title.toLowerCase();
  if (!out || !titleEnabled({ isTTY: out.isTTY, env: process.env })) return;
  out.write(titleSequence(title));
}
function clearTerminalTitle(out = titleStream()) {
  if (!out || !titleEnabled({ isTTY: out.isTTY, env: process.env })) return;
  out.write(titleSequence(""));
}

// src/main.ts
var c = palette({ isTTY: process.stdout.isTTY, env: process.env });
async function main() {
  setTerminalTitle();
  process.on("exit", () => clearTerminalTitle());
  const [cmd, ...rest] = process.argv.slice(2);
  const config = loadConfig();
  const client = new GatewayClient(config);
  const configNotices = takeConfigNotices();
  for (const text of configNotices) console.error(c.yellow(text));
  switch (cmd) {
    case "login":
      return void await login(client, config, rest, { nextStep: true });
    case "logout":
      return logout(config);
    case "whoami":
      return whoami(client, config);
    case "models":
      return listModels(client, config);
    case "model":
      return setModel(client, config, rest[0]);
    case "wallet":
      return showWallet(client);
    case "earn":
      return earn(client, config);
    case "refer":
      return refer(client, config);
    case "redeem":
      return redeem(client, config, rest[0]);
    // `clixad-pow buy` is gone, and it is the one removed subcommand that gets a
    // signpost rather than the ordinary "anything that is not a command is a
    // task" fallback. A typo reaching the model is the better failure; this is
    // not a typo — it is what the help output, the terms and every older CLI
    // have been telling people to run — so left alone it would send "buy
    // starter" to a model, spend credits and do nothing.
    case "buy":
      console.log(c.yellow("Buying credits moved into the REPL."));
      console.log(c.dim("  Run `clixad-pow` and type /buy \u2014 it shows the packs and asks you to confirm."));
      return;
    case "ask":
      return ask(client, config, rest.join(" "));
    case "agent":
      return repl(client, config, { task: rest.join(" ").trim() || void 0, notices: configNotices });
    case "-p":
    case "--print": {
      const [task, file] = takeMcpConfig(rest);
      return printCmd(client, config, task, file);
    }
    case "-c":
    case "--continue":
      return repl(client, config, { resume: "latest", notices: configNotices });
    case "--resume":
      return repl(client, config, { resume: rest[0] ?? "pick", notices: configNotices });
    case "code":
      return codeCmd(client, config, rest);
    case "help":
    case "--help":
    case "-h":
      return printHelp();
    // The first thing anyone types after an install, and it used to land in
    // `unknown command` and print the help with exit code 1. Bare, no "clixad"
    // prefix and no colour: it gets piped into scripts and issue reports.
    case "version":
    case "--version":
    case "-v":
      return void console.log(VERSION);
    case void 0:
      return repl(client, config, { notices: configNotices });
    default:
      if (cmd.startsWith("-")) {
        console.error(c.red(`unknown option: ${cmd}`));
        printHelp();
        process.exitCode = 1;
        return;
      }
      return repl(client, config, { task: [cmd, ...rest].join(" ").trim(), notices: configNotices });
  }
}
async function login(client, config, args, opts = {}) {
  const parsed = parseLoginArgs(args);
  for (const line of TERMS_NOTICE.split("\n")) console.log(c.dim(`  ${line}`));
  const outcome = await performLogin(client, config, parsed, {
    verify(start) {
      console.log(`
  Open ${c.cyan(start.verification_uri)} and enter code: ${c.bold(start.user_code)}
`);
      if (c.enabled) process.stdout.write(c.dim("  waiting for GitHub authorization\u2026 (Ctrl+C to cancel)"));
    },
    tick() {
      if (c.enabled) process.stdout.write(c.dim("."));
    }
  });
  switch (outcome.status) {
    case "ok": {
      const { account } = outcome;
      const who = account.login ?? account.email ?? "you";
      const suffix = account.login && account.email ? c.dim(` (${account.email})`) : "";
      console.log(c.green(`
\u2713 logged in as ${who}`) + suffix);
      const bonusPaid = account.signupBonus ?? account.balance;
      const bonus = account.created && bonusPaid > 0 ? c.dim(account.signupBonus === void 0 ? " (signup bonus)" : ` (signup bonus ${credits(account.signupBonus)})`) : "";
      console.log(`  balance: ${c.bold(credits(account.balance))} credits${bonus}`);
      if (account.model) console.log(`  model: ${c.bold(account.model)} ${c.dim("(the default for new accounts)")}`);
      await showStreak(client);
      console.log(c.dim(`  token stored in ${configPath()}`));
      if (opts.nextStep) {
        console.log(`
  Next: open a project folder and run ${c.cyan("clixad-pow")} to start coding.`);
      }
      return { created: account.created };
    }
    case "closed":
      reportSignupClosed(outcome.message, outcome.hadInvite);
      process.exitCode = 1;
      return void 0;
    case "timeout":
      console.log(c.red("\n  login timed out \u2014 run `clixad-pow login` again."));
      return void 0;
    case "aborted":
      return void 0;
    default:
      console.log(c.red(`
  login failed: ${outcome.error}`));
      return void 0;
  }
}
function reportSignupClosed(message, hadInvite) {
  console.log(c.yellow("\n  Clixad isn't open yet.\n"));
  for (const line of wrapPlain(message, 68)) console.log(`  ${line}`);
  if (hadInvite) {
    console.log(
      c.dim("\n  The invite code you passed wasn't accepted \u2014 check it for typos, or ask for a new one.")
    );
  }
  console.log("");
}
function wrapPlain(text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var credits = (n) => n.toLocaleString("en-US");
function logout(config) {
  for (const key of IDENTITY_KEYS) delete config[key];
  saveConfig(config);
  console.log(c.green("\u2713 logged out"));
}
async function whoami(client, config) {
  if (!config.token) return console.log(c.yellow("not logged in \u2014 run `clixad-pow login`"));
  const w = await client.wallet();
  console.log(`${c.bold(config.email ?? "unknown")}  \xB7  model ${c.cyan(config.model)}`);
  console.log(`balance: ${c.bold(credits(w.balance))} credits  \xB7  ${earnedToday(w)}`);
}
function earnedToday(w) {
  const offers = `${w.ads_today} offer${w.ads_today === 1 ? "" : "s"}`;
  return `earned today: ${offers} \xB7 $${w.earned_usd_today.toFixed(2)}/$${w.max_reward_usd_per_day.toFixed(2)}`;
}
async function listModels(client, config) {
  const models = await client.models();
  const wallet = await client.wallet(void 0, { premium: true }).catch(() => void 0);
  const free = wallet?.free_tier;
  const premium = wallet?.premium;
  const context = conversationTokens([{ role: "system", content: collectContext(process.cwd()).systemPrompt }]) + estimateTokens(JSON.stringify(toolSchemaFor("normal", [], { webSearch: client.capabilities.web_search })));
  const figures = parseSpendable(wallet?.spendable);
  const task = (m) => wallet ? rowTaskHint(m, {
    shape: client.taskShape,
    contextTokens: context,
    spend: {
      balance: wallet.balance,
      ...figures ? { figures } : {},
      ...premium ? { premium } : {},
      ...free ? { free } : {}
    },
    floor: effortRaised(m, resolveEffort(m, savedEffort(config, m.id)))
  }) : void 0;
  console.log(c.bold("Models  (credit prices per 1M tokens; a task is a typical to a long one, from a new session)"));
  for (const m of models) {
    const tag = m.ad_fundable ? "" : c.dim(" [paid/BYOK]");
    const turns = free?.models.includes(m.id) ? free.turns_left[m.id] ?? 0 : void 0;
    const freeTag = !m.free ? "" : turns === void 0 ? c.green(" [free]") : turns > 0 ? c.green(` [free: ~${turns} turn${turns === 1 ? "" : "s"} left today]`) : c.dim(" [free: none left today]");
    const until = budgetUntilLabel(m);
    const untilTag = until ? c.dim(` [${until}]`) : "";
    const lockTag = m.access === "premium" && premiumLocked(premium) ? c.yellow(` [${premiumHeadline(client.premiumUnlockUsd).replace(/\.$/, "")}]`) : "";
    console.log(
      `  ${c.cyan(m.id.padEnd(22))} ${accessColumn(m, premium)} in ${String(m.credits_per_mtoken_input).padStart(9)}  out ${String(m.credits_per_mtoken_output).padStart(9)}  ${task(m) ?? adsPerTaskLabel(m.est_ads_per_task)}${tag}${freeTag}${untilTag}${lockTag}`
    );
  }
}
function printPremiumRefusal(err) {
  console.log(c.yellow(premiumHeadline(err.unlockUsd)));
  console.log(
    c.yellow(`${err.model} is a premium model. It runs on credits from offer-wall surveys or purchases.`)
  );
  console.log(
    c.yellow(
      err.premiumCredits > 0 ? `This turn needs about ${err.neededCredits.toLocaleString("en-US")} of those credits, and you have ${err.premiumCredits.toLocaleString("en-US")}.` : NO_PREMIUM_CREDITS
    )
  );
  console.log(c.yellow(`Run \`clixad-pow earn\` for a survey on the offer walls. Offers pay ${grantLabel(err.grantPerAd)}.`));
  if (err.unlockUsd) {
    console.log(
      c.yellow(`Or buy credits from ${usd(err.unlockUsd)}, which work on every model: start \`clixad-pow\` and type /buy.`)
    );
  }
  const freeLine = freeAlternativeLine(err.freeModels);
  console.log(c.green(freeLine ?? "Your bonus credits still work on budget models: `clixad-pow models` lists them."));
  console.log(c.dim("  Nothing was charged for this request."));
}
async function setModel(client, config, model) {
  if (!model) return console.log(`current model: ${c.cyan(config.model)}`);
  const known = await client.models().catch(() => void 0);
  if (known && !known.some((m) => m.id === model)) {
    console.error(c.red(`unknown model: ${model}`));
    console.error(c.dim(`  available: ${known.map((m) => m.id).join(", ")}`));
    process.exitCode = 1;
    return;
  }
  if (!known) console.log(c.yellow("  (couldn't reach the gateway to verify the id)"));
  config.model = model;
  saveConfig(config);
  console.log(c.green(`\u2713 model set to ${model}`));
  const picked = known?.find((m) => m.id === model);
  if (picked?.access === "premium") {
    const w = await client.wallet(void 0, { premium: true }).catch(() => void 0);
    if (premiumLocked(w?.premium)) {
      console.log(c.yellow(premiumHeadline(client.premiumUnlockUsd)));
      console.log(
        c.yellow(
          `${model} runs on credits from offer-wall surveys or purchases. Run \`clixad-pow earn\` for a survey on the offer walls` + (client.premiumUnlockUsd ? `, or start \`clixad-pow\` and type /buy.` : ".")
        )
      );
    }
  }
}
async function showWallet(client) {
  const streak = await client.claimStreak();
  const w = await client.wallet(void 0, { premium: true });
  const [first, ...rest] = walletSummaryLines({ balance: w.balance, free: w.free_tier, premium: w.premium });
  for (const l of [first, ...rest]) console.log(l.startsWith("free limit:") ? c.green(l) : l.startsWith("  ") ? c.dim(l) : l);
  console.log(`${earnedToday(w)}  \xB7  offers pay ${grantLabel(w.grant_per_ad)}`);
  const line = streak && streakLabel(streak);
  if (line) console.log(streak.claimed ? c.green(line) : c.dim(line));
  if (w.ledger.length) {
    console.log(c.dim("recent:"));
    const label = (e) => ledgerReasonLabel(e.reason);
    const width = Math.max(...w.ledger.slice(0, 8).map((e) => label(e).length));
    for (const e of w.ledger.slice(0, 8)) {
      const amount = `${e.delta >= 0 ? "+" : "-"}${Math.abs(e.delta).toLocaleString("en-US")}`;
      const sign = e.delta >= 0 ? c.green(amount) : c.yellow(amount);
      const pad = " ".repeat(Math.max(0, 10 - amount.length));
      console.log(
        c.dim(`  ${sign}${pad}  ${label(e).padEnd(width)}  -> ${e.balanceAfter.toLocaleString("en-US")}`)
      );
    }
  }
  console.log(c.dim(HOW_IT_WORKS.order));
}
async function earn(client, config) {
  if (!config.token) return console.log(c.yellow("Not logged in. Run `clixad-pow login` first."));
  const before = (await safeWallet(client))?.balance ?? 0;
  const code = await client.handoffCode();
  const base = config.dashboardUrl.replace(/\/+$/, "");
  const url = code ? `${base}/?c=${encodeURIComponent(code)}` : base;
  openBrowser(url);
  console.log(`
  Ad wall: ${c.dim(base)}`);
  if (!code) console.log(c.yellow("  (couldn't sign you in automatically \u2014 paste your token there)"));
  console.log(
    c.dim("  Credits are granted on completion. Surveys screen people out part way through \u2014\n") + c.dim("  that pays nothing and is the normal case, so just start another one.")
  );
  if (c.enabled) process.stdout.write(c.dim("  waiting for an offer to clear"));
  const deadline = Date.now() + 5 * 60 * 1e3;
  while (Date.now() < deadline) {
    await sleep(3e3);
    if (c.enabled) process.stdout.write(c.dim("."));
    const balance = (await safeWallet(client))?.balance ?? before;
    if (balance > before) {
      console.log(
        c.green(`
\u2713 +${(balance - before).toLocaleString("en-US")} credits`) + `  \xB7  balance ${c.bold(balance.toLocaleString("en-US"))}`
      );
      return;
    }
  }
  console.log(
    c.yellow("\n  Nothing yet \u2014 offers can take a while to confirm, and being screened out of one")
  );
  console.log(c.yellow("  pays nothing and is normal. Start another, or check `clixad-pow wallet` later."));
}
async function refer(client, config) {
  if (!config.token) return console.log(c.yellow("Not logged in. Run `clixad-pow login` first."));
  let info;
  try {
    info = await client.referral();
  } catch (err) {
    console.error(c.red(err.message));
    process.exitCode = 1;
    return;
  }
  const [code, share, deal, ...rest] = referLines(info);
  console.log(`
  ${c.bold(code)}`);
  console.log(`  ${c.cyan(share)}`);
  console.log(c.dim(`  ${deal}`));
  for (const line of rest) console.log(c.dim(`  ${line}`));
  console.log("");
}
async function redeem(client, config, code) {
  if (!config.token) return console.log(c.yellow("Not logged in. Run `clixad-pow login` first."));
  if (!code) return console.error(c.red("usage: clixad-pow redeem <code>"));
  let result;
  try {
    result = await client.redeem(code);
  } catch (err) {
    console.error(c.red(err.message));
    process.exitCode = 1;
    return;
  }
  const { ok, text } = redeemMessage(result);
  if (!ok) return console.log(c.yellow(`  ${text}`));
  console.log(c.green(`
\u2713 ${text}`) + `  \xB7  balance ${c.bold(credits(result.balance))}`);
}
async function ask(client, config, prompt) {
  if (!prompt) return console.error(c.red('usage: clixad-pow ask "your prompt"'));
  const messages = [{ role: "user", content: prompt }];
  await runTurn(client, config, messages);
}
function takeMcpConfig(args) {
  const rest = [];
  let file;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--mcp-config") file = args[++i];
    else if (a.startsWith("--mcp-config=")) file = a.slice("--mcp-config=".length);
    else rest.push(a);
  }
  return [rest.join(" ").trim(), file];
}
async function printCmd(client, config, task, mcpFile) {
  if (!config.token) return console.log(c.yellow("Not logged in. Run `clixad-pow login` first."));
  if (!task) return console.error(c.red('usage: clixad-pow -p "describe a task"'));
  const catalog = await client.models().catch(() => void 0);
  const capabilities = catalog ? client.capabilities : void 0;
  let mcp = McpHub.empty();
  if (mcpFile) {
    const loaded = loadMcpFile(mcpFile);
    for (const e of loaded.errors) console.error(c.yellow(`mcp: ${e}`));
    mcp = await McpHub.connect(loaded.servers, { root: process.cwd() });
    for (const s of mcp.status()) if (s.state !== "ready") console.error(c.yellow(`mcp: ${s.name} ${s.state}${s.error ? `: ${s.error}` : ""}`));
  }
  try {
    const res = await runAgent(client, task, {
      model: config.model,
      effort: savedEffort(config, config.model),
      root: process.cwd(),
      systemPrompt: collectContext(process.cwd()).systemPrompt + (capabilities?.web_search ? "" : `

${NO_SEARCH_INSTRUCTION}`),
      tools: () => toolSchemaFor("normal", mcp.toolSchemas(), { webSearch: capabilities?.web_search === true }),
      permit: allowAll,
      mcp,
      // The REPL's `/steps` setting, so a long run gets as far here as there.
      maxSteps: maxStepsOf(config),
      // Research works headlessly and is worth having here: the tools that need
      // a person — `ask_user` and `exit_plan_mode` — fail at once and say so
      // rather than waiting. MCP servers come only from `--mcp-config`.
      webSearch: (query, opts) => client.webSearch(query, opts),
      webSearchAvailable: capabilities?.web_search === true,
      todos: new TodoList(),
      // The model's window, so a long run is compacted and its tool results
      // sized to it rather than refused part way, as in the REPL.
      contextTokens: catalog?.find((m) => m.id === config.model)?.context_window ?? contextTokensFor(config.model),
      onEvent: printAgentEvent
    });
    const cost = res.creditsWaived > 0 ? res.creditsCharged > 0 ? `free: ${res.creditsWaived} credits \xB7 then ${res.creditsCharged} charged` : `free \xB7 ${res.creditsWaived} credits waived` : `${res.creditsCharged} credits`;
    const search = res.searchCredits > 0 ? ` \xB7 web search ${res.searchCredits} credits` : "";
    console.log(
      c.dim(`
  [${cost}${search} \xB7 balance ${res.balance} \xB7 ${res.steps} step(s)]`)
    );
  } catch (err) {
    if (err instanceof PremiumLockedError) {
      console.log("");
      printPremiumRefusal(err);
    } else if (err instanceof PaywallError) {
      console.log(c.yellow(`
${shortfallHeadline(err, config.model)}`));
      const freeLine = freeAlternativeLine(err.freeModels);
      if (freeLine) console.log(c.green(freeLine));
      console.log(
        c.yellow(
          `Run \`clixad-pow earn\` to open the offerwall \u2014 offers pay ${grantLabel(err.grantPerAd)}.`
        )
      );
      console.log(
        c.yellow(`Credits can also be bought${packsFromClause(err.cheapestPackUsd)}: start \`clixad-pow\` and type /buy.`)
      );
      console.log(c.dim("  Offers you are screened out of pay nothing \u2014 that is normal, just start another."));
    } else if (err instanceof AuthError) {
      console.log(c.red(err.message));
    } else if (err instanceof MaintenanceError) {
      console.log(c.yellow(`
${err.message}`));
    } else {
      console.log(c.red(`
agent error: ${err.message}`));
    }
    process.exitCode = 1;
  } finally {
    shells.killAll();
    await mcp.close().catch(() => {
    });
  }
}
function printAgentEvent(event) {
  switch (event.type) {
    case "delta":
      process.stdout.write(event.text);
      break;
    case "tool_call":
      console.log(c.cyan(`
  \u2192 ${event.name}`) + c.dim(` ${JSON.stringify(event.args).slice(0, 200)}`));
      break;
    case "tool_result": {
      const preview = event.result.split("\n").slice(0, 4).join("\n    ");
      console.log(c.dim(`    ${preview.slice(0, 400)}`));
      break;
    }
    case "compacted":
      console.log(
        c.dim(
          `
  [compacted context${event.history ? "" : " part way through the task"}: ~${Math.round(event.before / 1e3)}k \u2192 ~${Math.round(event.after / 1e3)}k tokens, ${compactionCost(event.creditsCharged, event.creditsWaived)}]`
        )
      );
      break;
    case "attachment":
      console.log(c.dim(`    (showing the model: ${event.labels.join(", ")})`));
      break;
    case "search":
      if (event.cached) console.log(c.dim("    (web search: cached, no charge)"));
      else if (event.creditsCharged !== void 0) {
        console.log(c.dim(`    (web search: ${event.creditsCharged.toLocaleString("en-US")} credits from your balance)`));
      }
      break;
    case "final":
      process.stdout.write("\n");
      break;
    case "max_steps":
    case "repeating":
      console.log("");
      for (const line of earlyStopLines(event.type, {
        steps: event.steps,
        limit: event.type === "max_steps" ? event.limit : 0,
        repl: false
      })) {
        console.log(c.yellow(`  ${line}`));
      }
      break;
  }
}
async function codeCmd(client, config, rest) {
  if (!config.token) return console.log(c.yellow("Not logged in. Run `clixad-pow login` first."));
  const w = await safeWallet(client);
  if (w) {
    console.log(
      c.dim(`  wallet: ${credits(w.balance)} credits \xB7 model ${config.model} \xB7 gateway ${config.gatewayUrl}`)
    );
    if (w.balance <= 0) {
      console.log(c.yellow("  You're out of credits \u2014 run `clixad-pow earn` first, or the agent will hit a paywall."));
      const pick = w.free_tier && w.free_tier.credits_left > 0 ? freeModelToName(w.free_tier, config.model) : void 0;
      if (pick && pick.id !== config.model) {
        console.log(c.green(`  ${freeAlternativeLine([{ id: pick.id, turnsLeft: pick.turns }], { rerun: false })}`));
      }
    }
  }
  console.log(c.dim("  launching Kimi CLI (Clixad-configured)\u2026\n"));
  const task = rest.join(" ").trim();
  const code = await runKimiCode(config, task || void 0);
  if (code !== 0) process.exitCode = code;
}
async function repl(client, config, opts = {}) {
  if (opts.resume === "pick") {
    const sessions = listSessions(void 0, 20);
    if (!sessions.length) return console.log(c.yellow("no saved sessions yet"));
    const here = process.cwd();
    console.log(c.bold("Sessions (newest first, * = this directory):"));
    for (const s of sessions) {
      const mark = sameDirectory(s.cwd, here) ? "*" : " ";
      console.log(
        `${mark} ${c.cyan(s.id)}  ${s.updated.slice(0, 16).replace("T", " ")}  ${String(s.messageCount).padStart(4)} msgs  ${s.title}`
      );
      if (mark === " ") console.log(c.dim(`    in ${s.cwd}`));
    }
    console.log(c.dim("\n  resume one with: clixad --resume <id>   \xB7   delete one in the REPL: /resume, then d twice"));
    return;
  }
  if (!process.stdin.isTTY) {
    if (!config.token) {
      console.log(c.yellow("Not logged in, and interactive mode needs a terminal."));
      console.log(c.dim('  Run `clixad-pow login` in a terminal, then `clixad-pow -p "..."` for scripted runs.'));
      return;
    }
    console.log(c.yellow('Interactive mode needs a terminal. Use `clixad-pow -p "..."` for scripted runs.'));
    return;
  }
  let newAccount = false;
  if (!config.token) {
    newAccount = Boolean((await login(client, config, []))?.created);
    if (!config.token) return;
  }
  let session;
  const notices = [...opts.notices ?? []];
  if (opts.resume === "latest") {
    session = latestSession(process.cwd());
    if (!session) notices.push("no saved session in this directory, so this is a new one (/resume all lists every directory's)");
  } else if (opts.resume) {
    session = loadSession(opts.resume);
    if (!session) return console.log(c.red(`no such session: ${opts.resume}`));
  }
  const { streak, wallet, settings } = await startupReads(client, config.gatewayUrl);
  const preferences = await syncPreferences(client, config, settings);
  const cwd = process.cwd();
  const initHint = shouldSuggestInit(cwd) ? { returning: hasSessionIn(cwd) } : void 0;
  clearScreen();
  const { startTui } = await loadTui();
  await startTui({
    client,
    config,
    wallet,
    streak,
    session,
    newAccount,
    preferences,
    initialTask: opts.task,
    ...notices.length ? { notices } : {},
    ...initHint ? { initHint } : {}
  });
}
async function runTurn(client, config, messages) {
  let started = false;
  try {
    const result = await client.chatStream(messages, config.model, {
      effort: savedEffort(config, config.model),
      onDelta: (chunk) => {
        if (!started) process.stdout.write(c.green("assistant "));
        started = true;
        process.stdout.write(chunk);
      }
    });
    if (!started) process.stdout.write(c.green("assistant "));
    process.stdout.write("\n");
    console.log(c.dim(`  [${credits(result.creditsCharged)} credits \xB7 balance ${credits(result.balance)}]`));
    return result;
  } catch (err) {
    if (started) process.stdout.write("\n");
    if (err instanceof PremiumLockedError) {
      printPremiumRefusal(err);
    } else if (err instanceof PaywallError) {
      console.log(c.yellow(shortfallHeadline(err, config.model)));
      const freeLine = freeAlternativeLine(err.freeModels);
      if (freeLine) console.log(c.green(freeLine));
      console.log(
        c.yellow(`Run \`clixad-pow earn\` to open the offerwall \u2014 offers pay ${grantLabel(err.grantPerAd)}.`)
      );
      console.log(
        c.yellow(`Credits can also be bought${packsFromClause(err.cheapestPackUsd)}: start \`clixad-pow\` and type /buy.`)
      );
      console.log(c.dim("  Offers you are screened out of pay nothing \u2014 that is normal, just start another."));
    } else if (err instanceof AuthError) {
      console.log(c.red(err.message));
    } else if (err instanceof MaintenanceError) {
      console.log(c.yellow(err.message));
    } else {
      console.log(c.red(`error: ${err.message}`));
    }
    return void 0;
  }
}
async function showStreak(client) {
  const streak = await client.claimStreak();
  const line = streak && streakLabel(streak);
  if (!line) return streak;
  console.log(streak.claimed ? c.green(`  ${line}`) : c.dim(`  ${line}`));
  return streak;
}
async function safeWallet(client, opts = {}) {
  try {
    return await client.wallet(void 0, opts);
  } catch {
    return void 0;
  }
}
var CONNECTING_AFTER_MS = 700;
var WAKING_AFTER_MS = 6e3;
async function startupReads(client, gatewayUrl) {
  const say = (text) => {
    if (process.stdout.isTTY) console.log(c.dim(text));
  };
  const timers = [
    setTimeout(() => say(`  connecting to ${gatewayName(gatewayUrl)}\u2026`), CONNECTING_AFTER_MS),
    setTimeout(
      () => say("  still waiting: the server sleeps after a quiet spell and takes up to a minute to wake. ctrl+c cancels."),
      WAKING_AFTER_MS
    )
  ];
  try {
    const [streak, wallet, settings] = await Promise.all([
      client.claimStreak(),
      safeWallet(client, { premium: true }),
      client.getSettings()
    ]);
    const balance = streak?.claimed ? streak.balance : wallet?.balance;
    return {
      streak,
      settings,
      wallet: wallet && balance !== void 0 ? { ...wallet, balance } : wallet
    };
  } finally {
    for (const t of timers) clearTimeout(t);
  }
}
function printHelp() {
  const rows = [
    ["", "", "start the interactive coding agent here (signs you in if needed)"],
    ['"<task>"', "", "the same, with a task already running"],
    ["--continue", "", "resume the last session in this directory"],
    ["--resume", "[id]", "list saved sessions, or resume one"],
    ["-p", '"<task>" [--mcp-config <file>]', "headless agent run; --mcp-config starts the MCP servers in that file"],
    ["ask", '"<prompt>"', "one-shot answer, no tools"],
    ["models", "", "models with credit prices, and which are free today"],
    ["model", "<id>", "set the default model"],
    ["wallet", "", "balance, offers today, recent activity"],
    ["earn", "", "open the offer wall to earn credits"],
    ["refer", "", "your invite code, and what it has earned"],
    ["redeem", "<code>", "spend a code you were given"],
    ["login", "[email]", "sign in or create an account (--invite <code> if you have one)"],
    ["logout", "", "forget the stored token"],
    ["whoami", "", "account and balance"],
    ["code", '["<task>"]', "launch the Kimi CLI coding agent on this directory"],
    ["--version", "", "print the version and exit"]
  ];
  const plain = (name, arg) => `clixad-pow${name ? ` ${name}` : ""}${arg ? ` ${arg}` : ""}`;
  const width = Math.max(...rows.map(([name, arg]) => plain(name, arg).length)) + 2;
  const lines = rows.map(([name, arg, desc]) => {
    const shown = `${c.cyan("clixad-pow")}${name ? ` ${c.cyan(name)}` : ""}${arg ? ` ${arg}` : ""}`;
    return `  ${shown}${" ".repeat(width - plain(name, arg).length)}${desc}`;
  });
  console.log(`${c.bold("clixad-pow")}: free AI coding in your terminal, funded by ads

${lines.join("\n")}

  Inside the agent, ${c.cyan("/help")} lists everything else, including ${c.cyan("/buy")} for credit packs.
  ${c.dim("Discord: https://discord.gg/bD6FYdJfcy (bugs and feature requests are read there)")}`);
}
main().catch((err) => {
  console.error(c.red(err.message));
  process.exitCode = 1;
});
