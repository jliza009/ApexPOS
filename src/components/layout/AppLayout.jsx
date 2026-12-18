// src/components/layout/AppLayout.jsx
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ToastContainer from '../ui/Toast';

export default function AppLayout({ title }) {
  return (
    <div className="flex min-h-screen bg-surface-base">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-64">
        <Topbar title={title} />
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
