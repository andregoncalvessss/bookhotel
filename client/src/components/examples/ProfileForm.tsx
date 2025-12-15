import ProfileForm from '../ProfileForm';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';

export default function ProfileFormExample() {
  return (
    <AuthProvider>
      <div className="p-4">
        <ProfileForm />
      </div>
      <Toaster />
    </AuthProvider>
  );
}
