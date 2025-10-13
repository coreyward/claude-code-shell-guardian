import type { PermissionResult } from "../types";

/**
 * Base interface for command evaluators
 *
 * This allows for extensibility - new evaluators can be added
 * to check different shell commands or patterns in the future.
 */
export interface CommandEvaluator {
  /**
   * Name of the evaluator (e.g., "fd", "git", "rm")
   */
  readonly name: string;

  /**
   * Evaluates a command and returns a permission decision
   * @param command - The command string to evaluate
   * @returns Permission result with decision and reason
   */
  evaluate(command: string): PermissionResult;
}

/**
 * Registry for managing command evaluators
 */
export class EvaluatorRegistry {
  private evaluators: CommandEvaluator[] = [];

  /**
   * Register a new command evaluator
   */
  register(evaluator: CommandEvaluator): void {
    this.evaluators.push(evaluator);
  }

  /**
   * Evaluate a command against all registered evaluators
   * Returns the first non-null decision, or null if all pass
   */
  evaluate(command: string): PermissionResult {
    for (const evaluator of this.evaluators) {
      const result = evaluator.evaluate(command);
      if (result.decision !== null) {
        return result;
      }
    }
    return { decision: null, reason: null };
  }
}
