import {and, eq} from 'drizzle-orm';
import {DB, type Db} from '../db/db';
import {holds, settings} from '../db/schema';
import {activeHold} from '../listings/holds';
import {AuthService} from '../auth/auth.service';
import {ConflictException, Inject, Injectable} from '@nestjs/common';
import type {InstallData, Session, Site, SiteSettings} from '@wc/shared';

@Injectable()
export class SiteService {
  constructor(
    @Inject(DB) private db: Db,
    private auth: AuthService,
  ) {}

  async settings() {
    const [s] = await this.db.select().from(settings).where(eq(settings.id, 1));
    return s;
  }

  async site(): Promise<Site> {
    const s = await this.settings();
    if (!s.installed) return {installed: false};
    return {
      installed: true,
      name: s.name,
      tagline: s.tagline,
      whatsapp: s.whatsapp,
      currency: s.currency,
      signup: s.signup,
      private: s.private,
      reservations: s.reservations,
      holdMinutes: s.holdMinutes,
    };
  }

  async install(req: InstallData): Promise<Session> {
    const ownerId = await this.db.transaction(async tx => {
      const [row] = await tx
        .update(settings)
        .set({...req.site, installed: true, installedAt: new Date(), updatedAt: new Date()})
        .where(and(eq(settings.id, 1), eq(settings.installed, false)))
        .returning({id: settings.id});
      if (!row) throw new ConflictException('This store is already set up.');
      return this.auth.create(tx, req.admin, 'owner');
    });
    return this.auth.session(ownerId);
  }

  async update(next: SiteSettings): Promise<Site> {
    await this.db.transaction(async tx => {
      await tx
        .update(settings)
        .set({...next, updatedAt: new Date()})
        .where(eq(settings.id, 1));
      if (next.reservations === 'off') await tx.update(holds).set({releasedAt: new Date()}).where(activeHold);
    });
    return this.site();
  }
}
