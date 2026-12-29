/**
 * Example data for the specification tree. These modules are imported both by
 * the devtools bundle (to render the tree) and by scripts/validate-examples.mts
 * (to run every example against the built engine), so they must stay
 * dependency-free: plain data plus this type module only.
 */
export interface SpecExample {
  /** The emu-clause id in spec.emu this example belongs to, e.g. "sec-sametype". */
  section: string;
  /** Short label shown in the tree. */
  title: string;
  /** Optional one-line description shown above the code. */
  summary?: string;
  /** Self-contained source for Run and Copy code. */
  code: string;
  /**
   * Source goal for Run and validation. Defaults to a script.
   * Use module for static imports, exports or top-level await.
   */
  mode?: "script" | "module";
  /** Additional features for this run. Every example has runtime-types. */
  features?: string[];
  /** Host limits for a resource example. Validate the same source at normal limits too. */
  limits?: {
    typeEvaluationBudget?: { steps: number };
    returnInferenceBudget?: { evaluations: number } | { results: number };
  };
  /** Optional host observation after normal completion, labelled in the output. */
  inspect?: "origins" | "artifact";
  /**
   * Expected abrupt completion. Use the engine diagnostic rule for a
   * static error and the native error class for a syntax or runtime error.
   * A boolean remains available for an arbitrary thrown value.
   */
  throws?: boolean | `rt-${string}` | "SyntaxError" | "TypeError" | "RangeError";
  /**
   * Expected console output for the validation harness, compared as the
   * newline-joined sequence of console calls. Mismatches are recorded in the
   * findings report as potential engine/spec feedback rather than silently
   * rewritten. Not used by the UI.
   */
  expected?: string;
}

/** One chapter file: an ordered list of examples, possibly many per section. */
export type ExampleChapter = SpecExample[];
