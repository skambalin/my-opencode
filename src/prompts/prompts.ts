import { Session } from '@opencode-ai/sdk';
import { getSessionDir } from '../session/storage';
import { UserMessage } from '@opencode-ai/sdk/v2';

export const getSessionPrompt = async (session: Session) => {
  const id = session.parentID || session.id;

  return [
    `## Current session info`,
    `- Session ID: ${id}`,
    `- Session directory (session storage): ${getSessionDir(id)}`,
  ];
};

export const getSystemPrompt = async () => {
  const promptPath = new URL('./system.md', import.meta.url);
  const prompt = await Bun.file(promptPath).text();

  return [prompt];
};

export const getMessagePrompt = async ({ agent, model }: UserMessage) => {
  const parts: string[] = [];

  const applyVars = (tpl: string) =>
    tpl
      .replace(/\{MODEL_ID\}/g, model.modelID)
      .replace(/\{PROVIDER_ID\}/g, model.providerID)
      .replace(/\{AGENT\}/g, agent);

  const globalPath = new URL('./message.md', import.meta.url);
  const globalTpl = await Bun.file(globalPath).text();

  parts.push(applyVars(globalTpl));

  const modelPath = new URL(`./${model.modelID}.md`, import.meta.url);
  const modelFile = Bun.file(modelPath);
  const isExists = await modelFile.exists();

  if (isExists) {
    parts.push(applyVars(await modelFile.text()));
  }

  return parts;
};
