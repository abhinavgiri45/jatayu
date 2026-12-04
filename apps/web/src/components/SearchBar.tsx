import type { PlaceSearchResult } from '@jatayu/api-contracts';
import { JatayuCrest } from './JatayuCrest';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmitSearch: () => void;
  onClear: () => void;
  onOpenDirections: () => void;
  onOpenDiagnostics: () => void;
  suggestions: PlaceSearchResult[];
  loading: boolean;
  errorMessage: string | null;
  emptyNotice: string | null;
  onSelectSuggestion: (place: PlaceSearchResult) => void;
}

export function SearchBar({
  query,
  onQueryChange,
  onSubmitSearch,
  onClear,
  onOpenDirections,
  onOpenDiagnostics,
  suggestions,
  loading,
  errorMessage,
  emptyNotice,
  onSelectSuggestion
}: SearchBarProps) {
  const showDropdown = loading || Boolean(errorMessage) || Boolean(emptyNotice) || suggestions.length > 0;

  return (
    <>
      <form
        className="search-bar-box"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitSearch();
        }}
        role="search"
        aria-label="Search JATAYU places"
      >
        <button
          type="button"
          className="brand-chip-btn"
          onClick={onOpenDiagnostics}
          title="JATAYU Settings & Positioning Info"
          aria-label="Open JATAYU Settings and Positioning Diagnostics"
        >
          <JatayuCrest size={30} />
        </button>

        <input
          type="text"
          className="search-input"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search India — cities, streets, landmarks..."
          aria-label="Search destination"
        />

        {query && (
          <button
            type="button"
            className="icon-btn"
            onClick={onClear}
            title="Clear search"
            aria-label="Clear search"
          >
            ✕
          </button>
        )}

        <button
          type="button"
          className="icon-btn primary-accent"
          onClick={onOpenDirections}
          title="Get directions"
          aria-label="Open directions"
        >
          ↱
        </button>
      </form>

      {showDropdown && (
        <div className="floating-card" role="region" aria-label="Search suggestions">
          {loading && (
            <div style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Searching OpenStreetMap places…
            </div>
          )}

          {!loading && errorMessage && (
            <div className="inline-error" style={{ margin: '8px' }}>
              {errorMessage}
            </div>
          )}

          {!loading && !errorMessage && emptyNotice && suggestions.length === 0 && (
            <div style={{ padding: '12px 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {emptyNotice}
            </div>
          )}

          {!loading && suggestions.length > 0 && (
            <div className="suggestions-list">
              {suggestions.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  className="suggestion-item"
                  onClick={() => onSelectSuggestion(place)}
                >
                  <span className="suggestion-title">{place.name}</span>
                  <span className="suggestion-sub">{place.displayName}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
