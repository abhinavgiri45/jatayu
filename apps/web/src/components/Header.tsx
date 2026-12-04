import { useState } from 'react';
import { NAV_ITEMS, type PageId } from '../types/navigation';
import { JatayuCrest } from './JatayuCrest';

interface HeaderProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
}

export function Header({ activePage, onSelectPage }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    setMobileOpen(false);
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => handleSelect('home')}
          aria-label="JATAYU Home"
        >
          <JatayuCrest size={36} />
          <span className="brand-wordmark">
            <span className="brand-title">JATAYU</span>
            <span className="brand-sub">One Nation. Independent Navigation.</span>
          </span>
        </button>

        <nav className="nav-desktop" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleSelect(item.id)}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      <nav
        id="mobile-nav-drawer"
        className={`nav-mobile-drawer ${mobileOpen ? 'open' : ''}`}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
            onClick={() => handleSelect(item.id)}
            style={{ textAlign: 'left' }}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
