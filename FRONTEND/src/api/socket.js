import { io } from 'socket.io-client';

const SERVER_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/api\/?$/, '');

export const connectChat = (auth) => {
  return io(SERVER_URL, {
    auth,
    transports: ['websocket'],
  });
};
