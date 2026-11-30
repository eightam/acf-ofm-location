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
    var SVG_NS = 'http://www.w3.org/2000/svg';
    // Line icons (24x24, stroke) shown instead of the labels on narrow screens.
    var ICONS = {
        map: ['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z', 'M9 3v15', 'M15 6v15'],
        satellite: ['M13 7L9 3 5 7l4 4', 'M17 11l4 4-4 4-4-4', 'M8 12l4 4 6-6-4-4z', 'M16 8l3-3', 'M9 21a6 6 0 0 0-6-6']
    };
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
            map: this._button(labels.map, 'map', false),
            satellite: this._button(labels.satellite, 'satellite', true)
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

    SatelliteToggle.prototype._button = function (label, icon, satellite) {
        var self = this;
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'satellite-toggle-button';
        button.title = label;
        button.setAttribute('aria-label', label);

        var svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'satellite-toggle-icon');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        ICONS[icon].forEach(function (d) {
            var path = document.createElementNS(SVG_NS, 'path');
            path.setAttribute('d', d);
            svg.appendChild(path);
        });
        button.appendChild(svg);

        var text = document.createElement('span');
        text.className = 'satellite-toggle-label';
        text.textContent = label;
        button.appendChild(text);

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
