import type { PermissionResult } from "../types";
import type { CommandEvaluator } from "./base";

/**
 * Evaluates fd commands for safety
 *
 * Detects potentially dangerous fd usage patterns:
 * - Commands with --exec, --exec-batch, -x, or -X flags
 * - Commands with shell metacharacters (pipes, redirects, etc.)
 */
export class FdEvaluator implements CommandEvaluator {
  readonly name = "fd";

  private readonly FD_PATTERN = /\bfd\b/;
  private readonly EXEC_PATTERN = /(--exec(-batch)?|\s-[xX]\b)/;
  private readonly META_PATTERN = /[|;&`$()><]/;

  evaluate(command: string): PermissionResult {
    const hasFd = this.FD_PATTERN.test(command);
    const hasExec = this.EXEC_PATTERN.test(command);
    const hasMeta = this.META_PATTERN.test(command);

    if (hasFd && (hasExec || hasMeta)) {
      return {
        decision: "ask",
        reason: "fd with exec or shell metacharacters detected; please review",
      };
    }

    if (hasFd) {
      return {
        decision: "allow",
        reason: "Safe fd invocation",
      };
    }

    // Not an fd command, pass through
    return {
      decision: null,
      reason: null,
    };
  }
}
