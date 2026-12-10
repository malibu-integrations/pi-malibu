# pi-malibu

Official [Malibu](https://malibu.tech) provider package and `models.json` preset for the [pi coding agent](https://github.com/earendil-works/pi).

## Highlights

- **GLM 5.3 Flash Uncensored** (`zai-org/glm-5.3-flash-uncensored`): 1M free tokens/day, no card required.
- **DeepSeek V4.1 Flash** (`deepseek/deepseek-v4.1-flash`): $0.02/$0.12 PAYG per 1M tokens, or $0.014/$0.105 on Builder+ Malibu Plans (`Starter Plan`, `Builder Plan`, `Pro Plan`, `Max Plan`).
- **DeepSeek V4.1 Flash Uncensored** (`deepseek/deepseek-v4.1-flash-uncensored`): $0.12/$0.48 per 1M tokens, BasedBench #4 of 51 at 89% with 0 errors.
- **Gemini 4 Neon** (`google/gemini-4-neon`): $1.85/$9.25 per 1M tokens, 1M context, 38% below retail, zero 5h rolling caps.

## Install (Pi Package)

Mint an API key at [malibu.tech/console/keys](https://malibu.tech/console/keys), set `MALIBU_API_KEY`, and install the package:

```bash
export MALIBU_API_KEY="mp_..."
pi install git:github.com/malibu-integrations/pi-malibu
```

Or run once without installing to settings:

```bash
pi -e git:github.com/malibu-integrations/pi-malibu
```

The extension loads live tool-capable models from `https://api.malibu.tech/v1/models` and rate-card pricing from `https://api.malibu.tech/v1/rate-card`, falling back to the built-in catalog when offline. Pick any Malibu model inside Pi with `/model` or `--model malibu/deepseek/deepseek-v4.1-flash`.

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
- Live Rate Card: https://api.malibu.tech/v1/rate-card
