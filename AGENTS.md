# my-beads Plugin

OpenCode plugin that simulates a software team using beads (bd) for task management.

## Development

```bash
# Install dependencies
bun install

# Type check
bun run check-types
```

## Project Structure

```
my-beads/
├── src/
│   ├── index.ts          # Plugin entry point
│   └── agents/           # Agent definitions
│       ├── index.ts      # Agent loader
│       └── some-agent.md # Custom agent definition
├── docs/
│   ├── BEADS_CLI.md      # bd command reference
└── package.json
```

## Installation

Add the plugin to your `~/.config/opencode/opencode.json` file:

```json
{
  "plugin": [
    "/absolute/path/to/my-beads"
  ]
}
```

Then restart OpenCode to load the plugin.
