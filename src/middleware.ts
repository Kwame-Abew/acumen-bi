import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const guestToken = request.cookies.get('bi_guest_token')?.value
  const pathname = request.nextUrl.pathname

  // Public routes
  if (
    pathname === '/' || pathname === '/login' || pathname === '/signup' ||
    pathname.startsWith('/api/auth') || pathname.startsWith('/auth/callback') ||
    pathname.startsWith('/view/') || pathname.startsWith('/api/shares/verify') ||
    pathname.startsWith('/_next') || pathname === '/favicon.ico'
  ) {
    return response
  }

  // If no real user AND no guest token, block access
  if (!user && !guestToken) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Guest restrictions
  if (guestToken && !user) {
    const isAllowed = pathname === '/workspace/dashboard' || pathname === '/api/dashboard' || pathname.startsWith('/_next') || pathname === '/favicon.ico'
    if (!isAllowed) {
      if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      return NextResponse.redirect(new URL('/workspace/dashboard', request.url))
    }
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}