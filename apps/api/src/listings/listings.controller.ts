import {z} from 'zod';
import {photoCookie} from '../auth/cookie';
import {Staff, Viewer} from '../auth/roles';
import type {Request, Response} from 'express';
import {SiteService} from '../site/site.service';
import {ListingsService} from './listings.service';
import {ListingInput, PhotoOrder, type Listing, type ListingData, type Photo} from '@wc/shared';
import {bearerToken, Public, UserId, ZodBody, ZodQuery, type AuthenticatedRequest} from '@ex-operato/api-kit';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  UnauthorizedException,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});
const Dims = z.object({w: z.coerce.number().int().min(1).max(20_000), h: z.coerce.number().int().min(1).max(20_000)});

@Controller()
export class ListingsController {
  constructor(
    private listings: ListingsService,
    private viewer: Viewer,
    private site: SiteService,
  ) {}

  private async member(req: AuthenticatedRequest) {
    const who = await this.viewer.who(req);
    if (!who && (await this.site.settings()).private) throw new UnauthorizedException('This store is members only.');
    return who;
  }

  @Public()
  @Get('listings')
  async list(@Req() req: AuthenticatedRequest, @Query('all') all?: string): Promise<Listing[]> {
    const who = await this.member(req);
    return this.listings.list(who, all === '1' && !!who?.staff);
  }

  @Public()
  @Get('listings/:id')
  async get(@Req() req: AuthenticatedRequest, @Param('id', Uuid) id: string): Promise<Listing> {
    return this.listings.get(id, await this.member(req));
  }

  @Staff()
  @Post('listings')
  create(@ZodBody(ListingInput) body: ListingData): Promise<Listing> {
    return this.listings.create(body);
  }

  @Staff()
  @Put('listings/:id')
  update(@UserId() me: string, @Param('id', Uuid) id: string, @ZodBody(ListingInput) body: ListingData): Promise<Listing> {
    return this.listings.update(id, body, {id: me, staff: true});
  }

  @Staff()
  @Delete('listings/:id')
  @HttpCode(204)
  async remove(@Param('id', Uuid) id: string) {
    await this.listings.remove(id);
  }

  @Staff()
  @Post('listings/:id/photos')
  addPhoto(@Param('id', Uuid) id: string, @ZodQuery(Dims) dims: z.infer<typeof Dims>, @Body() body: unknown): Promise<Photo> {
    return this.listings.addPhoto(id, body, dims.w, dims.h);
  }

  @Staff()
  @Put('listings/:id/photos')
  reorder(@UserId() me: string, @Param('id', Uuid) id: string, @ZodBody(PhotoOrder) body: PhotoOrder): Promise<Listing> {
    return this.listings.reorder(id, body.ids, {id: me, staff: true});
  }

  @Staff()
  @Delete('listings/:id/photos/:photoId')
  @HttpCode(204)
  async removePhoto(@Param('id', Uuid) id: string, @Param('photoId', Uuid) photoId: string) {
    await this.listings.removePhoto(id, photoId);
  }

  @Public()
  @Get('photos/:id')
  async photo(@Param('id', Uuid) id: string, @Req() req: Request, @Res() res: Response) {
    const members = (await this.site.settings()).private;
    if (members && !(await this.viewer.fromToken(photoCookie(req) ?? bearerToken(req.headers.authorization)))) {
      throw new UnauthorizedException('This store is members only.');
    }
    if (req.headers['if-none-match'] === `"${id}"`) return void res.status(304).end();
    const p = await this.listings.photo(id);
    if (!p) throw new NotFoundException();
    res.setHeader('Content-Type', p.contentType);
    res.setHeader('Cache-Control', `${members ? 'private' : 'public'}, max-age=31536000, immutable`);
    res.setHeader('ETag', `"${id}"`);
    res.end(p.data);
  }
}
