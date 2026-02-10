import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Get wallet detail
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const wallet = await prisma.wallet.findFirst({
      where: {
        id,
        members: { some: { userId: session.user.id } },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        transactions: {
          include: {
            user: { select: { id: true, name: true } },
          },
          orderBy: { date: "desc" },
        },
        invitations: {
          where: { status: "PENDING" },
          include: {
            invited: { select: { id: true, name: true, email: true } },
            invitedBy: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!wallet) {
      return NextResponse.json(
        { error: "Dompet tidak ditemukan" },
        { status: 404 }
      );
    }

    const totalIncome = wallet.transactions
      .filter((t) => t.type === "INCOME")
      .reduce((sum: number, t) => sum + t.amount, 0);
    const totalExpense = wallet.transactions
      .filter((t) => t.type === "EXPENSE")
      .reduce((sum: number, t) => sum + t.amount, 0);

    return NextResponse.json({
      ...wallet,
      balance: wallet.initialBalance + totalIncome - totalExpense,
      totalIncome,
      totalExpense,
    });
  } catch (error) {
    console.error("Get wallet error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a wallet (owner only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const member = await prisma.walletMember.findFirst({
      where: {
        walletId: id,
        userId: session.user.id,
        role: "OWNER",
      },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Hanya pemilik yang bisa menghapus dompet" },
        { status: 403 }
      );
    }

    await prisma.wallet.delete({ where: { id } });

    return NextResponse.json({ message: "Dompet berhasil dihapus" });
  } catch (error) {
    console.error("Delete wallet error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
