import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/therapist/Dashboard';
import PublicProfile from './pages/client/PublicProfile';

import Schedule from './pages/therapist/Schedule';
import BookingPage from './pages/client/BookingPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/:slug" element={<PublicProfile />} />

        <Route path="/schedule" element={<Schedule />} />
        <Route path="/:slug/book" element={<BookingPage />} />
      </Routes>
    </BrowserRouter>
  );
}