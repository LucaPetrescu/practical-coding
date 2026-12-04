export type Clock = () => number;

export class TTLStore {
  private now: Clock;
  private map = new Map<string, string>

  constructor(now: Clock = () => Date.now()) {
    this.now = now;
  }

  set(key: string, value: string, ttlMs?: number): void {
    
  }

  get(key: string): string | undefined {
    throw new Error("Not implemented");
  }

  delete(key: string): boolean {
    throw new Error("Not implemented");
  }

  size(): number {
    throw new Error("Not implemented");
  }
}
