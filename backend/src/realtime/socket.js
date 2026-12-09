import { Server } from 'socket.io';

let ioInstance = null;

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('join:order', (orderId) => {
      if (orderId) socket.join(`order:${orderId}`);
    });

    socket.on('join:admin', () => {
      socket.join('admin');
    });

    socket.on('join:shop', (shopId) => {
      if (shopId) socket.join(`shop:${shopId}`);
    });

    socket.on('join:rider', (riderId) => {
      if (riderId) socket.join(`rider:${riderId}`);
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitSync(event, payload, rooms = []) {
  if (!ioInstance) return;
  if (rooms.length > 0) {
    rooms.forEach((room) => ioInstance.to(room).emit(event, payload));
  } else {
    ioInstance.emit(event, payload);
  }
}
