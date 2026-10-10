import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prismaClient';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const staffId = searchParams.get('staffId');
    const branchId = searchParams.get('branchId');

    const where: any = {};
    if (staffId) {
      where.staffId = staffId;
      where.remainingAmount = { gt: 0 };
    }
    if (branchId) {
      where.cabangId = branchId;
    }

    const advances = await prisma.staffAdvance.findMany({
      where,
      include: {
        cabang: { select: { name: true } },
        deductions: { orderBy: { createdAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(advances);
  } catch (error) {
    console.error('Advances fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch advances' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }

    await prisma.staffAdvance.delete({ where: { id } });

    return NextResponse.json({ message: 'Advance deleted successfully' });
  } catch (error) {
    console.error('Advance deletion error:', error);
    return NextResponse.json({ error: 'Failed to delete advance' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { staffId, branchId, amount, deductedBy, deductedByName, payrollReference, periodStartDate, periodEndDate } = await request.json();

    if (!staffId || !amount || !deductedBy || !deductedByName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate amount parameter
    const deductAmount = parseInt(amount, 10);
    if (isNaN(deductAmount) || deductAmount <= 0) {
      return NextResponse.json({ error: 'Invalid amount: must be a positive number' }, { status: 400 });
    }

    // Check for duplicate payroll reference
    if (payrollReference) {
      const existingDeduction = await prisma.advanceDeduction.findFirst({
        where: {
          advance: { 
            staffId,
            ...(branchId ? { cabangId: branchId } : {})
          },
          payrollReference
        }
      });
      
      if (existingDeduction) {
        return NextResponse.json({ 
          error: 'Period already processed', 
          code: 'DUPLICATE_PERIOD',
          details: { createdAt: existingDeduction.createdAt }
        }, { status: 409 });
      }
    }

    // Use atomic transaction for cascade deduction
    const result = await prisma.$transaction(async (tx) => {
      // Get all advances with remaining amount, ordered by creation date (FIFO)
      const advances = await tx.staffAdvance.findMany({
        where: { 
          staffId,
          ...(branchId ? { cabangId: branchId } : {}),
          remainingAmount: { gt: 0 }
        },
        orderBy: { createdAt: 'asc' }
      });
      
      if (advances.length === 0) {
        throw new Error('No advances found with remaining amount');
      }

      const totalAvailable = advances.reduce((sum, adv) => sum + adv.remainingAmount, 0);
      
      if (deductAmount > totalAvailable) {
        throw new Error(`Insufficient balance. Available: ${totalAvailable}, Requested: ${deductAmount}`);
      }

      let remainingToDeduct = deductAmount;
      const deductions = [];
      const updatedAdvances = [];

      // Process each advance in FIFO order
      for (const advance of advances) {
        if (remainingToDeduct <= 0) break;
        
        const deductFromThis = Math.min(remainingToDeduct, advance.remainingAmount);
        
        // Create deduction record
        const deduction = await tx.advanceDeduction.create({
          data: { 
            advanceId: advance.id, 
            amount: deductFromThis, 
            deductedBy, 
            deductedByName,
            payrollReference,
            periodStartDate: periodStartDate ? new Date(periodStartDate) : null,
            periodEndDate: periodEndDate ? new Date(periodEndDate) : null,
            deductionType: payrollReference ? 'PAYROLL_AUTO' : 'MANUAL'
          }
        });
        
        // Update advance remaining amount
        const updatedAdvance = await tx.staffAdvance.update({
          where: { id: advance.id },
          data: { remainingAmount: advance.remainingAmount - deductFromThis }
        });
        
        deductions.push(deduction);
        updatedAdvances.push(updatedAdvance);
        remainingToDeduct -= deductFromThis;
      }

      return { deductions, updatedAdvances, totalDeducted: deductAmount };
    });

    return NextResponse.json({ 
      message: 'Deduction successful', 
      ...result 
    });
  } catch (error: any) {
    console.error('Deduction error:', error);
    
    // Better error messages
    if (error.message.includes('Insufficient balance')) {
      return NextResponse.json({ 
        error: error.message, 
        code: 'INSUFFICIENT_BALANCE' 
      }, { status: 400 });
    }
    
    if (error.message.includes('No advances found')) {
      return NextResponse.json({ 
        error: 'Tidak ada kasbon yang tersisa', 
        code: 'NO_ADVANCES' 
      }, { status: 404 });
    }

    return NextResponse.json({ 
      error: 'Failed to deduct advance', 
      code: 'INTERNAL_ERROR' 
    }, { status: 500 });
  }
}
