/**
 * Karte/Satellit layer switch for MapLibre GL.
 *
 * Adds the swisstopo SWISSIMAGE aerial imagery (free, no API key) as a raster
 * layer on top of the existing style and toggles it on demand. The existing
 * style stays the default and is never replaced.
 *
 * Usage: map.addControl(new SatelliteToggle({ labels: { map: 'Karte', satellite: 'Satellit' } }), 'top-left');
 */
(function (window) {
    'use strict';

    var LAYER_ID = 'swisstopo-swissimage';
    var DEFAULTS = {
        tiles: 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg',
        // SWISSIMAGE coverage (Switzerland, Liechtenstein and the border strip). No requests outside it.
        bounds: [5.1, 45.3, 11.6, 48.3],
        maxzoom: 20,
        attribution: '<a href="https://www.swisstopo.admin.ch/" target="_blank" rel="noopener">&copy; swisstopo</a>',
        labels: { map: 'Karte', satellite: 'Satellit' },
        active: false
    };

    function SatelliteToggle(options) {
        options = options || {};
        this._options = {};
        for (var key in DEFAULTS) {
            this._options[key] = options[key] !== undefined ? options[key] : DEFAULTS[key];
        }
        this._active = !!this._options.active;
    }

    SatelliteToggle.prototype.onAdd = function (map) {
        var self = this;
        var labels = this._options.labels;

        this._map = map;
        this._container = document.createElement('div');
        this._container.className = 'maplibregl-ctrl maplibregl-ctrl-group satellite-toggle';
        this._container.setAttribute('role', 'group');

        this._buttons = {
            map: this._button(labels.map, false),
            satellite: this._button(labels.satellite, true)
        };

        this._ensureLayer = function () { self._addLayer(); };
        map.on('style.load', this._ensureLayer);
        if (map.isStyleLoaded()) {
            this._addLayer();
        }

        this._render();
        return this._container;
    };

    SatelliteToggle.prototype.onRemove = function () {
        this._map.off('style.load', this._ensureLayer);
        if (this._container.parentNode) {
            this._container.parentNode.removeChild(this._container);
        }
        this._map = null;
    };

    SatelliteToggle.prototype.setActive = function (active) {
        this._active = !!active;
        this._addLayer();
        this._render();
    };

    SatelliteToggle.prototype._button = function (label, satellite) {
        var self = this;
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'satellite-toggle-button';
        button.textContent = label;
        button.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            self.setActive(satellite);
        });
        this._container.appendChild(button);
        return button;
    };

    SatelliteToggle.prototype._addLayer = function () {
        var map = this._map;
        if (!map || !map.getStyle()) {
            return;
        }
        try {
            if (!map.getSource(LAYER_ID)) {
                map.addSource(LAYER_ID, {
                    type: 'raster',
                    tiles: [this._options.tiles],
                    tileSize: 256,
                    maxzoom: this._options.maxzoom,
                    bounds: this._options.bounds,
                    attribution: this._options.attribution
                });
            }
            if (!map.getLayer(LAYER_ID)) {
                map.addLayer({
                    id: LAYER_ID,
                    type: 'raster',
                    source: LAYER_ID,
                    layout: { visibility: this._active ? 'visible' : 'none' }
                });
            }
            map.setLayoutProperty(LAYER_ID, 'visibility', this._active ? 'visible' : 'none');
        } catch (e) {
            // Style not ready yet; style.load adds the layer.
        }
    };

    SatelliteToggle.prototype._render = function () {
        var active = this._active;
        this._buttons.map.setAttribute('aria-pressed', active ? 'false' : 'true');
        this._buttons.satellite.setAttribute('aria-pressed', active ? 'true' : 'false');
    };

    window.SatelliteToggle = SatelliteToggle;
})(window);
