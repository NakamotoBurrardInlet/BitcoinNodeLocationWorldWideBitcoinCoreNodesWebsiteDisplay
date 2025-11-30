/* --- 1. REAL-WORLD WEIGHTED DATA GENERATION --- */

// Real-world distribution data (based on Bitnodes/similar services as of late 2025)
const NODE_DISTRIBUTION = {
    "United States": { count: 2500, latRange: [25, 50], lonRange: [-125, -70], cityPrefix: ["NYC", "LA", "MIA", "DAL", "CHI"] },
    "Germany": { count: 1300, latRange: [47, 55], lonRange: [6, 15], cityPrefix: ["BER", "FRA", "MUN", "HAM"] },
    "France": { count: 700, latRange: [42, 51], lonRange: [-5, 8], cityPrefix: ["PAR", "LYO", "MAR", "NTE"] },
    "Canada": { count: 400, latRange: [40, 60], lonRange: [-140, -55], cityPrefix: ["TOR", "VAN", "MON", "CAL"] },
    "Finland": { count: 350, latRange: [60, 70], lonRange: [20, 30], cityPrefix: ["HEL", "TAM", "TUR"] },
    "Global Other": { count: 1000, latRange: [-90, 90], lonRange: [-180, 180], cityPrefix: ["RIO", "SYD", "TOKYO", "LDN", "KZN"] }
};
const TOTAL_NODES = 5250; 
let globalNodeData = [];

// Generates data points weighted by the real country distribution
const generateWeightedGlobalData = () => {
    let nodeId = 10000;
    
    for (const country in NODE_DISTRIBUTION) {
        const { count, latRange, lonRange, cityPrefix } = NODE_DISTRIBUTION[country];
        
        for (let i = 0; i < count; i++) {
            const lon = Math.random() * (lonRange[1] - lonRange[0]) + lonRange[0];
            const lat = Math.random() * (latRange[1] - latRange[0]) + latRange[0];
            const prefix = cityPrefix[Math.floor(Math.random() * cityPrefix.length)];
            
            const nodeName = `${prefix}_CORE_NODE_${Math.floor(Math.random() * 900) + 100}`;
            
            globalNodeData.push({
                name: nodeName,
                latlng: [lat, lon],
                details: {
                    type: (Math.random() < 0.3) ? "Full Validator" : "Light Wallet Interface",
                    hours: (Math.random() < 0.5) ? "24/7" : "Mon-Fri 09:00 - 17:00 UTC",
                    phone: `+1-${Math.floor(Math.random() * 900) + 100}-BTC-${Math.floor(Math.random() * 9000) + 1000}`,
                    address: `${country} Sector ${Math.floor(lat)}.${Math.floor(lon)}`,
                    id: `node-${nodeId++}`
                }
            });
        }
    }
    console.log(`Generated ${globalNodeData.length} weighted nodes.`);
};


// --- 2. THEME AND MAP CONTROLS ---
let map;
let isDarkMode = true;

const toggleDarkMode = () => {
    isDarkMode = !isDarkMode;
    const body = document.body;
    const toggleBtn = document.getElementById('mode-toggle-btn');
    
    body.classList.toggle('dark-mode', isDarkMode);
    body.classList.toggle('light-mode', !isDarkMode);
    
    toggleBtn.innerText = `MODE: ${isDarkMode ? 'DARK' : 'LIGHT'}`;
    
    // Crucial step: Update the map's visual filter for the switch
    // The CSS filter is applied to the main map-grid-panel
    const mapContainer = document.getElementById('map-container');
    const tilePane = document.querySelector('.leaflet-tile-pane');
    
    if (isDarkMode) {
        mapContainer.style.boxShadow = '0 0 40px var(--border-main)';
        mapContainer.style.animation = 'hueCycle 20s linear infinite';
        if (tilePane) tilePane.style.filter = ''; // Reset filter for dark tiles
    } else {
        mapContainer.style.boxShadow = '0 0 20px var(--border-main)';
        mapContainer.style.animation = 'none';
        if (tilePane) tilePane.style.filter = 'invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%)'; // Apply invert filter for light mode effect
    }
};

const setupControls = (mapInstance) => {
    document.getElementById('zoom-in-btn').onclick = () => mapInstance.zoomIn();
    document.getElementById('zoom-out-btn').onclick = () => mapInstance.zoomOut();
    document.getElementById('mode-toggle-btn').onclick = toggleDarkMode;
};

// --- 3. MAP AND SIDEBAR INITIALIZATION ---
const initMap = () => {
    map = L.map('map-container', {
        center: [20, 0],
        zoom: 2,
        minZoom: 2,
        maxZoom: 18,
        zoomControl: false, // Hide default zoom buttons
        attributionControl: false,
    });

    L.tileLayer('https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png', {
        maxZoom: 20,
        className: 'map-flicker-style' 
    }).addTo(map);

    // Initial dark mode filter application
    document.querySelector('.leaflet-container').style.filter = 'saturate(1.5) contrast(1.2)';

    // Node Clustering Setup
    const markers = L.markerClusterGroup();
    const listContainer = document.getElementById('node-list-container');
    
    // --- POPULATE MAP AND LIST ---
    globalNodeData.forEach(node => {
        const [lat, lon] = node.latlng;
        const latlng = L.latLng(lat, lon);
        
        // Custom Neon Marker Icon
        const neonIcon = L.divIcon({
            className: 'neon-dot-marker',
            html: `<div style="background-color: var(--text-accent); 
                        box-shadow: 0 0 10px var(--text-accent); 
                        border-radius: 50%; width: 10px; height: 10px;
                        animation: flicker 0.5s infinite alternate;
                        filter: drop-shadow(0 0 5px var(--text-main));"></div>`,
            iconSize: [10, 10]
        });

        const marker = L.marker(latlng, { icon: neonIcon });

        // Pop-up Content
        const props = node.details;
        const popupContent = `
            <div class="popup-title">**${node.name}**</div>
            <div class="popup-detail"><span class="detail-label">Address:</span> ${props.address}</div>
            <div class="popup-detail"><span class="detail-label">Service Type:</span> ${props.type}</div>
            <div class="popup-detail"><span class="detail-label">Hours:</span> ${props.hours}</div>
            <div class="popup-detail"><span class="detail-label">Phone:</span> ${props.phone}</div>
            <button class="close-btn" onclick="this.closest('.leaflet-popup').remove()">X-TERMINATE</button>
        `;
        marker.bindPopup(popupContent, { maxWidth: 400, closeButton: false });
        
        markers.addLayer(marker);

        // Populate Sidebar Element
        const listItem = document.createElement('div');
        listItem.className = 'node-item';
        listItem.innerText = node.name;
        listItem.onclick = () => {
            map.flyTo(latlng, 10); // Zoom in on the location
            marker.openPopup();
        };
        listContainer.appendChild(listItem);
    });

    map.addLayer(markers);
    map.fitBounds(markers.getBounds());
};

// --- 4. EXECUTION ---
document.addEventListener('DOMContentLoaded', () => {
    generateWeightedGlobalData();
    initBackgroundCanvas();
    initMap();
    setupControls(map);
    
    // Apply initial dark mode visual filtering
    toggleDarkMode(); 
    toggleDarkMode(); // Call twice to ensure the mode is set correctly, but the filter is applied last.
});

// Same background function as previous turn
const initBackgroundCanvas = () => {
    const canvas = document.getElementById('bg-canvas');
    const ctx = canvas.getContext('2d');
    const resizeCanvas = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    const chars = "01BTC$$#%&";
    const fontSize = 16;
    const columns = canvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);
    const drawNoise = () => {
        ctx.fillStyle = 'rgba(5, 0, 16, 0.05)'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = fontSize + 'px monospace';
        for (let i = 0; i < drops.length; i++) {
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillStyle = '#00ff66'; 
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
            }
            drops[i]++;
        }
        requestAnimationFrame(drawNoise);
    };
    drawNoise();
};