import {
  Agent, ManagedRealm, ModuleCache, setSurroundingAgent, inspect, EnsureCompletion, ObjectValue, Throw,
  type ValueCompletion, type PromiseObject,
  composeModuleLoaders, createBuiltinModuleLoader, CreateBuiltinFunction,
  CreateNonEnumerableDataPropertyOrThrow, JSStringValue, ThrowCompletion, Value,
} from "@engine262/engine262";
import * as engine from "@engine262/engine262";
import { createConsole } from "@engine262/engine262/inspector";

import type { SpecExample } from "../playground/devtools/spec-tree/examples/types.mts";

// The general playground can also be built against upstream engine262.
// These optional observation APIs belong to the runtime-types fork.
interface ExampleHost {
  TypeOrigins?(value: object): readonly { name?: string }[];
  ProduceArtifact?(entry: unknown): { semantics: string } | undefined;
  ReadArtifact?(artifact: { semantics: string }, resolve: () => undefined, realm: ManagedRealm): Map<string, unknown> | undefined;
}
const host = engine as ExampleHost;

export interface RunResult {
  completionType: string;
  errorText?: string;
  errorKind?: string;
  output: string;
}

/** Each run has its own global bindings, metadata declarations and module cache.
 * Run serially within a worker because engine262 keeps one surrounding agent. */
export async function runExample(
  example: Pick<SpecExample, "code" | "mode" | "features" | "limits" | "inspect">,
  diagnosticRule?: (error: unknown) => string | undefined,
): Promise<RunResult> {
  const features = ["runtime-types", ...(example.features ?? [])];
  const agent = new Agent({ features });
  setSurroundingAgent(agent);
  const realm = new ManagedRealm({ resolverCache: new ModuleCache(), ...example.limits });
  if (features.includes("virtual-module-loader")) {
    // Only the virtual modules defined by this example are available.
    const virtualModuleSourceCache = new Map<string, string>();
    agent.hostDefinedOptions.hostHooks ??= {};
    const builtinLoader = createBuiltinModuleLoader({
      loadBuiltinModule(moduleRequest, _realm, callback) {
        const source = virtualModuleSourceCache.get(moduleRequest.Specifier);
        if (source !== undefined) {
          callback(source);
          return;
        }
        // Match the worker's error object so DevTools can render a description.
        callback(Throw.Error(`No virtual module found for specifier ${moduleRequest.Specifier}. Define one with defineModule(${JSON.stringify(moduleRequest.Specifier)}, source).`) as never);
      },
    });
    // The playground also accepts `"./jsx.js"` for a snippet named `jsx.js`.
    const snippetLoader: typeof builtinLoader = (referrer, moduleRequest, hostDefined, finish, suggestError) => {
      const asked = moduleRequest.Specifier;
      const stripped = asked.replace(/^\.\//, "");
      if (stripped !== asked && virtualModuleSourceCache.has(stripped)) {
        builtinLoader(referrer, { ...moduleRequest, Specifier: stripped }, hostDefined, finish, suggestError);
        return;
      }
      finish(undefined);
    };
    agent.hostDefinedOptions.hostHooks.HostLoadImportedModule = composeModuleLoaders([snippetLoader, builtinLoader]);
    const pop = realm.pushTopContext();
    const defineModule = CreateBuiltinFunction(
      function* defineModule([specifier, source]) {
        if (!(specifier instanceof JSStringValue) || !(source instanceof JSStringValue)) {
          return Throw.TypeError("defineModule expects two strings");
        }
        virtualModuleSourceCache.set(specifier.stringValue(), source.stringValue());
        // Parsing may have looked up a macro before defineModule ran.
        // Discard any cached miss and any prior compilation of the source.
        realm.HostDefined.resolverCache?.clear();
        return Value.undefined;
      },
      2,
      "defineModule",
      [],
    );
    CreateNonEnumerableDataPropertyOrThrow(realm.GlobalObject, Value("defineModule"), defineModule);
    pop?.();
  }
  const output: string[] = [];
  createConsole(realm, {
    default(_method, args) {
      output.push(args.map((arg) => inspect(arg)).join(" "));
    },
  });
  let completion;
  let entry;
  if (example.mode === "module") {
    const done = Promise.withResolvers<ValueCompletion<PromiseObject>>();
    if (example.inspect === "artifact") {
      // Retain the exact linked module that produced this run's exports.
      const compiled = realm.compileModule(example.code, { specifier: "example.mjs" });
      if (compiled.Type === "throw") {
        done.resolve(compiled);
      } else {
        entry = compiled.Value;
        realm.evaluateModule(entry, "example.mjs", done.resolve);
      }
    } else {
      realm.evaluateModule(example.code, "example.mjs", done.resolve);
    }
    // The callback can return the evaluation promise directly or wrapped
    // in a completion. A rejected promise is an example failure too.
    const settled = EnsureCompletion(await done.promise);
    completion = settled.Type === "normal" && settled.Value.PromiseState === "rejected"
      ? ThrowCompletion(settled.Value.PromiseResult!)
      : settled;
  } else {
    completion = EnsureCompletion(realm.evaluateScriptSkipDebugger(example.code));
  }
  let errorText: string | undefined;
  let errorKind: string | undefined;
  if (completion.Type === "throw") {
    // A syntax error in an outdated snippet must not pass for the type
    // error it was written to demonstrate. Avoid reading user properties.
    const error = completion.Value;
    errorKind = diagnosticRule?.(error) ??
      (error instanceof ObjectValue && "Prototype" in error
        ? (["SyntaxError", "TypeError", "RangeError"] as const).find(
            (name) => error.Prototype === realm.Intrinsics[`%${name}.prototype%`],
          )
        : undefined);
    const pop = realm.pushTopContext();
    try {
      errorText = inspect(error);
    } finally {
      pop?.();
    }
  } else if (example.inspect === "origins") {
    if (!host.TypeOrigins) throw new Error("TypeOrigins requires the runtime-types engine");
    const names = host.TypeOrigins(completion.Value).map(origin => origin.name).sort();
    output.push("Host origins: " + names.join(", "));
  } else if (example.inspect === "artifact") {
    if (!entry || !host.ProduceArtifact || !host.ReadArtifact) {
      throw new Error("Expansion artifacts require a module and the runtime-types engine");
    }
    const artifact = host.ProduceArtifact(entry);
    if (!artifact) throw new Error("Could not produce an expansion artifact");
    const wire = JSON.parse(JSON.stringify(artifact));
    const restored = host.ReadArtifact(wire, () => undefined, realm);
    if (!restored) throw new Error("Could not read this module's expansion artifact");
    const stale = host.ReadArtifact({ ...wire, semantics: "outdated" }, () => undefined, realm);
    output.push("Host restored: " + [...restored.keys()].sort().join(", "));
    output.push("Host accepted stale semantics: " + (stale !== undefined));
  }
  return { completionType: completion.Type, errorKind, errorText, output: output.join("\n") };
}
