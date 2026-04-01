import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { startReviewServer, getReviewHtml, handleReviewServerReady, runGitDiff } from '@plannotator/sdk';

const REVIEW_CODE_DESCRIPTION = `
Open a browser UI for reviewing uncommitted changes. Starts a local diff server so the user can review, approve or reject, and leave feedback.

IMPORTANT:
- Opens a browser window and interrupts the user's flow
- Confirm first (using question tool) unless the user explicitly requested it or is clearly awaiting it
- This is a human review step, not an agent review

Use this tool when:
- The user asks to review uncommitted changes in a browser UI
- The user asks to open or start the review UI
- The user is clearly awaiting manual review

Do NOT use this tool when:
- The user has not agreed to opening a browser window
- The review should happen in chat
- A chat summary or diff review is enough
- There are no uncommitted changes

Examples:
- "Open the review UI" → USE
- "Start the manual code review" → USE
- "Let me review the code" → USE
- "Review these changes yourself" → DO NOT use
- "Summarize the diff in chat" → DO NOT use
`;

export const createReviewCodeTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {};

  const argsSchema = z.object(argTypes);

  return {
    description: REVIEW_CODE_DESCRIPTION,
    args: argTypes,
    execute: async (_args: z.infer<typeof argsSchema>) => {
      const diff = await runGitDiff('uncommitted');
      const server = await startReviewServer({
        origin: 'opencode',
        gitRef: 'uncommitted',
        diffType: 'uncommitted',
        sharingEnabled: false,
        opencodeClient: client,
        error: diff.error,
        rawPatch: diff.patch,
        htmlContent: getReviewHtml(),
        onReady: handleReviewServerReady,
      });

      const decision = await server.waitForDecision();

      server.stop();

      if (decision.approved) {
        return decision.feedback
          ? `Code review approved with feedback:\n\n${decision.feedback}`
          : 'Code review approved!';
      }

      return decision.feedback ? `Code review rejected. Feedback:\n\n${decision.feedback}` : 'Code review rejected.';
    },
  };
};
