import { Model, Session } from '@opencode-ai/sdk';
import { getSessionDir } from '../session/storage';
import { UserMessage } from '@opencode-ai/sdk/v2';

export type SystemPromptInput = {
  sessionID?: string;
  model: Model;
};

const interpolate = (tpl: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((acc, [key, value]) => acc.replaceAll(`{${key}}`, value), tpl);

export const getSessionPrompt = async (session: Session) => {
  const id = session.parentID || session.id;

  return [
    `## Current session info`,
    `- Session ID: ${id}`,
    `- Session directory (session storage): ${getSessionDir(id)}`,
  ];
};

export const getSystemPrompt = async ({ model }: SystemPromptInput) => {
  const parts: string[] = [];
  const vars = { MODEL_ID: model.id, PROVIDER_ID: model.providerID };

  const globalPath = new URL('./system.md', import.meta.url);
  const globalTpl = await Bun.file(globalPath).text();

  parts.push(interpolate(globalTpl, vars));

  const modelPath = new URL(`./${model.id}.md`, import.meta.url);
  const modelFile = Bun.file(modelPath);
  const isExists = await modelFile.exists();

  if (isExists) {
    parts.push(interpolate(await modelFile.text(), vars));
  }

  return parts;
};

export const getMessagePrompt = async ({ agent, model }: UserMessage) => {
  const parts: string[] = [];
  const vars = { MODEL_ID: model.modelID, PROVIDER_ID: model.providerID, AGENT: agent || 'N/A' };

  const globalPath = new URL('./message.md', import.meta.url);
  const globalFile = Bun.file(globalPath);
  const isExistsGlobal = await globalFile.exists();

  if (isExistsGlobal) {
    parts.push(interpolate(await globalFile.text(), vars));
  }

  const modelPath = new URL(`./${model.modelID}.message.md`, import.meta.url);
  const modelFile = Bun.file(modelPath);
  const isExistsModel = await modelFile.exists();

  if (isExistsModel) {
    parts.push(interpolate(await modelFile.text(), vars));
  }

  return parts;
};
