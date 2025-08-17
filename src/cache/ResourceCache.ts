import NodeCache from 'node-cache';
import { config } from '../config';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export class ResourceCache {
  private static instance: ResourceCache;
  private cache: NodeCache;
  private defaultTTL: number;

  private constructor() {
    const firsConfig = config.getConfig();
    this.defaultTTL = firsConfig.cacheTTL;
    
    this.cache = new NodeCache({
      stdTTL: this.defaultTTL,
      checkperiod: 120,
      useClones: true,
      deleteOnExpire: true
    });

    this.setupEventHandlers();
  }

  static getInstance(): ResourceCache {
    if (!ResourceCache.instance) {
      ResourceCache.instance = new ResourceCache();
    }
    return ResourceCache.instance;
  }

  private setupEventHandlers(): void {
    this.cache.on('expired', (key, value) => {
      console.log(`Cache expired for key: ${key}`);
    });

    this.cache.on('flush', () => {
      console.log('Cache flushed');
    });
  }

  /**
   * Gets a value from cache
   */
  get<T>(key: string): T | null {
    try {
      const value = this.cache.get<T>(key);
      if (value !== undefined) {
        console.log(`Cache hit for key: ${key}`);
        return value;
      }
      console.log(`Cache miss for key: ${key}`);
      return null;
    } catch (error) {
      console.error(`Error getting cache for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Sets a value in cache
   */
  set<T>(key: string, value: T, ttl?: number): boolean {
    try {
      const success = this.cache.set(key, value, ttl || this.defaultTTL);
      if (success) {
        console.log(`Cache set for key: ${key}, TTL: ${ttl || this.defaultTTL}s`);
      }
      return success;
    } catch (error) {
      console.error(`Error setting cache for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Gets or sets a value using a factory function
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    // Check if value exists in cache
    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Get fresh value
    try {
      const freshValue = await factory();
      this.set(key, freshValue, ttl);
      return freshValue;
    } catch (error) {
      console.error(`Error in factory function for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Checks if a key exists in cache
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Deletes a key from cache
   */
  delete(key: string): boolean {
    const deleted = this.cache.del(key) > 0;
    if (deleted) {
      console.log(`Cache deleted for key: ${key}`);
    }
    return deleted;
  }

  /**
   * Deletes multiple keys from cache
   */
  deleteMany(keys: string[]): number {
    const deleted = this.cache.del(keys);
    console.log(`Cache deleted ${deleted} keys`);
    return deleted;
  }

  /**
   * Clears all cache
   */
  clear(): void {
    this.cache.flushAll();
    console.log('All cache cleared');
  }

  /**
   * Gets cache statistics
   */
  getStats(): {
    keys: number;
    hits: number;
    misses: number;
    hitRate: number;
    size: number;
  } {
    const stats = this.cache.getStats();
    const hitRate = stats.hits > 0 
      ? (stats.hits / (stats.hits + stats.misses)) * 100 
      : 0;

    return {
      keys: stats.keys,
      hits: stats.hits,
      misses: stats.misses,
      hitRate: Math.round(hitRate * 100) / 100,
      size: stats.ksize + stats.vsize
    };
  }

  /**
   * Gets all keys in cache
   */
  getKeys(): string[] {
    return this.cache.keys();
  }

  /**
   * Updates TTL for a key
   */
  updateTTL(key: string, ttl: number): boolean {
    return this.cache.ttl(key, ttl);
  }

  /**
   * Gets TTL for a key
   */
  getTTL(key: string): number | undefined {
    return this.cache.getTtl(key);
  }

  /**
   * Batch get multiple keys
   */
  getMany<T>(keys: string[]): Map<string, T> {
    const result = new Map<string, T>();
    const values = this.cache.mget<T>(keys);

    for (const key in values) {
      if (values[key] !== undefined) {
        result.set(key, values[key]);
      }
    }

    return result;
  }

  /**
   * Batch set multiple key-value pairs
   */
  setMany<T>(entries: Array<{ key: string; value: T; ttl?: number }>): boolean {
    try {
      entries.forEach(entry => {
        this.cache.set(entry.key, entry.value, entry.ttl || this.defaultTTL);
      });
      return true;
    } catch (error) {
      console.error('Error setting multiple cache entries:', error);
      return false;
    }
  }

  /**
   * Creates a cache key from multiple parts
   */
  static createKey(...parts: string[]): string {
    return parts.join(':');
  }

  /**
   * Cache key prefixes for different resource types
   */
  static readonly KEY_PREFIXES = {
    VAT_EXEMPTIONS: 'vat_exemptions',
    PRODUCT_CODES: 'product_codes',
    SERVICE_CODES: 'service_codes',
    STATES: 'states',
    LGAS: 'lgas',
    INVOICE_TYPES: 'invoice_types',
    TAX_CATEGORIES: 'tax_categories',
    VALIDATED_INVOICE: 'validated_invoice'
  } as const;
}

// Export singleton instance
export const resourceCache = ResourceCache.getInstance();