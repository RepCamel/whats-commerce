import {Module} from '@nestjs/common';
import {HoldsService} from './holds.service';
import {SavedController} from './saved.controller';
import {HoldsController} from './holds.controller';
import {ListingsService} from './listings.service';
import {ListingsController} from './listings.controller';

@Module({
  controllers: [ListingsController, SavedController, HoldsController],
  providers: [ListingsService, HoldsService],
  exports: [ListingsService],
})
export class ListingsModule {}
