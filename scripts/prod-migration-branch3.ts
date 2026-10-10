import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function runProductionMigration() {
  console.log('🚀 Memulai migrasi data Cabang 3 & Penugasan Capster...');

  // 1. Ambil cabang-cabang yang ada saat ini
  const existingBranches = await prisma.barberBranch.findMany({
    orderBy: { createdAt: 'asc' }
  });
  console.log(`Ditemukan ${existingBranches.length} cabang saat ini.`);

  // 2. Tambahkan Cabang 3 jika belum ada
  let branch3 = existingBranches.find(b => b.name.toLowerCase().includes('three') || b.name.toLowerCase().includes('cabang 3'));
  
  if (!branch3) {
    branch3 = await prisma.barberBranch.create({
      data: {
        name: 'Barberplace Three (Cabang 3)',
        address: 'Alamat Cabang 3 (Silakan ubah di menu Kelola Cabang)'
      }
    });
    console.log(`✅ Cabang 3 berhasil dibuat: ID = ${branch3.id} (${branch3.name})`);
  } else {
    console.log(`ℹ️ Cabang 3 sudah ada: ID = ${branch3.id} (${branch3.name})`);
  }

  // 3. Buat akun kasir untuk Cabang 3 jika belum ada
  const existingUser = await prisma.user.findUnique({
    where: { username: 'cabang3' }
  });

  if (!existingUser) {
    const hashedPassword = await bcrypt.hash('password123', 10);
    await prisma.user.create({
      data: {
        username: 'cabang3',
        password: hashedPassword,
        role: 'KASIR',
        cabangId: branch3.id
      }
    });
    console.log(`✅ User login kasir 'cabang3' berhasil dibuat (password: password123)`);
  } else {
    console.log(`ℹ️ User login kasir 'cabang3' sudah ada.`);
  }

  // 4. Backfill capster lama: hubungkan ke Cabang 1 & Cabang 2
  // Ambil cabang awal (cabang 1 dan 2)
  const initialBranches = existingBranches.slice(0, 2);
  const allCapsters = await prisma.capsterMaster.findMany({
    include: { branchAssignments: true }
  });

  console.log(`Memproses ${allCapsters.length} master capster...`);
  let assignmentCount = 0;

  for (const capster of allCapsters) {
    // Jika capster belum memiliki penugasan cabang sama sekali
    if (capster.branchAssignments.length === 0) {
      for (const branch of initialBranches) {
        await prisma.capsterBranchAssignment.upsert({
          where: {
            unique_capster_branch: {
              capsterId: capster.id,
              cabangId: branch.id
            }
          },
          update: {},
          create: {
            capsterId: capster.id,
            cabangId: branch.id
          }
        });
        assignmentCount++;
      }
    }
  }

  console.log(`✅ Selesai! Ditambahkan ${assignmentCount} penugasan cabang untuk capster eksisting.`);
  console.log('🎉 Migrasi data Cabang 3 & Capster tuntas!');
}

if (require.main === module) {
  runProductionMigration()
    .catch((e) => {
      console.error('❌ Error migrasi:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
