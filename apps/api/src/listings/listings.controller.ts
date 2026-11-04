import {z} from 'zod';
import {Staff, Viewer} from '../auth/roles';
import type {Request, Response} from 'express';
import {ListingsService} from './listings.service';
import {Public, ZodBody, ZodQuery, type AuthenticatedRequest} from '@ex-operato/api-kit';
import {isStaff, ListingInput, PhotoOrder, type Listing, type ListingData, type Photo} from '@wc/shared';
import {Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, Req, Res} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});
const Dims = z.object({w: z.coerce.number().int().min(1).max(20_000), h: z.coerce.number().int().min(1).max(20_000)});

@Controller()
export class ListingsController {
  constructor(
    private listings: ListingsService,
    private viewer: Viewer,
  ) {}

  @Public()
  @Get('listings')
  async list(@Req() req: AuthenticatedRequest, @Query('all') all?: string): Promise<Listing[]> {
    return this.listings.list(all === '1' && isStaff(await this.viewer.role(req)));
  }

  @Public()
  @Get('listings/:id')
  async get(@Req() req: AuthenticatedRequest, @Param('id', Uuid) id: string): Promise<Listing> {
    return this.listings.get(id, isStaff(await this.viewer.role(req)));
  }

  @Staff()
  @Post('listings')
  create(@ZodBody(ListingInput) body: ListingData): Promise<Listing> {
    return this.listings.create(body);
  }

  @Staff()
  @Put('listings/:id')
  update(@Param('id', Uuid) id: string, @ZodBody(ListingInput) body: ListingData): Promise<Listing> {
    return this.listings.update(id, body);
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
  reorder(@Param('id', Uuid) id: string, @ZodBody(PhotoOrder) body: PhotoOrder): Promise<Listing> {
    return this.listings.reorder(id, body.ids);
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
    if (req.headers['if-none-match'] === `"${id}"`) return void res.status(304).end();
    const p = await this.listings.photo(id);
    if (!p) throw new NotFoundException();
    res.setHeader('Content-Type', p.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', `"${id}"`);
    res.end(p.data);
  }
}
