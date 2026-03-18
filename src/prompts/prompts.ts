import { Session } from '@opencode-ai/sdk';
import { getSessionDir } from '../session/storage';

export const getSessionPrompt = async (session: Session) => {
  const id = session.parentID || session.id;

  return [
    `## Current session info`,
    `- Session ID: ${id}`,
    `- Session directory (session storage): ${getSessionDir(id)}`,
  ].join('\n');
};

export const getGlobalPrompt = async () => {
  const promptPath = new URL('./global.md', import.meta.url);

  return Bun.file(promptPath).text();
};
