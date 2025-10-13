/**
 * Input structure received from Claude Code's PreToolUse hook
 */
export interface HookInput {
  session_id: string;
  transcript_path: string;
  cwd: string;
  hook_event_name: string;
  tool_name: string;
  tool_input: Record<string, unknown>;
}

/**
 * Permission decision for a command
 */
export type PermissionDecision = "allow" | "deny" | "ask";

/**
 * Hook-specific output structure
 */
export interface HookSpecificOutput {
  hookEventName: "PreToolUse";
  permissionDecision?: PermissionDecision;
  permissionDecisionReason?: string;
}

/**
 * Output structure sent back to Claude Code
 */
export interface HookOutput {
  hookSpecificOutput: HookSpecificOutput;
}

/**
 * Internal permission decision with optional reason
 */
export interface PermissionResult {
  decision: PermissionDecision | null;
  reason: string | null;
}
