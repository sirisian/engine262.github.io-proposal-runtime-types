# engine262 website

This repository contains [the classic playground](https://engine262.js.org), [the DevTools playground](https://engine262.js.org/devtools.html), and the documentation published at [engine262.js.org](https://engine262.js.org/docs/).

## Setup

Build the engine262 checkout and link it at `lib/engine262`. For the
runtime types examples, use the `proposal-runtime-types` branch of
[sirisian/engine262-proposal-runtime-types](https://github.com/sirisian/engine262-proposal-runtime-types).

With that checkout and `proposal-runtime-types` beside this repository, run
the following from the website root. Create the link only once.

```sh
ln -s ../../engine262-proposal-runtime-types lib/engine262
node scripts/generate-spec-outline.mts
node scripts/validate-examples.mts
node scripts/check-coverage.mts
```

See [the example workflow](scripts/README.md) for focused checks, authoring
guidance and how to interpret differences in output.
