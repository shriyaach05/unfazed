import { io } from 'socket.io-client';

// http://localhost:5000/api  ->  http://localhost:5000
const SERVER_URL = import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '');

export const connectChat = (auth) => io(SERVER_URL, { auth });