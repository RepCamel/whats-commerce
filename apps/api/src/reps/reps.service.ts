import type {Rep} from '@wc/shared';
import {ReptimeClient} from 'reptime-sdk';
import {Injectable, Logger, ServiceUnavailableException} from '@nestjs/common';

const TTL_MS = 10 * 60_000;

@Injectable()
export class RepsService {
  private log = new Logger('RepsService');
  private client: ReptimeClient | undefined;
  private cache: {at: number; reps: Rep[]} | undefined;

  private rt(): ReptimeClient {
    if (!this.client) {
      try {
        this.client = new ReptimeClient({timeoutMs: 10_000});
      } catch {
        throw new ServiceUnavailableException('Rep lookup is not set up. Set REPTIME_SDK_URL.');
      }
    }
    return this.client;
  }

  async list(): Promise<Rep[]> {
    if (this.cache && Date.now() - this.cache.at < TTL_MS) return this.cache.reps;
    try {
      const {data} = await this.rt().rankings.list();
      const reps = data.flatMap(r =>
        r.factories.map((factory, i): Rep => ({
          id: `${r.slug}:${i}`,
          brand: r.brand,
          model: r.model,
          reference: r.reference,
          movement: r.movement,
          movementType: r.movementType,
          factory,
          rank: i + 1,
          tier: r.tier,
          note: r.note,
        })),
      );
      this.cache = {at: Date.now(), reps};
      return reps;
    } catch (err) {
      if (err instanceof ServiceUnavailableException) throw err;
      this.log.warn(`reptime-api unreachable: ${(err as Error).message}`);
      if (this.cache) return this.cache.reps;
      throw new ServiceUnavailableException('Rep lookup is unavailable right now.');
    }
  }
}
