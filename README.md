# @malibu-ai/pi-provider (`pi-malibu`)

Official [Malibu](https://malibu.tech) provider extension and `models.json` preset for the [pi coding agent](https://github.com/earendil-works/pi).

## Highlights

- **GLM 5.3 Flash Uncensored** (`zai-org/glm-5.3-flash-uncensored`): 1M free tokens/day, no card required.
- **DeepSeek V4.1 Flash** (`deepseek/deepseek-v4.1-flash`): $0.02/$0.12 PAYG per 1M tokens, or $0.014/$0.105 on Builder+ Malibu Plans (`Starter Plan`, `Builder Plan`, `Pro Plan`, `Max Plan`).
- **DeepSeek V4.1 Flash Uncensored** (`deepseek/deepseek-v4.1-flash-uncensored`): $0.12/$0.48 per 1M tokens, BasedBench #4 of 51 at 89% with 0 errors.
- **DeepSeek V4.1 Flash Uncensored TEE** (`deepseek/deepseek-v4.1-flash-uncensored-tee`): $0.29/$1.19 per 1M tokens on Malibu's hardware-attested Intel TDX route, with a live `TEE: Intel TDX` indicator in the Pi footer.
- **Gemini 4 Neon** (`google/gemini-4-neon`): $1.85/$9.25 per 1M tokens, 1M context, 38% below retail, zero 5h rolling caps.

## Quick Setup (2 Commands)

Install the provider package and sign in inside Pi:

```bash
pi install npm:@malibu-ai/pi-provider
# Or install directly from GitHub:
# pi install git:github.com/malibu-integrations/pi-malibu
```

Then start `pi` and run `/login malibu` to paste your key from [malibu.tech/console/keys](https://malibu.tech/console/keys). Pi validates the key against `https://api.malibu.tech/v1/models` without spending tokens and stores it in `~/.pi/agent/auth.json`.

If you prefer environment variables instead of `/login malibu`:

```bash
export MALIBU_API_KEY="mp_..."
pi --model malibu/deepseek/deepseek-v4.1-flash
```

Use `/model` inside Pi to switch across all active Malibu models. The extension fetches live tool-capable models from `https://api.malibu.tech/v1/models` and pricing from `https://api.malibu.tech/v1/rate-card`, falling back to the built-in catalog when offline.

## Live TEE Footer Indicator

When you select a Malibu TEE model such as `malibu/deepseek/deepseek-v4.1-flash-uncensored-tee`, the extension displays `TEE: Intel TDX` in the Pi footer and clears it automatically when you switch back to a standard model or another provider. Inspect Malibu's public verification proofs at [malibu.tech/verify](https://malibu.tech/verify/).

## `/malibu-proof`: verify the enclave from Pi

Run `/malibu-proof` inside Pi to check Malibu's live Intel TDX attestation without leaving the terminal. It uses [`@malibu-ai/sdk`](https://www.npmjs.com/package/@malibu-ai/sdk), the same verifier as `npx @malibu-ai/sdk verify`: it checks the DCAP quote signature, the non-debug TD policy, the binding of the EHBP keys to the quote, and replays the event log to reproduce RTMR0-3 and the `compose_hash`. The card shows the measurements, the key ID and what it could not check locally (TCB collateral). The attested enclave covers Malibu's gateway routing, metering and EHBP decryption; model providers run outside it.

When you are logged in (`/login malibu`) or `MALIBU_API_KEY` is set, the card also shows your prepaid balance, your latest completed request (model, speed and exact charge) and its receipt status. The receipt line repeats what Malibu recorded: a provider-signed receipt that Malibu checked, or `unsigned` for requests its gateway metered. The signature is not checked locally. The key is only sent to `api.malibu.tech` and is never printed. Add `--json` for the full report.

## Alternative: Static `models.json`

If you prefer static JSON over an extension, copy [`models.json`](models.json) to `~/.pi/agent/models.json` (or merge its `"malibu"` block into `"providers"`):

```bash
mkdir -p ~/.pi/agent
cp models.json ~/.pi/agent/models.json
```

Refresh `models.json` from the live catalog any time with:

```bash
npm run sync
```

## Verify Locally

```bash
npm test
```

## Links

- Documentation: https://malibu.tech/docs
- Model Catalog: https://malibu.tech/models
- Verification Center: https://malibu.tech/verify/
- Live Rate Card: https://api.malibu.tech/v1/rate-card
