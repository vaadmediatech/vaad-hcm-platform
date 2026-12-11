
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD are required"
    );
  }

  if (password.length < 12) {
    throw new Error(
      "Admin password must be at least 12 characters"
    );
  }

  const existingAdmin = await prisma.employee.findUnique({
    where: { email },
  });

  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      throw new Error(
        "An account with this email exists but is not an admin"
      );
    }

    console.log("Admin already exists:", email);
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const admin = await prisma.employee.create({
    data: {
      first_name: "Super",
      last_name: "Admin",
      email,
      password_hash: hashedPassword,
      role: "admin",
      status: "active",
    },
  });

  console.log("Admin created:", admin.email);
}

async function createOrganization() {
  const organization = await prisma.organization.upsert({
    where: {
      id: "00000000-0000-0000-0000-000000000001",
    },

    update: {},

    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "VAAD MEDIA LTD",
      industry: "Out-of-Home Advertising",
      email: "",
      company_size: "11-50",
      phone: "",
      website: "",
      street_address: "",
      city: "",
      state: "",
      country: "Nigeria",
    },
  });

  console.log("Organization ready:", organization.name);
}

async function main() {
  await createAdmin();
  await createOrganization();

  console.log("Database initialization completed successfully");
}

main()
  .catch((error) => {
    console.error("Initialization failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
