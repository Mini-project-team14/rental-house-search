import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import SearchResults from './pages/SearchResults.jsx';
import PropertyDetails from './pages/PropertyDetails.jsx';
import { fetchPropertyByIdApi, searchPropertiesApi } from './services/searchService.js';
import { validateSearchForm } from './utils/searchValidation.js';

const INITIAL_FILTERS = {
  query: '',
  location: '',
  property_type: '',
  bhk_room_type: '',
  city: '',
  area: '',
  pincode: '',
  min_rent: '',
  max_rent: '',
  amenities: '',
  sort_by: '',
  sort_order: 'asc'
};

function parseRouteFromHash() {
  if (typeof window === 'undefined') {
    return { page: 'home', propertyId: null };
  }
  const hash = window.location.hash || '#home';
  if (hash.startsWith('#property/')) {
    const rawId = hash.slice('#property/'.length).trim();
    const numericId = Number(rawId);
    if (Number.isInteger(numericId) && numericId > 0) {
      return { page: 'details', propertyId: numericId };
    }
  }
  if (hash === '#results') {
    return { page: 'results', propertyId: null };
  }
  return { page: 'home', propertyId: null };
}

export default function App() {
  const [route, setRoute] = useState(parseRouteFromHash);
  const [formValues, setFormValues] = useState(INITIAL_FILTERS);
  const [validationErrors, setValidationErrors] = useState({});

  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  const searchAbortRef = useRef(null);
  const detailsAbortRef = useRef(null);
  const formValuesRef = useRef(formValues);
  formValuesRef.current = formValues;

  const navigateTo = useCallback((page, propertyId = null) => {
    const nextHash =
      page === 'details' && propertyId
        ? `#property/${propertyId}`
        : page === 'results'
          ? '#results'
          : '#home';

    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute({ page, propertyId });
  }, []);

  const executeSearch = useCallback(async (criteriaToRun) => {
    const validation = validateSearchForm(criteriaToRun);
    setValidationErrors(validation.errors);
    if (!validation.isValid) {
      return false;
    }

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearchLoading(true);
    setSearchError(null);

    try {
      const data = await searchPropertiesApi(criteriaToRun, { signal: controller.signal });
      if (searchAbortRef.current === controller) {
        setSearchResult(data);
        setSearchLoading(false);
      }
      return true;
    } catch (err) {
      if (err?.name === 'AbortError') {
        return false;
      }
      if (searchAbortRef.current === controller) {
        setSearchError(err);
        setSearchLoading(false);
      }
      return false;
    }
  }, []);

  const loadPropertyDetails = useCallback(async (propertyId) => {
    if (!propertyId) {
      return;
    }
    if (detailsAbortRef.current) {
      detailsAbortRef.current.abort();
    }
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
      if (err?.name === 'AbortError') {
        return;
      }
      if (detailsAbortRef.current === controller) {
        setDetailsError(err);
        setDetailsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      searchAbortRef.current?.abort();
      detailsAbortRef.current?.abort();
    };
  }, []);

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
      const check = validateSearchForm(next);
      setValidationErrors(check.errors);
      return next;
    });
  };

  const handleSearchSubmit = async (event) => {
    if (event?.preventDefault) {
      event.preventDefault();
    }
    const validation = validateSearchForm(formValues);
    setValidationErrors(validation.errors);
    if (!validation.isValid) {
      return;
    }
    navigateTo('results');
    await executeSearch(formValues);
  };

  const handleResetFilters = async () => {
    setFormValues(INITIAL_FILTERS);
    setValidationErrors({});
    if (route.page === 'results') {
      await executeSearch(INITIAL_FILTERS);
    }
  };

  const handleNavbarNavigate = (targetPage) => {
    if (targetPage === 'results') {
      navigateTo('results');
      if (!searchResult && !searchLoading) {
        executeSearch(formValues);
      }
      return;
    }
    navigateTo('home');
  };

  const handleViewDetails = (propertyId) => {
    navigateTo('details', propertyId);
  };

  return (
    <div className="app-shell">
      <Navbar
        currentPage={route.page}
        onNavigate={handleNavbarNavigate}
        hasResults={Boolean(searchResult)}
      />

      <main className="main-content">
        {route.page === 'home' ? (
          <Home
            formValues={formValues}
            validationErrors={validationErrors}
            onFieldChange={handleFieldChange}
            onSearchSubmit={handleSearchSubmit}
            onResetFilters={handleResetFilters}
            isLoading={searchLoading}
            error={searchError}
          />
        ) : route.page === 'results' ? (
          <SearchResults
            formValues={formValues}
            validationErrors={validationErrors}
            onFieldChange={handleFieldChange}
            onSearchSubmit={handleSearchSubmit}
            onResetFilters={handleResetFilters}
            searchResult={searchResult}
            isLoading={searchLoading}
            error={searchError}
            onRetry={() => executeSearch(formValues)}
            onViewDetails={handleViewDetails}
          />
        ) : (
          <PropertyDetails
            property={selectedProperty}
            isLoading={detailsLoading}
            error={detailsError}
            onRetry={() => loadPropertyDetails(route.propertyId)}
            onBack={() => navigateTo('results')}
          />
        )}
      </main>

      <footer className="app-footer">
        Rental House and PG Search Engine • Multiprocess Search Engine with Persistent Index
      </footer>
    </div>
  );
}
