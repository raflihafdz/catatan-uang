import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: List all wallets for the current user
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const wallets = await prisma.wallet.findMany({
      where: {
        members: {
          some: { userId: session.user.id },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        transactions: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const walletsWithBalance = wallets.map((wallet) => {
      const totalIncome = wallet.transactions
        .filter((t) => t.type === "INCOME")
        .reduce((sum: number, t) => sum + t.amount, 0);
      const totalExpense = wallet.transactions
        .filter((t) => t.type === "EXPENSE")
        .reduce((sum: number, t) => sum + t.amount, 0);
      const { transactions, ...walletWithoutTransactions } = wallet;
      return {
        ...walletWithoutTransactions,
        balance: wallet.initialBalance + totalIncome - totalExpense,
        recentTransactions: transactions.slice(0, 5),
      };
    });

    return NextResponse.json(walletsWithBalance);
  } catch (error) {
    console.error("Get wallets error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}

// POST: Create a new wallet
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, type, initialBalance } = await request.json();

    if (!name || !type) {
      return NextResponse.json(
        { error: "Nama dan tipe dompet harus diisi" },
        { status: 400 }
      );
    }

    if (!["PERSONAL", "SHARED"].includes(type)) {
      return NextResponse.json(
        { error: "Tipe dompet tidak valid" },
        { status: 400 }
      );
    }

    const wallet = await prisma.wallet.create({
      data: {
        name,
        type,
        initialBalance: initialBalance || 0,
        members: {
          create: {
            userId: session.user.id,
            role: "OWNER",
          },
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return NextResponse.json(wallet, { status: 201 });
  } catch (error) {
    console.error("Create wallet error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
