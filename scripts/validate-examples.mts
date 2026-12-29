/// <reference path="node_modules/@types/node/index.d.ts" />
/**
 * Runs every specification-tree example against the built engine262 (the
 * lib/engine262 symlink, same build the playground ships) and reports:
 *
 *   - FAIL: an example completed unexpectedly, including one that threw
 *     a different diagnostic or error class from the one specified.
 *     These fail the process (exit 1) - the tree must not ship broken examples.
 *   - FINDING: an example ran but its console output differed from `expected`.
 *     These do not fail the process; they are written to the findings report,
 *     because a mismatch here is exactly the engine/spec feedback loop this
 *     playground exists for. Review them; fix the example, the engine, or the
 *     spec - whichever is wrong.
 *   - STALE: an example references a section id that no longer exists in the
 *     generated outline (spec restructured). Fails the process.
 *
 * Usage:
 *   node scripts/validate-examples.mts             # run all examples
 *   node scripts/validate-examples.mts sec-foo     # only examples whose
 *                                                  # section id contains "sec-foo"
 *   node scripts/validate-examples.mts --probe file.js   # run one ad-hoc
 *                                                  # snippet and print output
 *   --report <path>   write the findings report (default
 *                     playground/devtools/spec-tree/examples/FINDINGS.md)
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { TypeDiagnosticOf } from "../lib/engine262/lib/engine262.mjs";
import { runExample, type RunResult } from "../lib/run-spec-example.mts";

import { SPEC_OUTLINE, type SpecSection } from "../playground/devtools/generated/spec-outline.mts";
import { warnIfOutlineIsStale } from "./outline-freshness.mts";
import { ALL_EXAMPLES } from "../playground/devtools/spec-tree/examples/index.mts";

// --probe: quick ad-hoc runs while drafting examples.
const probeIndex = process.argv.indexOf("--probe");
if (probeIndex !== -1) {
  const path = process.argv[probeIndex + 1];
  if (!path) throw new Error("--probe requires a file path");
  const code = await readFile(path, "utf8");
  const asModule = process.argv.includes("--module");
  const featuresIndex = process.argv.indexOf("--features");
  const extraFeatures = featuresIndex !== -1 ? process.argv[featuresIndex + 1].split(",") : undefined;
  const result = await runExample({ code, mode: asModule ? "module" : undefined, features: extraFeatures });
  console.log(`completion: ${result.completionType}`);
  if (result.errorText) console.log(`error: ${result.errorText}`);
  if (result.output) console.log(result.output);
  process.exit(result.completionType === "normal" ? 0 : 1);
}

const sectionIds = new Set<string>();
(function collect(nodes: SpecSection[]) {
  for (const node of nodes) {
    sectionIds.add(node.id);
    if (node.children) collect(node.children);
  }
})(SPEC_OUTLINE);

// ISSUES I3/I7: say so when the outline no longer matches the spec beside it.
// Every result below is judged against the outline, so a reader who sees STALE
// or a coverage number needs to know whether the outline is the thing that is
// wrong.
await warnIfOutlineIsStale(sectionIds);

const reportIndex = process.argv.indexOf("--report");
const reportPath =
  reportIndex !== -1
    ? resolve(process.argv[reportIndex + 1])
    : resolve(import.meta.dirname, "../playground/devtools/spec-tree/examples/FINDINGS.md");
const filter = process.argv.slice(2).find((arg) => !arg.startsWith("--") && arg !== process.argv[reportIndex + 1]);

let failures = 0;
let findings: string[] = [];
let ran = 0;

for (const example of ALL_EXAMPLES) {
  if (filter && !example.section.includes(filter)) continue;
  ran += 1;
  const label = `${example.section} - ${example.title}`;
  if (!sectionIds.has(example.section)) {
    console.error(`STALE  ${label}: section id not in generated outline`);
    failures += 1;
    continue;
  }
  let result: RunResult;
  try {
    result = await runExample(example, (error) => TypeDiagnosticOf(error)?.rule);
    if (example.limits) {
      // Isolate the host limit from unrelated errors in the source.
      const control = await runExample({ ...example, limits: undefined });
      if (control.completionType !== "normal") {
        throw new Error("failed at default limits: " + control.errorText);
      }
    }
  } catch (error) {
    console.error(`FAIL   ${label}: harness threw: ${error}`);
    failures += 1;
    continue;
  }
  const abrupt = result.completionType !== "normal";
  const expectedError = typeof example.throws === "string" ? example.throws : undefined;
  if (abrupt !== !!example.throws || (expectedError && result.errorKind !== expectedError)) {
    const expected = expectedError ?? (example.throws ? "abrupt completion" : "normal completion");
    console.error(
      `FAIL   ${label}: expected ${expected}, got ${result.errorKind ?? result.completionType}` +
        (result.errorText ? `\n       ${result.errorText.split("\n")[0]}` : ""),
    );
    failures += 1;
    continue;
  }
  if (example.expected !== undefined && result.output.trim() !== example.expected.trim()) {
    findings.push(
      `## ${label}\n\nExpected console output:\n\n\`\`\`\n${example.expected}\n\`\`\`\n\nActual:\n\n\`\`\`\n${result.output}\n\`\`\`\n`,
    );
    console.warn(`FINDING ${label}: output differs from expected (see report)`);
    continue;
  }
  console.log(`ok     ${label}`);
}

if (findings.length > 0) {
  const header = `# Example validation findings\n\nGenerated by scripts/validate-examples.mts. Each entry is an example that ran\nto completion but printed something other than what its author expected. That\nis potential feedback for the engine or the specification - do not silently\nedit the example to match without deciding which of the three is wrong.\n\n`;
  await writeFile(reportPath, header + findings.join("\n"));
  console.warn(`\n${findings.length} finding(s) written to ${reportPath}`);
}
console.log(`\n${ran} example(s) checked, ${failures} failure(s), ${findings.length} finding(s)`);
process.exit(failures > 0 ? 1 : 0);
