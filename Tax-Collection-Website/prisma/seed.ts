import {
  OfficerRole,
  PaymentChannel,
  PrismaClient,
  PropertyUsage,
  TaxCategory,
  TaxStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const officerPass = await bcrypt.hash("Officer@123", 10);

  // 1. Seed Municipality Officers (Exclusive Web Portal Users)
  const adminOfficer = await prisma.officer.upsert({
    where: { email: "officer.vikram@municipality.gov" },
    update: {},
    create: {
      employeeId: "EMP-MUN-101",
      name: "Vikram Deshmukh",
      email: "officer.vikram@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.ADMIN,
      wardAssigned: "ALL",
      isActive: true,
    },
  });

  await prisma.officer.upsert({
    where: { email: "collector.meera@municipality.gov" },
    update: {},
    create: {
      employeeId: "EMP-MUN-204",
      name: "Meera Kulkarni",
      email: "collector.meera@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.TAX_COLLECTOR,
      wardAssigned: "Ward-07",
      isActive: true,
    },
  });

  // 2. Seed Citizens (WhatsApp Chatbot Only — No Portal Access)
  const aarav = await prisma.citizen.upsert({
    where: { phone: "+919876543210" },
    update: {},
    create: {
      citizenId: "CIT-2026-8841",
      name: "Aarav Sharma",
      phone: "+919876543210",
      email: "aarav.sharma@example.com",
      address: "Plot 42, Sector 7 Civic Enclave, Metro City",
      wardNo: "Ward-07",
    },
  });

  const priya = await prisma.citizen.upsert({
    where: { phone: "+919811223344" },
    update: {},
    create: {
      citizenId: "CIT-2026-9102",
      name: "Priya Nair",
      phone: "+919811223344",
      email: "priya.nair@example.com",
      address: "Shop 8, Heritage Market Arcade, Ward-04",
      wardNo: "Ward-04",
    },
  });

  // 3. Seed Properties & Commercial Shops
  const propAaravHome = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD07-PLOT-42" },
    update: {},
    create: {
      parcelOrShopNo: "WARD07-PLOT-42",
      citizenId: aarav.id,
      wardNo: "Ward-07",
      zone: "Central Civic Zone",
      usageType: PropertyUsage.RESIDENTIAL,
      areaSqFt: 1850,
      address: "Plot 42, Sector 7 Civic Enclave",
    },
  });

  const propAaravShop = await prisma.property.upsert({
    where: { parcelOrShopNo: "MKT-SHOP-14" },
    update: {},
    create: {
      parcelOrShopNo: "MKT-SHOP-14",
      citizenId: aarav.id,
      wardNo: "Ward-07",
      zone: "Central Plaza Market",
      usageType: PropertyUsage.COMMERCIAL_SHOP,
      areaSqFt: 420,
      address: "Central Plaza Municipal Complex, Shop #14",
    },
  });

  const propPriyaShop = await prisma.property.upsert({
    where: { parcelOrShopNo: "MKT-SHOP-08" },
    update: {},
    create: {
      parcelOrShopNo: "MKT-SHOP-08",
      citizenId: priya.id,
      wardNo: "Ward-04",
      zone: "Heritage Market Zone",
      usageType: PropertyUsage.COMMERCIAL_SHOP,
      areaSqFt: 560,
      address: "Shop 8, Heritage Market Arcade",
    },
  });

  // 4. Seed Tax Records
  const assessments = [
    {
      citizenId: aarav.id,
      propertyId: propAaravHome.id,
      assessmentId: "PROP-2026-1042",
      category: TaxCategory.PROPERTY_TAX,
      title: "Residential Property Tax (3 BHK Villa)",
      financialYear: "2026-27",
      baseAmount: 12000,
      penaltyAmount: 500,
      rebateAmount: 0,
      totalAmount: 12500,
      dueDate: new Date("2026-12-31T23:59:59Z"),
      status: TaxStatus.OVERDUE,
    },
    {
      citizenId: aarav.id,
      propertyId: propAaravShop.id,
      assessmentId: "SHOP-2026-3091",
      category: TaxCategory.SHOP_RENT_TAX,
      title: "Municipal Market Shop Rent Tax (Shop #14)",
      financialYear: "2026-27",
      baseAmount: 8400,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 8400,
      dueDate: new Date("2027-01-15T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: aarav.id,
      propertyId: propAaravHome.id,
      assessmentId: "WATR-2026-5520",
      category: TaxCategory.WATER_TAX,
      title: "Water & Sanitation Utility Tax",
      financialYear: "2026-27",
      baseAmount: 2400,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 2400,
      dueDate: new Date("2027-02-01T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: aarav.id,
      propertyId: propAaravShop.id,
      assessmentId: "TRDE-2026-7712",
      category: TaxCategory.TRADE_LICENSE,
      title: "Commercial Trade License Renewal",
      financialYear: "2026-27",
      baseAmount: 3500,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 3500,
      dueDate: new Date("2026-10-15T23:59:59Z"),
      status: TaxStatus.PAID,
    },
    {
      citizenId: priya.id,
      propertyId: propPriyaShop.id,
      assessmentId: "SHOP-2026-4410",
      category: TaxCategory.SHOP_RENT_TAX,
      title: "Heritage Market Shop Rent Tax (Shop #08)",
      financialYear: "2026-27",
      baseAmount: 11200,
      penaltyAmount: 400,
      rebateAmount: 0,
      totalAmount: 11600,
      dueDate: new Date("2026-12-20T23:59:59Z"),
      status: TaxStatus.OVERDUE,
    },
  ];

  for (const item of assessments) {
    const record = await prisma.taxRecord.upsert({
      where: { assessmentId: item.assessmentId },
      update: {},
      create: item,
    });

    if (item.status === TaxStatus.PAID) {
      const existingPayment = await prisma.payment.findUnique({
        where: { taxRecordId: record.id },
      });

      if (!existingPayment) {
        const payment = await prisma.payment.create({
          data: {
            citizenId: aarav.id,
            taxRecordId: record.id,
            collectedByOfficerId: adminOfficer.id,
            amount: 3500,
            channel: PaymentChannel.OFFICER_COUNTER,
            transactionRef: "TXN-CTR-20261010-001",
            status: "SUCCESS",
            paidAt: new Date("2026-10-10T10:30:00Z"),
          },
        });

        await prisma.invoice.create({
          data: {
            paymentId: payment.id,
            invoiceNumber: "INV-2026-10001",
            acknowledgementNumber: "ACK-2026-900001",
            receiptNumber: "RCP-2026-700001",
            snapshotJson: {
              citizenName: aarav.name,
              citizenId: aarav.citizenId,
              citizenPhone: aarav.phone,
              parcelOrShopNo: propAaravShop.parcelOrShopNo,
              wardNo: propAaravShop.wardNo,
              assessmentId: record.assessmentId,
              taxTitle: record.title,
              category: record.category,
              financialYear: record.financialYear,
              baseAmount: 3500,
              penaltyAmount: 0,
              totalAmount: 3500,
              channel: "OFFICER_COUNTER",
            },
            issuedAt: new Date("2026-10-10T10:30:00Z"),
          },
        });
      }
    }
  }

  console.log(
    "Seeded Officer:",
    adminOfficer.email,
    "| Citizens:",
    aarav.phone,
    priya.phone
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
