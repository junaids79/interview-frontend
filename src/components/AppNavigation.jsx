import React, { useState } from 'react';
import { siteName } from '../brand';
import { mainLinks, recordingLinks } from '../navigation';
import PracticeIcon from './PracticeIcon';
import ProfileMenu from './ProfileMenu';

export default function AppNavigation({ currentPage, user, onNavigate, onSignOut, logoutPending }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const userName = user?.name?.trim().split(/\s+/)[0] || 'User';

  const navigate = page => {
    setMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="app-header">
      <nav className="app-nav page-width" aria-label="Main navigation">
        <button type="button" className="app-brand brand-lockup" aria-label={`${siteName} home`} onClick={() => navigate('home')}>
          <span className="brand-mark" aria-hidden="true">AI</span>
          <span>{siteName}</span>
        </button>
        <div id="app-nav-links" className={`app-nav-links${menuOpen ? ' is-open' : ''}`}>
          <div className="app-practice-nav" role="group" aria-label="Practice modes">
            {recordingLinks.map(({ page, label, shortLabel, icon }) => (
              <button key={page} type="button" className="app-nav-link" aria-label={label}
                aria-current={currentPage === page ? 'page' : undefined} onClick={() => navigate(page)}>
                <PracticeIcon name={icon} />
                {shortLabel}
              </button>
            ))}
          </div>
          {mainLinks.map(({ page, label }) => (
            <button key={page} type="button" className="app-nav-link" aria-current={currentPage === page ? 'page' : undefined}
              onClick={() => navigate(page)}>{label}</button>
          ))}
        </div>
        <div className="app-account">
          <ProfileMenu userName={userName} onSignOut={onSignOut} pending={logoutPending} />
          <button type="button" className="app-menu-toggle" aria-expanded={menuOpen} aria-controls="app-nav-links" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </nav>
    </header>
  );
}
