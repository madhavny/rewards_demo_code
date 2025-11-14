/**
 * SECURITY MIGRATION: Hash plaintext passwords
 *
 * SAFE TO RUN: This script checks if passwords are already hashed
 * and only migrates plaintext passwords.
 *
 * Run: node migrations/001_migrate_passwords.js
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

function isPasswordHashed(password) {
  // Bcrypt hashes start with $2a$, $2b$, or $2y$
  return password && /^\$2[aby]\$\d{2}\$.{53}$/.test(password);
}

async function migratePasswords() {
  console.log('🔒 Starting password migration...\n');

  try {
    // Get all admin users
    const users = await prisma.sfaUser.findMany({
      where: { del: false },
      select: {
        id: true,
        username: true,
        password: true,
        name: true
      }
    });

    console.log(`Found ${users.length} active users\n`);

    let migrated = 0;
    let alreadyHashed = 0;
    let errors = 0;

    for (const user of users) {
      // Skip if already hashed
      if (isPasswordHashed(user.password)) {
        console.log(`✅ User "${user.username}" - Already secure (bcrypt)`);
        alreadyHashed++;
        continue;
      }

      // Hash the plaintext password
      try {
        const hashedPassword = await bcrypt.hash(user.password, SALT_ROUNDS);

        await prisma.sfaUser.update({
          where: { id: user.id },
          data: {
            password: hashedPassword,
            last_updated_on: new Date(),
            force_logout: 1 // Force re-login for security
          }
        });

        console.log(`🔐 User "${user.username}" - Migrated to bcrypt hash`);
        migrated++;

      } catch (err) {
        console.error(`❌ Error migrating user "${user.username}":`, err.message);
        errors++;
      }
    }

    console.log('\n📊 Migration Summary:');
    console.log(`   ✅ Already hashed: ${alreadyHashed}`);
    console.log(`   🔐 Newly migrated: ${migrated}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📝 Total processed: ${users.length}`);

    if (migrated > 0) {
      console.log('\n⚠️  IMPORTANT: All affected users will need to re-login');
      console.log('   Their passwords remain the same, but are now securely hashed.');
    }

    console.log('\n✅ Password migration complete!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migratePasswords();
