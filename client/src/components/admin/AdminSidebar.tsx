import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  BedDouble, 
  CalendarDays, 
  DollarSign, 
  Newspaper, 
  Calendar,
  Users,
  BarChart3,
  Home,
  LogOut
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/quartos', label: 'Quartos', icon: BedDouble },
  { href: '/admin/epocas', label: 'Épocas', icon: CalendarDays },
  { href: '/admin/precos', label: 'Preços', icon: DollarSign },
  { href: '/admin/reservas', label: 'Reservas', icon: Calendar },
  { href: '/admin/noticias', label: 'Notícias', icon: Newspaper },
  { href: '/admin/estatisticas', label: 'Estatísticas', icon: BarChart3 },
];

export default function AdminSidebar() {
  const [location] = useLocation();
  const { logout } = useAuth();

  const isActive = (href: string) => {
    if (href === '/admin') return location === '/admin';
    return location.startsWith(href);
  };

  return (
    <aside className="w-64 min-h-screen bg-sidebar border-r flex flex-col">
      <div className="p-4 border-b">
        <Link href="/" className="flex items-center gap-2">
          <span className="font-serif text-xl font-semibold text-sidebar-foreground">
            Hotel Rosa
          </span>
        </Link>
        <p className="text-xs text-muted-foreground mt-1">Backoffice</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <Button
              variant={isActive(item.href) ? 'secondary' : 'ghost'}
              className="w-full justify-start gap-2"
              data-testid={`nav-admin-${item.href.replace('/admin/', '').replace('/admin', 'dashboard')}`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Button>
          </Link>
        ))}
      </nav>

      <div className="p-3 border-t space-y-1">
        <Link href="/">
          <Button variant="ghost" className="w-full justify-start gap-2">
            <Home className="h-4 w-4" />
            Voltar ao Site
          </Button>
        </Link>
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-2 text-destructive hover:text-destructive"
          onClick={logout}
          data-testid="button-admin-logout"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </div>
    </aside>
  );
}
