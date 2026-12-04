import { useState } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AboutPage } from './pages/AboutPage';
import { DeveloperPage } from './pages/DeveloperPage';
import { DocsPage } from './pages/DocsPage';
import { HomePage } from './pages/HomePage';
import { MapsPage } from './pages/MapsPage';
import { NavicPage } from './pages/NavicPage';
import { OpenSourcePage } from './pages/OpenSourcePage';
import { RoadmapPage } from './pages/RoadmapPage';
import { TechnologyPage } from './pages/TechnologyPage';
import type { PageId } from './types/navigation';

export function App() {
  const [activePage, setActivePage] = useState<PageId>('home');

  const handleSelectPage = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage onSelectPage={handleSelectPage} />;
      case 'about':
        return <AboutPage />;
      case 'technology':
        return <TechnologyPage />;
      case 'navic':
        return <NavicPage />;
      case 'maps':
        return <MapsPage />;
      case 'developer':
        return <DeveloperPage />;
      case 'roadmap':
        return <RoadmapPage />;
      case 'open-source':
        return <OpenSourcePage />;
      case 'docs':
        return <DocsPage />;
    }
  };

  return (
    <div>
      <Header activePage={activePage} onSelectPage={handleSelectPage} />
      <main className="main-content">
        <div className="container">{renderPage()}</div>
      </main>
      <Footer onSelectPage={handleSelectPage} />
    </div>
  );
}

export default App;
