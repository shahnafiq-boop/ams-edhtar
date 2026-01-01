// Integration between existing AMS-EDHTAR and Google Sheets API
document.addEventListener('DOMContentLoaded', function() {
  // Initialize configuration
  initConfig();
  
  // Setup API URL input modal
  setupApiUrlModal();
  
  // Override existing functions
  integrateWithGoogleSheets();
  
  // Add sync status indicator
  addSyncIndicator();
  
  // Test connection on load
  setTimeout(() => {
    window.AMS_API.testConnection().then(result => {
      if (result.success) {
        showNotification('✅ Connected to Google Sheets API', 'success');
      } else {
        showNotification('⚠️ Using local storage (offline mode)', 'warning');
      }
    });
  }, 1000);
});

function setupApiUrlModal() {
  // Check if API URL is configured
  if (CONFIG.API_URL.includes('PASTE_YOUR_API_URL_HERE')) {
    // Show configuration modal
    const modalHtml = `
      <div id="configModal" style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000;
      ">
        <div style="
          background: white;
          padding: 30px;
          border-radius: 10px;
          max-width: 500px;
          width: 90%;
        ">
          <h2>🔧 Configure AMS-EDHTAR</h2>
          <p>Please enter your Google Apps Script API URL:</p>
          
          <input type="text" id="apiUrlInput" placeholder="https://script.google.com/macros/s/.../exec" 
                 style="width: 100%; padding: 10px; margin: 10px 0; border: 2px solid #3498db; border-radius: 5px;">
          
          <p><small>Get this URL from Google Apps Script deployment</small></p>
          
          <button onclick="saveApiUrl()" style="
            background: #2ecc71;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
            margin-right: 10px;
          ">Save & Continue</button>
          
          <button onclick="skipApiSetup()" style="
            background: #e74c3c;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 5px;
            cursor: pointer;
          ">Skip (Use Local Only)</button>
        </div>
      </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHtml);
  }
}

function saveApiUrl() {
  const apiUrl = document.getElementById('apiUrlInput').value.trim();
  if (apiUrl) {
    updateApiUrl(apiUrl);
    document.getElementById('configModal').remove();
    showNotification('✅ API URL saved successfully!', 'success');
    
    // Test connection
    window.AMS_API.testConnection();
  }
}

function skipApiSetup() {
  document.getElementById('configModal').remove();
  showNotification('⚠️ Using local storage only', 'warning');
}

function integrateWithGoogleSheets() {
  // Override saveMedicalAsset function
  if (window.saveMedicalAsset) {
    const originalSaveMedical = window.saveMedicalAsset;
    
    window.saveMedicalAsset = async function() {
      // First validate using existing function
      if (!validateMedicalForm()) {
        return;
      }
      
      // Get form data
      const formData = {
        type: 'medical',
        assetSerial: document.getElementById('assetSerial').value.trim(),
        category: document.getElementById('assetCategory').value,
        name: document.getElementById('assetName').value.trim(),
        brand: document.getElementById('assetBrand').value.trim(),
        model: document.getElementById('assetModel').value.trim(),
        purchaseDate: document.getElementById('purchaseDate').value,
        purchasePrice: parseFloat(document.getElementById('purchasePrice').value) || 0,
        warrantyEnd: document.getElementById('warrantyEnd').value || null,
        currentLocation: document.getElementById('currentLocation').value,
        status: document.getElementById('assetStatus').value,
        specifications: document.getElementById('specifications').value.trim(),
        accessories: document.getElementById('accessories').value.trim(),
        maintenanceFreq: parseInt(document.getElementById('maintenanceFreq').value) || 6,
        calibrationFreq: parseInt(document.getElementById('calibrationFreq').value) || 12,
        notes: document.getElementById('assetNotes').value.trim(),
        images: processImagesForStorage ? processImagesForStorage() : []
      };
      
      // If editing
      if (window.editingAssetId) {
        formData.id = window.editingAssetId;
        
        try {
          const result = await window.AMS_API.updateAsset(formData);
          
          if (result.success) {
            // Also update locally using original function
            originalSaveMedical.call(this);
            
            showNotification('✅ Asset updated in Google Sheets!', 'success');
          } else {
            showNotification('⚠️ ' + result.message, 'warning');
            // Still save locally
            originalSaveMedical.call(this);
          }
        } catch (error) {
          showNotification('⚠️ Using local storage', 'warning');
          originalSaveMedical.call(this);
        }
      } else {
        // New asset
        try {
          const result = await window.AMS_API.saveAsset(formData);
          
          if (result.success) {
            // Save the ID for local storage
            formData.id = result.id;
            
            // Also save locally
            if (window.medicalAssets) {
              window.medicalAssets.push({
                ...formData,
                createdAt: new Date().toISOString()
              });
              localStorage.setItem('edhtar_medical_assets', JSON.stringify(window.medicalAssets));
            }
            
            // Clear form and update UI
            if (window.clearMedicalForm) window.clearMedicalForm();
            if (window.renderMedicalTable) window.renderMedicalTable();
            if (window.updateDashboard) window.updateDashboard();
            
            showNotification('✅ Asset saved to Google Sheets! ID: ' + result.id, 'success');
          }
        } catch (error) {
          showNotification('⚠️ Saved locally (offline)', 'warning');
          originalSaveMedical.call(this);
        }
      }
    };
  }
  
  // Override deleteMedicalAsset function
  if (window.deleteMedicalAsset) {
    const originalDeleteMedical = window.deleteMedicalAsset;
    
    window.deleteMedicalAsset = async function(assetId) {
      if (!confirm('Delete this asset from Google Sheets?')) return;
      
      const asset = window.medicalAssets?.find(a => a.id === assetId);
      if (!asset) return;
      
      try {
        const result = await window.AMS_API.deleteAsset({
          type: 'medical',
          id: assetId
        });
        
        if (result.success) {
          showNotification('✅ Asset deleted from Google Sheets', 'success');
        }
      } catch (error) {
        showNotification('⚠️ Deleted locally only', 'warning');
      }
      
      // Always delete locally
      originalDeleteMedical.call(this, assetId);
    };
  }
  
  // Override data loading to include Google Sheets data
  if (window.renderMedicalTable) {
    const originalRenderTable = window.renderMedicalTable;
    
    window.renderMedicalTable = async function(filter = '') {
      try {
        // Try to get data from Google Sheets
        const result = await window.AMS_API.getAllAssets();
        
        if (result.success && result.medicalAssets) {
          // Update local arrays
          if (window.medicalAssets) {
            window.medicalAssets = result.medicalAssets;
            localStorage.setItem('edhtar_medical_assets', JSON.stringify(window.medicalAssets));
          }
          
          if (window.nonMedicalAssets) {
            window.nonMedicalAssets = result.nonMedicalAssets || [];
            localStorage.setItem('edhtar_nonmedical_assets', JSON.stringify(window.nonMedicalAssets));
          }
        }
      } catch (error) {
        console.log('Using local data');
      }
      
      // Call original function
      originalRenderTable.call(this, filter);
    };
  }
}

function addSyncIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'sync-indicator';
  indicator.style.cssText = `
    position: fixed;
    bottom: 10px;
    right: 10px;
    padding: 5px 10px;
    border-radius: 15px;
    font-size: 12px;
    background: #6c757d;
    color: white;
    z-index: 9999;
    display: flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
  `;
  indicator.innerHTML = '📡 Checking...';
  indicator.onclick = () => syncNow();
  
  document.body.appendChild(indicator);
  
  // Update status every 10 seconds
  setInterval(updateSyncStatus, 10000);
  updateSyncStatus();
}

function updateSyncStatus() {
  const indicator = document.getElementById('sync-indicator');
  if (!indicator) return;
  
  window.AMS_API.testConnection().then(result => {
    if (result.success) {
      indicator.innerHTML = '✅ Online';
      indicator.style.background = '#28a745';
    } else {
      indicator.innerHTML = '📴 Offline';
      indicator.style.background = '#dc3545';
    }
  });
}

function syncNow() {
  const indicator = document.getElementById('sync-indicator');
  indicator.innerHTML = '🔄 Syncing...';
  indicator.style.background = '#ffc107';
  
  // Trigger table refresh
  if (window.renderMedicalTable) window.renderMedicalTable();
  if (window.updateDashboard) window.updateDashboard();
  
  setTimeout(() => {
    updateSyncStatus();
    showNotification('🔄 Sync completed', 'info');
  }, 1000);
}

function showNotification(message, type = 'info') {
  // Remove existing notification
  const existing = document.getElementById('global-notification');
  if (existing) existing.remove();
  
  const notification = document.createElement('div');
  notification.id = 'global-notification';
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: 5px;
    color: white;
    font-weight: bold;
    z-index: 10000;
    animation: slideIn 0.3s ease;
  `;
  
  const colors = {
    success: '#28a745',
    warning: '#ffc107',
    danger: '#dc3545',
    info: '#17a2b8'
  };
  
  notification.style.background = colors[type] || colors.info;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Auto remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);