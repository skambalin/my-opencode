# Contributing

Thank you for your interest in contributing to the my-opencode plugin!

## Commit Message Format

This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `build`: Changes that affect the build system or external dependencies
- `ci`: Changes to CI configuration files and scripts
- `chore`: Other changes that don't modify src or test files
- `revert`: Reverts a previous commit

### Examples

```bash
feat: add new agent for task management
fix(api): resolve authentication timeout issue
docs: update installation instructions
feat(agents)!: breaking change in agent interface
```

### Breaking Changes

Indicate breaking changes by adding `!` after the type/scope or by adding `BREAKING CHANGE:` to the footer:

```bash
feat!: remove deprecated API endpoint

feat(api)!: send an email to the customer when a product is shipped

BREAKING CHANGE: use JavaScript features not available in Node 6
```

## Pull Request Guidelines

### Before Submitting

1. Ensure your commit messages follow the format above
2. Run tests: `bun run check-types`
3. Make sure your code is clean and well-documented

### PR Description

Include a clear description of:

- What changes you've made
- Why these changes are needed
- Any breaking changes or migration notes
- Related issues (using `#issue-number`)

### Review Process

- Maintainers will review your PR
- Address any feedback or requested changes
- Once approved, your PR will be merged

## Extension Points

### Adding New Agents

1. Create a new markdown file in `src/agents/`
2. Add YAML frontmatter with required fields
3. Write the agent's system prompt in markdown
4. Agent is automatically loaded on next plugin initialization

### Adding New Skills

1. Create a new directory in `src/skills/` with the skill name
2. Add a `SKILL.md` file with YAML frontmatter and markdown content
3. Skills are automatically discovered and available on next plugin load

### Adding New Tools

1. Create a new tool function in `src/tools/`
2. Export from `src/tools/index.ts`
3. Register in the `createTools` return object

### Modifying Hooks

Update the hook implementations in `src/index.ts`:

- Add custom logic to `config` hook for agent transformation
- Implement `event` handling for lifecycle events
- Use `experimental.chat.system.transform` for prompt modifications

Thank you for your contribution!
