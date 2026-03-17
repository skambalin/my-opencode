import * as path from 'node:path';
import * as os from 'node:os';

export const SHARE_DIR = path.join(os.homedir(), '.local/share/opencode');
export const SESSIONS_DIR = path.join(SHARE_DIR, 'session-data');
