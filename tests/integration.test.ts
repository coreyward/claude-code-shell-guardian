import { describe, test, expect } from "bun:test";
import { spawn } from "bun";
import { resolve } from "path";

const BIN_PATH = resolve(import.meta.dir, "../src/index");

/**
 * Helper to create hook input JSON
 */
function makeHookInput(toolName: string, toolInput: string): string {
  return JSON.stringify({
    session_id: "test123",
    transcript_path: "/tmp/transcript.jsonl",
    cwd: "/tmp",
    hook_event_name: "PreToolUse",
    tool_name: toolName,
    tool_input: JSON.parse(toolInput),
  });
}

/**
 * Helper to run the hook binary with stdin input
 */
async function runHook(input: string): Promise<{
  stdout: string;
  stderr: string;
  exitCode: number | null;
}> {
  const proc = spawn({
    cmd: ["bun", "run", BIN_PATH],
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });

  proc.stdin.write(input);
  await proc.stdin.end();

  const stdout = await proc.stdout.text();
  const stderr = await proc.stderr.text();
  const exitCode = await proc.exited;

  return { stdout, stderr, exitCode };
}

describe("Integration tests", () => {
  describe("safe fd commands", () => {
    test("allows simple fd command", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("PreToolUse");
      expect(stdout).toContain("allow");
      expect(stdout).toContain("Safe fd invocation");
    });

    test("allows fd with extension flag", async () => {
      const input = makeHookInput("Bash", '{"command": "fd -e rs"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("allow");
    });
  });

  describe("unsafe fd commands", () => {
    test("asks for fd with --exec flag", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt --exec rm"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("PreToolUse");
      expect(stdout).toContain("ask");
      expect(stdout).toContain("fd with exec or shell metacharacters detected");
    });

    test("asks for fd with --exec-batch flag", async () => {
      const input = makeHookInput(
        "Bash",
        '{"command": "fd .txt --exec-batch cat"}',
      );
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with -x flag", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt -x cat"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with -X flag", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt -X cat"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with pipe", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt | xargs cat"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with semicolon", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt; echo done"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with ampersand", async () => {
      const input = makeHookInput(
        "Bash",
        '{"command": "fd .txt && echo done"}',
      );
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with redirect", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt > output"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with backticks", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt `whoami`"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });

    test("asks for fd with dollar subshell", async () => {
      const input = makeHookInput("Bash", '{"command": "fd .txt $(whoami)"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("ask");
    });
  });

  describe("non-fd commands", () => {
    test("passes through non-fd bash command", async () => {
      const input = makeHookInput("Bash", '{"command": "ls -la"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("PreToolUse");
      expect(stdout).not.toContain("permissionDecision");
    });

    test("does not detect fdisk as fd", async () => {
      const input = makeHookInput("Bash", '{"command": "fdisk -l"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).not.toContain("permissionDecision");
    });
  });

  describe("non-Bash tools", () => {
    test("passes through Read tool", async () => {
      const input = makeHookInput("Read", '{"file_path": "/some/path"}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("PreToolUse");
      expect(stdout).not.toContain("permissionDecision");
    });

    test("passes through Write tool", async () => {
      const input = makeHookInput(
        "Write",
        '{"file_path": "/path", "content": "test"}',
      );
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).not.toContain("permissionDecision");
    });
  });

  describe("error handling", () => {
    test("handles invalid JSON input", async () => {
      const { stderr, exitCode } = await runHook("not valid json");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Invalid JSON input");
    });

    test("handles empty input", async () => {
      const { stderr, exitCode } = await runHook("");

      expect(exitCode).toBe(1);
      expect(stderr).toContain("Invalid JSON input");
    });
  });

  describe("edge cases", () => {
    test("handles Bash tool without command field", async () => {
      const input = makeHookInput("Bash", "{}");
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).toContain("PreToolUse");
      expect(stdout).not.toContain("permissionDecision");
    });

    test("handles command with empty string", async () => {
      const input = makeHookInput("Bash", '{"command": ""}');
      const { stdout, exitCode } = await runHook(input);

      expect(exitCode).toBe(0);
      expect(stdout).not.toContain("permissionDecision");
    });
  });
});
