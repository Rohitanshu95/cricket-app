import { Server } from 'socket.io';
import { env } from './env.js';

let ioInstance = null;

export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.frontendOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('match:join', (matchId) => {
      if (matchId) socket.join(`match:${matchId}`);
    });

    socket.on('match:leave', (matchId) => {
      if (matchId) socket.leave(`match:${matchId}`);
    });
  });

  return ioInstance;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized');
  }
  return ioInstance;
};
