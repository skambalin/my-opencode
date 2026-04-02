import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { createSessionsCreateTool } from './sessions';
import { createReviewCodeTool, createReviewAnnotateTool, createReviewPlanTool } from '../plannotator';

export type ToolName = keyof ReturnType<typeof createTools>;

export const primaryTools: ToolName[] = ['session_create', 'review_code', 'review_annotate', 'review_plan'];

export const createTools = (input: PluginInput) => ({
  session_create: createSessionsCreateTool(input.client),
  review_code: createReviewCodeTool(input.client),
  review_annotate: createReviewAnnotateTool(input.client),
  review_plan: createReviewPlanTool(input.client),
});
