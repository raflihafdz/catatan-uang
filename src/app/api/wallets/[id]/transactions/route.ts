import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST: Add transaction to wallet
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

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

    const { type, amount, description, date } = await request.json();

    if (!type || !amount) {
      return NextResponse.json(
        { error: "Tipe dan jumlah harus diisi" },
        { status: 400 }
      );
    }

    if (!["INCOME", "EXPENSE"].includes(type)) {
      return NextResponse.json(
        { error: "Tipe transaksi tidak valid" },
        { status: 400 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: "Jumlah harus lebih dari 0" },
        { status: 400 }
      );
    }

    const transaction = await prisma.transaction.create({
      data: {
        type,
        amount,
        description: description || null,
        date: date ? new Date(date) : new Date(),
        userId: session.user.id,
        walletId: id,
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    console.error("Create transaction error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
