import { mkdir, rm } from 'node:fs/promises';
import * as path from 'node:path';

import { SESSIONS_DIR } from '../constants';

export const getSessionDir = (sessionID: string) => path.join(SESSIONS_DIR, sessionID);

export const createSessionDir = async (sessionID: string) => {
  await mkdir(getSessionDir(sessionID), { recursive: true });

  return getSessionDir(sessionID);
};

export const deleteSessionDir = async (sessionID: string) => {
  await rm(getSessionDir(sessionID), { recursive: true, force: true });
};
