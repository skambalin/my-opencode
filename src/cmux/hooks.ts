import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type {
  EventQuestionAsked,
  EventSessionError,
  EventSessionIdle,
  EventPermissionAsked,
  EventSessionStatus,
} from '@opencode-ai/sdk/v2';
import { clearStatus, isCmuxEnvironment, notify, setStatus } from './commands';

type SessionEvent =
  | EventQuestionAsked
  | EventSessionIdle
  | EventSessionError
  | EventPermissionAsked
  | EventSessionStatus;

export const createCmuxHooks = ({ client }: PluginInput) => {
  const statusSessions = new Set<string>();
  const active = isCmuxEnvironment();

  if (!active) {
    return { event: async () => {} };
  }

  const getSession = async (event: SessionEvent) => {
    const id = event.properties.sessionID;

    if (id) {
      const { data } = await client.session.get({ path: { id } });

      return data;
    }
  };

  const event: Hooks['event'] = async ({ event }) => {
    const sessionEvent = event as SessionEvent;
    const session = await getSession(sessionEvent);

    if (session?.parentID) {
      return; // Sub-agent sessions are ignored for notifications/status
    }

    const sessionId = session?.id || 'unknown';
    const sessionTitle = session?.title ? session.title : session?.id || 'Unknown session';

    const startWorking = async () => {
      statusSessions.add(sessionId);
      await setStatus(sessionId, `Agent: ${sessionTitle}`);
    };

    const stopWorking = async () => {
      statusSessions.delete(sessionId);
      clearStatus(sessionId);
    };

    if (sessionEvent.type === 'session.idle') {
      await Promise.allSettled([notify('Agent completed his task', sessionTitle), stopWorking()]);
    }

    if (sessionEvent.type === 'question.asked') {
      await notify('Agent needs your input', sessionTitle);
    }

    if (sessionEvent.type === 'permission.asked') {
      await notify('Agent needs your permission', sessionTitle);
    }

    if (sessionEvent.type === 'session.error') {
      await Promise.allSettled([notify('Error in agent session', sessionTitle), stopWorking()]);
    }

    if (sessionEvent.type === 'session.status') {
      const { status } = sessionEvent.properties;

      if (status.type === 'busy') {
        await startWorking();
      }

      if (status.type === 'idle') {
        await stopWorking();
      }
    }

    if (event.type === 'server.instance.disposed') {
      statusSessions.forEach(clearStatus);
      statusSessions.clear();
    }
  };

  return { event };
};
