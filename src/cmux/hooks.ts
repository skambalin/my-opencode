import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type {
  EventQuestionAsked,
  EventSessionError,
  EventSessionIdle,
  EventPermissionAsked,
  EventSessionStatus,
  Message,
} from '@opencode-ai/sdk/v2';
import { clearStatus, isCmuxEnvironment, notify, setStatus } from './commands';

type SessionEvent =
  | EventQuestionAsked
  | EventSessionIdle
  | EventSessionError
  | EventPermissionAsked
  | EventSessionStatus;

const events = [
  'session.idle',
  'question.asked',
  'permission.asked',
  'session.error',
  'session.status',
  'session.updated',
  'server.instance.disposed',
];

const subAgentEvents = ['permission.asked'];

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

  const getAgentName = async (id: string) => {
    const { data: messages = [] } = await client.session.messages({ path: { id } });
    const lastMessage = messages.findLast((m) => m.info.role === 'user');
    const info = lastMessage?.info as Message | undefined;
    const name = info?.agent || 'Agent';

    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  const event: Hooks['event'] = async ({ event }) => {
    if (!events.includes(event.type)) {
      return;
    }

    const sessionEvent = event as SessionEvent;
    const session = await getSession(sessionEvent);

    if (session?.parentID && !subAgentEvents.includes(sessionEvent.type)) {
      return; // Sub-agent sessions are filtered unless the event is in the allowed list
    }

    const sessionId = session?.parentID || session?.id || 'unknown';
    const sessionTitle = session?.title ? session.title : session?.id || 'Unknown session';
    const agent = await getAgentName(sessionId);

    const startWorking = async () => {
      statusSessions.add(sessionId);
      await setStatus(sessionId, `${agent}: ${sessionTitle}`);
    };

    const stopWorking = async () => {
      statusSessions.delete(sessionId);
      clearStatus(sessionId);
    };

    if (sessionEvent.type === 'session.idle') {
      await Promise.allSettled([notify(`${agent} agent completed his task`, sessionTitle), stopWorking()]);
    }

    if (sessionEvent.type === 'question.asked') {
      await notify(`${agent} agent needs your input`, sessionTitle);
    }

    if (sessionEvent.type === 'permission.asked') {
      await notify(`${agent} agent needs your permission`, sessionTitle);
    }

    if (sessionEvent.type === 'session.error') {
      await Promise.allSettled([notify(`Error in ${agent} agent session`, sessionTitle), stopWorking()]);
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

    if (event.type === 'session.updated' && statusSessions.has(sessionId)) {
      await setStatus(sessionId, `${agent}: ${sessionTitle}`);
    }

    if (event.type === 'server.instance.disposed') {
      statusSessions.forEach(clearStatus);
      statusSessions.clear();
    }
  };

  return { event };
};
