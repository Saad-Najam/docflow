import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import bcrypt from 'bcryptjs'

/** Wipes and re-creates the demo users, documents and shares. */
export async function seedDatabase(prisma: PrismaClient) {
  console.log('🌱 Seeding database...')

  // Clear existing data
  await prisma.documentShare.deleteMany()
  await prisma.document.deleteMany()
  await prisma.user.deleteMany()

  const password = await bcrypt.hash('ajaia123', 12)

  const alice = await prisma.user.create({
    data: {
      email: 'alice@ajaia.com',
      name: 'Alice Johnson',
      password,
    },
  })

  const bob = await prisma.user.create({
    data: {
      email: 'bob@ajaia.com',
      name: 'Bob Smith',
      password,
    },
  })

  const carol = await prisma.user.create({
    data: {
      email: 'carol@ajaia.com',
      name: 'Carol Davis',
      password,
    },
  })

  // Create sample documents for Alice
  const doc1 = await prisma.document.create({
    data: {
      title: 'Q3 Product Roadmap',
      content: JSON.stringify({
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Q3 Product Roadmap' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'This document outlines the key initiatives for Q3.',
              },
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: 'Key Goals' }],
          },
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Launch collaborative editing' }],
                  },
                ],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Improve onboarding flow' }],
                  },
                ],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Reduce time-to-value by 40%' }],
                  },
                ],
              },
            ],
          },
        ],
      }),
      ownerId: alice.id,
    },
  })

  const doc2 = await prisma.document.create({
    data: {
      title: 'Engineering Standards',
      content: JSON.stringify({
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Engineering Standards' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                marks: [{ type: 'bold' }],
                text: 'Code Review Guidelines',
              },
            ],
          },
          {
            type: 'orderedList',
            content: [
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'All PRs must have at least one reviewer' }],
                  },
                ],
              },
              {
                type: 'listItem',
                content: [
                  {
                    type: 'paragraph',
                    content: [{ type: 'text', text: 'Tests must pass before merging' }],
                  },
                ],
              },
            ],
          },
        ],
      }),
      ownerId: alice.id,
    },
  })

  // Share doc1 with Bob (edit) and Carol (view)
  await prisma.documentShare.create({
    data: {
      documentId: doc1.id,
      userId: bob.id,
      permission: 'edit',
    },
  })

  await prisma.documentShare.create({
    data: {
      documentId: doc1.id,
      userId: carol.id,
      permission: 'view',
    },
  })

  // Bob creates a document
  await prisma.document.create({
    data: {
      title: 'Meeting Notes - July',
      content: JSON.stringify({
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Meeting Notes - July' }],
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Attendees: Bob, Alice, Carol' }],
          },
        ],
      }),
      ownerId: bob.id,
    },
  })

  console.log('✅ Seed complete!')
  console.log('')
  console.log('Test accounts:')
  console.log('  alice@ajaia.com / ajaia123')
  console.log('  bob@ajaia.com   / ajaia123')
  console.log('  carol@ajaia.com / ajaia123')
}

// Run directly: `npm run db:seed`
if (require.main === module) {
  const prisma = new PrismaClient({
    adapter: new PrismaLibSql({
      url: process.env.DATABASE_URL ?? 'file:./dev.db',
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    }),
  })
  seedDatabase(prisma)
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
    .finally(() => prisma.$disconnect())
}
