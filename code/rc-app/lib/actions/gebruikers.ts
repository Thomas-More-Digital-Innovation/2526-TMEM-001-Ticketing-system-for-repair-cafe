'use server'

import prisma from '@/lib/prisma'
import { getServerActionUser } from '@/lib/auth-server'
import { hashPassword } from '@/lib/password'
import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import crypto from 'node:crypto'

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
}

interface CreateGebruikerInput {
  gebruikerNaam: string
  naam: string
  wachtwoord: string
  gebruikerTypeId: number
  tableName?: string
}

export async function createGebruiker(data: CreateGebruikerInput) {
  try {
    await getServerActionUser(['Admin'])

    const hashedPassword = await hashPassword(data.wachtwoord || '')

    // Check if this is a student (gebruikerTypeId 2 is typically student)
    const gebruikerType = await prisma.gebruikerType.findUnique({
      where: { gebruikerTypeId: data.gebruikerTypeId },
    })

    // If creating a student, check for active cafedag
    if (gebruikerType?.typeNaam.toLowerCase() === 'student') {
      const now = new Date()
      const startOfToday = new Date(now)
      startOfToday.setHours(0, 0, 0, 0)
      const endOfToday = new Date(now)
      endOfToday.setHours(23, 59, 59, 999)

      const activeCafedag = await prisma.cafedag.findFirst({
        where: {
          inactive: false,
          startDatum: { lte: endOfToday },
          eindDatum: { gte: startOfToday },
        },
        include: {
          cafe: true,
        },
      })

      if (!activeCafedag) {
        return {
          success: false,
          error: 'Er is geen actieve cafedag. Studenten kunnen alleen aangemaakt worden tijdens een actieve cafedag.',
        }
      }

      // Create the gebruiker
      const gebruiker = await prisma.gebruiker.create({
        data: {
          gebruikerNaam: data.gebruikerNaam,
          naam: data.naam,
          wachtwoord: hashedPassword,
          gebruikerTypeId: data.gebruikerTypeId,
          ...(data.tableName && { tableName: data.tableName })
        },
        include: {
          gebruikerType: true,
        },
      })

      // Link student to active cafe
      await prisma.cafeGebruiker.create({
        data: {
          gebruikerId: gebruiker.gebruikerId,
          cafeId: activeCafedag.cafeId,
        },
      })

      revalidatePath('/admin/gebruikers')
      return { success: true, gebruiker }
    } else {
      // Non-student users don't need cafe link
      const gebruiker = await prisma.gebruiker.create({
        data: {
          gebruikerNaam: data.gebruikerNaam,
          naam: data.naam,
          wachtwoord: hashedPassword,
          gebruikerTypeId: data.gebruikerTypeId,
          ...(data.tableName && { tableName: data.tableName })
        },
        include: {
          gebruikerType: true,
        },
      })

      revalidatePath('/admin/gebruikers')
      return { success: true, gebruiker }
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { success: false, error: 'Deze gebruikersnaam is al in gebruik' }
    }
    console.error('Error creating gebruiker:', error)
    return { success: false, error: 'Failed to create gebruiker' }
  }
}

// Update an existing gebruiker
export async function updateGebruiker(
  gebruikerId: number,
  data: {
    gebruikerNaam?: string
    naam?: string
    wachtwoord?: string
    gebruikerTypeId?: number
    tableName?: string
  }
) {
  try {
    await getServerActionUser(['Admin'])

    const updateData: any = {}
    if (data.gebruikerNaam) updateData.gebruikerNaam = data.gebruikerNaam
    if (data.naam) updateData.naam = data.naam
    if (data.wachtwoord) updateData.wachtwoord = await hashPassword(data.wachtwoord)
    if (data.gebruikerTypeId) updateData.gebruikerTypeId = data.gebruikerTypeId
    if (data.tableName) updateData.tableName = data.tableName

    const gebruiker = await prisma.gebruiker.update({
      where: { gebruikerId },
      data: updateData,
      include: {
        gebruikerType: true,
      },
    })

    revalidatePath('/admin/gebruikers')
    return { success: true, gebruiker }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { success: false, error: 'Deze gebruikersnaam is al in gebruik' }
    }
    console.error('Error updating gebruiker:', error)
    return { success: false, error: 'Failed to update gebruiker' }
  }
}

// Delete a gebruiker
export async function deleteGebruiker(gebruikerId: number) {
  try {
    await getServerActionUser(['Admin'])

    await prisma.gebruiker.delete({
      where: { gebruikerId },
    })

    revalidatePath('/admin/gebruikers')
    return { success: true }
  } catch (error) {
    console.error('Error deleting gebruiker:', error)
    return { success: false, error: 'Failed to delete gebruiker' }
  }
}

export async function generateQRLoginToken(gebruikerId: number) {
  try {
    await getServerActionUser(['Admin'])

    // Generate a unique token
    const token = crypto.randomBytes(32).toString('hex')

    // Create QR login entry
    const qrLogin = await prisma.qRLogin.create({
      data: {
        token,
        gebruikerId,
      },
    })

    return { success: true, token: qrLogin.token }
  } catch (error) {
    console.error('Error generating QR login token:', error)
    return { success: false, error: 'Failed to generate QR login token' }
  }
}
