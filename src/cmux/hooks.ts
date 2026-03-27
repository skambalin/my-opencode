import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type { Event } from '@opencode-ai/sdk/v2';

import { isCmuxEnvironment, notify, setStatus, clearStatus } from './commands';

const STATUS_KEY = 'my-opencode';

const getErrorMessage = (
  error: { name: string; data: Record<string, unknown> } | undefined,
): string => {
  if (!error) {
    return 'Unknown error';
  }

  const message = error.data?.message;

  if (typeof message === 'string') {
    return message;
  }

  return error.name || 'Unknown error';
};

export const createCmuxHooks = (_ctx: PluginInput) => {
  const active = isCmuxEnvironment();

  if (!active) {
    return { event: async () => {} };
  }

  const event: Hooks['event'] = async ({ event: eventV1 }) => {
    const event = eventV1 as Event;

    if (event.type === 'session.idle') {
      notify('Agent Done', event.properties.sessionID);

      clearStatus(STATUS_KEY);
    }

    if (event.type === 'session.status' && event.properties.status.type === 'busy') {
      setStatus(STATUS_KEY, '🤖 Working...');
    }

    if (event.type === 'session.status' && event.properties.status.type === 'idle') {
      clearStatus(STATUS_KEY);
    }

    if (event.type === 'question.asked') {
      notify('Question', 'Agent needs your input');
    }

    if (event.type === 'session.error') {
      notify('Error', getErrorMessage(event.properties.error));
    }
  };

  return { event };
};
