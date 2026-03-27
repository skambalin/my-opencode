import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type { Event } from '@opencode-ai/sdk/v2';

import { isCmuxEnvironment } from './detect';
import { notify, setStatus, clearStatus } from './commands';

const STATUS_KEY = 'opencode';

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
    return {
      event: async () => {},
    };
  }

  const event: Hooks['event'] = async ({ event: _event }) => {
    const event = _event as Event;
    if (event.type === 'session.idle') {
      notify('Agent Done', event.properties.sessionID);
      clearStatus(STATUS_KEY);
      return;
    }

    if (event.type === 'session.status') {
      if (event.properties.status.type === 'busy') {
        setStatus(STATUS_KEY, '🤖 Working...');
      } else if (event.properties.status.type === 'idle') {
        clearStatus(STATUS_KEY);
      }
      // retry → no-op for v1
      return;
    }

    if (event.type === 'question.asked') {
      notify('Question', 'Agent needs your input');
      return;
    }

    if (event.type === 'session.error') {
      const message = getErrorMessage(event.properties.error);
      notify('Error', message);
      return;
    }
  };

  return {
    event,
  };
};
