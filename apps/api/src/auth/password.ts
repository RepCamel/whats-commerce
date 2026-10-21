const DUMMY = await Bun.password.hash('not-a-real-password', {algorithm: 'argon2id'});

export const hashPassword = (password: string) => Bun.password.hash(password, {algorithm: 'argon2id'});

export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const ok = await Bun.password.verify(password, hash ?? DUMMY).catch(() => false);
  return ok && hash !== undefined;
}
