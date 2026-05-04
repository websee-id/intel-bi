document.addEventListener('DOMContentLoaded', () => {
    const map = new maplibregl.Map({
        container: 'map',
        style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json', // Light style
        center: [118, -2.5],
        zoom: 4.5,
        attributionControl: false
    });

    map.addControl(new maplibregl.NavigationControl(), 'bottom-left');

    map.on('load', () => {
        // Mock GeoJSON Points
        const points = {
            "type": "FeatureCollection",
            "features": [
                { "type": "Feature", "properties": { "budget": 150000000 }, "geometry": { "type": "Point", "coordinates": [106.82, -6.17] } }, // Jakarta
                { "type": "Feature", "properties": { "budget": 50000000 }, "geometry": { "type": "Point", "coordinates": [112.74, -7.25] } }, // Surabaya
                { "type": "Feature", "properties": { "budget": 8000000 }, "geometry": { "type": "Point", "coordinates": [107.61, -6.91] } }, // Bandung
                { "type": "Feature", "properties": { "budget": 150000000 }, "geometry": { "type": "Point", "coordinates": [104.75, -2.99] } }, // Palembang
                { "type": "Feature", "properties": { "budget": 45000000 }, "geometry": { "type": "Point", "coordinates": [98.67, 3.59] } }, // Medan
                { "type": "Feature", "properties": { "budget": 800000 }, "geometry": { "type": "Point", "coordinates": [114.59, -3.32] } }, // Banjarmasin
                { "type": "Feature", "properties": { "budget": 50000000 }, "geometry": { "type": "Point", "coordinates": [116.85, -1.26] } }, // Balikpapan
                { "type": "Feature", "properties": { "budget": 5000000 }, "geometry": { "type": "Point", "coordinates": [119.43, -5.14] } }, // Makassar
                { "type": "Feature", "properties": { "budget": 120000000 }, "geometry": { "type": "Point", "coordinates": [124.84, 1.49] } }, // Manado
                { "type": "Feature", "properties": { "budget": 900000 }, "geometry": { "type": "Point", "coordinates": [140.71, -2.53] } }, // Jayapura
                { "type": "Feature", "properties": { "budget": 20000000 }, "geometry": { "type": "Point", "coordinates": [133.06, -0.86] } }, // Manokwari
                { "type": "Feature", "properties": { "budget": 5000000 }, "geometry": { "type": "Point", "coordinates": [123.6, -10.16] } }, // Kupang
                { "type": "Feature", "properties": { "budget": 120000000 }, "geometry": { "type": "Point", "coordinates": [115.22, -8.65] } }, // Denpasar
                
                // Add more random points to make it look scattered like the image
                ...Array.from({length: 50}).map(() => ({
                    "type": "Feature",
                    "properties": { "budget": Math.random() * 120000000 },
                    "geometry": { "type": "Point", "coordinates": [95 + Math.random() * 45, -10 + Math.random() * 15] }
                }))
            ]
        };

        map.addSource('opportunities', {
            type: 'geojson',
            data: points
        });

        map.addLayer({
            id: 'opportunities-circles',
            type: 'circle',
            source: 'opportunities',
            paint: {
                'circle-color': [
                    'step',
                    ['get', 'budget'],
                    '#22c55e', // < 1M (green)
                    1000000,
                    '#eab308', // 1 - 10M (yellow)
                    10000000,
                    '#f97316', // 10 - 100M (orange)
                    100000000,
                    '#ef4444'  // > 100M (red)
                ],
                'circle-radius': [
                    'step',
                    ['get', 'budget'],
                    3, // < 1M
                    1000000,
                    5, // 1 - 10M
                    10000000,
                    8, // 10 - 100M
                    100000000,
                    12 // > 100M
                ],
                'circle-stroke-width': 1,
                'circle-stroke-color': '#ffffff',
                'circle-opacity': 0.8
            }
        });
    });
});
