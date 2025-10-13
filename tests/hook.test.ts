import { describe, test, expect } from "bun:test";
import { processHookInput } from "../src/index";
import type { HookInput } from "../src/types";

const makeHookInput = (
  toolName: string,
  toolInput: Record<string, unknown>,
): HookInput => ({
  session_id: "test123",
  transcript_path: "/tmp/transcript.jsonl",
  cwd: "/tmp",
  hook_event_name: "PreToolUse",
  tool_name: toolName,
  tool_input: toolInput,
});

describe("processHookInput", () => {
  describe("Bash tool with fd commands", () => {
    test("allows safe fd command", () => {
      const input = makeHookInput("Bash", { command: "fd .rs" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.hookEventName).toBe("PreToolUse");
      expect(output.hookSpecificOutput.permissionDecision).toBe("allow");
      expect(output.hookSpecificOutput.permissionDecisionReason).toBe(
        "Safe fd invocation",
      );
    });

    test("asks for unsafe fd command with exec", () => {
      const input = makeHookInput("Bash", { command: "fd .rs --exec rm" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBe("ask");
      expect(output.hookSpecificOutput.permissionDecisionReason).toContain(
        "fd with exec or shell metacharacters detected",
      );
    });

    test("asks for fd with pipe", () => {
      const input = makeHookInput("Bash", { command: "fd .txt | xargs cat" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBe("ask");
    });
  });

  describe("Bash tool with non-fd commands", () => {
    test("passes through non-fd bash command", () => {
      const input = makeHookInput("Bash", { command: "ls -la" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.hookEventName).toBe("PreToolUse");
      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
      expect(
        output.hookSpecificOutput.permissionDecisionReason,
      ).toBeUndefined();
    });

    test("handles empty command", () => {
      const input = makeHookInput("Bash", {});
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
    });

    test("handles command field with empty string", () => {
      const input = makeHookInput("Bash", { command: "" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
    });
  });

  describe("non-Bash tools", () => {
    test("passes through Read tool", () => {
      const input = makeHookInput("Read", { file_path: "/some/path" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.hookEventName).toBe("PreToolUse");
      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
    });

    test("passes through Write tool", () => {
      const input = makeHookInput("Write", {
        file_path: "/some/path",
        content: "test",
      });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
    });

    test("passes through Grep tool", () => {
      const input = makeHookInput("Grep", { pattern: "test" });
      const output = processHookInput(input);

      expect(output.hookSpecificOutput.permissionDecision).toBeUndefined();
    });
  });

  describe("JSON structure validation", () => {
    test("outputs correct camelCase field names", () => {
      const input = makeHookInput("Bash", { command: "fd .txt" });
      const output = processHookInput(input);
      const json = JSON.stringify(output);
      const parsed = JSON.parse(json);

      expect(parsed.hookSpecificOutput.hookEventName).toBe("PreToolUse");
      expect(parsed.hookSpecificOutput.permissionDecision).toBe("allow");
      expect(parsed.hookSpecificOutput.permissionDecisionReason).toBe(
        "Safe fd invocation",
      );
    });

    test("omits undefined fields from JSON", () => {
      const input = makeHookInput("Read", { file_path: "/path" });
      const output = processHookInput(input);
      const json = JSON.stringify(output);

      expect(json).toContain("hookEventName");
      expect(json).not.toContain("permissionDecision");
      expect(json).not.toContain("permissionDecisionReason");
    });
  });
});
