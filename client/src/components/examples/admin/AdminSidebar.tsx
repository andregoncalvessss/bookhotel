import AdminSidebar from '../../admin/AdminSidebar';
import { AuthProvider } from '@/contexts/AuthContext';

export default function AdminSidebarExample() {
  return (
    <AuthProvider>
      <div className="h-[500px]">
        <AdminSidebar />
      </div>
    </AuthProvider>
  );
}
