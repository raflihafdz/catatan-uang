import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// DELETE: Delete a transaction
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; transactionId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, transactionId } = await params;

    // Check membership
    const member = await prisma.walletMember.findFirst({
      where: { walletId: id, userId: session.user.id },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Anda bukan anggota dompet ini" },
        { status: 403 }
      );
    }

    const transaction = await prisma.transaction.findFirst({
      where: { id: transactionId, walletId: id },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaksi tidak ditemukan" },
        { status: 404 }
      );
    }

    // Only owner or transaction creator can delete
    if (transaction.userId !== session.user.id && member.role !== "OWNER") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin untuk menghapus transaksi ini" },
        { status: 403 }
      );
    }

    await prisma.transaction.delete({ where: { id: transactionId } });

    return NextResponse.json({ message: "Transaksi berhasil dihapus" });
  } catch (error) {
    console.error("Delete transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
