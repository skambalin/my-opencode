import { Session } from '@opencode-ai/sdk';
import { getSessionDir } from './storage';

export const getSessionReminder = (session: Session) => {
  const id = session.parentID || session.id;
  const reminder = [
    `**Current session info:**`,
    `- Session ID: ${id}`,
    `- Session directory: ${getSessionDir(id)}`,
    '',
    'Use the session directory as the session storage space to store any files related to this session, for example:',
    '- Tasks and implementation plans for agents',
    '- Research documents and reference materials',
    '- Sketches, notes, and other temporary files',
  ];

  return ['<system-reminder>', ...reminder, '</system-reminder>'].join('\n');
};
