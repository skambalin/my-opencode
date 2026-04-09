import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { startAnnotateServer, getPlanHtml, handleAnnotateServerReady, resolveMarkdownFile } from '@plannotator/sdk';

const REVIEW_ANNOTATE_DESCRIPTION = `
Annotate and review a document with the user. Opens an interactive UI where the user can highlight, comment, and submit structured feedback on specs, architecture designs, plans, or other markdown content.

IMPORTANT:
- Opens an external UI and interrupts the user's flow
- Confirm first (using question tool) unless the user explicitly requested it or is clearly awaiting it
- This is a collaborative step — the agent presents a document for the user to annotate and provide feedback
- ALWAYS offer this tool as an option when asking user to approve or review documents

Use this tool when:
- You need user feedback or annotations on a spec, plan, or design document before proceeding
- The user asks to annotate, review, or leave inline comments on a document
- The user explicitly requests the annotation or feedback UI

Do NOT use this tool when:
- The user has not agreed to opening an external UI
- Feedback can be gathered through chat conversation
- The agent should review the document itself
- The user wants to review code changes or diffs (use review_code instead)

Examples:
- "Let me annotate this for you" → USE
- "Let me review the plan before you start" → USE
- "Get my feedback on the architecture doc" → USE
- "Open the review UI for this spec" → USE
- "Review this yourself" → DO NOT use
- "Summarize the document in chat" → DO NOT use
`;

export const createReviewAnnotateTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    filePath: z
      .string()
      .optional()
      .describe(
        'Path to a markdown file to annotate. When used with content, serves as a display label for the content in the UI',
      ),
    content: z.string().optional().describe('Markdown content to annotate directly'),
  };

  const argsSchema = z.object(argTypes);

  return {
    description: REVIEW_ANNOTATE_DESCRIPTION,
    args: argTypes,
    execute: async (args: z.infer<typeof argsSchema>) => {
      let markdown: string;
      let displayPath: string;

      if (args.content) {
        markdown = args.content;
        displayPath = args.filePath ?? 'inline content';
      } else if (args.filePath) {
        const result = resolveMarkdownFile(args.filePath, process.cwd());

        if (result.kind === 'not_found') {
          return `File not found: ${result.input}`;
        }

        if (result.kind === 'ambiguous') {
          return `Ambiguous file path "${result.input}". Multiple matches found:\n${result.matches.map((m) => `  - ${m}`).join('\n')}`;
        }

        markdown = await Bun.file(result.path).text();
        displayPath = result.path;
      } else {
        return 'Either "filePath" or "content" must be provided.';
      }

      const server = await startAnnotateServer({
        markdown,
        filePath: displayPath,
        origin: 'opencode',
        sharingEnabled: false,
        htmlContent: getPlanHtml(),
        onReady: handleAnnotateServerReady,
      });

      const decision = await server.waitForDecision();

      server.stop();

      return decision.feedback || 'No corrections needed - everything looks good.';
    },
  };
};
