import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { WorkspaceData } from '../src/types/finance';
import { createDemoWorkspace2027 } from './seedData';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'bandeira_control_db.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

export interface StoredUser {
  id: string;
  nome: string;
  email: string;
  passwordHash: string;
  twoFactorEnabled: boolean;
  twoFactorSecret: string;
  pending2FACode?: string;
  pending2FAExpiresAt?: number;
  recoveryCode?: string;
  recoveryExpiresAt?: number;
  createdAt: string;
}

interface DatabaseSchema {
  users: Record<string, StoredUser>;
  workspaces: Record<string, WorkspaceData>;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, originalHash] = storedHash.split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function loadDatabase(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = { users: {}, workspaces: {} };
    seedDemoUser(initial);
    saveDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed.users || !parsed.workspaces) {
      throw new Error('Invalid DB shape');
    }
    if (!parsed.users['user_demo_2027']) {
      seedDemoUser(parsed);
      saveDatabase(parsed);
    }
    return parsed;
  } catch {
    const fallback: DatabaseSchema = { users: {}, workspaces: {} };
    seedDemoUser(fallback);
    saveDatabase(fallback);
    return fallback;
  }
}

function seedDemoUser(db: DatabaseSchema) {
  const demoId = 'user_demo_2027';
  const demoEmail = 'demo@bandeiracontrol.com.br';
  const randomBootSecret = crypto.randomBytes(24).toString('hex');
  db.users[demoId] = {
    id: demoId,
    nome: 'Carlos Eduardo Bandeira',
    email: demoEmail,
    passwordHash: hashPassword(randomBootSecret),
    twoFactorEnabled: false,
    twoFactorSecret: crypto.randomBytes(10).toString('hex').toUpperCase(),
    createdAt: new Date().toISOString(),
  };
  db.workspaces[demoId] = createDemoWorkspace2027(
    demoId,
    'Carlos Eduardo Bandeira',
    demoEmail,
    false
  );
}

export function saveDatabase(db: DatabaseSchema) {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export interface SessionPayload {
  userId: string;
  email: string;
  exp: number;
}

export function signSessionToken(
  userId: string,
  email: string,
  timeoutMinutes = 30
): string {
  const safeMinutes = Math.min(Math.max(timeoutMinutes, 5), 1440);
  const payload: SessionPayload = {
    userId,
    email,
    exp: Date.now() + safeMinutes * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!decoded.userId || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function findUserByEmail(db: DatabaseSchema, email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  return Object.values(db.users).find((u) => u.email.toLowerCase() === normalized);
}
