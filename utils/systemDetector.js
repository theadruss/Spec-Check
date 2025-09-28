// utils/systemDetector.js
export class SystemDetector {
  static async detectSpecs() {
    const specs = {
      gpu: this.detectGPU(),
      gpuVram: await this.estimateVRAM(),
      cpuCores: navigator.hardwareConcurrency || 4,
      ramGb: navigator.deviceMemory || 8,
      storageGb: await this.estimateStorage(),
      os: this.detectOS(),
      browser: this.detectBrowser(),
      screen: this.getScreenInfo()
    };

    return specs;
  }

  static detectGPU() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      
      if (gl) {
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          return gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'Unknown GPU';
        }
        return gl.getParameter(gl.RENDERER) || 'Unknown GPU';
      }
    } catch (error) {
      console.warn('GPU detection failed:', error);
    }
    return 'Unknown GPU';
  }

  static async estimateVRAM() {
    // Try WebGPU first
    if ('gpu' in navigator) {
      try {
        const adapter = await navigator.gpu.requestAdapter();
        if (adapter && adapter.info && adapter.info.memory) {
          return Math.round(adapter.info.memory / 1024 / 1024 / 1024); // Convert to GB
        }
      } catch (error) {
        console.warn('WebGPU VRAM detection failed:', error);
      }
    }
    
    // Fallback: estimate based on GPU string
    const gpu = this.detectGPU().toLowerCase();
    
    if (gpu.includes('rtx 4') || gpu.includes('rx 7') || gpu.includes('rx 6')) return 16;
    if (gpu.includes('rtx 3') || gpu.includes('rx 5')) return 8;
    if (gpu.includes('gtx 1') || gpu.includes('rx 4')) return 6;
    if (gpu.includes('gtx 9') || gpu.includes('rx 5')) return 4;
    if (gpu.includes('gtx 7') || gpu.includes('hd 7')) return 2;
    
    return 4; // Conservative default
  }

  static async estimateStorage() {
  // Try Storage Manager API first
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    try {
      const estimate = await navigator.storage.estimate();
      if (estimate.quota) {
        const availableGB = Math.round((estimate.quota - (estimate.usage || 0)) / 1024 / 1024 / 1024);
        return Math.max(50, availableGB); // Ensure minimum of 50GB
      }
    } catch (error) {
      console.warn('Storage estimation failed:', error);
    }
  }
  
  // Fallback: reasonable defaults
  const ram = navigator.deviceMemory || 8;
  if (ram >= 16) return 500;
  if (ram >= 8) return 250;
  return 100;
}

  static detectOS() {
    const userAgent = navigator.userAgent;
    
    if (userAgent.includes('Win')) {
      if (userAgent.includes('Windows NT 10.0')) return 'Windows 10/11';
      if (userAgent.includes('Windows NT 6.3')) return 'Windows 8.1';
      if (userAgent.includes('Windows NT 6.2')) return 'Windows 8';
      if (userAgent.includes('Windows NT 6.1')) return 'Windows 7';
      return 'Windows';
    }
    if (userAgent.includes('Mac')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS') || userAgent.includes('iPhone')) return 'iOS';
    
    return 'Unknown OS';
  }

  static detectBrowser() {
    const userAgent = navigator.userAgent;
    
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    if (userAgent.includes('Edg')) return 'Edge';
    if (userAgent.includes('Opera')) return 'Opera';
    
    return 'Unknown Browser';
  }

  static getScreenInfo() {
    return {
      width: screen.width,
      height: screen.height,
      colorDepth: screen.colorDepth,
      pixelRatio: window.devicePixelRatio || 1
    };
  }
}