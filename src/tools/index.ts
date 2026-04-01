import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { createSessionsCreateTool } from './sessions';
import { createReviewCodeTool } from '../plannotator';

export const createTools = (input: PluginInput): Record<string, ToolDefinition> => ({
  session_create: createSessionsCreateTool(input.client),
  review_code: createReviewCodeTool(input.client),
});
