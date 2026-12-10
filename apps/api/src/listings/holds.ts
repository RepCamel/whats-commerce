import {holds} from '../db/schema';
import {and, gt, isNull, sql} from 'drizzle-orm';

export const activeHold = and(isNull(holds.releasedAt), gt(holds.expiresAt, sql`now()`));
