import 'reflect-metadata';
import express from 'express';
import {PHOTO_TYPES} from '@wc/shared';
import {AppModule} from './app.module';
import {serveWeb} from './web/serve-web';
import {APP_VERSION, env} from './config';
import {bootstrapApi} from '@ex-operato/api-kit';

await bootstrapApi(AppModule, {
  host: env.host,
  port: env.port,
  webUrl: env.webUrl,
  appVersion: APP_VERSION,
  configure: app => {
    app.setGlobalPrefix('api');
    if (env.trustProxy) app.set('trust proxy', env.trustProxy);
    app.use('/api/listings', express.raw({type: [...PHOTO_TYPES], limit: '9mb'}));
    serveWeb(app);
  },
});
