import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProfileForm from '@/components/ProfileForm';

export default function Profile() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-serif text-3xl font-light mb-8 text-center">Meu Perfil</h1>
          <ProfileForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
