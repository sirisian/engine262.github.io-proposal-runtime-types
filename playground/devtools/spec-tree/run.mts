import * as SDK from "chrome-devtools-frontend/front_end/core/sdk/sdk.ts";
import * as Protocol from "chrome-devtools-frontend/front_end/generated/protocol.ts";
import * as UI from "chrome-devtools-frontend/front_end/ui/legacy/legacy.ts";
import type { RunResult } from "../../../lib/run-spec-example.mts";
import type { SpecExample } from "./examples/types.mts";

// ConsoleModel.evaluateCommandInConsole always requests REPL semantics. The
// spec examples are independent programs, including scripts with overloads
// and modules with static imports. Keep their declarations out of the REPL.
async function evaluateExample(example: SpecExample): Promise<RunResult> {
  const worker = new Worker(new URL("devtools/spec-example.js", document.baseURI), { type: "module" });
  try {
    return await new Promise<RunResult>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<RunResult>) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(example);
    });
  } finally {
    worker.terminate();
  }
}

export async function playExample(example: SpecExample): Promise<void> {
  await UI.ViewManager.ViewManager.instance().showView("console");
  const context = await waitForExecutionContext();
  const model = context?.target().model(SDK.ConsoleModel.ConsoleModel);
  if (!context || !model) return;

  const command = model.addCommandMessage(context, example.code);
  const print = (text: string, level: Protocol.Log.LogEntryLevel) => {
    const message = new SDK.ConsoleModel.ConsoleMessage(
      command.runtimeModel(), Protocol.Log.LogEntrySource.Javascript, level, text,
    );
    message.setOriginatingMessage(command);
    model.addMessage(message);
  };

  try {
    const result = await evaluateExample(example);
    if (result.output) print(result.output, Protocol.Log.LogEntryLevel.Info);
    if (result.errorText) print(result.errorText, Protocol.Log.LogEntryLevel.Error);
  } catch (error) {
    print(String(error), Protocol.Log.LogEntryLevel.Error);
  }
}

function waitForExecutionContext(): Promise<SDK.RuntimeModel.ExecutionContext | null> {
  const deadline = Date.now() + 3000;
  return new Promise((resolve) => {
    const poll = () => {
      const context = UI.Context.Context.instance().flavor(SDK.RuntimeModel.ExecutionContext);
      if (context || Date.now() > deadline) resolve(context);
      else setTimeout(poll, 100);
    };
    poll();
  });
}

/** Copies the example source, falling back to execCommand where the clipboard API is unavailable. */
export async function copyExample(example: SpecExample): Promise<void> {
  try {
    await navigator.clipboard.writeText(example.code);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = example.code;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}
