#!/usr/bin/env bun

import type { HookInput, HookOutput } from "./types";
import { EvaluatorRegistry } from "./evaluators/base";
import { FdEvaluator } from "./evaluators/fd";

/**
 * Process hook input and generate output
 */
function processHookInput(input: HookInput): HookOutput {
  // Initialize evaluator registry with fd evaluator
  const registry = new EvaluatorRegistry();
  registry.register(new FdEvaluator());

  // Only evaluate Bash tool commands
  if (input.tool_name === "Bash") {
    const command = (input.tool_input.command as string) || "";
    const result = registry.evaluate(command);

    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        ...(result.decision && { permissionDecision: result.decision }),
        ...(result.reason && { permissionDecisionReason: result.reason }),
      },
    };
  }

  // For non-Bash tools, pass through without decision
  return {
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
    },
  };
}

/**
 * Main entry point - reads JSON from stdin, processes, outputs JSON to stdout
 */
async function main() {
  try {
    // Read all input from stdin
    const input = await Bun.stdin.text();

    // Parse JSON input
    let hookInput: HookInput;
    try {
      hookInput = JSON.parse(input);
    } catch {
      console.error("Error: Invalid JSON input");
      process.exit(1);
    }

    // Process and output result
    const output = processHookInput(hookInput);
    console.log(JSON.stringify(output));
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

// Run main if this is the entry point
if (import.meta.main) {
  await main();
}

// Export for testing
export { processHookInput };
