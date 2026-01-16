import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prismaClient';
import { requireAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAuth('KASIR');
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const branchId = searchParams.get('branchId');
    const capsterId = searchParams.get('capsterId');

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Validate date range (max 10 days)
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    const diffDays = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 10) {
      return NextResponse.json({ error: 'Date range cannot exceed 10 days' }, { status: 400 });
    }

    const whereClause: any = {
      status: 'DONE',
      jamSelesai: {
        not: null,
        gte: new Date(dateFrom),
        lte: new Date(dateTo + 'T23:59:59.999Z'),
      },
      ...(branchId && { cabangId: branchId }),
    };

    if (capsterId) {
      whereClause.capsterId = capsterId;
    }

    // Get service transactions
    const visits = await prisma.customerVisit.findMany({
      where: whereClause,
      include: {
        capster: true,
        cabang: true,
        serviceTransactions: true,
      },
    });

    // Get product sales
    const productSales = await prisma.productTransaction.findMany({
      where: {
        createdAt: {
          gte: new Date(dateFrom),
          lte: new Date(dateTo + 'T23:59:59.999Z'),
        },
        ...(branchId && { cabangId: branchId }),
        ...(capsterId && { recommenderRole: 'CAPSTER', recommenderId: capsterId }),
      },
      include: {
        cabang: true,
      },
    });

    // Group by capster
    const capsterMap = new Map();

    visits.forEach((visit) => {
      const capsterId = visit.capsterId;
      if (!capsterMap.has(capsterId)) {
        capsterMap.set(capsterId, {
          capsterId,
          capsterName: visit.capster.name,
          branchName: visit.cabang.name,
          serviceCount: 0,
          productCount: 0,
        });
      }
      const data = capsterMap.get(capsterId);
      data.serviceCount += 1;
    });

    productSales.forEach((sale) => {
      if (sale.recommenderRole !== 'CAPSTER') return;
      
      const staffId = sale.recommenderId;
      if (!capsterMap.has(staffId)) {
        capsterMap.set(staffId, {
          capsterId: staffId,
          capsterName: 'Unknown Capster',
          branchName: sale.cabang.name,
          serviceCount: 0,
          productCount: 0,
        });
      }
      const data = capsterMap.get(staffId);
      data.productCount += 1;
    });

    const result = Array.from(capsterMap.values());

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching capster transactions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
