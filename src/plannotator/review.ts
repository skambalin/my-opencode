import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import {
  startReviewServer,
  getReviewHtml,
  handleReviewServerReady,
  runGitDiffWithContext,
  loadConfig,
  resolveDefaultDiffType,
  getGitContext,
} from '@plannotator/sdk';

const REVIEW_CODE_DESCRIPTION = `
Review uncommitted code changes with the user. Opens an interactive UI where the user can inspect diffs, approve or reject, and leave feedback on the changes.

IMPORTANT:
- Opens an external UI and interrupts the user's flow
- Confirm first (using question tool) unless the user explicitly requested it or is clearly awaiting it
- This is a human review step, not an agent review
- ALWAYS offer this tool as an option when asking user to approve code changes

Use this tool when:
- The user asks to review uncommitted code changes (git diff)
- The user asks to open or start the code review UI
- Code changes are ready for manual review (user-requested or after completing implementation)

Do NOT use this tool when:
- The user has not agreed to opening an external UI
- The review should happen in chat
- A chat summary or diff review is enough
- There are no uncommitted changes
- The user wants to review a document, spec, or plan (use review_annotate instead)

Examples:
- "Open the review UI" → USE
- "Start the manual code review" → USE
- "Let me review the code changes" → USE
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
      const config = loadConfig();
      const userDiffType = resolveDefaultDiffType(config);
      const gitContext = await getGitContext();
      const diffResult = await runGitDiffWithContext(userDiffType, gitContext, {
        hideWhitespace: config.diffOptions?.hideWhitespace ?? false,
      });

      const server = await startReviewServer({
        origin: 'opencode',
        gitRef: diffResult.label,
        diffType: userDiffType,
        gitContext,
        sharingEnabled: false,
        opencodeClient: client,
        error: diffResult.error,
        rawPatch: diffResult.patch,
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

      if (decision.feedback) {
        return `Code review rejected with feedback:\n\n${decision.feedback}`;
      }

      return 'Code review closed without a decision or feedback.';
    },
  };
};
