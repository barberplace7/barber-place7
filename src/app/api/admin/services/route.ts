import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prismaClient';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const onlyActive = searchParams.get('onlyActive') === 'true'
    
    const services = await prisma.servicePackage.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(services);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, category, basePrice, commissionAmount } = await request.json();

    console.log('Received data:', { name, category, basePrice, commissionAmount });

    if (!name || !basePrice || commissionAmount === undefined) {
      return NextResponse.json({ error: 'Name, basePrice, and commissionAmount required' }, { status: 400 });
    }

    const service = await prisma.servicePackage.create({
      data: {
        name,
        category: category || 'HAIRCUT',
        basePrice: parseInt(basePrice),
        commissionAmount: parseInt(commissionAmount)
      }
    });

    return NextResponse.json(service);
  } catch (error) {
    console.error('Service creation error:', error);
    return NextResponse.json({ error: 'Failed to create service', details: (error as Error).message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, name, category, basePrice, commissionAmount, isActive } = await request.json();

    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }

    // Toggle active status only
    if (isActive !== undefined && !name) {
      const service = await prisma.servicePackage.update({
        where: { id },
        data: { isActive }
      });
      return NextResponse.json(service);
    }

    // Full update
    if (!name || !basePrice || commissionAmount === undefined) {
      return NextResponse.json({ error: 'Name, basePrice, and commissionAmount required' }, { status: 400 });
    }

    const service = await prisma.servicePackage.update({
      where: { id },
      data: {
        name,
        category: category || 'HAIRCUT',
        basePrice: parseInt(basePrice),
        commissionAmount: parseInt(commissionAmount)
      }
    });

    return NextResponse.json(service);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update service' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }

    await prisma.servicePackage.delete({
      where: { id }
    });

    return NextResponse.json({ message: 'Service deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete service' }, { status: 500 });
  }
}