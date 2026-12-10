import {z} from 'zod';
import {Staff} from '../auth/roles';
import {UsersService} from '../auth/users.service';
import {PurchasesService} from './purchases.service';
import {UserId, ZodBody, ZodQuery} from '@ex-operato/api-kit';
import {Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put} from '@nestjs/common';
import {isStaff, PurchaseOutcome, ResolvePurchase, StartPurchase, type Purchase} from '@wc/shared';

const Uuid = new ParseUUIDPipe({version: '4'});
const Filter = z.object({outcome: PurchaseOutcome.optional()});

@Controller('purchases')
export class PurchasesController {
  constructor(
    private purchases: PurchasesService,
    private users: UsersService,
  ) {}

  @Post()
  @HttpCode(204)
  async start(@UserId() me: string, @ZodBody(StartPurchase) body: StartPurchase) {
    if (isStaff(await this.users.role(me))) return;
    await this.purchases.start(me, body.id, body.listingId);
  }

  @Staff()
  @Get()
  list(@ZodQuery(Filter) q: z.infer<typeof Filter>): Promise<Purchase[]> {
    return this.purchases.list(q.outcome);
  }

  @Staff()
  @Get(':id')
  get(@Param('id', Uuid) id: string): Promise<Purchase> {
    return this.purchases.get(id);
  }

  @Staff()
  @Put(':id')
  resolve(@UserId() me: string, @Param('id', Uuid) id: string, @ZodBody(ResolvePurchase) body: z.output<typeof ResolvePurchase>): Promise<Purchase> {
    return this.purchases.resolve(id, me, body);
  }
}
