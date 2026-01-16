import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prismaClient';
import { requireAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await requireAuth('KASIR');
    const { searchParams } = new URL(request.url);
    const staffId = searchParams.get('staffId');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    if (!staffId || !dateFrom || !dateTo) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Get service transactions
    const visits = await prisma.customerVisit.findMany({
      where: {
        capsterId: staffId,
        status: 'DONE',
        jamSelesai: {
          not: null,
          gte: new Date(dateFrom),
          lte: new Date(dateTo + 'T23:59:59.999Z'),
        },
      },
      include: {
        serviceTransactions: true,
        visitServices: {
          include: {
            service: true,
          },
        },
      },
    });

    // Get product sales
    const productSales = await prisma.productTransaction.findMany({
      where: {
        recommenderId: staffId,
        recommenderRole: 'CAPSTER',
        createdAt: {
          gte: new Date(dateFrom),
          lte: new Date(dateTo + 'T23:59:59.999Z'),
        },
      },
    });

    // Group services
    const serviceMap = new Map();
    visits.forEach((visit) => {
      visit.serviceTransactions.forEach((st) => {
        const serviceName = st.paketName;
        if (!serviceMap.has(serviceName)) {
          serviceMap.set(serviceName, {
            type: 'SERVICE',
            serviceName,
            count: 0,
            totalPrice: 0,
          });
        }
        const data = serviceMap.get(serviceName);
        data.count += 1;
        data.totalPrice += st.priceFinal;
      });
    });

    // Group products
    const productMap = new Map();
    productSales.forEach((sale) => {
      const productName = sale.productNameSnapshot;
      if (!productMap.has(productName)) {
        productMap.set(productName, {
          type: 'PRODUCT',
          serviceName: productName,
          count: 0,
          totalPrice: 0,
        });
      }
      const data = productMap.get(productName);
      data.count += sale.quantity;
      data.totalPrice += sale.totalPrice;
    });

    const result = [...Array.from(serviceMap.values()), ...Array.from(productMap.values())];

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching capster transaction details:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
