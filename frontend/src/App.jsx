import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import AuthModal from './components/AuthModal.jsx';
import Icon from './components/Icon.jsx';
import Toast from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import SearchResults from './pages/SearchResults.jsx';
import PropertyDetails from './pages/PropertyDetails.jsx';
import Wishlist from './pages/Wishlist.jsx';
import ChatPage from './pages/ChatPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AboutUs from './pages/AboutUs.jsx';
import ContactUs from './pages/ContactUs.jsx';
import OwnerPortal from './pages/OwnerPortal.jsx';
import {
  fetchAllPropertiesApi,
  fetchPropertyByIdApi,
  searchPropertiesApi
} from './services/searchService.js';
import { logoutUserApi } from './services/userService.js';
import {
  INITIAL_SEARCH_FILTERS,
  hasActiveSearchCriteria,
  validateSearchForm
} from './utils/searchValidation.js';

const PAGE_TO_HASH = {
  home: '#home',
  results: '#results',
  wishlist: '#wishlist',
  chat: '#chat',
  profile: '#profile',
  about: '#about',
  contact: '#contact',
  'owner-dashboard': '#owner/dashboard',
  'owner-properties': '#owner/properties',
  'owner-add-property': '#owner/add-property',
  'owner-inquiries': '#owner/inquiries',
  'owner-profile': '#owner/profile',
  'owner-settings': '#owner/settings'
};

function parseRouteFromHash() {
  if (typeof window === 'undefined') {
    return { page: 'home', propertyId: null };
  }
  const hash = window.location.hash || '#home';
  if (hash.startsWith('#property/')) {
    const id = Number(hash.slice('#property/'.length).trim());
    if (Number.isInteger(id) && id > 0) {
      return { page: 'details', propertyId: id };
    }
  }
  for (const [page, routeHash] of Object.entries(PAGE_TO_HASH)) {
    if (hash === routeHash) {
      return { page, propertyId: null };
    }
  }
  return { page: 'home', propertyId: null };
}

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [route, setRoute] = useState(parseRouteFromHash);
  const [formValues, setFormValues] = useState(INITIAL_SEARCH_FILTERS);
  const [validationErrors, setValidationErrors] = useState({});

  const [featuredResult, setFeaturedResult] = useState(null);
  const [featuredLoading, setFeaturedLoading] = useState(false);
  const [featuredError, setFeaturedError] = useState(null);

  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  const [savedProperties, setSavedProperties] = useState(() => readStorage('rf_wishlist', []));
  const [currentUser, setCurrentUser] = useState(() => readStorage('rf_user', null));
  const [authModalMode, setAuthModalMode] = useState(null); // 'login' | 'register' | null
  const [contactOwnerProp, setContactOwnerProp] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const searchAbortRef = useRef(null);
  const featuredAbortRef = useRef(null);
  const detailsAbortRef = useRef(null);
  const formValuesRef = useRef(formValues);
  formValuesRef.current = formValues;

  const navigateTo = useCallback((page, propertyId = null) => {
    const nextHash =
      page === 'details' && propertyId ? `#property/${propertyId}` : PAGE_TO_HASH[page] || '#home';
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute({ page, propertyId });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const loadFeatured = useCallback(async () => {
    featuredAbortRef.current?.abort();
    const controller = new AbortController();
    featuredAbortRef.current = controller;

    setFeaturedLoading(true);
    setFeaturedError(null);
    try {
      const items = await fetchAllPropertiesApi({ signal: controller.signal });
      if (featuredAbortRef.current === controller) {
        const list = Array.isArray(items) ? items : [];
        setFeaturedResult({
          items: list,
          total_results: list.length,
          engine_mode: 'CATALOG'
        });
        setFeaturedLoading(false);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (featuredAbortRef.current === controller) {
        setFeaturedError(err);
        setFeaturedLoading(false);
      }
    }
  }, []);

  const executeSearch = useCallback(async (criteriaToRun) => {
    const validation = validateSearchForm(criteriaToRun);
    setValidationErrors(validation.errors);
    if (!validation.isValid) {
      return false;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearchLoading(true);
    setSearchError(null);

    try {
      if (hasActiveSearchCriteria(criteriaToRun)) {
        const data = await searchPropertiesApi(criteriaToRun, { signal: controller.signal });
        if (searchAbortRef.current === controller) {
          setSearchResult({ ...data, engine_mode: 'SEARCH' });
          setSearchLoading(false);
        }
      } else {
        const items = await fetchAllPropertiesApi({ signal: controller.signal });
        if (searchAbortRef.current === controller) {
          const list = Array.isArray(items) ? items : [];
          setSearchResult({
            items: list,
            total_results: list.length,
            engine_mode: 'CATALOG'
          });
          setSearchLoading(false);
        }
      }
      return true;
    } catch (err) {
      if (err?.name === 'AbortError') return false;
      if (searchAbortRef.current === controller) {
        setSearchError(err);
        setSearchLoading(false);
      }
      return false;
    }
  }, []);

  const loadPropertyDetails = useCallback(async (propertyId) => {
    if (!propertyId) return;
    detailsAbortRef.current?.abort();
    const controller = new AbortController();
    detailsAbortRef.current = controller;

    setDetailsLoading(true);
    setDetailsError(null);
    setSelectedProperty(null);

    try {
      const data = await fetchPropertyByIdApi(propertyId, { signal: controller.signal });
      if (detailsAbortRef.current === controller) {
        setSelectedProperty(data);
        setDetailsLoading(false);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (detailsAbortRef.current === controller) {
        setDetailsError(err);
        setDetailsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadFeatured();
    const onHash = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      featuredAbortRef.current?.abort();
      searchAbortRef.current?.abort();
      detailsAbortRef.current?.abort();
    };
  }, [loadFeatured]);

  useEffect(() => {
    try {
      window.localStorage.setItem('rf_wishlist', JSON.stringify(savedProperties));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProperties]);

  useEffect(() => {
    try {
      if (currentUser) {
        window.localStorage.setItem('rf_user', JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem('rf_user');
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [currentUser]);

  useEffect(() => {
    if (route.page === 'details' && route.propertyId) {
      loadPropertyDetails(route.propertyId);
    }
  }, [route.page, route.propertyId, loadPropertyDetails]);

  useEffect(() => {
    if (route.page === 'results' && !searchResult && !searchLoading && !searchError) {
      executeSearch(formValuesRef.current);
    }
  }, [route.page, searchResult, searchLoading, searchError, executeSearch]);

  const handleFieldChange = (field, value) => {
    setFormValues((prev) => {
      const next = { ...prev, [field]: value };
      setValidationErrors(validateSearchForm(next).errors);
      return next;
    });
  };

  const handleBatchChange = (patch) => {
    setFormValues((prev) => {
      const next = { ...prev, ...patch };
      setValidationErrors(validateSearchForm(next).errors);
      return next;
    });
  };

  const handleSearchSubmit = async (event) => {
    if (event?.preventDefault) event.preventDefault();
    const validation = validateSearchForm(formValues);
    setValidationErrors(validation.errors);
    if (!validation.isValid) return;

    navigateTo('results');
    await executeSearch(formValues);
  };

  const handleCategorySearch = async (criteriaPatch) => {
    const next = { ...INITIAL_SEARCH_FILTERS, ...criteriaPatch };
    setFormValues(next);
    setValidationErrors({});
    navigateTo('results');
    await executeSearch(next);
  };

  const handleSortChange = async (sortBy, sortOrder) => {
    const next = { ...formValues, sort_by: sortBy, sort_order: sortOrder };
    setFormValues(next);
    await executeSearch(next);
  };

  const handleResetFilters = async () => {
    setFormValues(INITIAL_SEARCH_FILTERS);
    setValidationErrors({});
    if (route.page === 'results') {
      await executeSearch(INITIAL_SEARCH_FILTERS);
    }
  };

  const handleToggleSave = (property) => {
    if (!property?.property_id) return;
    setSavedProperties((prev) => {
      const exists = prev.some((p) => p.property_id === property.property_id);
      if (exists) {
        showToast(`Removed #${property.property_id} from Wishlist.`);
        return prev.filter((p) => p.property_id !== property.property_id);
      }
      showToast(`Saved #${property.property_id} to Wishlist.`);
      return [property, ...prev];
    });
  };

  const handleLogout = async () => {
    try {
      await logoutUserApi();
    } catch {
      // Stateless logout fallback
    }
    setCurrentUser(null);
    showToast('Signed out cleanly.');
    if (route.page.startsWith('owner-')) {
      navigateTo('home');
    }
  };

  const savedIds = savedProperties.map((p) => p.property_id);
  const isOwner = currentUser?.role === 'OWNER';
  const isTenant = currentUser?.role === 'TENANT';
  const isOwnerRoute = route.page.startsWith('owner-');

  return (
    <div className="rf-shell">
      <Navbar
        currentPage={route.page}
        onNavigate={navigateTo}
        wishlistCount={savedProperties.length}
        currentUser={currentUser}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onLogout={handleLogout}
      />

      <main className="rf-main">
        {route.page === 'home' ? (
          <Home
            formValues={formValues}
            validationErrors={validationErrors}
            onFieldChange={handleFieldChange}
            onBatchChange={handleBatchChange}
            onSearchSubmit={handleSearchSubmit}
            onCategorySearch={handleCategorySearch}
            featuredResult={featuredResult}
            featuredLoading={featuredLoading}
            featuredError={featuredError}
            onRetryFeatured={loadFeatured}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onViewDetails={(id) => navigateTo('details', id)}
            onContactOwner={(prop) => setContactOwnerProp(prop)}
            onNavigate={navigateTo}
            currentUser={currentUser}
          />
        ) : route.page === 'results' ? (
          <SearchResults
            formValues={formValues}
            validationErrors={validationErrors}
            onFieldChange={handleFieldChange}
            onBatchChange={handleBatchChange}
            onSearchSubmit={handleSearchSubmit}
            onSortChange={handleSortChange}
            onResetFilters={handleResetFilters}
            searchResult={searchResult}
            isLoading={searchLoading}
            error={searchError}
            onRetry={() => executeSearch(formValues)}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onViewDetails={(id) => navigateTo('details', id)}
            onContactOwner={(prop) => setContactOwnerProp(prop)}
          />
        ) : route.page === 'details' ? (
          <PropertyDetails
            property={selectedProperty}
            isLoading={detailsLoading}
            error={detailsError}
            onRetry={() => loadPropertyDetails(route.propertyId)}
            onBack={() => navigateTo('results')}
            isSaved={savedIds.includes(route.propertyId)}
            onToggleSave={handleToggleSave}
            onOpenChat={() => navigateTo('chat')}
          />
        ) : route.page === 'wishlist' ? (
          isOwner ? (
            /* Owners do not have rental wishlists */
            <div className="rf-container" style={{ padding: '3rem 1rem', maxWidth: '600px', margin: '0 auto' }}>
              <div className="rf-status-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
                <Icon name="real_estate_agent" size={36} />
                <h2 style={{ margin: '0.5rem 0' }}>Owner Account Active</h2>
                <p style={{ color: 'var(--rf-on-variant)', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
                  The Wishlist is designed for prospective tenants to save favorite rentals. As a Property Owner, you can view, edit, and publish your listings in the Owner Suite.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button type="button" className="rf-btn rf-btn-secondary" onClick={() => navigateTo('owner-dashboard')}>
                    <span>Open Owner Dashboard</span>
                  </button>
                  <button type="button" className="rf-btn rf-btn-outline" onClick={() => navigateTo('owner-properties')}>
                    <span>My Properties</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Wishlist
              savedProperties={savedProperties}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onClearWishlist={() => setSavedProperties([])}
              onViewDetails={(id) => navigateTo('details', id)}
              onContactOwner={(prop) => setContactOwnerProp(prop)}
              onBrowseProperties={() => navigateTo('results')}
            />
          )
        ) : route.page === 'chat' ? (
          <ChatPage onBrowseProperties={() => navigateTo('results')} />
        ) : route.page === 'profile' ? (
          isOwner ? (
            /* Redirect owner to owner profile */
            <OwnerPortal
              activeTab="owner-profile"
              currentUser={currentUser}
              onNavigate={navigateTo}
              onViewProperty={(id) => navigateTo('details', id)}
              onOpenAuth={(m) => setAuthModalMode(m)}
              onLogout={handleLogout}
              onNotify={showToast}
            />
          ) : (
            <ProfilePage
              currentUser={currentUser}
              onOpenAuth={(m) => setAuthModalMode(m)}
              onApplyPreferencesSearch={(patch) => handleCategorySearch(patch)}
            />
          )
        ) : route.page === 'about' ? (
          <AboutUs onNavigate={navigateTo} />
        ) : route.page === 'contact' ? (
          <ContactUs onNavigate={navigateTo} />
        ) : isOwnerRoute ? (
          isTenant ? (
            /* Tenant accessing owner route */
            <div className="rf-container" style={{ padding: '3rem 1rem', maxWidth: '600px', margin: '0 auto' }}>
              <div className="rf-status-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
                <Icon name="info" size={36} />
                <h2 style={{ margin: '0.5rem 0' }}>Owner Portal Reserved</h2>
                <p style={{ color: 'var(--rf-on-variant)', margin: '0 0 1.5rem', lineHeight: 1.6 }}>
                  You are currently signed in as a <strong>Tenant</strong> ({currentUser.tenant_name || currentUser.email}).
                  The Owner Portal is for property owners to list and manage rental accommodations.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button type="button" className="rf-btn rf-btn-secondary" onClick={() => navigateTo('results')}>
                    <Icon name="search" size={17} />
                    <span>Search Rental Properties</span>
                  </button>
                  <button
                    type="button"
                    className="rf-btn rf-btn-outline"
                    onClick={() => {
                      handleLogout();
                      setAuthModalMode('login');
                    }}
                  >
                    <span>Switch to Owner Account</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <OwnerPortal
              activeTab={route.page}
              currentUser={currentUser}
              onNavigate={navigateTo}
              onViewProperty={(id) => navigateTo('details', id)}
              onOpenAuth={(m) => setAuthModalMode(m)}
              onLogout={handleLogout}
              onNotify={showToast}
            />
          )
        ) : null}
      </main>

      {!isOwnerRoute ? (
        <Footer
          onNavigate={navigateTo}
          onFilterByType={(type, bhk = '') =>
            handleCategorySearch({ property_type: type, bhk_room_type: bhk })
          }
        />
      ) : null}

      {authModalMode ? (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            showToast(
              `Welcome, ${user?.owner_name || user?.tenant_name || user?.email}!`
            );
            if (user?.role === 'OWNER') {
              navigateTo('owner-dashboard');
            } else {
              navigateTo('home');
            }
          }}
        />
      ) : null}

      <Toast
        message={toast?.message}
        type={toast?.type}
        onDismiss={() => setToast(null)}
      />

      {contactOwnerProp ? (
        <div
          className="rf-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Owner Contact Information"
        >
          <div className="rf-modal-panel">
            <button
              type="button"
              className="rf-modal-close"
              onClick={() => setContactOwnerProp(null)}
              aria-label="Close contact dialog"
            >
              <Icon name="close" size={20} />
            </button>
            <div className="rf-eyebrow">VERIFIED OWNER DETAILS</div>
            <h2 style={{ margin: '0.25rem 0 0.75rem' }}>
              {contactOwnerProp.owner?.owner_name || 'Property Owner'}
            </h2>
            <div className="rf-detail-panel" style={{ marginBottom: '1rem' }}>
              <div className="rf-detail-row">
                <span>Property</span>
                <strong>
                  #{contactOwnerProp.property_id} {contactOwnerProp.property_type}
                </strong>
              </div>
              <div className="rf-detail-row">
                <span>Phone</span>
                <strong className="tabular-nums">
                  {contactOwnerProp.owner?.phone || 'Not provided'}
                </strong>
              </div>
              <div className="rf-detail-row">
                <span>Email</span>
                <strong>{contactOwnerProp.owner?.email || 'Not provided'}</strong>
              </div>
              <div className="rf-detail-row">
                <span>Visiting Hours / Notes</span>
                <strong>{contactOwnerProp.owner?.contact_information || 'Standard hours'}</strong>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                className="rf-btn rf-btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  const id = contactOwnerProp.property_id;
                  setContactOwnerProp(null);
                  navigateTo('details', id);
                }}
              >
                Open Full Property Details
              </button>
              <button
                type="button"
                className="rf-btn rf-btn-outline"
                onClick={() => setContactOwnerProp(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
