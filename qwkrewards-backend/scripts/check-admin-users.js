import { prisma } from "../shared/config/database.js";
import "dotenv/config";

async function checkAdminUsers() {
  try {
    console.log("Checking admin users in database...\n");

    const admins = await prisma.sfaUser.findMany({
      where: {
        accessLevel: {
          lte: 2
        },
        del: false
      },
      select: {
        id: true,
        username: true,
        password: true,
        accessLevel: true,
        status: true,
        name: true
      },
      orderBy: {
        accessLevel: 'asc'
      }
    });

    if (admins.length === 0) {
      console.log("❌ No admin users found!");
      console.log("\nCreate one with:");
      console.log(`
INSERT INTO SfaUser (username, password, accessLevel, status, name, created_at)
VALUES ('admin', 'Admin@123', 1, 1, 'System Admin', NOW());
      `);
      return;
    }

    console.log(`✓ Found ${admins.length} admin user(s):\n`);

    admins.forEach((admin) => {
      const level = admin.accessLevel === 1 ? 'Super Admin' : 'Admin';
      const statusText = admin.status === 1 ? 'Active' : 'Inactive';
      const passwordType = admin.password && admin.password.startsWith('$2')
        ? '🔒 Hashed (bcrypt)'
        : '⚠️  Plain text';

      console.log(`ID: ${admin.id}`);
      console.log(`Username: ${admin.username}`);
      console.log(`Name: ${admin.name || 'N/A'}`);
      console.log(`Level: ${level} (${admin.accessLevel})`);
      console.log(`Status: ${statusText}`);
      console.log(`Password: ${passwordType}`);
      console.log('---');
    });

    console.log("\n✓ You can login with any of the above usernames");
    console.log("✓ If password is plain text, it will be auto-hashed on first login\n");

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkAdminUsers();
