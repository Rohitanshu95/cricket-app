import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import { seedStaffAccounts } from './services/authService.js';

const startServer = async () => {
  await connectDB();
  await seedStaffAccounts();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.log(`KSC backend running on port ${env.port} (${env.nodeEnv})`);
  });
};

startServer();
