<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.svg">
  <img alt="Alexandria banner: an Idea grows from a loose brick through a construction site, a supermarket and a skyscraper into a tower complex" src="docs/images/banner-light.svg" width="100%">
</picture>

# Alexandria

**A self-hosted home for your ideas, where you and your AI Agents help them grow until they are ready to act on.**

[![CI](https://github.com/NoOneHardy/alexandria/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/NoOneHardy/alexandria/actions/workflows/ci.yml?query=branch%3Adevelop) [![Licence: GPL-3.0](https://img.shields.io/badge/licence-GPL--3.0-0059c7)](LICENSE) [![MCP server](https://img.shields.io/badge/MCP-server-0090b8)](#-connecting-an-agent)

[Self-hosting](#-self-hosting) · [Connect an Agent](#-connecting-an-agent) · [Development](#-development)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/village-dark.png">
  <img alt="The Village: Ideas stand as Buildings, grouped by the Problem they address, with loose bricks and a few trees beside them" src="docs/images/village-light.png" width="100%">
</picture>

</div>

## 💡 Why?

Ideas arrive at bad moments. They end up in a notes app, stay as vague as they were on the first day, and are forgotten. Alexandria gives each one a place and shows what it needs next: which Problem does it address, what is still unknown, what does it take for granted, and what would be the First Step?

You can do all of that by hand in the web UI. You can also connect an AI Agent such as Claude, which saves ideas from a conversation, adds Questions and Assumptions, and moves Ideas along. Alexandria never calls an AI model itself, so it needs no API key, and you choose which Agent you use.

> [!NOTE]
> Alexandria is a personal project in active development, and there are no official releases yet. The `develop` branch is updated regularly and is always in a hostable state, but it may contain bugs. For a stable instance, [pin a `sha-…` tag](#-updating-and-backups).

## 🧱 How it works

An Idea matures through a Lifecycle. Each stage asks for a little more structure than the one before, and in the Village the Idea's Building grows with it:

| Stage         | What the Idea needs                                           | Small Idea        | Large Idea        |
| ------------- | ------------------------------------------------------------- | ----------------- | ----------------- |
| **Spark**     | A Title, a Core Statement and an Idea Type                    | Brick             | Brick             |
| **Explored**  | At least one Problem it addresses                             | Construction site | Construction site |
| **Shaped**    | A Scale (Small or Large) and every Blocking Question answered | Hut               | Supermarket       |
| **Ready**     | A First Step: one concrete action that starts the work        | House             | Skyscraper        |
| **Graduated** | A link to where the work continues                            | Mansion           | Tower complex     |

A Ready Idea already shows its Hand-off Brief, a summary to take along to wherever the work continues, and once it Graduates that summary is kept with the link. An Idea you don't want to pursue now can be **Shelved** at any stage before that and revived later. Stray thoughts that should never become a project get the Idea Type _Other_ and stay outside the Lifecycle.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/idea-dark.png">
  <img alt="An Idea page with its Title, Core Statement, Idea Type and current stage" src="docs/images/idea-light.png" width="100%">
</picture>

## 🏠 Self-hosting

You need:

- An **amd64** (x86-64) machine with [Docker](https://docs.docker.com/engine/install/) and its Compose plugin. On ARM, such as a Raspberry Pi, [build from source](#-building-from-source).
- A **GitHub account**, because people log in through GitHub.

### 1. Get the two files

```bash
mkdir alexandria && cd alexandria
curl -fsSLO https://raw.githubusercontent.com/NoOneHardy/alexandria/develop/compose.yaml
curl -fsSL -o .env https://raw.githubusercontent.com/NoOneHardy/alexandria/develop/.env.example
chmod 600 .env
```

### 2. Create a GitHub OAuth app

[Create an OAuth app](https://github.com/settings/applications/new) with these two URLs, replacing `http://localhost:8080` with the address you will open Alexandria at:

- **Homepage URL**: `http://localhost:8080`
- **Authorization callback URL**: `http://localhost:8080/api/auth/callback`

Then generate a client secret for it.

### 3. Fill in `.env`

| Variable                                   | Value                                                                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `PUBLIC_BASE_URL`                          | The address from step 2, without a trailing slash                                                         |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | From your OAuth app                                                                                       |
| `ALLOWED_GITHUB_IDS`                       | The numeric GitHub IDs allowed in, comma-separated: the `id` at `https://api.github.com/users/<username>` |
| `COOKIE_SECRET`                            | The output of the first command below                                                                     |
| `OIDC_SIGNING_KEY`                         | The output of the second command below                                                                    |

```bash
openssl rand -base64 32
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 2>/dev/null | base64 | tr -d '\n'
```

The comments in [`.env.example`](.env.example) explain every variable, including the optional ones.

> [!WARNING]
> Everyone in `ALLOWED_GITHUB_IDS` shares **one collection**. There are no private Ideas: each person can read, change and delete all of them. For separate collections, run separate instances.

### 4. Start it

```bash
docker compose pull
docker compose up --detach --no-build --wait
```

Open your address and log in with GitHub. If something doesn't start, `docker compose logs backend` names any setting that is missing or invalid.

### HTTPS

Alexandria serves plain HTTP on `HTTP_PORT` (8080 by default). Before you make it reachable from the internet, put your own reverse proxy in front of it to serve HTTPS, and set `PUBLIC_BASE_URL` and the two URLs of the OAuth app to the public `https://` address.

## 🤖 Connecting an Agent

Alexandria is also an [MCP](https://modelcontextprotocol.io) server, at your `PUBLIC_BASE_URL` followed by `/mcp`. The first time an Agent connects, your browser opens so that you can log in and allow it.

**Claude Code**

```bash
claude mcp add --transport http alexandria http://localhost:8080/mcp
```

Then run `/mcp` in Claude Code, choose `alexandria` and authenticate. This also works with an instance that only your own machine can reach.

**Claude.ai**

Add a custom connector in Claude's connector settings and enter `https://<your address>/mcp`. Claude.ai connects from the internet, so your instance has to be publicly reachable over HTTPS.

Any other Agent that supports remote MCP servers with OAuth should work the same way. Some things to ask for:

- _"Save this idea to Alexandria, with the questions that are still open."_
- _"Which of my Ideas are closest to Ready, and what are they missing?"_
- _"Look at my Sparks and suggest which Problems they address."_
- _"Challenge the Assumptions of my Focus Lantern idea."_

## 🔄 Updating and backups

Your whole collection lives in one Docker volume. Run these commands in the folder that holds your `compose.yaml`.

**Back up.** Stop the backend first, so that the copy is complete:

```bash
docker compose stop backend
docker compose run --rm --no-deps -T --entrypoint tar backend -czf - -C /data . > alexandria-backup.tgz
docker compose start backend
```

Keep a copy of your `.env` in a safe place too. It holds your secrets and is not part of this backup.

**Update.** Make a backup first: a new version may migrate the database when it starts, and an older version can't be relied on to read it afterwards.

```bash
docker compose pull
docker compose up --detach --no-build --wait
```

**Pin a build.** `latest` follows `develop`. To stay on one build, set `ALEXANDRIA_TAG` in `.env` to `sha-` followed by the first 7 characters of a [commit on `develop`](https://github.com/NoOneHardy/alexandria/commits/develop) that passed CI, then run the two update commands.

<details>
<summary><b>Restore a backup</b></summary>

<br>

This replaces the current collection with the one in the backup:

```bash
docker compose stop backend
tar -tzf alexandria-backup.tgz > /dev/null &&
  docker compose run --rm --no-deps -T --entrypoint sh backend \
    -c 'rm -rf /data/* && tar -xzf - -C /data' < alexandria-backup.tgz
docker compose start backend
```

If the backup is from before an update, pin the build you ran at that time before you start the backend.

</details>

## 🔨 Building from source

<details>
<summary><b>Build the images yourself, for example on ARM</b></summary>

<br>

The published images are for amd64 only. On other machines, build them locally. Only amd64 is tested.

```bash
git clone https://github.com/NoOneHardy/alexandria.git
cd alexandria
cp .env.example .env
```

Fill in `.env` as described under [Self-hosting](#-self-hosting), then build and start:

```bash
docker compose up --build --detach --wait
```

To update, run `git pull` and the last command again.

</details>

## 💻 Development

Alexandria is a pnpm workspace in TypeScript: an Angular frontend, a Fastify backend with SQLite, and the contracts they share. With the Node version from `.nvmrc` and the pnpm version from `package.json`:

```bash
pnpm install --frozen-lockfile
pnpm check
```

- [`AGENTS.md`](AGENTS.md): all commands and the Git workflow
- [`CODING_STANDARDS.md`](CODING_STANDARDS.md): how code is written here
- [`docs/adr/`](docs/adr): why it is built this way

## 🙌 Contributing

Bug reports and ideas are welcome as [issues](https://github.com/NoOneHardy/alexandria/issues). Please open a pull request only after we have agreed on the change in an issue.

## ⚖️ Licence

Alexandria is licensed under the [GNU General Public License v3.0](LICENSE).
