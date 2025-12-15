import Header from '../Header';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';

export default function HeaderExample() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Header />
      </ThemeProvider>
    </AuthProvider>
  );
}
