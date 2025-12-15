import LoginForm from '../LoginForm';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';

export default function LoginFormExample() {
  return (
    <AuthProvider>
      <div className="p-4">
        <LoginForm />
      </div>
      <Toaster />
    </AuthProvider>
  );
}
