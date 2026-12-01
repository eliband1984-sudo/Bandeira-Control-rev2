import crypto from 'node:crypto';
import express, { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type { WorkspaceData } from './src/types/finance';
import { createDemoWorkspace2027 } from './server/seedData';
import {
  findUserByEmail,
  hashPassword,
  loadDatabase,
  saveDatabase,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/store';

interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

const PORT = Number(process.env.PORT) || 3000;

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sessão não autenticada ou expirada.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
    return;
  }
  req.userId = payload.userId;
  req.userEmail = payload.email;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Bandeira Control' });
  });

  // 1-Click Sandbox Demo Login for 2027 Evaluation
  app.post('/api/auth/demo', (_req, res) => {
    const db = loadDatabase();
    const demoUser = db.users['user_demo_2027'];
    if (!demoUser || !db.workspaces['user_demo_2027']) {
      res.status(500).json({ error: 'Ambiente de demonstração indisponível.' });
      return;
    }

    const ws = db.workspaces['user_demo_2027'];
    ws.accessLogs = [
      {
        id: `ac_${Date.now()}`,
        timestamp: new Date().toISOString(),
        evento: 'Acesso Demonstração 2027',
        detalhe: 'Sessão iniciada com dados fictícios de demonstração.',
      },
      ...ws.accessLogs.slice(0, 29),
    ];
    saveDatabase(db);

    const token = signSessionToken(
      demoUser.id,
      demoUser.email,
      ws.profile.sessionTimeoutMinutes || 30
    );
    res.json({ token, workspace: ws });
  });

  // Reset Demo Workspace back to initial 2027 state
  app.post('/api/auth/demo/reset', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.userId !== 'user_demo_2027') {
      res.status(403).json({ error: 'Restauração disponível apenas no ambiente de demonstração.' });
      return;
    }
    const db = loadDatabase();
    const fresh = createDemoWorkspace2027(
      'user_demo_2027',
      'Carlos Eduardo Bandeira',
      'demo@bandeiracontrol.com.br',
      false
    );
    db.workspaces['user_demo_2027'] = fresh;
    saveDatabase(db);
    res.json({ workspace: fresh });
  });

  // User Registration
  app.post('/api/auth/register', (req, res) => {
    const { nome, email, password, lgpdConsent, loadSampleData } = req.body as {
      nome?: string;
      email?: string;
      password?: string;
      lgpdConsent?: boolean;
      loadSampleData?: boolean;
    };

    if (!nome || nome.trim().length < 2) {
      res.status(400).json({ error: 'Informe seu nome completo.' });
      return;
    }
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (!lgpdConsent) {
      res.status(400).json({ error: 'É necessário aceitar os termos de privacidade e tratamento de dados (LGPD).' });
      return;
    }

    const db = loadDatabase();
    if (findUserByEmail(db, email)) {
      res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
      return;
    }

    const userId = `user_${crypto.randomBytes(8).toString('hex')}`;
    const normalizedEmail = email.trim().toLowerCase();

    db.users[userId] = {
      id: userId,
      nome: nome.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      twoFactorEnabled: false,
      twoFactorSecret: crypto.randomBytes(10).toString('hex').toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    const workspace = createDemoWorkspace2027(
      userId,
      nome.trim(),
      normalizedEmail,
      !loadSampleData
    );
    db.workspaces[userId] = workspace;
    saveDatabase(db);

    const token = signSessionToken(userId, normalizedEmail, workspace.profile.sessionTimeoutMinutes);
    res.status(201).json({ token, workspace });
  });

  // User Login (supports 2FA step)
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Informe e-mail e senha.' });
      return;
    }

    const db = loadDatabase();
    const user = findUserByEmail(db, email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'E-mail ou senha inválidos.' });
      return;
    }

    const ws = db.workspaces[user.id];
    if (!ws) {
      res.status(404).json({ error: 'Dados do usuário não encontrados.' });
      return;
    }

    if (user.twoFactorEnabled || ws.profile.twoFactorEnabled) {
      const code = String(crypto.randomInt(100000, 999999));
      user.pending2FACode = code;
      user.pending2FAExpiresAt = Date.now() + 5 * 60 * 1000;
      saveDatabase(db);
      res.json({
        requires2FA: true,
        email: user.email,
        // Em ambiente de preview/sandbox exibimos o código simulado para validação do fluxo
        previewVerificationCode: code,
      });
      return;
    }

    ws.accessLogs = [
      {
        id: `ac_${Date.now()}`,
        timestamp: new Date().toISOString(),
        evento: 'Login autenticado',
        detalhe: `Sessão iniciada para ${user.email}.`,
      },
      ...ws.accessLogs.slice(0, 29),
    ];
    saveDatabase(db);

    const token = signSessionToken(
      user.id,
      user.email,
      ws.profile.sessionTimeoutMinutes || 30
    );
    res.json({ token, workspace: ws });
  });

  // Verify 2FA Code
  app.post('/api/auth/verify-2fa', (req, res) => {
    const { email, code } = req.body as { email?: string; code?: string };
    if (!email || !code) {
      res.status(400).json({ error: 'Informe o e-mail e o código de 6 dígitos.' });
      return;
    }

    const db = loadDatabase();
    const user = findUserByEmail(db, email);
    if (
      !user ||
      !user.pending2FACode ||
      !user.pending2FAExpiresAt ||
      user.pending2FAExpiresAt < Date.now() ||
      user.pending2FACode !== code.trim()
    ) {
      res.status(401).json({ error: 'Código de verificação inválido ou expirado.' });
      return;
    }

    user.pending2FACode = undefined;
    user.pending2FAExpiresAt = undefined;
    const ws = db.workspaces[user.id];
    ws.accessLogs = [
      {
        id: `ac_${Date.now()}`,
        timestamp: new Date().toISOString(),
        evento: 'Login com 2FA verificado',
        detalhe: `Segundo fator validado para ${user.email}.`,
      },
      ...ws.accessLogs.slice(0, 29),
    ];
    saveDatabase(db);

    const token = signSessionToken(
      user.id,
      user.email,
      ws.profile.sessionTimeoutMinutes || 30
    );
    res.json({ token, workspace: ws });
  });

  // Password Recovery Request
  app.post('/api/auth/recover', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Informe um e-mail válido.' });
      return;
    }
    const db = loadDatabase();
    const user = findUserByEmail(db, email);
    if (!user) {
      res.json({
        message: 'Se o e-mail existir, um código de recuperação foi gerado.',
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    user.recoveryCode = code;
    user.recoveryExpiresAt = Date.now() + 10 * 60 * 1000;
    saveDatabase(db);

    res.json({
      message: 'Código de recuperação gerado com validade de 10 minutos.',
      previewRecoveryCode: code,
    });
  });

  // Password Reset Confirmation
  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body as {
      email?: string;
      code?: string;
      newPassword?: string;
    };
    if (!email || !code || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Preencha e-mail, código e nova senha (mínimo 6 caracteres).' });
      return;
    }
    const db = loadDatabase();
    const user = findUserByEmail(db, email);
    if (
      !user ||
      !user.recoveryCode ||
      !user.recoveryExpiresAt ||
      user.recoveryExpiresAt < Date.now() ||
      user.recoveryCode !== code.trim()
    ) {
      res.status(400).json({ error: 'Código de recuperação inválido ou expirado.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    user.recoveryCode = undefined;
    user.recoveryExpiresAt = undefined;
    const ws = db.workspaces[user.id];
    if (ws) {
      ws.accessLogs = [
        {
          id: `ac_${Date.now()}`,
          timestamp: new Date().toISOString(),
          evento: 'Senha redefinida',
          detalhe: 'Recuperação de senha concluída.',
        },
        ...ws.accessLogs.slice(0, 29),
      ];
    }
    saveDatabase(db);
    res.json({ message: 'Senha atualizada com sucesso. Você já pode entrar.' });
  });

  // Get Authenticated Workspace
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const ws = req.userId ? db.workspaces[req.userId] : undefined;
    if (!ws) {
      res.status(404).json({ error: 'Workspace não encontrado.' });
      return;
    }
    res.json({ workspace: ws });
  });

  // Save Authenticated Workspace
  app.put('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const { workspace } = req.body as { workspace?: WorkspaceData };
    if (!workspace || !req.userId) {
      res.status(400).json({ error: 'Dados inválidos.' });
      return;
    }

    const db = loadDatabase();
    const user = db.users[req.userId];
    if (!user) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    // Enforce server-owned identity fields
    workspace.profile.id = req.userId;
    user.twoFactorEnabled = Boolean(workspace.profile.twoFactorEnabled);
    user.nome = workspace.profile.nome;

    db.workspaces[req.userId] = workspace;
    saveDatabase(db);
    res.json({ workspace });
  });

  // Refresh Token (when session timeout changes)
  app.post('/api/auth/refresh', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const ws = req.userId ? db.workspaces[req.userId] : undefined;
    if (!ws || !req.userId || !req.userEmail) {
      res.status(401).json({ error: 'Sessão inválida.' });
      return;
    }
    const token = signSessionToken(
      req.userId,
      req.userEmail,
      ws.profile.sessionTimeoutMinutes || 30
    );
    res.json({ token });
  });

  // Delete User Account and Data (LGPD Art. 18)
  app.delete('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.userId) {
      res.status(401).json({ error: 'Não autenticado.' });
      return;
    }
    const db = loadDatabase();
    delete db.workspaces[req.userId];
    delete db.users[req.userId];
    saveDatabase(db);
    res.json({ deleted: true });
  });

  // Mount Vite or Static Dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bandeira Control running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
