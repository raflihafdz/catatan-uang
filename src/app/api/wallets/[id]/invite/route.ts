import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST: Invite user to shared wallet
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

    // Check if user is owner
    const member = await prisma.walletMember.findFirst({
      where: { walletId: id, userId: session.user.id, role: "OWNER" },
    });

    if (!member) {
      return NextResponse.json(
        { error: "Hanya pemilik yang bisa mengundang anggota" },
        { status: 403 }
      );
    }

    // Check wallet is shared type
    const wallet = await prisma.wallet.findUnique({ where: { id } });
    if (!wallet || wallet.type !== "SHARED") {
      return NextResponse.json(
        { error: "Hanya dompet bersama yang bisa mengundang anggota" },
        { status: 400 }
      );
    }

    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email harus diisi" },
        { status: 400 }
      );
    }

    // Find user to invite
    const userToInvite = await prisma.user.findUnique({
      where: { email },
    });

    if (!userToInvite) {
      return NextResponse.json(
        { error: "Pengguna dengan email tersebut tidak ditemukan" },
        { status: 404 }
      );
    }

    if (userToInvite.id === session.user.id) {
      return NextResponse.json(
        { error: "Tidak bisa mengundang diri sendiri" },
        { status: 400 }
      );
    }

    // Check if already a member
    const existingMember = await prisma.walletMember.findFirst({
      where: { walletId: id, userId: userToInvite.id },
    });

    if (existingMember) {
      return NextResponse.json(
        { error: "Pengguna sudah menjadi anggota dompet ini" },
        { status: 400 }
      );
    }

    // Check existing pending invitation
    const existingInvitation = await prisma.invitation.findFirst({
      where: { walletId: id, invitedId: userToInvite.id, status: "PENDING" },
    });

    if (existingInvitation) {
      return NextResponse.json(
        { error: "Undangan sudah dikirim sebelumnya" },
        { status: 400 }
      );
    }

    const invitation = await prisma.invitation.create({
      data: {
        walletId: id,
        invitedId: userToInvite.id,
        invitedById: session.user.id,
      },
      include: {
        invited: { select: { id: true, name: true, email: true } },
        invitedBy: { select: { id: true, name: true } },
        wallet: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(invitation, { status: 201 });
  } catch (error) {
    console.error("Invite error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
