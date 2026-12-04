import { memo, useState } from 'react';
import { MAP_STYLE_LAYERS, type MapStyleConfig } from '../config/mapStyles';

interface MapControlsProps {
  activeStyle: MapStyleConfig;
  onSelectStyle: (style: MapStyleConfig) => void;
  showIndiaBoundary: boolean;
  onToggleIndiaBoundary: (visible: boolean) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetOrientation: () => void;
  onLocateMe: () => void;
  locating: boolean;
}

export const MapControls = memo(function MapControls({
  activeStyle,
  onSelectStyle,
  showIndiaBoundary,
  onToggleIndiaBoundary,
  onZoomIn,
  onZoomOut,
  onResetOrientation,
  onLocateMe,
  locating
}: MapControlsProps) {
  const [layersOpen, setLayersOpen] = useState(false);

  return (
    <div className="map-controls-stack">
      {layersOpen && (
        <div className="layers-popover" role="menu" aria-label="Map layers">
          {MAP_STYLE_LAYERS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              role="menuitemradio"
              aria-checked={layer.id === activeStyle.id}
              className={`layer-option ${layer.id === activeStyle.id ? 'active' : ''}`}
              onClick={() => {
                onSelectStyle(layer);
                setLayersOpen(false);
              }}
            >
              <div>{layer.label}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {layer.description}
              </div>
            </button>
          ))}
          <div style={{ borderTop: '1px solid var(--border-subtle)', margin: '4px 0', paddingTop: '6px' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                padding: '4px 6px',
                cursor: 'pointer',
                color: 'var(--text-primary)'
              }}
            >
              <input
                type="checkbox"
                checked={showIndiaBoundary}
                onChange={(e) => onToggleIndiaBoundary(e.target.checked)}
              />
              <span>Official India Border</span>
            </label>
          </div>
        </div>
      )}

      <div className="control-group">
        <button
          type="button"
          className="control-btn"
          onClick={() => setLayersOpen((o) => !o)}
          title="Map layers"
          aria-label="Toggle map layers"
          aria-expanded={layersOpen}
        >
          ◫
        </button>
        <button
          type="button"
          className="control-btn"
          onClick={onLocateMe}
          title="Current device location (Browser — Not NavIC)"
          aria-label="Locate me"
        >
          {locating ? '…' : '◎'}
        </button>
        <button
          type="button"
          className="control-btn"
          onClick={onResetOrientation}
          title="Compass / Reset view"
          aria-label="Reset compass orientation"
        >
          🧭
        </button>
      </div>

      <div className="control-group">
        <button
          type="button"
          className="control-btn"
          onClick={onZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="control-btn"
          onClick={onZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
        >
          −
        </button>
      </div>
    </div>
  );
});
