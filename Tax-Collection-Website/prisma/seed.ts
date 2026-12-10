import {
  EnquiryCategory,
  EnquiryStatus,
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

  const collectorMeera = await prisma.officer.upsert({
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

  const collectorRahul = await prisma.officer.upsert({
    where: { email: "collector.rahul@municipality.gov" },
    update: {},
    create: {
      employeeId: "EMP-MUN-205",
      name: "Rahul Verma",
      email: "collector.rahul@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.TAX_COLLECTOR,
      wardAssigned: "Ward-01, Ward-02, Ward-04, Ward-05",
      isActive: true,
    },
  });

  // 1b. Seed Ward Users (Lower tier, delegated by Collectors/Admin)
  await prisma.officer.upsert({
    where: { email: "user.rohan@municipality.gov" },
    update: {},
    create: {
      employeeId: "USR-MUN-301",
      name: "Rohan Sahoo",
      email: "user.rohan@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.WARD_USER,
      wardAssigned: "Ward-01, Ward-02",
      createdByOfficerId: collectorRahul.id,
      isActive: true,
    },
  });

  await prisma.officer.upsert({
    where: { email: "user.neha@municipality.gov" },
    update: {},
    create: {
      employeeId: "USR-MUN-302",
      name: "Neha Mishra",
      email: "user.neha@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.WARD_USER,
      wardAssigned: "Ward-04, Ward-05",
      createdByOfficerId: collectorRahul.id,
      isActive: true,
    },
  });

  await prisma.officer.upsert({
    where: { email: "user.suman@municipality.gov" },
    update: {},
    create: {
      employeeId: "USR-MUN-303",
      name: "Suman Jena",
      email: "user.suman@municipality.gov",
      passwordHash: officerPass,
      role: OfficerRole.WARD_USER,
      wardAssigned: "Ward-07",
      createdByOfficerId: collectorMeera.id,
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

  const rajesh = await prisma.citizen.upsert({
    where: { phone: "+919437011223" },
    update: {},
    create: {
      citizenId: "CIT-2026-9203",
      name: "Rajesh Patnaik",
      phone: "+919437011223",
      email: "rajesh.patnaik@example.com",
      address: "Plot 19, Saheed Nagar Enclave, Ward-02",
      wardNo: "Ward-02",
    },
  });

  const ananya = await prisma.citizen.upsert({
    where: { phone: "+919437044556" },
    update: {},
    create: {
      citizenId: "CIT-2026-9304",
      name: "Ananya Mohanty",
      phone: "+919437044556",
      email: "ananya.mohanty@example.com",
      address: "Shop 22, Station Road Market, Ward-05",
      wardNo: "Ward-05",
    },
  });

  const suresh = await prisma.citizen.upsert({
    where: { phone: "+919822334455" },
    update: {},
    create: {
      citizenId: "CIT-2026-9405",
      name: "Suresh Agarwal",
      phone: "+919822334455",
      email: "suresh.agarwal@example.com",
      address: "Shop 03, Civic Center Arcade, Ward-09",
      wardNo: "Ward-09",
    },
  });

  const kavita = await prisma.citizen.upsert({
    where: { phone: "+919765432109" },
    update: {},
    create: {
      citizenId: "CIT-2026-9506",
      name: "Kavita Joshi",
      phone: "+919765432109",
      email: "kavita.joshi@example.com",
      address: "Plot 07, Old Town Residency, Ward-01",
      wardNo: "Ward-01",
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

  const propRajeshHome = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD02-PLOT-19" },
    update: {},
    create: {
      parcelOrShopNo: "WARD02-PLOT-19",
      citizenId: rajesh.id,
      wardNo: "Ward-02",
      zone: "North Civic Zone",
      usageType: PropertyUsage.RESIDENTIAL,
      areaSqFt: 1600,
      address: "Plot 19, Saheed Nagar Enclave",
    },
  });

  const propAnanyaShop = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD05-SHOP-22" },
    update: {},
    create: {
      parcelOrShopNo: "WARD05-SHOP-22",
      citizenId: ananya.id,
      wardNo: "Ward-05",
      zone: "Station Commercial Zone",
      usageType: PropertyUsage.COMMERCIAL_SHOP,
      areaSqFt: 480,
      address: "Station Road Municipal Market, Shop #22",
    },
  });

  const propAnanyaMixed = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD05-PLOT-11" },
    update: {},
    create: {
      parcelOrShopNo: "WARD05-PLOT-11",
      citizenId: ananya.id,
      wardNo: "Ward-05",
      zone: "Station Commercial Zone",
      usageType: PropertyUsage.MIXED_USE,
      areaSqFt: 2100,
      address: "Plot 11, Station Square Extension",
    },
  });

  const propSureshShop = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD09-SHOP-03" },
    update: {},
    create: {
      parcelOrShopNo: "WARD09-SHOP-03",
      citizenId: suresh.id,
      wardNo: "Ward-09",
      zone: "East Trade Zone",
      usageType: PropertyUsage.COMMERCIAL_SHOP,
      areaSqFt: 650,
      address: "Civic Center Arcade, Shop #03",
    },
  });

  const propKavitaHome = await prisma.property.upsert({
    where: { parcelOrShopNo: "WARD01-PLOT-07" },
    update: {},
    create: {
      parcelOrShopNo: "WARD01-PLOT-07",
      citizenId: kavita.id,
      wardNo: "Ward-01",
      zone: "Heritage Core Zone",
      usageType: PropertyUsage.RESIDENTIAL,
      areaSqFt: 1450,
      address: "Plot 07, Old Town Residency",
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
    {
      citizenId: rajesh.id,
      propertyId: propRajeshHome.id,
      assessmentId: "PROP-2026-2101",
      category: TaxCategory.PROPERTY_TAX,
      title: "Residential Property Tax (Duplex House)",
      financialYear: "2026-27",
      baseAmount: 9500,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 9500,
      dueDate: new Date("2027-01-20T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: rajesh.id,
      propertyId: propRajeshHome.id,
      assessmentId: "WATR-2026-2102",
      category: TaxCategory.WATER_TAX,
      title: "Municipal Water & Drainage Tax (Ward-02)",
      financialYear: "2026-27",
      baseAmount: 2500,
      penaltyAmount: 300,
      rebateAmount: 0,
      totalAmount: 2800,
      dueDate: new Date("2026-11-30T23:59:59Z"),
      status: TaxStatus.OVERDUE,
    },
    {
      citizenId: ananya.id,
      propertyId: propAnanyaShop.id,
      assessmentId: "SHOP-2026-2103",
      category: TaxCategory.SHOP_RENT_TAX,
      title: "Station Road Municipal Shop Rent (Shop #22)",
      financialYear: "2026-27",
      baseAmount: 13800,
      penaltyAmount: 800,
      rebateAmount: 0,
      totalAmount: 14600,
      dueDate: new Date("2026-12-05T23:59:59Z"),
      status: TaxStatus.OVERDUE,
    },
    {
      citizenId: ananya.id,
      propertyId: propAnanyaShop.id,
      assessmentId: "TRDE-2026-2104",
      category: TaxCategory.TRADE_LICENSE,
      title: "Annual Commercial Trade License (Ward-05)",
      financialYear: "2026-27",
      baseAmount: 4200,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 4200,
      dueDate: new Date("2027-02-10T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: ananya.id,
      propertyId: propAnanyaMixed.id,
      assessmentId: "PROP-2026-2105",
      category: TaxCategory.PROPERTY_TAX,
      title: "Mixed-Use Building Property Tax (Ward-05)",
      financialYear: "2026-27",
      baseAmount: 16500,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 16500,
      dueDate: new Date("2026-10-31T23:59:59Z"),
      status: TaxStatus.PAID,
    },
    {
      citizenId: suresh.id,
      propertyId: propSureshShop.id,
      assessmentId: "SHOP-2026-2106",
      category: TaxCategory.SHOP_RENT_TAX,
      title: "Civic Center Arcade Shop Rent (Shop #03)",
      financialYear: "2026-27",
      baseAmount: 11000,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 11000,
      dueDate: new Date("2027-01-25T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: suresh.id,
      propertyId: propSureshShop.id,
      assessmentId: "TRDE-2026-2107",
      category: TaxCategory.TRADE_LICENSE,
      title: "Wholesale Trade License Renewal (Ward-09)",
      financialYear: "2026-27",
      baseAmount: 5000,
      penaltyAmount: 500,
      rebateAmount: 0,
      totalAmount: 5500,
      dueDate: new Date("2026-11-25T23:59:59Z"),
      status: TaxStatus.OVERDUE,
    },
    {
      citizenId: suresh.id,
      propertyId: propSureshShop.id,
      assessmentId: "WATR-2026-2108",
      category: TaxCategory.WATER_TAX,
      title: "Commercial Water Connection Fee (Ward-09)",
      financialYear: "2026-27",
      baseAmount: 3200,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 3200,
      dueDate: new Date("2026-10-20T23:59:59Z"),
      status: TaxStatus.PAID,
    },
    {
      citizenId: kavita.id,
      propertyId: propKavitaHome.id,
      assessmentId: "PROP-2026-2109",
      category: TaxCategory.PROPERTY_TAX,
      title: "Residential Property Tax (Plot #07, Ward-01)",
      financialYear: "2026-27",
      baseAmount: 7800,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 7800,
      dueDate: new Date("2027-02-15T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
    {
      citizenId: kavita.id,
      propertyId: propKavitaHome.id,
      assessmentId: "WATR-2026-2110",
      category: TaxCategory.WATER_TAX,
      title: "Domestic Water & Sanitation Tax (Ward-01)",
      financialYear: "2026-27",
      baseAmount: 1950,
      penaltyAmount: 0,
      rebateAmount: 0,
      totalAmount: 1950,
      dueDate: new Date("2027-02-28T23:59:59Z"),
      status: TaxStatus.PENDING,
    },
  ];

  const citizenLookup = new Map([
    [aarav.id, aarav],
    [priya.id, priya],
    [rajesh.id, rajesh],
    [ananya.id, ananya],
    [suresh.id, suresh],
    [kavita.id, kavita],
  ]);
  const propertyLookup = new Map([
    [propAaravHome.id, propAaravHome],
    [propAaravShop.id, propAaravShop],
    [propPriyaShop.id, propPriyaShop],
    [propRajeshHome.id, propRajeshHome],
    [propAnanyaShop.id, propAnanyaShop],
    [propAnanyaMixed.id, propAnanyaMixed],
    [propSureshShop.id, propSureshShop],
    [propKavitaHome.id, propKavitaHome],
  ]);
  let paidSeq = 1;

  for (const item of assessments) {
    const record = await prisma.taxRecord.upsert({
      where: { assessmentId: item.assessmentId },
      update: {},
      create: item,
    });

    if (item.status === TaxStatus.PAID) {
      const seqStr = String(paidSeq).padStart(3, "0");
      const invSeq = String(10000 + paidSeq);
      const ackSeq = String(900000 + paidSeq);
      const rcpSeq = String(700000 + paidSeq);
      paidSeq += 1;

      const existingPayment = await prisma.payment.findUnique({
        where: { taxRecordId: record.id },
      });

      if (!existingPayment) {

        const cit = citizenLookup.get(item.citizenId)!;
        const prop = propertyLookup.get(item.propertyId)!;
        const channel =
          item.assessmentId === "PROP-2026-2105"
            ? PaymentChannel.WHATSAPP
            : PaymentChannel.OFFICER_COUNTER;

        const payment = await prisma.payment.create({
          data: {
            citizenId: item.citizenId,
            taxRecordId: record.id,
            collectedByOfficerId:
              channel === PaymentChannel.OFFICER_COUNTER ? adminOfficer.id : null,
            amount: item.totalAmount,
            channel,
            transactionRef: `TXN-${channel === PaymentChannel.WHATSAPP ? "WA" : "CTR"}-20261010-${seqStr}`,
            status: "SUCCESS",
            paidAt: new Date("2026-10-10T10:30:00Z"),
          },
        });

        await prisma.invoice.create({
          data: {
            paymentId: payment.id,
            invoiceNumber: `INV-2026-${invSeq}`,
            acknowledgementNumber: `ACK-2026-${ackSeq}`,
            receiptNumber: `RCP-2026-${rcpSeq}`,
            snapshotJson: {
              citizenName: cit.name,
              citizenId: cit.citizenId,
              citizenPhone: cit.phone,
              parcelOrShopNo: prop.parcelOrShopNo,
              wardNo: prop.wardNo,
              assessmentId: record.assessmentId,
              taxTitle: record.title,
              category: record.category,
              financialYear: record.financialYear,
              baseAmount: item.baseAmount,
              penaltyAmount: item.penaltyAmount,
              totalAmount: item.totalAmount,
              channel,
            },
            issuedAt: new Date("2026-10-10T10:30:00Z"),
          },
        });
      }
    }
  }

  // 5. Seed initial Citizen Enquiries & WhatsApp Session (from WhatsApp Citizen channel)
  await prisma.citizenEnquiry.upsert({
    where: { enquiryCode: "ENQ-2026-1001" },
    update: {},
    create: {
      enquiryCode: "ENQ-2026-1001",
      citizenId: aarav.id,
      phone: aarav.phone,
      category: EnquiryCategory.PENALTY_WAIVER,
      subject: "Late penalty review for PROP-2026-1042",
      message:
        "Hello officer, I was out of station during the billing window. Requesting a penalty waiver check on PROP-2026-1042 before I pay via WhatsApp.",
      status: EnquiryStatus.OPEN,
    },
  });

  await prisma.citizenEnquiry.upsert({
    where: { enquiryCode: "ENQ-2026-1002" },
    update: {},
    create: {
      enquiryCode: "ENQ-2026-1002",
      citizenId: priya.id,
      phone: priya.phone,
      category: EnquiryCategory.PROPERTY_CORRECTION,
      subject: "Shop area verification for MKT-SHOP-08",
      message:
        "Please verify the registered floor area for Shop #08 (560 sq.ft) in Heritage Market Arcade and update the assessment record.",
      status: EnquiryStatus.IN_REVIEW,
      officerNotes: "Assigned to Ward-04 inspector for measurement verification.",
      resolvedByOfficerId: adminOfficer.id,
    },
  });

  const existingSession = await prisma.whatsAppSession.findUnique({
    where: { phone: aarav.phone },
  });
  if (!existingSession) {
    await prisma.whatsAppSession.create({
      data: {
        phone: aarav.phone,
        step: "MENU",
        messages: {
          create: [
            { sender: "USER", text: "hi" },
            {
              sender: "BOT",
              text: "Hello *Aarav Sharma* (CIT-2026-8841 | Ward-07)\nYour municipal property & shop tax records are synced.",
            },
            {
              sender: "USER",
              text: "Requesting penalty waiver review for PROP-2026-1042",
            },
            {
              sender: "BOT",
              text: "Your enquiry *ENQ-2026-1001* has been logged for the Municipality Officer.",
            },
          ],
        },
      },
    });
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
