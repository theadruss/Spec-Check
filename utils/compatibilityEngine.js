// utils/compatibilityEngine.js
export class CompatibilityEngine {
  /**
   * Main entry.
   * Accepts either:
   *  - an app object (raw DB/RAWG record) => will be normalized,
   *  - or an object like { min_requirements, recommended_requirements }.
   */
  static calculateCompatibility(userSpecs, appOrRequirements) {
    // Normalize into { min, recommended }
    const { min, recommended } = this.normalizeRequirements(appOrRequirements);

    const parsedMinReq = this.parseRequirements(min || {});
    const parsedRecReq = this.parseRequirements(recommended || {});

    const scores = {
      cpu: this.scoreCPU(userSpecs.cpuCores, parsedMinReq, parsedRecReq),
      gpu: this.scoreGPU(userSpecs.gpu, userSpecs.gpuVram, parsedMinReq, parsedRecReq),
      ram: this.scoreRAM(userSpecs.ramGb, parsedMinReq, parsedRecReq),
      storage: this.scoreStorage(userSpecs.storageGb, parsedMinReq, parsedRecReq),
      os: this.scoreOS(userSpecs.os, parsedMinReq, parsedRecReq)
    };

    const totalScore = Math.round(
      Object.values(scores).reduce((a, b) => a + b.score, 0) / Object.values(scores).length
    );

    const bottlenecks = Object.entries(scores)
      .filter(([_, s]) => s.isBottleneck)
      .map(([component]) => component);

    const meetsMin = totalScore >= 60;
    const meetsRecommended = totalScore >= 80;

    return {
      score: totalScore,
      verdict: this.getVerdict(totalScore),
      bottlenecks,
      meetsMin,
      meetsRecommended,
      detailedScores: scores,
      parsedRequirements: {
        min: parsedMinReq,
        recommended: parsedRecReq
      }
    };
  }

  /**
   * Normalizes a RAWG / DB app object or a requirements object to:
   * { min: {...}, recommended: {...} }
   */
  static normalizeRequirements(appOrReqs) {
    if (!appOrReqs) return { min: {}, recommended: {} };

    // If the argument already looks like { min, recommended }
    if (appOrReqs.min && (appOrReqs.recommended || appOrReqs.rec)) {
      return { min: appOrReqs.min, recommended: appOrReqs.recommended || appOrReqs.rec };
    }
    if (appOrReqs.min_requirements || appOrReqs.recommended_requirements) {
      return {
        min: appOrReqs.min_requirements || {},
        recommended: appOrReqs.recommended_requirements || {}
      };
    }

    // Common RAWG shapes:
    // - minimum_system_requirements and recommended_system_requirements (object or string)
    // - requirements_en: { minimum: '...', recommended: '...' } (strings or objects)
    // - requirements: 'Minimum: ... Recommended: ...' (string)
    const minCandidates = appOrReqs.minimum_system_requirements
      || (appOrReqs.requirements_en && (appOrReqs.requirements_en.minimum || appOrReqs.requirements_en.minimum_system_requirements))
      || (appOrReqs.requirements && appOrReqs.requirements.minimum)
      || appOrReqs.requirements // sometimes a string with both
      || appOrReqs.min_requirements
      || null;

    const recCandidates = appOrReqs.recommended_system_requirements
      || (appOrReqs.requirements_en && (appOrReqs.requirements_en.recommended || appOrReqs.requirements_en.recommended_system_requirements))
      || (appOrReqs.requirements && appOrReqs.requirements.recommended)
      || appOrReqs.recommended_requirements
      || null;

    const min = this._coerceRequirementsShape(minCandidates);
    const recommended = this._coerceRequirementsShape(recCandidates);

    return { min, recommended };
  }

  /**
   * Coerces a raw requirements value into an object:
   * - if it's already an object with keys (processor, memory, graphics, storage, os) -> return as-is
   * - if it's a string: try to split by lines and detect fields
   */
  static _coerceRequirementsShape(raw) {
    if (!raw) return {};

    // If it's already an object with useful keys, normalize keys to expected names
    if (typeof raw === 'object' && !Array.isArray(raw)) {
      const out = {};
      for (const [k, v] of Object.entries(raw)) {
        const key = k.toLowerCase().trim();
        if (key.includes('processor') || key.includes('cpu')) out.processor = typeof v === 'string' ? v : String(v);
        else if (key.includes('memory') || key.includes('ram')) out.memory = typeof v === 'string' ? v : String(v);
        else if (key.includes('graphics') || key.includes('gpu')) out.graphics = typeof v === 'string' ? v : String(v);
        else if (key.includes('storage') || key.includes('disc') || key.includes('drive')) out.storage = typeof v === 'string' ? v : String(v);
        else if (key.includes('os')) out.os = typeof v === 'string' ? v : String(v);
        else out[key] = v;
      }
      return out;
    }

    // If it's a string — try to parse common label lines
    if (typeof raw === 'string') {
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const out = {};
      for (const line of lines) {
        const l = line.toLowerCase();
        if (/os[:\s]/.test(l) || l.startsWith('os ')) {
          out.os = this._afterColon(line);
        } else if (/processor|cpu|intel|amd/.test(l)) {
          out.processor = out.processor ? `${out.processor} / ${line}` : this._afterColon(line, line);
        } else if (/memory|ram/.test(l)) {
          out.memory = this._afterColon(line);
        } else if (/graphics|gpu|nvidia|geforce|radeon|gtx|rtx|intel/.test(l)) {
          out.graphics = this._afterColon(line);
        } else if (/storage|disk|hd|gb/.test(l) && !out.storage) {
          out.storage = this._afterColon(line);
        } else {
          const maybeProc = line.match(/(processor|cpu)[^:]*:?(.*)/i);
          if (maybeProc) out.processor = maybeProc[2].trim();
          const maybeMem = line.match(/(memory|ram)[^:]*:?(.*)/i);
          if (maybeMem) out.memory = maybeMem[2].trim();
          const maybeGpu = line.match(/(graphics|gpu|nvidia|radeon|gtx|rtx)[^:]*:?(.*)/i);
          if (maybeGpu) out.graphics = maybeGpu[2].trim();
          const maybeStorage = line.match(/(\d+\s*GB|\d+\s*TB)/i);
          if (maybeStorage && !out.storage) out.storage = maybeStorage[0];
        }
      }
      return out;
    }

    return {};
  }

  static _afterColon(line, fallback = null) {
    const idx = line.indexOf(':');
    if (idx >= 0) return line.slice(idx + 1).trim();
    return fallback !== null ? fallback : line.trim();
  }

  // Parses structured requirements (object with string values) into numbers and friendly fields
  static parseRequirements(requirements) {
    if (!requirements || typeof requirements !== 'object') {
      return {};
    }

    const parsed = {};

    for (const [key, value] of Object.entries(requirements)) {
      const k = key.toLowerCase();
      if (!value && value !== 0) continue;

      const strVal = typeof value === 'string' ? value : String(value);

      if (k.includes('os')) {
        parsed.os = strVal;
      } else if (k.includes('processor') || k.includes('cpu')) {
        parsed.processor = strVal;
        const numbers = this.extractNumbers(strVal);
        if (numbers.length > 0) parsed.processorValue = Math.max(...numbers);
      } else if (k.includes('memory') || k.includes('ram')) {
        parsed.memory = strVal;
        const numbers = this.extractNumbers(strVal);
        if (numbers.length > 0) parsed.memoryValue = Math.max(...numbers);
      } else if (k.includes('graphics') || k.includes('gpu')) {
        parsed.graphics = strVal;
        const numbers = this.extractNumbers(strVal);
        if (numbers.length > 0) parsed.graphicsValue = Math.max(...numbers);
      } else if (k.includes('storage') || k.includes('disk') || k.includes('drive')) {
        parsed.storage = strVal;
        const numbers = this.extractNumbers(strVal);
        if (numbers.length > 0) parsed.storageValue = Math.max(...numbers);
      } else if (k.includes('directx')) {
        parsed.directx = strVal;
        const numbers = this.extractNumbers(strVal);
        if (numbers.length > 0) parsed.directxValue = Math.max(...numbers);
      } else {
        parsed[k] = strVal;
      }
    }

    return parsed;
  }

  static extractNumbers(text) {
    if (!text) return [];
    const matches = String(text).match(/(\d+(\.\d+)?)/g);
    return matches ? matches.map(Number) : [];
  }

  // Scoring helpers
  static scoreCPU(userCores, minReq, recReq) {
    const minCores = minReq.processorValue || this.estimateCoresFromText(minReq.processor) || 2;
    const recCores = recReq.processorValue || this.estimateCoresFromText(recReq.processor) || Math.max(minCores * 2, minCores + 2);

    let score = 100;
    if (userCores < minCores) {
      score = 30;
    } else if (userCores < recCores) {
      score = 70 + Math.min(20, ((userCores - minCores) / (recCores - minCores || 1)) * 20);
    }

    return {
      score: Math.round(score),
      isBottleneck: userCores < minCores,
      userValue: userCores,
      minRequired: minCores,
      recommended: recCores,
      description: minReq.processor || 'Not specified'
    };
  }

  static scoreGPU(userGPU, userVRAM, minReq, recReq) {
    const minVRAM = minReq.graphicsValue || this.estimateVRAMFromText(minReq.graphics) || 2;
    const recVRAM = recReq.graphicsValue || this.estimateVRAMFromText(recReq.graphics) || Math.max(minVRAM * 2, minVRAM + 2);

    const gpuModelScore = this.scoreGPUModel(userGPU, minReq.graphics);

    let score = gpuModelScore;
    if (userVRAM < minVRAM) {
      score = Math.min(score, 20);
    } else if (userVRAM < recVRAM) {
      const vramScore = 70 + Math.min(20, ((userVRAM - minVRAM) / (recVRAM - minVRAM || 1)) * 20);
      score = Math.min(score, vramScore);
    }

    return {
      score: Math.round(score),
      isBottleneck: userVRAM < minVRAM || gpuModelScore < 60,
      userValue: userVRAM,
      minRequired: minVRAM,
      recommended: recVRAM,
      description: minReq.graphics || 'Not specified'
    };
  }

  static scoreRAM(userRAM, minReq, recReq) {
    const minRAM = minReq.memoryValue || this.estimateRAMFromText(minReq.memory) || 4;
    const recRAM = recReq.memoryValue || this.estimateRAMFromText(recReq.memory) || Math.max(minRAM * 2, minRAM + 4);

    let score = 100;
    if (userRAM < minRAM) {
      score = 25;
    } else if (userRAM < recRAM) {
      score = 70 + Math.min(20, ((userRAM - minRAM) / (recRAM - minRAM || 1)) * 20);
    }

    return {
      score: Math.round(score),
      isBottleneck: userRAM < minRAM,
      userValue: userRAM,
      minRequired: minRAM,
      recommended: recRAM,
      description: minReq.memory || 'Not specified'
    };
  }

  static scoreStorage(userStorage, minReq, recReq) {
    const minStorage = minReq.storageValue || this.estimateStorageFromText(minReq.storage) || 20;
    const recStorage = recReq.storageValue || this.estimateStorageFromText(recReq.storage) || Math.max(minStorage * 2, minStorage + 20);

    let score = 100;
    if (userStorage < minStorage) {
      score = 40;
    } else if (userStorage < recStorage) {
      score = 85;
    }

    return {
      score: Math.round(score),
      isBottleneck: userStorage < minStorage,
      userValue: userStorage,
      minRequired: minStorage,
      recommended: recStorage,
      description: minReq.storage || 'Not specified'
    };
  }

  static scoreOS(userOS, minReq, recReq) {
    const minOS = minReq.os || '';
    const userOSLower = (userOS || '').toLowerCase();
    const minOSLower = (minOS || '').toLowerCase();

    let score = 100;
    let isBottleneck = false;

    if (minOSLower) {
      if (minOSLower.includes('windows')) {
        if (userOSLower.includes('windows')) {
          const minVersion = this.extractWindowsVersion(minOSLower);
          const userVersion = this.extractWindowsVersion(userOSLower);
          if (minVersion && userVersion && userVersion < minVersion) {
            score = 50;
            isBottleneck = true;
          }
        } else {
          score = 30;
          isBottleneck = true;
        }
      } else if (minOSLower.includes('mac') && !userOSLower.includes('mac')) {
        score = 30;
        isBottleneck = true;
      } else if (minOSLower.includes('linux') && !userOSLower.includes('linux')) {
        score = 40;
        isBottleneck = true;
      }
    }

    return {
      score: Math.round(score),
      isBottleneck,
      userValue: userOS,
      minRequired: minOS || 'Not specified',
      description: minOS || 'Not specified'
    };
  }

  // GPU model scoring - naive tiering, extendable
  static scoreGPUModel(userGPU, minReqGPU) {
    if (!minReqGPU || !userGPU) return 80;

    const userGPULower = userGPU.toLowerCase();
    const minReqGPULower = (minReqGPU || '').toLowerCase();

    const gpuTiers = {
      high: ['rtx 4090', 'rtx 4080', 'rx 7900', 'rtx 3090', 'rtx 3080'],
      mid_high: ['rtx 3070', 'rtx 3060', 'rx 6800', 'rx 6700', 'rtx 2080'],
      mid: ['rtx 2070', 'rtx 2060', 'rx 6600', 'gtx 1660', 'rx 5700'],
      low_mid: ['gtx 1650', 'rx 580', 'rx 570', 'gtx 1060', 'gtx 1050'],
      low: ['gtx 1030', 'rx 550', 'hd', 'intel', 'uhd']
    };

    const tierScores = { high: 100, mid_high: 85, mid: 70, low_mid: 60, low: 40, unknown: 80 };

    const findTier = (str) => {
      for (const [tier, models] of Object.entries(gpuTiers)) {
        if (models.some(m => str.includes(m))) return tier;
      }
      return 'unknown';
    };

    const userTier = findTier(userGPULower);
    const minTier = minReqGPULower ? findTier(minReqGPULower) : 'unknown';

    return Math.min(tierScores[userTier] || 80, tierScores[minTier] || 80);
  }

  static estimateCoresFromText(text) {
    if (!text) return null;
    const t = text.toLowerCase();
    if (t.includes('dual') || t.includes('2-core') || t.includes('2 core')) return 2;
    if (t.includes('quad') || t.includes('4-core') || t.includes('i5')) return 4;
    if (t.includes('6-core') || t.includes('i7')) return 6;
    if (t.includes('8-core') || t.includes('i9')) return 8;
    const n = this.extractNumbers(t);
    if (n.length) return Math.max(...n);
    return null;
  }

  static estimateVRAMFromText(text) {
    if (!text) return null;
    const gbMatch = String(text).match(/(\d+)\s*GB/i);
    if (gbMatch) return parseInt(gbMatch[1], 10);
    return null;
  }

  static estimateRAMFromText(text) {
    if (!text) return null;
    const match = String(text).match(/(\d+)\s*GB/i);
    return match ? parseInt(match[1], 10) : null;
  }

  static estimateStorageFromText(text) {
    if (!text) return null;
    const match = String(text).match(/(\d+)\s*GB/i);
    return match ? parseInt(match[1], 10) : null;
  }

  static extractWindowsVersion(osText) {
    if (!osText) return null;
    const versionMap = {
      'windows 11': 11,
      'windows 10': 10,
      'windows 8.1': 8.1,
      'windows 8': 8,
      'windows 7': 7
    };
    const osLower = osText.toLowerCase();
    for (const [k, v] of Object.entries(versionMap)) {
      if (osLower.includes(k)) return v;
    }
    const versionMatch = osText.match(/windows\s+(\d+(\.\d+)?)/i);
    return versionMatch ? parseFloat(versionMatch[1]) : null;
  }

  static getVerdict(score) {
    if (score >= 90) return 'Excellent';
    if (score >= 75) return 'Good';
    if (score >= 60) return 'Playable';
    if (score >= 40) return 'Limited';
    return 'Incompatible';
  }
}
