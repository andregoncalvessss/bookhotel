import { Card, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';
import { CalendarDays } from 'lucide-react';

export interface NewsItem {
  id: number;
  title: string;
  content: string;
  excerpt: string;
  date: Date;
  imageUrl?: string;
}

interface NewsCardProps {
  news: NewsItem;
  onClick?: () => void;
}

export default function NewsCard({ news, onClick }: NewsCardProps) {
  return (
    <Card 
      className="overflow-hidden cursor-pointer hover-elevate" 
      onClick={onClick}
      data-testid={`card-news-${news.id}`}
    >
      {news.imageUrl && (
        <div className="aspect-video overflow-hidden">
          <img 
            src={news.imageUrl} 
            alt={news.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <CardContent className="p-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
          <CalendarDays className="h-4 w-4" />
          <time dateTime={news.date.toISOString()}>
            {format(news.date, "d 'de' MMMM, yyyy", { locale: pt })}
          </time>
        </div>
        <h3 className="font-serif text-lg font-medium mb-2 line-clamp-2" data-testid={`text-news-title-${news.id}`}>
          {news.title}
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-3">
          {news.excerpt}
        </p>
      </CardContent>
    </Card>
  );
}
