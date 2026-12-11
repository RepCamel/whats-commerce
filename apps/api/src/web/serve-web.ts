import express from 'express';
import {env} from '../config';
import {readFileSync} from 'node:fs';
import {SiteService} from '../site/site.service';
import type {NextFunction, Request, Response} from 'express';
import type {NestExpressApplication} from '@nestjs/platform-express';

const escape = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

type Meta = {title: string; description: string; url: string; siteName: string};

function head(m: Meta) {
  const tags = [
    `<title>${escape(m.title)}</title>`,
    `<meta name="description" content="${escape(m.description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${escape(m.siteName)}" />`,
    `<meta property="og:title" content="${escape(m.title)}" />`,
    `<meta property="og:description" content="${escape(m.description)}" />`,
    `<meta property="og:url" content="${escape(m.url)}" />`,
    '<meta name="twitter:card" content="summary" />',
  ];
  return tags.join('\n    ');
}

export function serveWeb(app: NestExpressApplication) {
  const dist = env.webDist;
  if (!dist) return;
  const template = readFileSync(`${dist}/index.html`, 'utf8');
  const site = app.get(SiteService);

  async function meta(req: Request): Promise<Meta> {
    const origin = env.publicUrl ?? `${req.protocol}://${req.get('host')}`;
    const s = await site.site();
    const siteName = s.installed ? s.name : 'Set up your store';
    return {title: siteName, description: '', url: `${origin}${req.path}`, siteName};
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
