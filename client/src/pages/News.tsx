import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Pagination from '@/components/Pagination';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface NewsData {
  id: number;
  title: string;
  content: string;
  excerpt: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

const defaultImage = 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80';
const ITEMS_PER_PAGE = 6;

export default function News() {
  const [selectedNews, setSelectedNews] = useState<NewsData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: newsItems = [], isLoading } = useQuery<NewsData[]>({
    queryKey: ['/api/news'],
  });

  const totalPages = Math.ceil(newsItems.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedNews = newsItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="font-serif text-4xl font-light mb-4">Notícias e Novidades</h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Fique a par das últimas novidades, eventos e promoções do BookHotel
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <Skeleton className="aspect-[16/9]" />
                  <CardContent className="p-5">
                    <Skeleton className="h-4 w-1/4 mb-2" />
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : newsItems.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedNews.map((news) => (
                  <Card 
                    key={news.id} 
                    className="overflow-hidden cursor-pointer hover-elevate"
                    onClick={() => setSelectedNews(news)}
                    data-testid={`card-news-${news.id}`}
                  >
                    <div className="aspect-[16/9]">
                      <img 
                        src={news.imageUrl || defaultImage} 
                        alt={news.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <CardContent className="p-5">
                      <p className="text-sm text-muted-foreground mb-2">
                        {news.publishedAt ? format(parseISO(news.publishedAt), "d 'de' MMMM, yyyy", { locale: pt }) : ''}
                      </p>
                      <h3 className="font-serif text-lg font-medium mb-2">{news.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {news.excerpt || news.content.substring(0, 150)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              )}
            </>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>Não há notícias de momento. Volte em breve para novidades.</p>
            </div>
          )}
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
                  <time dateTime={selectedNews.publishedAt || selectedNews.createdAt}>
                    {selectedNews.publishedAt 
                      ? format(parseISO(selectedNews.publishedAt), "d 'de' MMMM, yyyy", { locale: pt })
                      : format(parseISO(selectedNews.createdAt), "d 'de' MMMM, yyyy", { locale: pt })
                    }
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
