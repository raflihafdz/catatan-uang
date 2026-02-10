"use client";

import { useEffect, useState, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/navbar";
import { Modal, ConfirmModal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toaster";
import { formatCurrency, formatDate, formatDateInput } from "@/lib/utils";

interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  description: string | null;
  date: string;
  createdAt: string;
  user: { id: string; name: string };
}

interface Member {
  id: string;
  role: "OWNER" | "MEMBER";
  user: { id: string; name: string; email: string };
}

interface Invitation {
  id: string;
  status: string;
  invited: { id: string; name: string; email: string };
  invitedBy: { id: string; name: string };
}

interface WalletDetail {
  id: string;
  name: string;
  type: "PERSONAL" | "SHARED";
  initialBalance: number;
  balance: number;
  totalIncome: number;
  totalExpense: number;
  members: Member[];
  transactions: Transaction[];
  invitations: Invitation[];
}

export default function WalletPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const router = useRouter();
  const [wallet, setWallet] = useState<WalletDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showDeleteWalletModal, setShowDeleteWalletModal] = useState(false);
  const [deleteTransactionId, setDeleteTransactionId] = useState<string | null>(null);
  const [transactionForm, setTransactionForm] = useState({
    type: "INCOME" as "INCOME" | "EXPENSE",
    amount: "",
    description: "",
    date: formatDateInput(new Date()),
  });
  const [inviteEmail, setInviteEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (session && id) {
      fetchWallet();
    }
  }, [session, id]);

  const fetchWallet = async () => {
    try {
      const res = await fetch(`/api/wallets/${id}`);
      if (!res.ok) {
        toast("Dompet tidak ditemukan", "error");
        router.push("/dashboard");
        return;
      }
      const data = await res.json();
      setWallet(data);
    } catch {
      toast("Gagal memuat data dompet", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch(`/api/wallets/${id}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: transactionForm.type,
          amount: parseFloat(transactionForm.amount),
          description: transactionForm.description,
          date: transactionForm.date,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Gagal menambah transaksi", "error");
        return;
      }

      toast(
        transactionForm.type === "INCOME"
          ? "Uang masuk berhasil dicatat!"
          : "Uang keluar berhasil dicatat!",
        "success"
      );
      setShowTransactionModal(false);
      setTransactionForm({
        type: "INCOME",
        amount: "",
        description: "",
        date: formatDateInput(new Date()),
      });
      fetchWallet();
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async () => {
    if (!deleteTransactionId) return;
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/wallets/${id}/transactions/${deleteTransactionId}`,
        { method: "DELETE" }
      );

      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Gagal menghapus transaksi", "error");
        return;
      }

      toast("Transaksi berhasil dihapus", "success");
      setDeleteTransactionId(null);
      fetchWallet();
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch(`/api/wallets/${id}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast(data.error || "Gagal mengirim undangan", "error");
        return;
      }

      toast("Undangan berhasil dikirim!", "success");
      setShowInviteModal(false);
      setInviteEmail("");
      fetchWallet();
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteWallet = async () => {
    setSubmitting(true);

    try {
      const res = await fetch(`/api/wallets/${id}`, { method: "DELETE" });

      if (!res.ok) {
        const data = await res.json();
        toast(data.error || "Gagal menghapus dompet", "error");
        return;
      }

      toast("Dompet berhasil dihapus", "success");
      router.push("/dashboard");
    } catch {
      toast("Terjadi kesalahan", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const isOwner = wallet?.members.some(
    (m) => m.user.id === session?.user?.id && m.role === "OWNER"
  );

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

  if (!wallet) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Back button + Title */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push("/dashboard")}
            className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{wallet.name}</h1>
            <span
              className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${
                wallet.type === "PERSONAL"
                  ? "bg-blue-50 text-blue-700"
                  : "bg-purple-50 text-purple-700"
              }`}
            >
              {wallet.type === "PERSONAL" ? "👤 Pribadi" : "👥 Bersama"}
            </span>
          </div>
          {isOwner && (
            <button
              onClick={() => setShowDeleteWalletModal(true)}
              className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
              title="Hapus dompet"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}
        </div>

        {/* Balance Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500 font-medium">Saldo</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {formatCurrency(wallet.balance)}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Saldo awal: {formatCurrency(wallet.initialBalance)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500 font-medium">Total Pemasukan</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {formatCurrency(wallet.totalIncome)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500 font-medium">Total Pengeluaran</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {formatCurrency(wallet.totalExpense)}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => {
              setTransactionForm({ ...transactionForm, type: "INCOME" });
              setShowTransactionModal(true);
            }}
            className="bg-green-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Uang Masuk
          </button>
          <button
            onClick={() => {
              setTransactionForm({ ...transactionForm, type: "EXPENSE" });
              setShowTransactionModal(true);
            }}
            className="bg-red-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-red-700 transition-colors text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
            Uang Keluar
          </button>
          {wallet.type === "SHARED" && isOwner && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="bg-purple-600 text-white px-4 py-2.5 rounded-lg font-medium hover:bg-purple-700 transition-colors text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Undang Anggota
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Transaction List */}
          <div className="lg:col-span-2">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Riwayat Transaksi</h2>
            {wallet.transactions.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                <p className="text-gray-400 text-sm">Belum ada transaksi</p>
              </div>
            ) : (
              <div className="space-y-2">
                {wallet.transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                        transaction.type === "INCOME"
                          ? "bg-green-100 text-green-600"
                          : "bg-red-100 text-red-600"
                      }`}
                    >
                      {transaction.type === "INCOME" ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 13l-5 5m0 0l-5-5m5 5V6" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">
                        {transaction.description || (transaction.type === "INCOME" ? "Uang Masuk" : "Uang Keluar")}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                        <span>{formatDate(transaction.date)}</span>
                        {wallet.type === "SHARED" && (
                          <>
                            <span>•</span>
                            <span>{transaction.user.name}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p
                        className={`font-semibold text-sm ${
                          transaction.type === "INCOME" ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {transaction.type === "INCOME" ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </p>
                    </div>
                    {(transaction.user.id === session?.user?.id || isOwner) && (
                      <button
                        onClick={() => setDeleteTransactionId(transaction.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar - Members & Invitations */}
          <div>
            {/* Members */}
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {wallet.type === "SHARED" ? "Anggota" : "Pemilik"}
            </h2>
            <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3 mb-6">
              {wallet.members.map((member) => (
                <div key={member.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-semibold text-blue-600">
                      {member.user.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {member.user.name}
                      {member.user.id === session?.user?.id && (
                        <span className="text-gray-400 font-normal"> (Kamu)</span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{member.user.email}</p>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                      member.role === "OWNER"
                        ? "bg-yellow-50 text-yellow-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {member.role === "OWNER" ? "Pemilik" : "Anggota"}
                  </span>
                </div>
              ))}
            </div>

            {/* Pending Invitations */}
            {wallet.type === "SHARED" && wallet.invitations.length > 0 && (
              <>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Undangan Tertunda</h2>
                <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
                  {wallet.invitations.map((inv) => (
                    <div key={inv.id} className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-semibold text-orange-600">
                          {inv.invited.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {inv.invited.name}
                        </p>
                        <p className="text-xs text-gray-500 truncate">{inv.invited.email}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-orange-50 text-orange-600 flex-shrink-0">
                        Menunggu
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <Modal
        isOpen={showTransactionModal}
        onClose={() => setShowTransactionModal(false)}
        title={transactionForm.type === "INCOME" ? "Tambah Uang Masuk" : "Tambah Uang Keluar"}
      >
        <form onSubmit={handleAddTransaction} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Tipe</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTransactionForm({ ...transactionForm, type: "INCOME" })}
                className={`p-3 rounded-lg border-2 text-center text-sm font-medium transition-all ${
                  transactionForm.type === "INCOME"
                    ? "border-green-600 bg-green-50 text-green-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                ↑ Uang Masuk
              </button>
              <button
                type="button"
                onClick={() => setTransactionForm({ ...transactionForm, type: "EXPENSE" })}
                className={`p-3 rounded-lg border-2 text-center text-sm font-medium transition-all ${
                  transactionForm.type === "EXPENSE"
                    ? "border-red-600 bg-red-50 text-red-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                ↓ Uang Keluar
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Jumlah</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
              <input
                type="number"
                value={transactionForm.amount}
                onChange={(e) => setTransactionForm({ ...transactionForm, amount: e.target.value })}
                className="w-full pl-12 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
                placeholder="0"
                min="1"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Tanggal</label>
            <input
              type="date"
              value={transactionForm.date}
              onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Deskripsi (opsional)
            </label>
            <input
              type="text"
              value={transactionForm.description}
              onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              placeholder="Contoh: Gaji bulanan"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full text-white py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50 text-sm ${
              transactionForm.type === "INCOME"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {submitting ? "Menyimpan..." : "Simpan Transaksi"}
          </button>
        </form>
      </Modal>

      {/* Invite Modal */}
      <Modal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Undang Anggota"
      >
        <form onSubmit={handleInvite} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Email Pengguna
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
              placeholder="email@contoh.com"
              required
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Pengguna harus sudah terdaftar di Catatan Uang
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-purple-600 text-white py-2.5 rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 text-sm"
          >
            {submitting ? "Mengirim..." : "Kirim Undangan"}
          </button>
        </form>
      </Modal>

      {/* Delete Transaction Confirm */}
      <ConfirmModal
        isOpen={!!deleteTransactionId}
        onClose={() => setDeleteTransactionId(null)}
        onConfirm={handleDeleteTransaction}
        title="Hapus Transaksi"
        message="Apakah kamu yakin ingin menghapus transaksi ini? Tindakan ini tidak bisa dibatalkan."
        loading={submitting}
      />

      {/* Delete Wallet Confirm */}
      <ConfirmModal
        isOpen={showDeleteWalletModal}
        onClose={() => setShowDeleteWalletModal(false)}
        onConfirm={handleDeleteWallet}
        title="Hapus Dompet"
        message="Apakah kamu yakin ingin menghapus dompet ini? Semua transaksi dan anggota akan dihapus. Tindakan ini tidak bisa dibatalkan."
        confirmText="Hapus Dompet"
        loading={submitting}
      />
    </div>
  );
}
