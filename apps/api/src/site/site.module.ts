import {SiteService} from './site.service';
import {Global, Module} from '@nestjs/common';
import {SiteController} from './site.controller';

@Global()
@Module({controllers: [SiteController], providers: [SiteService], exports: [SiteService]})
export class SiteModule {}
