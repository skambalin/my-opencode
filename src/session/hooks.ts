import { Hooks, PluginInput } from '@opencode-ai/plugin';
import { getSessionReminder } from './prompts';
import { createSessionDir, deleteSessionDir, getSessionDir } from './storage';
import { SESSIONS_DIR } from '../constants';

type SessionInput = {
  sessionID?: string;
};

const extendPermission = ({ external_directory: extDir = {}, edit = {} }: any) => {
  const sessionDir = {
    [`${SESSIONS_DIR}/**`]: 'allow',
  };

  return {
    edit: {
      ...(typeof edit === 'object' ? edit : { '*': edit }),
      ...sessionDir,
    },

    external_directory: {
      ...(typeof extDir === 'object' ? extDir : { '*': extDir }),
      ...sessionDir,
    },
  };
};

export const createSessionHooks = ({ client }: PluginInput) => {
  const getSession = ({ sessionID }: SessionInput) =>
    sessionID && client.session.get({ path: { id: sessionID } }).then((res) => res.data);

  const config: Hooks['config'] = async (config) => {
    const explore = config.agent?.explore || {};
    const plan = config.agent?.plan || {};

    config.permission = extendPermission(config.permission || {});
    explore.permission = extendPermission(explore.permission || {});
    plan.permission = extendPermission(plan.permission || {});
  };

  const shellEnv: Hooks['shell.env'] = async ({ sessionID }, output) => {
    if (!sessionID) {
      return;
    }

    output.env['OPENCODE_SESSION_ID'] = sessionID;
    output.env['OPENCODE_SESSION_DIR'] = getSessionDir(sessionID);
  };

  const compacting: Hooks['experimental.session.compacting'] = async (input, output) => {
    const session = await getSession(input);

    if (session) {
      output.context.push(getSessionReminder(session));
    }
  };

  const systemTransform: Hooks['experimental.chat.system.transform'] = async (input, output) => {
    const session = await getSession(input);

    if (session) {
      output.system.push(getSessionReminder(session));
    }
  };

  const event: Hooks['event'] = async ({ event }) => {
    if (event.type === 'session.created') {
      await createSessionDir(event.properties.info.id);
    }

    if (event.type === 'session.deleted') {
      await deleteSessionDir(event.properties.info.id);
    }
  };

  return {
    config,
    event,
    shellEnv,
    compacting,
    systemTransform,
  };
};
