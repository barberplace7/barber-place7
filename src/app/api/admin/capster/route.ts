import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prismaClient'

// GET - List all capster (kasir: only active, admin: all)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const onlyActive = searchParams.get('onlyActive') === 'true'
    
    const capster = await prisma.capsterMaster.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      include: {
        branchAssignments: {
          select: {
            cabangId: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(capster)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch capster' }, { status: 500 })
  }
}

// POST - Create new capster
export async function POST(request: NextRequest) {
  try {
    const { name, phone, cabangIds } = await request.json()

    if (!name) {
      return NextResponse.json({ error: 'Name required' }, { status: 400 })
    }
    
    const capster = await prisma.capsterMaster.create({
      data: {
        name,
        phone,
        ...(Array.isArray(cabangIds) && cabangIds.length > 0 ? {
          branchAssignments: {
            create: cabangIds.map((cid: string) => ({ cabangId: cid }))
          }
        } : {})
      },
      include: {
        branchAssignments: {
          select: { cabangId: true }
        }
      }
    })
    
    return NextResponse.json(capster)
  } catch (error) {
    console.error('Create capster error:', error)
    return NextResponse.json({ error: 'Failed to create capster' }, { status: 500 })
  }
}

// PUT - Update capster (toggle active, change branches, name, phone)
export async function PUT(request: NextRequest) {
  try {
    const { id, isActive, name, phone, cabangIds } = await request.json()
    
    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 })
    }

    if (cabangIds !== undefined && Array.isArray(cabangIds)) {
      await prisma.$transaction([
        prisma.capsterBranchAssignment.deleteMany({
          where: {
            capsterId: id,
            cabangId: { notIn: cabangIds }
          }
        }),
        ...cabangIds.map((cid: string) =>
          prisma.capsterBranchAssignment.upsert({
            where: {
              unique_capster_branch: {
                capsterId: id,
                cabangId: cid
              }
            },
            update: {},
            create: {
              capsterId: id,
              cabangId: cid
            }
          })
        )
      ])
    }
    
    const updateData: any = {}
    if (isActive !== undefined) updateData.isActive = isActive
    if (name !== undefined) updateData.name = name
    if (phone !== undefined) updateData.phone = phone

    const capster = await prisma.capsterMaster.update({
      where: { id },
      data: updateData,
      include: {
        branchAssignments: {
          select: { cabangId: true }
        }
      }
    })
    
    return NextResponse.json(capster)
  } catch (error) {
    console.error('Update capster error:', error)
    return NextResponse.json({ error: 'Failed to update capster' }, { status: 500 })
  }
}

// DELETE - Delete capster
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 })
    }
    
    await prisma.capsterMaster.delete({
      where: { id }
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete capster' }, { status: 500 })
  }
}