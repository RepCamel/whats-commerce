import {Module} from '@nestjs/common';
import {SavedController} from './saved.controller';
import {ListingsService} from './listings.service';
import {ListingsController} from './listings.controller';

@Module({controllers: [ListingsController, SavedController], providers: [ListingsService], exports: [ListingsService]})
export class ListingsModule {}
