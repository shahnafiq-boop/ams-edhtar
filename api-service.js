// Simple API Service for AMS-EDHTAR
class SimpleApiService {
  constructor() {
    this.config = window.AMS_EDHTAR_CONFIG || {};
    this.isOnline = false;
  }
  
  async testConnection() {
    try {
      const response = await this.request('test');
      this.isOnline = true;
      console.log('✅ API Connection successful');
      return {success: true, data: response};
    } catch (error) {
      this.isOnline = false;
      console.warn('⚠️ API Connection failed');
      return {success: false, error: error.message};
    }
  }
  
  async request(action, data = null, method = 'GET') {
    const url = getApiUrl(`?action=${action}`);
    
    const options = {
      method: method,
      headers: {'Content-Type': 'application/json'},
      mode: 'cors'
    };
    
    if (data && (method === 'POST' || method === 'PUT')) {
      options.body = JSON.stringify(data);
    }
    
    const response = await fetch(url, options);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const result = await response.json();
    
    if (result.error) {
      throw new Error(result.error);
    }
    
    return result;
  }
  
  async getAllAssets() {
    try {
      return await this.request('getAllAssets');
    } catch (error) {
      // Fallback to localStorage
      return this.getLocalAssets();
    }
  }
  
  async saveAsset(assetData) {
    try {
      const result = await this.request('saveAsset', assetData, 'POST');
      this.saveAssetLocal(assetData, result.id);
      return result;
    } catch (error) {
      // Save locally
      const localId = 'local-' + Date.now();
      this.saveAssetLocal(assetData, localId);
      return {
        success: true,
        message: 'Saved locally (offline)',
        id: localId
      };
    }
  }
  
  async updateAsset(assetData) {
    try {
      const result = await this.request('updateAsset', assetData, 'POST');
      this.updateAssetLocal(assetData);
      return result;
    } catch (error) {
      this.updateAssetLocal(assetData);
      return {
        success: true,
        message: 'Updated locally (offline)'
      };
    }
  }
  
  async deleteAsset(assetData) {
    try {
      const result = await this.request('deleteAsset', assetData, 'POST');
      this.deleteAssetLocal(assetData);
      return result;
    } catch (error) {
      this.deleteAssetLocal(assetData);
      return {
        success: true,
        message: 'Deleted locally (offline)'
      };
    }
  }
  
  // Local storage operations
  getLocalAssets() {
    const medical = JSON.parse(localStorage.getItem('edhtar_medical_assets') || '[]');
    const nonMedical = JSON.parse(localStorage.getItem('edhtar_nonmedical_assets') || '[]');
    
    return {
      success: true,
      medicalAssets: medical,
      nonMedicalAssets: nonMedical,
      source: 'local',
      timestamp: new Date().toISOString()
    };
  }
  
  saveAssetLocal(assetData, id) {
    if (assetData.type === 'medical') {
      const assets = JSON.parse(localStorage.getItem('edhtar_medical_assets') || '[]');
      assets.push({
        ...assetData,
        id: id,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('edhtar_medical_assets', JSON.stringify(assets));
    } else {
      const assets = JSON.parse(localStorage.getItem('edhtar_nonmedical_assets') || '[]');
      assets.push({
        ...assetData,
        id: id,
        createdAt: new Date().toISOString()
      });
      localStorage.setItem('edhtar_nonmedical_assets', JSON.stringify(assets));
    }
  }
  
  updateAssetLocal(assetData) {
    if (assetData.type === 'medical') {
      let assets = JSON.parse(localStorage.getItem('edhtar_medical_assets') || '[]');
      const index = assets.findIndex(a => a.id === assetData.id);
      if (index !== -1) {
        assets[index] = {...assets[index], ...assetData};
        localStorage.setItem('edhtar_medical_assets', JSON.stringify(assets));
      }
    } else {
      let assets = JSON.parse(localStorage.getItem('edhtar_nonmedical_assets') || '[]');
      const index = assets.findIndex(a => a.id === assetData.id);
      if (index !== -1) {
        assets[index] = {...assets[index], ...assetData};
        localStorage.setItem('edhtar_nonmedical_assets', JSON.stringify(assets));
      }
    }
  }
  
  deleteAssetLocal(assetData) {
    if (assetData.type === 'medical') {
      let assets = JSON.parse(localStorage.getItem('edhtar_medical_assets') || '[]');
      assets = assets.filter(a => a.id !== assetData.id);
      localStorage.setItem('edhtar_medical_assets', JSON.stringify(assets));
    } else {
      let assets = JSON.parse(localStorage.getItem('edhtar_nonmedical_assets') || '[]');
      assets = assets.filter(a => a.id !== assetData.id);
      localStorage.setItem('edhtar_nonmedical_assets', JSON.stringify(assets));
    }
  }
}

// Create global instance
window.AMS_API = new SimpleApiService();