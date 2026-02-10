"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/navbar";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toaster";
import { formatCurrency } from "@/lib/utils";

interface Wallet {
  id: string;
  name: string;
  type: "PERSONAL" | "SHARED";
  initialBalance: number;
  balance: number;
  members: {
    id: string;
    role: string;
    user: { id: string; name: string; email: string };
  }[];
  createdAt: string;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    type: "PERSONAL" as "PERSONAL" | "SHARED",
    initialBalance: "",
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetchWallets();
    }
  }, [session]);

  const fetchWallets = async () => {
    try {
      const res = await fetch("/api/wallets");
      const data = await res.json();
      if (Array.isArray(data)) {
        setWallets(data);
      }
    } catch {
      toast("Gagal memuat data dompet", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const res = await fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createForm.name,
          type: createForm.type,
          initialBalance: parseFloat(createForm.initialBalance) || 0,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Gagal membuat dompet", "error");
        return;
      }

      toast("Dompet berhasil dibuat!", "success");
      setShowCreateModal(false);
      setCreateForm({ name: "", type: "PERSONAL", initialBalance: "" });
      fetchWallets();
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setCreating(false);
    }
  };

  const personalWallets = wallets.filter((w) => w.type === "PERSONAL");
  const sharedWallets = wallets.filter((w) => w.type === "SHARED");
  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-gray-500 text-sm">Memuat data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">
              Selamat datang, {session?.user?.name} 👋
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Buat Dompet Baru
          </button>
        </div>

        {/* Total Balance Card */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 mb-8 text-white">
          <p className="text-blue-100 text-sm font-medium">Total Saldo</p>
          <p className="text-3xl font-bold mt-1">{formatCurrency(totalBalance)}</p>
          <div className="flex gap-6 mt-4">
            <div>
              <p className="text-blue-200 text-xs">Dompet Pribadi</p>
              <p className="font-semibold">{personalWallets.length}</p>
            </div>
            <div>
              <p className="text-blue-200 text-xs">Dompet Bersama</p>
              <p className="font-semibold">{sharedWallets.length}</p>
            </div>
          </div>
        </div>

        {/* Personal Wallets */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span className="text-xl">👤</span> Nabung Sendiri
          </h2>
          {personalWallets.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <p className="text-gray-400 text-sm">Belum ada dompet pribadi</p>
              <button
                onClick={() => {
                  setCreateForm({ name: "", type: "PERSONAL", initialBalance: "" });
                  setShowCreateModal(true);
                }}
                className="mt-3 text-blue-600 text-sm font-medium hover:text-blue-700"
              >
                + Buat dompet pribadi
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {personalWallets.map((wallet) => (
                <WalletCard key={wallet.id} wallet={wallet} />
              ))}
            </div>
          )}
        </div>

        {/* Shared Wallets */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span className="text-xl">👥</span> Nabung Bersama
          </h2>
          {sharedWallets.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <p className="text-gray-400 text-sm">Belum ada dompet bersama</p>
              <button
                onClick={() => {
                  setCreateForm({ name: "", type: "SHARED", initialBalance: "" });
                  setShowCreateModal(true);
                }}
                className="mt-3 text-blue-600 text-sm font-medium hover:text-blue-700"
              >
                + Buat dompet bersama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sharedWallets.map((wallet) => (
                <WalletCard key={wallet.id} wallet={wallet} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Wallet Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Buat Dompet Baru"
      >
        <form onSubmit={handleCreateWallet} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Nama Dompet
            </label>
            <input
              type="text"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              placeholder="Contoh: Tabungan Liburan"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Tipe Dompet
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCreateForm({ ...createForm, type: "PERSONAL" })}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  createForm.type === "PERSONAL"
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <span className="text-2xl block mb-1">👤</span>
                <span className="text-sm font-medium text-gray-900">Sendiri</span>
                <p className="text-xs text-gray-500 mt-0.5">Nabung pribadi</p>
              </button>
              <button
                type="button"
                onClick={() => setCreateForm({ ...createForm, type: "SHARED" })}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  createForm.type === "SHARED"
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <span className="text-2xl block mb-1">👥</span>
                <span className="text-sm font-medium text-gray-900">Bersama</span>
                <p className="text-xs text-gray-500 mt-0.5">Nabung bareng</p>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Saldo Awal (opsional)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
              <input
                type="number"
                value={createForm.initialBalance}
                onChange={(e) => setCreateForm({ ...createForm, initialBalance: e.target.value })}
                className="w-full pl-12 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 text-sm"
          >
            {creating ? "Membuat..." : "Buat Dompet"}
          </button>
        </form>
      </Modal>
    </div>
  );
}

function WalletCard({ wallet }: { wallet: Wallet }) {
  return (
    <Link href={`/wallet/${wallet.id}`}>
      <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md hover:border-gray-300 transition-all cursor-pointer">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-semibold text-gray-900">{wallet.name}</h3>
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full mt-1 ${
                wallet.type === "PERSONAL"
                  ? "bg-blue-50 text-blue-700"
                  : "bg-purple-50 text-purple-700"
              }`}
            >
              {wallet.type === "PERSONAL" ? "👤 Pribadi" : "👥 Bersama"}
            </span>
          </div>
        </div>
        <p className="text-2xl font-bold text-gray-900">{formatCurrency(wallet.balance)}</p>
        {wallet.type === "SHARED" && (
          <div className="flex items-center gap-1 mt-3">
            <div className="flex -space-x-2">
              {wallet.members.slice(0, 3).map((member) => (
                <div
                  key={member.id}
                  className="w-6 h-6 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center"
                  title={member.user.name}
                >
                  <span className="text-xs font-medium text-gray-600">
                    {member.user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
            <span className="text-xs text-gray-500 ml-1">
              {wallet.members.length} anggota
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
