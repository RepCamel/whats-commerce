import {HttpException, HttpStatus} from '@nestjs/common';

const WINDOW_MS = 10 * 60_000;
const LIMIT = 10;

export class Throttle {
  private hits = new Map<string, {count: number; until: number}>();

  check(key: string) {
    const now = Date.now();
    const hit = this.hits.get(key);
    if (hit && hit.until > now && hit.count >= LIMIT) {
      throw new HttpException('Too many attempts. Try again in a few minutes.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  fail(key: string) {
    const now = Date.now();
    const hit = this.hits.get(key);
    if (!hit || hit.until <= now) this.hits.set(key, {count: 1, until: now + WINDOW_MS});
    else hit.count++;
    if (this.hits.size > 10_000) for (const [k, v] of this.hits) if (v.until <= now) this.hits.delete(k);
  }

  clear(key: string) {
    this.hits.delete(key);
  }
}
