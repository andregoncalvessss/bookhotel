import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Profile from "@/pages/Profile";
import Rooms from "@/pages/Rooms";
import Booking from "@/pages/Booking";
import News from "@/pages/News";
import Dashboard from "@/pages/Dashboard";
import NotFound from "@/pages/not-found";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminRooms from "@/pages/admin/AdminRooms";
import AdminSeasons from "@/pages/admin/AdminSeasons";
import AdminPrices from "@/pages/admin/AdminPrices";
import AdminReservations from "@/pages/admin/AdminReservations";
import AdminNews from "@/pages/admin/AdminNews";
import AdminStats from "@/pages/admin/AdminStats";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Redirect to="/login" />;
  }
  
  return <Component />;
}

function AdminRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  
  console.log('AdminRoute render:', { isLoading, hasUser: !!user, role: user?.role, userId: user?.id });
  
  if (isLoading) {
    console.log('AdminRoute: isLoading=true, showing spinner');
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="admin-loading">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  if (!user) {
    console.log('AdminRoute: no user, redirecting to home');
    return <Redirect to="/" />;
  }
  
  if (user.role !== 'admin') {
    console.log('AdminRoute: user role is', user.role, 'not admin, redirecting');
    return <Redirect to="/" />;
  }
  
  console.log('AdminRoute: SUCCESS - rendering admin component for', user.email);
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/registar" component={Register} />
      <Route path="/quartos" component={Rooms} />
      <Route path="/reservar" component={Booking} />
      <Route path="/noticias" component={News} />
      
      <Route path="/perfil">
        <ProtectedRoute component={Profile} />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} />
      </Route>

      <Route path="/admin">
        <AdminRoute component={AdminDashboard} />
      </Route>
      <Route path="/admin/quartos">
        <AdminRoute component={AdminRooms} />
      </Route>
      <Route path="/admin/epocas">
        <AdminRoute component={AdminSeasons} />
      </Route>
      <Route path="/admin/precos">
        <AdminRoute component={AdminPrices} />
      </Route>
      <Route path="/admin/reservas">
        <AdminRoute component={AdminReservations} />
      </Route>
      <Route path="/admin/noticias">
        <AdminRoute component={AdminNews} />
      </Route>
      <Route path="/admin/estatisticas">
        <AdminRoute component={AdminStats} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Router />
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
