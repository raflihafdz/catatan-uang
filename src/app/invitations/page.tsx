"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar";
import { toast } from "@/components/ui/toaster";

interface Invitation {
  id: string;
  status: string;
  createdAt: string;
  wallet: { id: string; name: string; type: string };
  invitedBy: { id: string; name: string; email: string };
}

export default function InvitationsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetchInvitations();
    }
  }, [session]);

  const fetchInvitations = async () => {
    try {
      const res = await fetch("/api/invitations");
      const data = await res.json();
      if (Array.isArray(data)) {
        setInvitations(data);
      }
    } catch {
      toast("Gagal memuat undangan", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleInvitation = async (invitationId: string, action: "accept" | "reject") => {
    setProcessing(invitationId);

    try {
      const res = await fetch(`/api/invitations/${invitationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Gagal memproses undangan", "error");
        return;
      }

      toast(
        action === "accept" ? "Undangan diterima!" : "Undangan ditolak",
        action === "accept" ? "success" : "info"
      );
      fetchInvitations();
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setProcessing(null);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-gray-500 text-sm">Memuat undangan...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Undangan</h1>
        <p className="text-gray-500 text-sm mb-8">
          Undangan untuk bergabung ke dompet bersama
        </p>

        {invitations.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-gray-500 text-sm">Tidak ada undangan saat ini</p>
          </div>
        ) : (
          <div className="space-y-4">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="bg-white rounded-xl border border-gray-200 p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-xl">👥</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {invitation.wallet.name}
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      Diundang oleh <span className="font-medium text-gray-700">{invitation.invitedBy.name}</span>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(invitation.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    <div className="flex gap-3 mt-4">
                      <button
                        onClick={() => handleInvitation(invitation.id, "accept")}
                        disabled={processing === invitation.id}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                      >
                        {processing === invitation.id ? "Memproses..." : "Terima"}
                      </button>
                      <button
                        onClick={() => handleInvitation(invitation.id, "reject")}
                        disabled={processing === invitation.id}
                        className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors disabled:opacity-50"
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
