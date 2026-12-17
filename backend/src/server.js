import 'dotenv/config';
import http from 'node:http';
import { createApp } from './app.js';
import { initSocket } from './realtime/socket.js';

const PORT = Number(process.env.PORT || 5000);
const app = createApp();
const server = http.createServer(app);

initSocket(server);

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`🚀 Zu Online Backend running on http://${HOST}:${PORT}`);
});
