import { describe, test, expect } from "bun:test";
import { FdEvaluator } from "./fd";

describe("FdEvaluator", () => {
  const evaluator = new FdEvaluator();

  describe("safe fd commands", () => {
    test("allows simple fd command", () => {
      const result = evaluator.evaluate("fd .txt");
      expect(result.decision).toBe("allow");
      expect(result.reason).toBe("Safe fd invocation");
    });

    test("allows fd with extension flag", () => {
      const result = evaluator.evaluate("fd -e rs");
      expect(result.decision).toBe("allow");
    });

    test("allows fd with depth limit", () => {
      const result = evaluator.evaluate("fd pattern -d 3");
      expect(result.decision).toBe("allow");
    });

    test("allows fd with type flag", () => {
      const result = evaluator.evaluate('fd -t f "*.log"');
      expect(result.decision).toBe("allow");
    });
  });

  describe("dangerous fd commands with exec flags", () => {
    test("asks for fd with --exec flag", () => {
      const result = evaluator.evaluate("fd .txt --exec rm");
      expect(result.decision).toBe("ask");
      expect(result.reason).toBe(
        "fd with exec or shell metacharacters detected; please review",
      );
    });

    test("asks for fd with --exec-batch flag", () => {
      const result = evaluator.evaluate("fd .txt --exec-batch cat");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with -x flag", () => {
      const result = evaluator.evaluate("fd .txt -x rm");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with uppercase -X flag", () => {
      const result = evaluator.evaluate("fd .txt -X rm");
      expect(result.decision).toBe("ask");
    });
  });

  describe("dangerous fd commands with shell metacharacters", () => {
    test("asks for fd with pipe", () => {
      const result = evaluator.evaluate("fd .txt | xargs rm");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with semicolon", () => {
      const result = evaluator.evaluate("fd .txt; rm file");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with ampersand", () => {
      const result = evaluator.evaluate("fd .txt && rm file");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with redirect", () => {
      const result = evaluator.evaluate("fd .txt > output.txt");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with backticks", () => {
      const result = evaluator.evaluate("fd .txt `whoami`");
      expect(result.decision).toBe("ask");
    });

    test("asks for fd with dollar sign command substitution", () => {
      const result = evaluator.evaluate("fd .txt $(whoami)");
      expect(result.decision).toBe("ask");
    });
  });

  describe("non-fd commands", () => {
    test("passes through non-fd command", () => {
      const result = evaluator.evaluate("ls -la");
      expect(result.decision).toBeNull();
      expect(result.reason).toBeNull();
    });

    test("does not match fdisk command", () => {
      const result = evaluator.evaluate("fdisk -l");
      expect(result.decision).toBeNull();
    });

    test("passes through git command", () => {
      const result = evaluator.evaluate("git status");
      expect(result.decision).toBeNull();
    });
  });
});
