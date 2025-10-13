# `fd` Command Evaluator

The `fd` command evaluator analyzes `fd` command invocations to ensure safe
usage patterns. It detects potentially dangerous constructs such as executing
commands on search results or using shell metacharacters that could lead to
unintended consequences.

Note: this does not ever deny execution, it only requests user approval for
potentially unsafe commands. Users must still evaluate commands that cannot
be auto-approved.

- **`allow`**: Safe `fd` command - execution proceeds automatically
- **`ask`**: Potentially dangerous pattern detected - user approval required
- **No decision**: Non-fd commands pass through without intervention

## Safety Rules

These rules are primarily concerned with the potential for running other
commands or writing output. They do not prevent access to any files, including
those higher up the directory tree.

### Safe Patterns (Auto-allowed)

```bash
fd .txt                    # Simple search
fd -e rs                   # Search by extension
fd pattern -d 3            # Search with depth limit
fd -t f "*.log"            # Search by file type
```

### Dangerous Patterns (Require Approval)

```bash
fd .txt --exec rm          # Execute command on results
fd .txt -x cat             # Short exec flag
fd .txt | xargs rm         # Pipe to another command
fd .txt && echo done       # Command chaining
fd .txt > results.txt      # Output redirection
fd .txt; rm file           # Command separation
fd $(whoami)               # Command substitution
```

### Detection Logic

The hook detects potentially dangerous patterns using regex:

- **Word boundary match**: `\bfd\b` (excludes "fdisk", etc.)
- **Exec flags**: `--exec`, `--exec-batch`, `-x`, `-X`
- **Shell metacharacters**: `|`, `;`, `&`, `` ` ``, `$`, `(`, `)`, `>`, `<`
