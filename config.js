// Configuration for AMS-EDHTAR GitHub Pages
const CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbz5TaE8SQei5072f17aqNw-5QpRQjk-vyxufJ48IDSHzqGiDYKiPkXfjcyILdjzJI0-/exec', // Ganti dengan URL dari Langkah 2.3
  SYNC_INTERVAL: 30000,
  AUTO_SAVE: true,
  APP_NAME: 'AMS-EDHTAR',
  VERSION: '1.0.0'
};

// Function to get API URL
function getApiUrl(endpoint = '') {
  return CONFIG.API_URL + endpoint;
}

// Initialize configuration
function initConfig() {
  const savedConfig = localStorage.getItem('edhtar_config');
  if (savedConfig) {
    Object.assign(CONFIG, JSON.parse(savedConfig));
  }
  
  // Update API URL if not set
  if (CONFIG.API_URL.includes('https://script.google.com/macros/s/AKfycbz5TaE8SQei5072f17aqNw-5QpRQjk-vyxufJ48IDSHzqGiDYKiPkXfjcyILdjzJI0-/exec')) {
    const savedUrl = localStorage.getItem('edhtar_api_url');
    if (savedUrl) {
      CONFIG.API_URL = savedUrl;
    } else {
      // Try to get from URL parameter
      const urlParams = new URLSearchParams(window.location.search);
      const apiUrl = urlParams.get('api');
      if (apiUrl) {
        CONFIG.API_URL = apiUrl;
        localStorage.setItem('edhtar_api_url', apiUrl);
      }
    }
  }
  
  console.log('Configuration loaded:', CONFIG);
}

// Save configuration
function saveConfig() {
  localStorage.setItem('edhtar_config', JSON.stringify(CONFIG));
}

// Update API URL
function updateApiUrl(newUrl) {
  CONFIG.API_URL = newUrl;
  localStorage.setItem('edhtar_api_url', newUrl);
  saveConfig();
  console.log('API URL updated to:', newUrl);
}

// Export
window.AMS_EDHTAR_CONFIG = CONFIG;
window.getApiUrl = getApiUrl;
window.initConfig = initConfig;
window.updateApiUrl = updateApiUrl;