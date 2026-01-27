# my-beads Plugin

OpenCode plugin that simulates a software team using beads (bd) for task management.

## Development

```bash
# Install dependencies
bun install

# Type check
bun run typecheck
```

## Project Structure

```
my-beads/
├── src/
│   ├── index.ts          # Plugin entry point
│   └── agents/           # Agent definitions
│       ├── index.ts      # Agent loader
│       ├── lead.md       # Lead agent (Architect)
│       ├── developer.md  # Developer agent (Engineer)
│       └── reviewer.md   # Reviewer agent (QA)
├── docs/
│   ├── BEADS_CLI.md      # bd command reference
│   └── WORKFLOW.md       # Team workflow protocol
└── package.json
```

## Testing Locally

Link the plugin to OpenCode:

```bash
cd ~/.config/opencode/plugins
ln -s /path/to/my-beads my-beads
```

Then restart OpenCode to load the plugin.
