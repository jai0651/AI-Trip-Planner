class AICache {
  constructor(options = {}) {
    this.cache = new Map();
    this.defaultTTL = options.defaultTTL || 300000; // 5 minutes
    this.maxSize = options.maxSize || 1000;
    this.cleanupInterval = options.cleanupInterval || 60000; // 1 minute
    
    // Start cleanup interval
    this.startCleanup();
  }

  async get(type, key) {
    const cacheKey = this.buildCacheKey(type, key);
    const item = this.cache.get(cacheKey);
    
    if (!item) {
      return null;
    }

    // Check if expired
    if (Date.now() > item.expiresAt) {
      this.cache.delete(cacheKey);
      return null;
    }

    // Update access time for LRU
    item.lastAccessed = Date.now();
    
    console.log(`[AI Cache] Cache hit for ${type}:${cacheKey}`);
    return item.data;
  }

  async set(type, key, data, ttl = null) {
    const cacheKey = this.buildCacheKey(type, key);
    const expiresAt = Date.now() + (ttl || this.defaultTTL);
    
    const item = {
      data,
      expiresAt,
      lastAccessed: Date.now(),
      type,
      key
    };

    // Check cache size limit
    if (this.cache.size >= this.maxSize) {
      this.evictLRU();
    }

    this.cache.set(cacheKey, item);
    console.log(`[AI Cache] Cached ${type}:${cacheKey} (expires in ${Math.round((expiresAt - Date.now()) / 1000)}s)`);
  }

  async delete(type, key) {
    const cacheKey = this.buildCacheKey(type, key);
    return this.cache.delete(cacheKey);
  }

  async clear() {
    this.cache.clear();
    console.log('[AI Cache] Cache cleared');
  }

  buildCacheKey(type, key) {
    // Create a consistent cache key
    if (typeof key === 'object') {
      // For user profiles, create a hash of the relevant fields
      const keyString = JSON.stringify({
        name: key.user?.name,
        location: key.location_base,
        dates: key.travel_dates,
        budget: key.budget_total,
        interests: key.interests?.sort()
      });
      return `${type}:${this.hashString(keyString)}`;
    }
    
    return `${type}:${key}`;
  }

  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  evictLRU() {
    let oldestKey = null;
    let oldestTime = Date.now();
    
    for (const [key, item] of this.cache.entries()) {
      if (item.lastAccessed < oldestTime) {
        oldestTime = item.lastAccessed;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey);
      console.log(`[AI Cache] Evicted LRU item: ${oldestKey}`);
    }
  }

  startCleanup() {
    setInterval(() => {
      this.cleanup();
    }, this.cleanupInterval);
  }

  cleanup() {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      console.log(`[AI Cache] Cleaned up ${cleaned} expired items`);
    }
  }

  getStats() {
    const now = Date.now();
    let expired = 0;
    let active = 0;
    
    for (const item of this.cache.values()) {
      if (now > item.expiresAt) {
        expired++;
      } else {
        active++;
      }
    }
    
    return {
      totalItems: this.cache.size,
      activeItems: active,
      expiredItems: expired,
      hitRate: this.calculateHitRate(),
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  calculateHitRate() {
    // This would need to track hits/misses in a real implementation
    return 0; // Placeholder
  }

  estimateMemoryUsage() {
    let totalSize = 0;
    for (const item of this.cache.values()) {
      totalSize += JSON.stringify(item).length;
    }
    return totalSize;
  }
}

module.exports = AICache;
