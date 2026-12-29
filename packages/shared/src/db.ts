import { PrismaClient } from "@prisma/client"

import { env } from "./env"

const store = globalThis as typeof globalThis & { prisma?: PrismaClient }
export const db = (store.prisma ??= new PrismaClient({ datasourceUrl: env.DATABASE_URL }))
