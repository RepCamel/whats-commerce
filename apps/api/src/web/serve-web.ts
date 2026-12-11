import express from 'express';
import {env} from '../config';
import {readFileSync} from 'node:fs';
import {SiteService} from '../site/site.service';
import {listingTitle, photoUrl, specLine} from '@wc/shared';
import type {NextFunction, Request, Response} from 'express';
import {ListingsService} from '../listings/listings.service';
import type {NestExpressApplication} from '@nestjs/platform-express';

const LISTING_PATH = /^\/w\/([0-9a-f-]{36})\/?$/i;

const escape = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

type Meta = {title: string; description: string; image?: string; url: string; siteName: string};

function head(m: Meta) {
  const tags = [
    `<title>${escape(m.title)}</title>`,
    `<meta name="description" content="${escape(m.description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escape(m.siteName)}" />`,
    `<meta property="og:title" content="${escape(m.title)}" />`,
    `<meta property="og:description" content="${escape(m.description)}" />`,
    `<meta property="og:url" content="${escape(m.url)}" />`,
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}" />`,
    m.image ? `<meta property="og:image" content="${escape(m.image)}" />` : '',
  ];
  return tags.filter(Boolean).join('\n    ');
}

export function serveWeb(app: NestExpressApplication) {
  const dist = env.webDist;
  if (!dist) return;
  const template = readFileSync(`${dist}/index.html`, 'utf8');
  const site = app.get(SiteService);
  const listings = app.get(ListingsService);

  async function meta(req: Request): Promise<Meta> {
    const origin = env.publicUrl ?? `${req.protocol}://${req.get('host')}`;
    const s = await site.site();
    const siteName = s.installed ? s.name : 'Set up your store';
    const base: Meta = {title: siteName, description: s.installed ? s.tagline : '', url: `${origin}${req.path}`, siteName};
    const id = LISTING_PATH.exec(req.path)?.[1];
    if (!id || !s.installed || s.private) return base;
    const l = await listings.get(id, undefined).catch(() => undefined);
    if (!l) return base;
    const price = new Intl.NumberFormat('en-US', {style: 'currency', currency: s.currency, minimumFractionDigits: l.price % 1 === 0 ? 0 : 2}).format(
      l.price,
    );
    const cover = l.photos[0]?.id;
    return {
      ...base,
      title: `${listingTitle(l)} · ${siteName}`,
      description: [specLine(l), price].filter(Boolean).join(' · '),
      image: cover ? `${origin}${photoUrl(cover)}` : undefined,
    };
  }

  app.use('/assets', express.static(`${dist}/assets`, {immutable: true, maxAge: '1y', fallthrough: false}));
  app.use(express.static(dist, {index: false, maxAge: '1h'}));
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/') || req.path === '/version') return next();
    meta(req)
      .then(m => {
        res.setHeader('Cache-Control', 'no-cache');
        res.type('html').send(template.replace(/<title>[\s\S]*?<\/title>/, head(m)));
      })
      .catch(next);
  });
}
