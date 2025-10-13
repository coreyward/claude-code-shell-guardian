# Claude Code Shell Guardian

This tool is designed to be used as a Claude Code `PreToolUse` hook. It provides
safety checks for bash commands, allowing them to be executed only if they pass
certain heuristics.

## Supported Commands

## `fd` ([Docs](./src/evaluators/fd.docs.md))

- **Allows** read-only `fd` usage (simple searches)
- **Asks for approval** when `fd` is used with:
  - Execute flags (`--exec`, `--exec-batch`, `-x`, `-X`)
  - Shell metacharacters (pipes, redirects, command substitution, etc.)

## Installation & Setup

Clone the repository and install dependencies:

```bash
bun install
```

Make any changes you'd like, then build the project:

```bash
bun build
```

Configure Claude Code to use this hook by adding it to your settings:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "/path/to/claude-shell-guardian/build/claude-shell-guardian",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

## How It Works

The hook receives JSON input from Claude Code containing tool invocation details and responds with a permission decision. See the [main README](../README.md) for detailed information on the input/output format and safety rules.

## Architecture

The TypeScript implementation is designed for extensibility:

```
src/
├── index.ts              # Main entry point, stdin/stdout handling
├── types.ts              # TypeScript type definitions
└── evaluators/
    ├── base.ts           # Base evaluator interface and registry
    └── fd.ts             # fd command safety evaluator
tests/
├── fd.test.ts            # Unit tests for fd evaluator
├── hook.test.ts          # Unit tests for hook processing
└── integration.test.ts   # End-to-end integration tests
package.json
tsconfig.json
README.md
```

### Extensibility

To add support for evaluating other shell commands:

1. Create a new evaluator implementing the `CommandEvaluator` interface in `src/evaluators/`
2. Register it in `src/index.ts` using `registry.register(new YourEvaluator())`

Example:

```typescript
import type { CommandEvaluator } from "./base.ts";
import type { PermissionResult } from "../types.ts";

export class RmEvaluator implements CommandEvaluator {
  readonly name = "rm";

  evaluate(command: string): PermissionResult {
    if (/\brm\b.*-rf/.test(command)) {
      return {
        decision: "ask",
        reason: "Recursive force deletion detected",
      };
    }
    return { decision: null, reason: null };
  }
}
```

## Testing

Run the test suite:

```bash
bun test
```

Run tests in watch mode:

```bash
bun test --watch
```

The test suite includes:
- **Unit tests** for the fd evaluator logic
- **Hook processing tests** for input/output handling
- **Integration tests** testing end-to-end stdin/stdout behavior

## Development

Key files:

- `src/index.ts`: Main CLI entry point, handles stdin/stdout
- `src/types.ts`: TypeScript type definitions for hook I/O
- `src/evaluators/base.ts`: Base evaluator interface and registry pattern
- `src/evaluators/fd.ts`: fd command safety logic

## License

©2025 Corey Ward. Available for use under the MIT license.
