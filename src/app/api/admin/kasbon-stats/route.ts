import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prismaClient';

export async function GET(request: NextRequest) {
  try {
    // Get kasbon statistics grouped by staff
    const stats = await prisma.staffAdvance.groupBy({
      by: ['staffId', 'staffName', 'staffRole'],
      _count: {
        id: true
      },
      _sum: {
        amount: true,
        remainingAmount: true
      },
      orderBy: {
        _sum: {
          remainingAmount: 'desc'
        }
      }
    });

    // Transform data for better display
    const formattedStats = stats.map(stat => ({
      staffId: stat.staffId,
      staffName: stat.staffName,
      staffRole: stat.staffRole,
      totalKasbon: stat._count.id,
      totalAmount: stat._sum.amount || 0,
      remainingAmount: stat._sum.remainingAmount || 0,
      paidAmount: (stat._sum.amount || 0) - (stat._sum.remainingAmount || 0)
    }));

    return NextResponse.json(formattedStats);
  } catch (error) {
    console.error('Kasbon stats fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch kasbon statistics' }, { status: 500 });
  }
}