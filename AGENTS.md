# AGENTS.md — Gong Tempo

Built by AKAS — Aksara Labs (https://aksaralabs.xyz). MIT licensed.

## What this is
Turn-based tactics across Indonesian landmarks: 12 unit classes, 6 maps, 36 abilities, and a Resonance meter where every 4th action strikes the great Gong.

## Working here
- Read README.md first; it is the source of truth for how to run this.
- Run/verify: `python3 -m http.server 8080 --directory game`, then open http://localhost:8080 in a desktop browser.
- Keep changes small and honest: no invented features, demos, or metrics.
- Never commit secrets: no API keys, tokens, passwords, or private keys.
  Configuration belongs in environment variables or a local, git-ignored
  `.env` (see `.env.example` where present).
- Update CHANGELOG.md (Unreleased) and FAQ.md when behaviour or setup changes.
- CI must be green before merging.
