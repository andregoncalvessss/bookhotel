import { Link } from 'wouter';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <h3 className="font-serif text-xl font-semibold mb-4">Hotel Rosa</h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Experiência única de hospitalidade com vistas deslumbrantes e serviço personalizado de excelência.
            </p>
          </div>

          <div>
            <h4 className="font-medium mb-4">Links Rápidos</h4>
            <nav className="flex flex-col gap-2">
              <Link href="/quartos" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Quartos
              </Link>
              <Link href="/reservar" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Reservar
              </Link>
              <Link href="/noticias" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Notícias
              </Link>
              <Link href="/sobre" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Sobre Nós
              </Link>
            </nav>
          </div>

          <div>
            <h4 className="font-medium mb-4">Contactos</h4>
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                <span>Rua das Flores, 123<br />Lisboa, Portugal</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Phone className="h-4 w-4 shrink-0" />
                <span>+351 21 123 4567</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Mail className="h-4 w-4 shrink-0" />
                <span>reservas@hotelrosa.pt</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium mb-4">Horário</h4>
            <div className="flex items-start gap-3 text-sm text-muted-foreground">
              <Clock className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p>Check-in: 14:00</p>
                <p>Check-out: 12:00</p>
                <p className="mt-2">Receção 24 horas</p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Hotel Rosa. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
