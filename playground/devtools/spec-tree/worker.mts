import { runExample } from "../../../lib/run-spec-example.mts";
import type { SpecExample } from "./examples/types.mts";

// One request per worker. The REPL and its module cache stay untouched.
addEventListener("message", async ({ data }: MessageEvent<SpecExample>) => {
  try {
    postMessage(await runExample(data));
  } catch (error) {
    postMessage({ completionType: "throw", output: "", errorText: String(error) });
  }
}, { once: true });
