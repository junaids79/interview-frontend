import React from 'react';
import { siteName } from '../brand';
import { navigationLinks } from '../navigation';

const groups = ['Workspace', 'Practice', 'Resources'];

export default function Footer({ currentPage, onNavigate }) {
  const navigate = (event, page) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(page);
  };

  return (
    <footer className="app-footer">
      <div className="app-footer-inner page-width">
        <div className="app-footer-brand">
          <a className="brand-lockup" href="#home" aria-label={`${siteName} home`}
            onClick={event => navigate(event, 'home')}>
            <span className="brand-mark" aria-hidden="true">AI</span>
            <span>{siteName}</span>
          </a>
          <p>© {new Date().getFullYear()} {siteName}</p>
        </div>
        <nav className="app-footer-links" aria-label="Footer navigation">
          {groups.map(group => (
            <section className="app-footer-group" key={group}>
              <h2>{group}</h2>
              <ul>
                {navigationLinks.filter(link => link.group === group).map(({ page, label }) => (
                  <li key={page}>
                    <a href={`#${page}`} aria-current={currentPage === page ? 'page' : undefined}
                      onClick={event => navigate(event, page)}>{label}</a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </div>
    </footer>
  );
}
