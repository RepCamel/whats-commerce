import {Global, Module} from '@nestjs/common';
import {PurchasesService} from './purchases.service';
import {PurchasesController} from './purchases.controller';

@Global()
@Module({controllers: [PurchasesController], providers: [PurchasesService], exports: [PurchasesService]})
export class PurchasesModule {}
