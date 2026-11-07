import {env} from './config';
import * as schema from './db/schema';
import {Module} from '@nestjs/common';
import {migrator} from './db/migrate';
import {AuthModule} from './auth/auth.module';
import {SiteModule} from './site/site.module';
import {UsersModule} from './users/users.module';
import {DatabaseModule} from '@ex-operato/api-kit';
import {ListingsModule} from './listings/listings.module';

@Module({
  imports: [DatabaseModule.forRoot({url: env.databaseUrl, schema, migrator}), AuthModule, SiteModule, ListingsModule, UsersModule],
})
export class AppModule {}
