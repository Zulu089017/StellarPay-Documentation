# Contributing to StellarPay Documentation

## Setup

```bash
git clone https://github.com/Zulu089017/StellarPay-Documentation.git
cd StellarPay-Documentation
npm ci
```

## Before you open a pull request

```bash
npm run check:links     # every relative link must resolve
npm run format          # prettier
```

## Rules

- Do not claim a feature works unless a test, a transaction hash or a command
  output proves it. Prefer "not verified" over a guess.
- Do not claim a deployment is live without a URL that answers.
- Link to source files with the full GitHub URL of the owning repository. A
  relative link that escapes this repository fails CI.
- No secrets, private keys or seed phrases — ever, not even in examples.
- Update [`DEPLOYMENTS.md`](DEPLOYMENTS.md) with transaction hashes when a
  deployment changes.

## Commit messages

Conventional Commits, for example `docs(api): document /v1/health-factor`.
