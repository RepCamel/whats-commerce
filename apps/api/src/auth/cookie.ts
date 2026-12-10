import type {Request, Response} from 'express';

const NAME = 'wc_photos';
const PATH = '/api/photos';

export function setPhotoCookie(req: Request, res: Response, token: string) {
  res.cookie(NAME, token, {httpOnly: true, sameSite: 'lax', secure: req.secure, path: PATH, maxAge: 30 * 86_400_000});
}

export function clearPhotoCookie(res: Response) {
  res.clearCookie(NAME, {path: PATH});
}

export function photoCookie(req: Request) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === NAME) return decodeURIComponent(v.join('='));
  }
  return undefined;
}
