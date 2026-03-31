import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import type { Config } from '@opencode-ai/sdk';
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

export const createCmuxHooks = ({ client }: PluginInput) => {
  const statusSessions = new Set<string>();
  const colors = new Map<string, string>();
  const active = isCmuxEnvironment();

  if (!active) {
    return { config: (_appConfig: Config) => {}, event: async () => {} };
  }

  const config = (appConfig: Config) => {
    for (const [name, agent] of Object.entries(appConfig.agent || {})) {
      if (agent?.color) {
        colors.set(name, agent.color);
      }
    }
  };

  const getSession = async (event: SessionEvent) => {
    const id = event.properties.sessionID;

    if (id) {
      const { data } = await client.session.get({ path: { id } });

      return data;
    }
  };

  const getAgentInfo = async (id: string) => {
    const { data: messages = [] } = await client.session.messages({ path: { id } });
    const lastMessage = messages.findLast((m) => m.info.role === 'user');
    const info = lastMessage?.info as Message | undefined;
    const name = info?.agent || 'Agent';
    const color = colors.get(name);
    const displayName = name.charAt(0).toUpperCase() + name.slice(1);

    return { name: displayName, color };
  };

  const event: Hooks['event'] = async ({ event }) => {
    if (!events.includes(event.type)) {
      return;
    }

    const sessionEvent = event as SessionEvent;
    const session = await getSession(sessionEvent);

    if (session?.parentID) {
      return; // Sub-agent sessions are ignored for notifications/status
    }

    const sessionId = session?.id || 'unknown';
    const sessionTitle = session?.title ? session.title : session?.id || 'Unknown session';
    const agentInfo = await getAgentInfo(sessionId);

    const startWorking = async () => {
      statusSessions.add(sessionId);
      await setStatus(sessionId, `${agentInfo.name}: ${sessionTitle}`, agentInfo.color);
    };

    const stopWorking = async () => {
      statusSessions.delete(sessionId);
      clearStatus(sessionId);
    };

    if (sessionEvent.type === 'session.idle') {
      await Promise.allSettled([notify(`${agentInfo.name} agent completed his task`, sessionTitle), stopWorking()]);
    }

    if (sessionEvent.type === 'question.asked') {
      await notify(`${agentInfo.name} agent needs your input`, sessionTitle);
    }

    if (sessionEvent.type === 'permission.asked') {
      await notify(`${agentInfo.name} agent needs your permission`, sessionTitle);
    }

    if (sessionEvent.type === 'session.error') {
      await Promise.allSettled([notify(`Error in ${agentInfo.name} agent session`, sessionTitle), stopWorking()]);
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
      await setStatus(sessionId, `${agentInfo.name}: ${sessionTitle}`, agentInfo.color);
    }

    if (event.type === 'server.instance.disposed') {
      statusSessions.forEach(clearStatus);
      statusSessions.clear();
    }
  };

  return { config, event };
};
