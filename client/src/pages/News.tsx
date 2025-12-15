import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import NewsCard, { type NewsItem } from '@/components/NewsCard';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';

// todo: remove mock functionality
const mockNews: NewsItem[] = [
  {
    id: 1,
    title: 'Nova Spa de Luxo Abre Portas no Hotel Rosa',
    content: `O Hotel Rosa tem o prazer de anunciar a abertura do nosso novo espaço de bem-estar, um oásis de tranquilidade no coração de Lisboa.

O nosso spa de luxo oferece uma variedade de tratamentos exclusivos, desde massagens tradicionais portuguesas a terapias inovadoras de relaxamento. A nossa equipa de profissionais certificados está pronta para proporcionar-lhe uma experiência única de rejuvenescimento.

O espaço conta com:
- Piscina interior aquecida
- Sauna e banho turco
- Salas de tratamento privadas
- Área de relaxamento com vista panorâmica

Reserve já a sua sessão e descubra o verdadeiro significado de relaxamento.`,
    excerpt: 'Descubra o nosso novo espaço de bem-estar com tratamentos exclusivos e uma equipa de profissionais dedicados.',
    date: new Date('2025-12-10'),
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 2,
    title: 'Novo Menu de Inverno no Restaurante Panorâmico',
    content: `O nosso chef executivo apresenta um menu especial de inverno, celebrando os melhores ingredientes da estação.

Este novo menu é uma viagem pelos sabores tradicionais portugueses, reinterpretados com técnicas modernas e apresentação sofisticada. Utilizamos apenas ingredientes locais e sazonais, garantindo a máxima frescura e qualidade.

Destaque para:
- Açorda de gambas do Algarve
- Bacalhau confitado com espuma de grão
- Leitão da Bairrada desossado
- Doce conventual com gelado artesanal

Faça a sua reserva e deixe-se surpreender pelos sabores do inverno português.`,
    excerpt: 'Chef premiado apresenta criações sazonais com ingredientes locais da mais alta qualidade.',
    date: new Date('2025-12-05'),
    imageUrl: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 3,
    title: 'Pacote Especial de Ano Novo',
    content: `Celebre a passagem de ano no Hotel Rosa com um programa exclusivo que promete ser inesquecível.

O nosso pacote de Ano Novo inclui:
- 2 noites em suite de luxo (30 e 31 de dezembro)
- Jantar de gala no Restaurante Panorâmico
- Ceia da passagem de ano com champanhe
- Brunch especial de 1 de janeiro
- Acesso ilimitado ao spa
- Late check-out às 16h

Um espetáculo de fogo de artifício privado na nossa varanda panorâmica e música ao vivo completam a experiência.

Vagas limitadas. Reserve agora e garanta a sua celebração perfeita.`,
    excerpt: 'Celebre a passagem de ano connosco com um programa exclusivo de jantar, festa e alojamento.',
    date: new Date('2025-12-01'),
    imageUrl: 'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 4,
    title: 'Hotel Rosa Recebe Prémio de Excelência 2025',
    content: `É com grande orgulho que anunciamos que o Hotel Rosa foi distinguido com o Prémio de Excelência 2025, reconhecimento atribuído às melhores unidades hoteleiras de Portugal.

Este prémio reflete o compromisso contínuo de toda a nossa equipa em proporcionar experiências memoráveis aos nossos hóspedes.

Agradecemos a todos os que nos escolhem e nos permitem fazer parte dos seus momentos especiais.`,
    excerpt: 'Reconhecimento atribuído às melhores unidades hoteleiras de Portugal pela qualidade de serviço.',
    date: new Date('2025-11-28'),
    imageUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 5,
    title: 'Workshops de Culinária Portuguesa',
    content: `Aprenda os segredos da gastronomia portuguesa com os nossos workshops mensais de culinária.

Cada workshop é conduzido pelo nosso chef executivo e foca-se num tema diferente:
- Janeiro: Pastelaria conventual
- Fevereiro: Cataplana e pratos de peixe
- Março: Vinhos e harmonizações

Inclui degustação de vinhos portugueses e livro de receitas exclusivo.`,
    excerpt: 'Aprenda a cozinhar pratos tradicionais portugueses com o nosso chef executivo.',
    date: new Date('2025-11-20'),
    imageUrl: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 6,
    title: 'Parceria com Vinhas do Douro',
    content: `O Hotel Rosa estabelece parceria exclusiva com produtores de vinho do Douro.

Os nossos hóspedes podem agora desfrutar de provas de vinho privadas e organizar visitas guiadas às vinhas com transporte incluído.

Uma experiência autenticamente portuguesa.`,
    excerpt: 'Experiências vínicas exclusivas com visitas guiadas às quintas do Douro.',
    date: new Date('2025-11-15'),
    imageUrl: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?auto=format&fit=crop&w=800&q=80'
  }
];

export default function News() {
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-light mb-4">Notícias e Novidades</h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Fique a par das últimas novidades, eventos e promoções do Hotel Rosa
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockNews.map((news) => (
              <NewsCard 
                key={news.id} 
                news={news} 
                onClick={() => setSelectedNews(news)}
              />
            ))}
          </div>
        </div>
      </main>
      <Footer />

      <Dialog open={!!selectedNews} onOpenChange={() => setSelectedNews(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          {selectedNews && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl pr-8">{selectedNews.title}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {selectedNews.imageUrl && (
                  <img 
                    src={selectedNews.imageUrl} 
                    alt={selectedNews.title}
                    className="w-full h-64 object-cover rounded-md"
                  />
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4" />
                  <time dateTime={selectedNews.date.toISOString()}>
                    {format(selectedNews.date, "d 'de' MMMM, yyyy", { locale: pt })}
                  </time>
                </div>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {selectedNews.content.split('\n\n').map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
