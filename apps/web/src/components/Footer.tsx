import { GITHUB_REPO_URL } from '../services/apiClient';
import type { PageId } from '../types/navigation';

interface FooterProps {
  onSelectPage: (page: PageId) => void;
}

export function Footer({ onSelectPage }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>JATAYU</strong> — One Nation. Independent
          Navigation.
          <div style={{ marginTop: '0.35rem' }}>
            Software licensed under GNU GPL-3.0-or-later. Map tiles © OpenStreetMap contributors
            (ODbL 1.0).
          </div>
          <div style={{ marginTop: '0.25rem' }}>
            JATAYU does not own or operate NavIC satellites; M1 uses a software positioning simulator
            only.
          </div>
        </div>

        <div className="footer-links">
          <button
            type="button"
            className="nav-btn"
            onClick={() => onSelectPage('open-source')}
          >
            GNU GPL-3.0
          </button>
          <button type="button" className="nav-btn" onClick={() => onSelectPage('docs')}>
            Docs
          </button>
          <button type="button" className="nav-btn" onClick={() => onSelectPage('developer')}>
            API Status
          </button>
          <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" className="nav-btn">
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
