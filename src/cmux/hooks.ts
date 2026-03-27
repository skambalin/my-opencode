import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type {
  EventQuestionAsked,
  EventSessionError,
  EventSessionStatus,
  EventSessionIdle,
} from '@opencode-ai/sdk/v2';
import { isCmuxEnvironment, notify, setStatus, clearStatus } from './commands';

type CmuxEvent = EventQuestionAsked | EventSessionIdle | EventSessionStatus | EventSessionError;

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

export const createCmuxHooks = ({ client }: PluginInput) => {
  const active = isCmuxEnvironment();

  if (!active) {
    return { event: async () => {} };
  }

  const getSession = async (event: CmuxEvent) => {
    const id = event.properties.sessionID;

    if (id) {
      const { data } = await client.session.get({ path: { id } });

      return data;
    }
  };

  const event: Hooks['event'] = async ({ event: eventV1 }) => {
    const event = eventV1 as CmuxEvent;
    const session = await getSession(event);

    if (session?.parentID) {
      return; // Sub-agent sessions are ignored for notifications/status
    }

    const sessionTitle = session?.title ? session.title : session?.id || 'Unknown session';

    if (event.type === 'session.idle') {
      notify('Agent completed his task', sessionTitle);

      clearStatus(STATUS_KEY);
    }

    if (event.type === 'session.status' && event.properties.status.type === 'busy') {
      setStatus(STATUS_KEY, 'Working...');
    }

    if (event.type === 'session.status' && event.properties.status.type === 'idle') {
      clearStatus(STATUS_KEY);
    }

    if (event.type === 'question.asked') {
      notify('Agent needs your input', sessionTitle);
    }

    if (event.type === 'session.error') {
      notify('Error in agent session', sessionTitle);
    }
  };

  return { event };
};
