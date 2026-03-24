import { Hooks, PluginInput } from '@opencode-ai/plugin';
import { toMerged } from 'es-toolkit';

import { createSessionDir, deleteSessionDir, getSessionDir } from './storage';

const SESSION_DATA_RULE = { ['*/opencode/session-data/*']: 'allow' } as const;

/**
 * TODO: Figure out why absolute paths to session dir does not work in permissions
 */
const extendPermission = (permission: any) => {
  const normalize = (value: any) => (typeof value === 'object' ? value : { '*': value });

  return toMerged(permission, {
    edit: toMerged(normalize(permission.edit ?? {}), SESSION_DATA_RULE),
    external_directory: toMerged(normalize(permission.external_directory ?? {}), SESSION_DATA_RULE),
  });
};

export const createSessionHooks = ({ client }: PluginInput) => {
  const config: Hooks['config'] = async (config) => {
    const explore = { ...config.agent?.explore };
    const plan = { ...config.agent?.plan };

    config.permission = extendPermission(config.permission || {});
    explore.permission = extendPermission(explore.permission || {});
    plan.permission = extendPermission(plan.permission || {});

    config.agent = { ...config.agent, explore, plan };
  };

  const shellEnv: Hooks['shell.env'] = async ({ sessionID }, output) => {
    if (!sessionID) {
      return;
    }

    output.env['OPENCODE_SESSION_ID'] = sessionID;
    output.env['OPENCODE_SESSION_DIR'] = getSessionDir(sessionID);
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
  };
};
