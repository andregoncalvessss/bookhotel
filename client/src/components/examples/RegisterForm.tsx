import RegisterForm from '../RegisterForm';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';

export default function RegisterFormExample() {
  return (
    <AuthProvider>
      <div className="p-4">
        <RegisterForm />
      </div>
      <Toaster />
    </AuthProvider>
  );
}
