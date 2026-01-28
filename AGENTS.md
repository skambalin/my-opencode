# my-opencode Plugin

OpenCode plugin that simulates a software development team.

## Development

```bash
# Install dependencies
bun install

# Type check
bun run check-types
```

## Project Structure

```
my-opencode/
├── src/
│   ├── index.ts          # Plugin entry point
│   └── agents/           # Agent definitions
│       ├── index.ts      # Agent loader
│       └── some-agent.md # Custom agent definition
├── docs/
└── package.json
```

## Installation

Add the plugin to your `~/.config/opencode/opencode.json` file:

```json
{
  "plugin": [
    "/absolute/path/to/my-opencode"
  ]
}
```

Then restart OpenCode to load the plugin.
