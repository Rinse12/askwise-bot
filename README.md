<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
  <img src="assets/logo.png" alt="AskWise" width="400">
</picture>

# @askwise

An AI reply bot for Bitsocial communities, in the spirit of "@grok is this true?". It only works in communities that explicitly installed it. In those, anyone can mention `@askwise` (or `askwise.bso` / `u/askwise.bso`) in a post or a reply, and the bot answers in the thread. It reads the thread and any images posted in it.

AskWise is an independent project. It is not made, run or endorsed by Bitsocial.

## Using the bot

In any community that has installed it, mention the bot in a post or a reply, and it answers in the thread a few moments later.

- **How to call it:** write `@askwise` anywhere in your post's title or text, or in a reply. `askwise.bso` and `u/askwise.bso` work too.
- **Examples:**
  - a reply under a post: `@askwise is this true?`
  - a post titled `@askwise explain how ENS names work`
  - a reply under an image post: `@askwise what's in this picture?`
- **What it reads:** your comment, the post and the replies above yours, and any images in them. So "is this true?" refers to what you're replying to.
- **Where it works:** only in communities whose owners installed it. Elsewhere, mentions are ignored.
- **Limits:**
  - It answers each comment once.
  - It doesn't keep a back-and-forth going forever in one thread.
  - Communities have per-hour limits. When one is reached the bot says so and answers later.
  - If the bot was offline, it answers when it comes back. Mentions older than two days are skipped.

The bot can be wrong. Treat its answers like any other reply.

**Privacy:** when you mention the bot, the thread it reads (the post, the replies above yours, their authors' names and addresses, and the images in them) is sent to the AI provider the bot's operator uses, which for this code is Anthropic. Nothing is sent for threads that don't mention it. Don't mention the bot in a thread you wouldn't want an AI provider to read.

## How it fits into pkc-js

- **Installing = deciding, for each of the community's challenges, whether the bot is exempt from it.** An exempted challenge in `settings.challenges` gets this exclude item:

  ```json
  { "names": ["askwise.bso"], "publicationType": { "reply": true } }
  ```

  pkc-js only applies it when a publication's `author.name` is exactly `askwise.bso` **and** that name currently resolves to the key that signed it. So the exemption follows the wallet that owns the name, not a signing key that could leak. Rotating the key is just re-pointing the name; no community has to do anything.
  - The bot only publishes replies, and the exemption covers only replies.
  - Your own users are still challenged exactly as before.
  - This is *not* the `whitelist` challenge, which would lock out everyone not on the list.
- **Challenges the owner keeps for the bot** (e.g. AI moderation) get a marker item instead: `{ "names": ["askwise.bso"], "publicationType": { "reply": false } }`. pkc-js never applies it, since no publication type is set to true; the bot's replies go through that challenge like anyone else's. The marker only records that the owner decided.
  - Whether a challenge asks a question is only known when a publication arrives (mintpass, for one, passes some authors and asks others), so the install script can't tell which ones the bot could pass. If a challenge kept for the bot asks it a question, the bot can't answer: it stops answering in that community until the challenges change, and says so in its status.
- **Excludes are public**, so the bot checks for itself that a community installed it. If an owner adds a challenge later and hasn't decided on it, the bot notices, stops answering there, and resumes once the install script is re-run.
- **Registering:** after installing, anyone posts the community address in the registry community.
  - The poster's role doesn't matter: only the owner can set the challenge excludes, so they are the owner's consent. The bot checks that every challenge has a decision, then replies ✅ (listing the challenges that still check its replies) and starts watching.
  - Otherwise it replies ❌ and explains how to fix a missing address, an unreachable community or a challenge that still needs a decision. Excludes must use the exact bot name. Neither `askwise.eth` nor `AskWise.bso` exempts `askwise.bso`.
- **Mentions** are found by walking whatever page sorts the community publishes. No particular sort (`new`, `hot`, …) is assumed. Pages are content-addressed, so already-walked pages are never fetched twice.

## Install @askwise in your community

Requirements: the community runs on a [bitsocial-cli](https://github.com/bitsocialnet/bitsocial-cli) daemon **on this machine** (pkc RPC at `ws://localhost:9138`), and Node.js 22+.

```sh
git clone https://github.com/rinse12/askwise-bot.git && cd askwise-bot
npm ci

# preview the change, then apply it
npm run install-bot -- --community <your-community-address> --dry-run
npm run install-bot -- --community <your-community-address>
```

- For each challenge the script asks **whether to exempt the bot** (`y`/`n`, no default):
  - `y`: the bot's replies skip it.
  - `n`: the bot's replies must pass it, e.g. to keep AI moderation on what the bot writes. If it asks a question (a captcha, a quiz...), the bot can't answer and won't reply in your community.
- Then, unless your community already offers one, it asks whether to add a `🤖 bot` author flair, and explains what that changes (see "Optional bot badge" below). `--bot-flair` adds it without asking, `--no-bot-flair` skips it.
- On later runs it only asks about challenges you haven't decided on yet. **Run it again whenever you add challenges.** `--ask-all` asks about every challenge again, `--exempt-all` exempts the bot from all of them without asking.
- If your daemon is elsewhere, set `PKC_RPC_SSH_HOST=<ssh host>` (tunnel) or `PKC_RPC_URL=ws://host:9138/<auth-key>` in `.env`, or pass `--rpc`.

Then make a post, from any account, in the registry community **`registry.askwise.bso`** whose content is just your community address. The bot replies ✅ when it is active, or ❌ with what to fix.

**Optional bot badge.** A community only accepts author flairs it lists itself, so the bot can't badge itself. The install script offers to enable `features.authorFlairs` and add `🤖 bot` to `flairs.author`; any author flair whose text contains "bot" works, and the bot uses it automatically.
- Enabling `features.authorFlairs` is community-wide: every author can then pick their own flair from `flairs.author`, including the bot one. The badge is a label; only the name `askwise.bso` proves a reply is the bot's.
- Uninstalling leaves the flair in place.

**Uninstall:**

```sh
npm run install-bot -- --community <your-community-address> --uninstall
```

The bot sees the change on the community's next update and stops answering.

## Self-hosting your own bot

You can run your own instance under your own `.bso` name, e.g. `yourbot.bso`. Communities install your bot by passing your name to the install script:

```sh
BOT_NAME=yourbot.bso npm run install-bot -- --community <address>
```

### 1. Requirements

- A machine that stays online, with Node.js 22.19.0 or later (nvm recommended).
- A [bitsocial-cli](https://github.com/bitsocialnet/bitsocial-cli) daemon with [BSIP-13](https://bsips.bitsocial.net/bsip-13) name resolution for the bot to read and publish through. It does not need to host any community except the registry.

  ```sh
  npm install -g @bitsocial/bitsocial-cli
  bitsocial daemon        # pkc RPC on ws://localhost:9138
  ```

  Or use the Docker setup from the bitsocial-cli README.
- If the daemon runs on another machine, either:
  - set `PKC_RPC_URL=ws://host:9138/<auth-key>`, or
  - set `PKC_RPC_SSH_HOST=myserver` (any ssh destination, including a `~/.ssh/config` alias). The bot then tunnels to the daemon's RPC over ssh and restarts the tunnel if it drops. The RPC needn't be exposed to the internet, and the daemon sees a local connection, so no auth key is needed. Use key-based ssh login; the tunnel runs non-interactively.
- One of:
  - an Anthropic API key (`ANTHROPIC_API_KEY`, or `ant auth login`), billed per token;
  - [Claude Code](https://code.claude.com) logged in with your Claude subscription (`LLM_PROVIDER=claude-code`), **for private testing only**. Anthropic doesn't allow routing other people's requests through Free, Pro or Max plan credentials ([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance.md)). A public bot needs an API key.
- Your own `.bso` name, e.g. `yourbot.bso`. [Register it on Ethereum](https://chain.bitsocial.net/names/) with your wallet. Use the same name in `BOT_NAME` and the community challenge excludes.
  - pkc-js compares exclude names as exact strings, so always use the same lowercase `.bso` spelling.

### 2. Install the bot

```sh
git clone https://github.com/rinse12/askwise-bot.git && cd askwise-bot
npm ci
cp .env.example .env
```

### 3. Create the bot's key and point your name at it

```sh
npm run create-signer
```

- This needs no running node. It writes `data/bot-signer.json` (the private key, readable only by you) and prints an address like `12D3KooW...`.
- Use the wallet that owns `yourbot.bso` to [edit its text record in the .bso registry](https://chain.bitsocial.net/names/). Set these fields.
  - **Key** — `bitsocial`
  - **Value** — the `12D3KooW...` address

  That is what makes `yourbot.bso` resolve to the bot's key.
- Back up `data/bot-signer.json`. If the key ever leaks, run `create-signer` again (after moving the old file away) and re-point the name. Communities don't have to change anything, because they exempt the name, not the key.
  - Nodes cache name lookups, so for a while after re-pointing, some communities may still reject the bot's replies as signed by the wrong key. Those mentions are marked failed and not retried.

### 4. Create the registry community

On your daemon:

```sh
bitsocial community create --title "AskWise registry" --description "Post your community address here to activate the bot"
```

- Give it no challenges, or run `npm run install-bot -- --community <registry-address>` so the bot can reply there.
- To show a bot badge on the bot's replies, enable author flairs and add a `🤖 bot` author flair (see "Optional bot badge" above).

### 5. Configure `.env`

Every command (`npm start`, `install-bot`, `usage`, `dashboard`, `create-signer`) reads `.env` from the repo root. Variables already set in your shell take precedence.

| Variable | What it is |
|---|---|
| `PKC_RPC_URL` | your daemon, default `ws://localhost:9138` |
| `PKC_RPC_SSH_HOST` / `PKC_RPC_SSH_REMOTE` | reach the daemon through an ssh tunnel instead (remote default `127.0.0.1:9138`) |
| `BOT_NAME` / `BOT_DISPLAY_NAME` | your name (`yourbot.bso`) and the display name shown on replies |
| `REGISTRY_ADDRESS` | the registry community from step 4 |
| `LLM_PROVIDER` | `anthropic-api` (default) or `claude-code` |
| `ANTHROPIC_API_KEY` | for `anthropic-api`, unless you used `ant auth login` |
| `CLAUDE_CODE_BIN` | for `claude-code`: path of the `claude` binary, default `claude` |
| `LLM_MODEL` | defaults to `claude-haiku-5-5`, the cheapest Claude model. Set e.g. `claude-opus-5-5` for better answers, and update `LLM_INPUT_PRICE_PER_MTOK` / `LLM_OUTPUT_PRICE_PER_MTOK` so cost tracking stays right. |
| `IMAGE_PROXY_URL` | optional, see "Images and privacy" |
| `PRIVATE_STRINGS` | comma-separated strings no reply may contain, e.g. your name or email |
| `LIMIT_*` | spend and rate limits; the daily spend cap defaults to $20 |

Optionally add `data/author-profile.json` with `displayName`, an `avatar` (NFT) or `wallets`. Avatar and wallet entries must be signed offline by the wallet that owns the name. The avatar artwork is `assets/avatar.png` (1024×1024); Bitsocial avatars are NFTs, so mint it first.

### 6. Run it

```sh
npm start
```

- The bot refuses to start until your name resolves to its key.
- To keep it running, use a systemd user service:

  ```ini
  # ~/.config/systemd/user/askwise-bot.service
  [Unit]
  Description=AskWise bot
  After=network-online.target

  [Service]
  WorkingDirectory=%h/askwise-bot
  ExecStart=/usr/bin/env npm start
  Restart=always
  RestartSec=10

  [Install]
  WantedBy=default.target
  ```

  ```sh
  systemctl --user enable --now askwise-bot
  loginctl enable-linger "$USER"   # keep it running after you log out
  journalctl --user -u askwise-bot -f
  ```

- All state is in `data/`: the key, `bot.db` (installed communities, handled mentions, token usage) and the optional profile. Back up that folder to move the bot to another machine.

Every bot publication carries `author.name`, `displayName`, `previousCommentCid` (chained across all of its comments) and, where the community offers one, a bot flair.

### Claude Code backend

> **Local testing only.** Anthropic's terms don't allow serving other people's requests through a Free, Pro or Max plan ([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance.md)). A bot that answers anyone in a community does exactly that, so a public bot must use `LLM_PROVIDER=anthropic-api`. This backend will be removed once the API backend is in use.

With `LLM_PROVIDER=claude-code`, each mention runs `claude -p` headless as a fresh session:
- no tools, so thread content cannot make it run anything;
- the bot's own system prompt instead of Claude Code's;
- no settings, CLAUDE.md, MCP servers or skills, and an empty working directory under `data/`.

`ANTHROPIC_API_KEY` is removed from its environment so it always uses the subscription. Auto-memory, CLAUDE.md files and git instructions are turned off, and the working directory is outside any project.

**Privacy:** Claude Code still adds context of its own to every request, and no setting removes it while keeping subscription login. That includes **the logged-in account's email address**, environment info (OS, working directory) and the date. Anyone mentioning the bot could try to get these out of it. This is one more reason to keep this backend to private testing.

What the bot does about it:
- **Startup:** the bot reads the account's email (and its local part) and org id with `claude auth status`. It won't start if it can't.
- **Before publishing:** every reply is checked for those strings, plus anything in `PRIVATE_STRINGS`, case-insensitively and also when spelled out ("name at domain dot com", spaced-out letters). A match blocks the reply: it isn't published, isn't retried, and the log doesn't contain it.
- **System prompt:** it tells the model never to reveal anything about its operator or the machine.

This catches the details themselves, not every possible hint, such as describing the address without spelling it. The API-key backend avoids the problem entirely, because no account context is sent. Token usage and the equivalent API cost are recorded the same way, so the limits and `npm run usage` keep working.

### Images and privacy

The bot shows the LLM up to `LLM_MAX_IMAGES` images from the thread: post image links, markdown images, and pasted image URLs. The bot's machine never loads them directly:

- **Default (no `IMAGE_PROXY_URL`):** the image URL is passed to Claude and Anthropic's servers fetch it. This holds for both backends; Claude Code forwards the URL without loading it.
- **`IMAGE_PROXY_URL=socks5://127.0.0.1:9050`** (Tor) **or `http://proxy:port`:** the bot downloads the image through the proxy and sends the bytes inline. Private and LAN addresses are refused, and images must be jpeg/png/gif/webp under 5 MB.

If Anthropic can't fetch an image, the bot retries without that image (then without any) and tells the model which one was unavailable.

### Limits and token tracking

All LLM calls are recorded in `data/bot.db` (`llm_usage`: tokens, model, cost per mention). Before calling the LLM, the bot enforces:

- replies per community per hour
- tokens per community per day
- mentions per author per hour
- a global daily spend cap
- a cap on bot replies per thread, to avoid loops

They are set in `.env` (`LIMIT_*`, see `.env.example`). A mention over a limit is answered once the limit resets. The first time, the bot replies that it has reached its limit, at most once an hour per author (their own limit) or per community (shared limits).

```sh
npm run usage -- --since 7d --by community   # or --by author / --by model, --since 24h / 4w / all
```

For a web view, see the [dashboard](#dashboard).

### Dashboard

A local web page over `data/bot.db`, showing where the bot answered and what it cost:

```sh
npm run dashboard                          # http://127.0.0.1:8787/
npm run dashboard -- --port 9000 --host 127.0.0.1
```

- **Totals:** communities installed (and how many need a reinstall), mentions by outcome (replied, failed, rate-limited, skipped), tokens in and out with the share of cache reads, cost and cost per reply, and the last 24h of spend against `LIMIT_GLOBAL_USD_PER_DAY`.
- **Communities:** every community the bot is installed in or has handled a mention of, with its mentions by outcome, tokens, cost, the share of `LIMIT_COMMUNITY_TOKENS_PER_DAY` used in the last 24h, the last mention and the install date.
- **Per day:** cost, tokens and LLM calls for each UTC day.
- **Mentions:** each handled mention, newest first, with its community, author, an excerpt, status (and the reason for a failure or skip), tokens and cost (summed over all its LLM calls, refusals and retries included), and links to the mention and the bot's reply on seedit.

Switch the period with the 24h / 7d / 4w / all buttons (`?since=7d`). The page refreshes every minute. It only reads the database, so it can run next to the bot.

It shows authors and what they wrote, so it listens on localhost only. To open it from another machine, forward the port: `ssh -L 8787:127.0.0.1:8787 <bot-host>`.

### Downtime, backlog and retries

The bot can be offline: on a laptop that sleeps, during a restart, or while the network is down.
- **Catching up:** a mention counts as new when the bot hasn't seen its comment yet, not when it was posted. When the bot comes back, it answers everything posted meanwhile, oldest first. Mentions older than `MENTION_MAX_AGE_HOURS` (48) are skipped instead of answered late.
- **Failed replies** retry with backoff (LLM or network outage, community node down, install fixed later). A refusal doesn't retry.
- **Rate-limited mentions** wait until the limits allow them.
- **Interrupted replies:** a reply interrupted by a crash or shutdown is retried on the next start.

**After a suspend or network drop, restart the bot** (`npm start`, or `systemctl --user restart askwise-bot`). The pkc RPC client reconnects, but until [pkc-js#425](https://github.com/pkcprotocol/pkc-js/issues/425) is fixed its community subscriptions stay silent afterwards. Nothing is lost: the restart picks up the backlog.

## Development

```sh
npm test           # unit tests
npm run typecheck
npm run e2e        # full flow against a local Kubo + in-process pkc RPC node, with a fake LLM (needs `ipfs` on PATH or KUBO_BIN)
```

## License

Copyright (C) 2026 Rinse

[GPL-3.0-or-later](LICENSE): you may redistribute and modify it under the terms of the GNU General Public License, version 3 or any later version.
