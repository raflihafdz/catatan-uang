"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";

export default function Navbar() {
  const { data: session } = useSession();
  const [invitationCount, setInvitationCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (session) {
      fetch("/api/invitations")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setInvitationCount(data.length);
          }
        })
        .catch(() => {});
    }
  }, [session]);

  if (!session) return null;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">💰</span>
            </div>
            <span className="font-bold text-lg text-gray-900">Catatan Uang</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-gray-600 hover:text-blue-600 text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/invitations"
              className="relative text-gray-600 hover:text-blue-600 text-sm font-medium transition-colors"
            >
              Undangan
              {invitationCount > 0 && (
                <span className="absolute -top-2 -right-4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {invitationCount}
                </span>
              )}
            </Link>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{session.user?.name}</p>
                <p className="text-xs text-gray-500">{session.user?.email}</p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Keluar
              </button>
            </div>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden pb-4 border-t border-gray-100">
            <div className="flex flex-col gap-2 pt-3">
              <Link
                href="/dashboard"
                className="px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm font-medium"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                href="/invitations"
                className="px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-50 text-sm font-medium flex items-center gap-2"
                onClick={() => setMenuOpen(false)}
              >
                Undangan
                {invitationCount > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                    {invitationCount}
                  </span>
                )}
              </Link>
              <div className="border-t border-gray-100 pt-2 mt-1">
                <p className="px-3 text-sm font-medium text-gray-900">{session.user?.name}</p>
                <p className="px-3 text-xs text-gray-500 mb-2">{session.user?.email}</p>
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="px-3 py-2 text-sm text-red-600 font-medium hover:bg-red-50 rounded-lg w-full text-left"
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
