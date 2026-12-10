import {env} from '../config';
import {APP_GUARD} from '@nestjs/core';
import {RoleGuard, Viewer} from './roles';
import {AuthService} from './auth.service';
import {UsersService} from './users.service';
import {Global, Module} from '@nestjs/common';
import {AuthController} from './auth.controller';
import {InvitesService} from './invites.service';
import {InvitesController} from './invites.controller';
import {API_KIT_OPTIONS, AuthGuard, TokenService, type ApiKitOptions} from '@ex-operato/api-kit';

const tokenOptions = {jwtSecret: env.jwtSecret, jwtTtl: '30d'} as ApiKitOptions;

@Global()
@Module({
  controllers: [AuthController, InvitesController],
  providers: [
    {provide: API_KIT_OPTIONS, useValue: tokenOptions},
    TokenService,
    UsersService,
    AuthService,
    InvitesService,
    Viewer,
    {provide: APP_GUARD, useClass: AuthGuard},
    {provide: APP_GUARD, useClass: RoleGuard},
  ],
  exports: [TokenService, UsersService, AuthService, Viewer],
})
export class AuthModule {}
