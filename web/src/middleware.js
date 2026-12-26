import {NextResponse} from 'next/server';
import {requestOriginAllowed} from './core/request-origin.mjs';
// Defense in depth, not an authentication boundary.
export function middleware(request){if(!requestOriginAllowed(request))return NextResponse.json({error:'Cross-origin mutation denied.'},{status:403});return NextResponse.next();}
export const config={matcher:'/api/:path*'};
