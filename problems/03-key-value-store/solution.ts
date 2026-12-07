export type Clock = () => number;

interface ValueWithTTL {
  value: string;
  expiresAt: number
}

export class TTLStore {
  private now: Clock;
  private map = new Map<string, ValueWithTTL>

  constructor(now: Clock = () => Date.now()) {
    this.now = now;
  }

  set(key: string, value: string, ttlMs?: number): void {
    this.map.set(key, {value, expiresAt: ttlMs !== undefined ? this.now() + ttlMs : Infinity})
  }

  get(key: string): string | undefined {
    if(this.map.has(key)) {
      const entry = this.map.get(key)
      if(entry === undefined) {
        return undefined;
      }
      
      if(entry.expiresAt <= this.now()) {
        this.map.delete(key);
        return undefined;
      } else {
        return entry.value;
      }
    }

    return undefined;
  }

  delete(key: string): boolean {
    if(this.map.has(key)) {
      if((this.map.get(key) as ValueWithTTL).expiresAt <= this.now()) {
        this.map.delete(key)
        return false
      }
      this.map.delete(key)
      return true
    }
    return false
  }

  size(): number {
    for(let [key, value] of this.map) {
      if(value.expiresAt <= this.now()) {
        this.map.delete(key)
      }
    }
    return this.map.size
  }
}
