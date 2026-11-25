import { useState } from 'react';
import Icon from './Icon.jsx';

export default function Navbar({
  currentPage,
  onNavigate,
  wishlistCount = 0,
  currentUser = null,
  onOpenAuth,
  onLogout
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page) => {
    setDropdownOpen(false);
    setMobileOpen(false);
    onNavigate(page);
  };

  const navItems = [
    { key: 'home', label: 'Home' },
    { key: 'results', label: 'Search Properties' },
    { key: 'wishlist', label: 'Wishlist', badge: wishlistCount },
    { key: 'chat', label: 'Chat', badge: 0, badgeSolid: true },
    { key: 'about', label: 'About Us' },
    { key: 'contact', label: 'Contact Us' },
    {
      key: currentUser?.role === 'OWNER' ? 'owner-dashboard' : 'owner-add-property',
      label: currentUser?.role === 'OWNER' ? 'Owner Portal' : 'List Your Property'
    }
  ];

  const displayName =
    currentUser?.owner_name || currentUser?.tenant_name || currentUser?.email || 'Guest';
  const roleLabel = currentUser?.role === 'OWNER' ? 'Property Owner' : 'Tenant';

  return (
    <header className="rf-header">
      <div className="rf-header-inner">
        <button
          type="button"
          className="rf-brand-btn"
          onClick={() => handleNav('home')}
          aria-label="RentFinder Home"
        >
          <div className="rf-brand-icon">
            <Icon name="apartment" size={22} />
          </div>
          <div className="rf-brand-text">
            <div className="rf-brand-title-row">
              <span className="rf-brand-name">RentFinder</span>
              <span className="rf-brand-tag">Rental &amp; PG Finder</span>
            </div>
          </div>
        </button>

        <nav className="rf-nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive =
              currentPage === item.key ||
              (item.key.startsWith('owner-') && currentPage.startsWith('owner-'));
            return (
              <button
                key={item.key}
                type="button"
                className={`rf-nav-item${isActive ? ' active' : ''}`}
                onClick={() => handleNav(item.key)}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 ? (
                  <span className={`rf-nav-badge${item.badgeSolid ? ' solid' : ''}`}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="rf-header-actions">
          {currentUser ? (
            <div className="rf-user-menu">
              <button
                type="button"
                className="rf-user-trigger"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
              >
                <div className="rf-avatar-circle">
                  <Icon name="person" size={18} />
                </div>
                <div className="rf-user-meta">
                  <span className="rf-user-name">{displayName}</span>
                  <span className="rf-user-role">{roleLabel}</span>
                </div>
                <Icon name="expand_more" size={18} />
              </button>

              {dropdownOpen ? (
                <div className="rf-user-dropdown" role="menu">
                  <button
                    type="button"
                    className="rf-dropdown-item"
                    onClick={() =>
                      handleNav(currentUser.role === 'OWNER' ? 'owner-profile' : 'profile')
                    }
                  >
                    <Icon name="account_circle" size={17} />
                    <span>My Profile</span>
                  </button>
                  {currentUser.role === 'OWNER' ? (
                    <button
                      type="button"
                      className="rf-dropdown-item"
                      onClick={() => handleNav('owner-dashboard')}
                    >
                      <Icon name="dashboard" size={17} />
                      <span>Owner Dashboard</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="rf-dropdown-item"
                    onClick={() => handleNav('wishlist')}
                  >
                    <Icon name="favorite" size={17} />
                    <span>Wishlist ({wishlistCount})</span>
                  </button>
                  <button
                    type="button"
                    className="rf-dropdown-item"
                    onClick={() => handleNav('owner-settings')}
                  >
                    <Icon name="settings" size={17} />
                    <span>Settings</span>
                  </button>
                  <div className="rf-dropdown-divider" />
                  <button
                    type="button"
                    className="rf-dropdown-item danger"
                    onClick={() => {
                      setDropdownOpen(false);
                      onLogout();
                    }}
                  >
                    <Icon name="logout" size={17} />
                    <span>Logout</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <button
                type="button"
                className="rf-btn rf-btn-outline"
                onClick={() => onOpenAuth('login')}
              >
                Login
              </button>
              <button
                type="button"
                className="rf-btn rf-btn-secondary"
                onClick={() => onOpenAuth('register')}
              >
                Sign Up
              </button>
            </>
          )}

          <button
            type="button"
            className="rf-mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="rf-mobile-drawer">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`rf-nav-item${currentPage === item.key ? ' active' : ''}`}
              onClick={() => handleNav(item.key)}
            >
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 ? (
                <span className="rf-nav-badge">{item.badge}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </header>
  );
}
