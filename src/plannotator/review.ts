import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { startReviewServer, getReviewHtml, handleReviewServerReady, runGitDiff } from '@plannotator/sdk';

const REVIEW_CODE_DESCRIPTION =
  'Opens a browser-based code review UI for uncommitted changes. Launches a local server with a diff viewer where the user can approve or reject changes and leave feedback.';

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
