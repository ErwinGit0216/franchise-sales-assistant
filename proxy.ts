import { NextResponse, type NextRequest } from 'next/server';

/** Simple password protection (HTTP Basic). Username: APP_USER (default "grader"). Off on your PC when APP_PASSWORD is empty, but a Vercel deployment without a password stays closed. */
export function proxy(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password)
    return process.env.VERCEL ? new NextResponse('APP_PASSWORD is not set. Add it in Vercel and deploy again.', { status: 503 }) : NextResponse.next();
  const user = process.env.APP_USER ?? 'grader';
  const header = req.headers.get('authorization');
  if (header?.startsWith('Basic ')) {
    const [u, ...rest] = atob(header.slice(6)).split(':');
    if (u === user && rest.join(':') === password) return NextResponse.next();
  }
  return new NextResponse('Login required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Franchise Sales Assistant"' },
  });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
