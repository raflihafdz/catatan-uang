import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// PATCH: Accept or reject invitation
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { action } = await request.json();

    if (!["accept", "reject"].includes(action)) {
      return NextResponse.json(
        { error: "Aksi tidak valid" },
        { status: 400 }
      );
    }

    const invitation = await prisma.invitation.findFirst({
      where: {
        id,
        invitedId: session.user.id,
        status: "PENDING",
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Undangan tidak ditemukan" },
        { status: 404 }
      );
    }

    if (action === "accept") {
      // Accept: update invitation + add as member
      await prisma.$transaction([
        prisma.invitation.update({
          where: { id },
          data: { status: "ACCEPTED" },
        }),
        prisma.walletMember.create({
          data: {
            userId: session.user.id,
            walletId: invitation.walletId,
            role: "MEMBER",
          },
        }),
      ]);

      return NextResponse.json({ message: "Undangan diterima" });
    } else {
      // Reject
      await prisma.invitation.update({
        where: { id },
        data: { status: "REJECTED" },
      });

      return NextResponse.json({ message: "Undangan ditolak" });
    }
  } catch (error) {
    console.error("Handle invitation error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server" },
      { status: 500 }
    );
  }
}
