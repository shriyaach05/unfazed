import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Dashboard from './pages/therapist/Dashboard';
import PublicProfile from './pages/client/PublicProfile';

import Schedule from './pages/therapist/Schedule';
import BookingPage from './pages/client/BookingPage';

import Clients from './pages/therapist/Clients';
import ClientProfile from './pages/therapist/ClientProfile';
import IntakeForm from './pages/client/IntakeForm';
import Payments from './pages/therapist/Payments';

import Notes from './pages/therapist/Notes';
import ClientPortal from './pages/client/ClientPortal';

import Chat from './pages/therapist/Chat';
import Notifications from './pages/therapist/Notifications';

import SmoothScroll from './components/common/SmoothScroll';
import { UpgradeProvider } from './context/UpgradeContext';
import Analytics from './pages/therapist/Analytics';
import Plans from './pages/therapist/Plans';
export default function App() {
  return (
    <BrowserRouter>
      <SmoothScroll />
      <UpgradeProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/:slug" element={<PublicProfile />} />

        <Route path="/schedule" element={<Schedule />} />
        <Route path="/:slug/book" element={<BookingPage />} />

        <Route path="/clients" element={<Clients />} />
        <Route path="/clients/:id" element={<ClientProfile />} />
        <Route path="/:slug/intake/:token" element={<IntakeForm />} />
        <Route path="/payments" element={<Payments />} />

        <Route path="/clients/:id/notes" element={<Notes />} />
        <Route path="/:slug/portal/:token" element={<ClientPortal />} />
        <Route path="/clients/:id/chat" element={<Chat />} />
        <Route path="/notifications" element={<Notifications />} />

        <Route path="/analytics" element={<Analytics />} />
        <Route path="/plans" element={<Plans />} />
      </Routes>
      </UpgradeProvider>
    </BrowserRouter>
  );
}