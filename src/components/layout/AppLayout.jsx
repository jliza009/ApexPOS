// src/components/layout/AppLayout.jsx
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ToastContainer from '../ui/Toast';

export default function AppLayout({ title }) {
  return (
    <div className="flex min-h-screen bg-surface-base text-slate-100">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-64 min-w-0">
        <Topbar title={title} />
        <main className="flex-1 p-6 lg:px-8 lg:py-7 overflow-y-auto bg-surface-base">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
