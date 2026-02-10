import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const isOnDashboard = req.nextUrl.pathname.startsWith("/dashboard");
  const isOnWallet = req.nextUrl.pathname.startsWith("/wallet");
  const isOnInvitations = req.nextUrl.pathname.startsWith("/invitations");
  const isOnLogin = req.nextUrl.pathname.startsWith("/login");
  const isOnRegister = req.nextUrl.pathname.startsWith("/register");

  // Protect authenticated routes
  if ((isOnDashboard || isOnWallet || isOnInvitations) && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  // Redirect authenticated users away from auth pages
  if ((isOnLogin || isOnRegister) && isLoggedIn) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/wallet/:path*", "/invitations/:path*", "/login", "/register"],
};
