import NewsCard, { type NewsItem } from '../NewsCard';

// todo: remove mock functionality
const mockNews: NewsItem = {
  id: 1,
  title: 'Nova Spa de Luxo Abre Portas no Hotel Rosa',
  content: 'Conteúdo completo da notícia...',
  excerpt: 'Descubra o nosso novo espaço de bem-estar com tratamentos exclusivos e uma equipa de profissionais dedicados.',
  date: new Date('2025-12-10'),
  imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80'
};

export default function NewsCardExample() {
  return (
    <div className="max-w-sm">
      <NewsCard news={mockNews} onClick={() => console.log('News clicked:', mockNews.id)} />
    </div>
  );
}
