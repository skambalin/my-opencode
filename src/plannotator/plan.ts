import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import {
  startPlannotatorServer,
  getPlanHtml,
  handleServerReady,
  isAbsoluteMarkdownPath,
  resolveMarkdownFile,
} from '@plannotator/sdk';

const REVIEW_PLAN_DESCRIPTION = `
Review a plan with the user. Opens an interactive UI where the user can annotate, approve, or reject the plan with feedback.

IMPORTANT:
- Opens an external UI and interrupts the user's flow
- Confirm first (using question tool) unless the user explicitly requested it or is clearly awaiting it
- This is a human review step for plan approval

Use this tool when:
- You need user approval on a plan before proceeding with implementation
- The user asks to review a plan in the visual UI

Do NOT use this tool when:
- The user has not agreed to opening an external UI
- The user wants to review code changes (use review_code instead)
- The user wants to annotate a document (use review_annotate instead)
`;

export const createReviewPlanTool = (_client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    content: z.string().describe('The plan to review — either markdown text or an absolute path to a .md file'),
  };

  const argsSchema = z.object(argTypes);

  return {
    description: REVIEW_PLAN_DESCRIPTION,
    args: argTypes,
    execute: async (args: z.infer<typeof argsSchema>) => {
      let planContent: string;

      if (isAbsoluteMarkdownPath(args.content)) {
        const result = resolveMarkdownFile(args.content, process.cwd());

        if (result.kind === 'not_found') {
          return `Error: File not found: ${result.input}. Check the path and try again.`;
        }

        if (result.kind === 'ambiguous') {
          return `Error: Ambiguous file path "${result.input}". Multiple matches found:\n${result.matches.map((m) => `  - ${m}`).join('\n')}`;
        }

        planContent = await Bun.file(result.path).text();
      } else {
        planContent = args.content;
      }

      if (!planContent.trim()) {
        return 'Error: Plan content is empty. Write your plan first, then call review_plan.';
      }

      const server = await startPlannotatorServer({
        plan: planContent,
        origin: 'opencode',
        sharingEnabled: false,
        htmlContent: getPlanHtml(),
        onReady: handleServerReady,
      });

      const decision = await server.waitForDecision();

      server.stop();

      if (decision.approved) {
        return decision.feedback ? `Plan approved with notes:\n\n${decision.feedback}` : 'Plan approved!';
      }

      return decision.feedback ? `Plan rejected. Feedback:\n\n${decision.feedback}` : 'Plan rejected.';
    },
  };
};
