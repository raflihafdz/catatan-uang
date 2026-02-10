# 💰 Catatan Uang

Aplikasi web pencatatan uang masuk dan keluar dengan fitur **Nabung Sendiri** (pribadi) dan **Nabung Bersama** (shared wallet). Dibangun dengan Next.js, Prisma, dan Neon PostgreSQL.

## ✨ Fitur

- **🔐 Autentikasi** — Register, Login, Logout dengan NextAuth.js
- **👤 Nabung Sendiri** — Dompet pribadi untuk pencatatan personal
- **👥 Nabung Bersama** — Dompet bersama dengan sistem undangan (invite via email)
- **💵 Saldo Awal** — Set saldo awal saat membuat dompet
- **📊 Pencatatan Transaksi** — Catat uang masuk & keluar dengan tanggal, jumlah, dan deskripsi
- **📈 Ringkasan Keuangan** — Total saldo, pemasukan, dan pengeluaran per dompet
- **🗑️ Hapus Transaksi/Dompet** — Kelola data dengan mudah

## 🛠️ Tech Stack

| Teknologi | Kegunaan |
|-----------|----------|
| [Next.js 16](https://nextjs.org/) | Framework React (App Router, TSX) |
| [TypeScript](https://www.typescriptlang.org/) | Type-safe JavaScript |
| [Tailwind CSS](https://tailwindcss.com/) | Styling |
| [Prisma v6](https://www.prisma.io/) | ORM Database |
| [Neon](https://neon.tech/) | PostgreSQL Database (Serverless) |
| [NextAuth.js v5](https://authjs.dev/) | Autentikasi |

## 🚀 Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/raflihafdz/catatan-uang.git
cd catatan-uang
npm install
```

### 2. Setup Environment

Copy `.env.example` ke `.env` dan isi dengan konfigurasi kamu:

```env
DATABASE_URL="postgresql://user:password@your-host.neon.tech/dbname?sslmode=require"
AUTH_SECRET="your-secret-key"
AUTH_URL="http://localhost:3000"
```

### 3. Setup Database

```bash
npx prisma db push
npx prisma generate
```

### 4. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

