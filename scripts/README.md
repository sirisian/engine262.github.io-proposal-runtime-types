# Scripts

## The example tree

The specification tree pairs every section of `spec.emu` with runnable examples.
Run these checks in order with the [built proposal engine](../README.md#setup)
linked. The outline generator uses `../proposal-runtime-types/spec.emu` when
available and otherwise fetches the upstream file. Use `--spec <path>` to pin a
different checkout.

| Command | Script | What it does |
| --- | --- | --- |
| `pnpm spec:outline` | `generate-spec-outline.mts` | Regenerates `playground/devtools/generated/spec-outline.mts` from `spec.emu`. **Run this first after any spec change.** |
| `pnpm examples:validate` | `validate-examples.mts` | Runs every example against the built engine. Reports `ok`, `FAIL` for unexpected completions or diagnostics, `STALE` for missing section IDs and findings for unexpected output. |
| `pnpm examples:coverage` | `check-coverage.mts` | Lists missing examples and stale references. Either fails the check. Use `--summary` for chapter totals. |

`validate-examples.mts` also takes a section id to run one at a time
(`node scripts/validate-examples.mts sec-issubtype`) and a `--probe <file>` to
run a scratch program against the same engine, which is the fastest way to check
what the engine actually does before writing an example about it.

`outline-freshness.mts` is not run directly. Both tools above call it, and it
warns when the generated outline no longer matches `spec.emu` - the failure that
made a stale outline look like a broken example, and made six missing annexes
look like full coverage.

## Adding an example

Find its section ID in the regenerated outline. Add one self-contained entry to
the matching chapter under `playground/devtools/spec-tree/examples/`. Register
a new chapter in `index.mts`. Keep the source small enough to copy and run.

```ts
{
  section: "sec-typed-bindings",
  title: "A byte has an upper bound",
  code: "let n: uint8 = 300;",
  throws: "rt-assignability",
  expected: "",
}
```

- Set `expected` to the printed lines joined by `\n`, including anything printed
  before an intentional error. Use an empty string for no output.
- For an intentional failure, use the exact `rt-*` diagnostic rule or the native
  error class. An unrelated syntax error must fail validation.
- Set `mode: "module"` for static imports, exports or top-level await. A script
  using `defineModule` needs `features: ["virtual-module-loader"]`.
- In resource-limit examples, set `limits.typeEvaluationBudget.steps`,
  `limits.returnInferenceBudget.evaluations` or
  `limits.returnInferenceBudget.results`. Explain the setting in the summary.
  Validation also runs the same source with default limits and requires success.
- For host observations, `inspect: "origins"` reads the type returned by a
  script’s final expression. `inspect: "artifact"` round-trips the exported
  types of a module and checks rejection of an obsolete semantics identifier.
  Include the lines prefixed with `Host` in `expected`. **Copy code** copies
  only the program. **Run** also applies the host settings and observations.
- Probe a module with `node scripts/validate-examples.mts --probe demo.js --module`.
  Add `--features virtual-module-loader` to probe a virtual import.

The **Run** button and the validator use the same runner. Each example gets a
fresh agent and realm with `runtime-types` enabled. The console shows the source,
printed values and errors. Runs leave console bindings, the evaluation mode,
feature settings and snippets alone. Use **Copy code** to experiment in the
interactive console, which uses REPL scoping.

## Reviewing results

A wrong completion, a wrong diagnostic or a stale section fails validation.
A difference in printed output is a finding. Review the example, specification
and engine before changing the expectation. Use `--report <path>` to redirect
the findings report. The validator writes a report only when it finds differences.

## The rest

`serve.mts` (`pnpm serve`, `pnpm dev`) runs the site locally.
