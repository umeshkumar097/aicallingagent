const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEMO_LEADS = [
  { firstName: 'Rahul', lastName: 'Sharma', phone: '+919876543210', company: 'Sharma Properties', city: 'Mumbai', source: 'FACEBOOK_ADS', stage: 'HOT_LEAD', score: 85, tags: ['real-estate', 'high-budget'] },
  { firstName: 'Priya', lastName: 'Verma', phone: '+919876543211', company: 'Verma Coaching', city: 'Delhi', source: 'LANDING_PAGE', stage: 'INTERESTED', score: 72, tags: ['education', 'coaching'] },
  { firstName: 'Amit', lastName: 'Singh', phone: '+919876543212', company: 'Singh Clinic', city: 'Lucknow', source: 'WHATSAPP', stage: 'NEW_LEAD', score: 45, tags: ['clinic', 'healthcare'] },
  { firstName: 'Sunita', lastName: 'Gupta', phone: '+919876543213', company: 'Gupta Insurance', city: 'Jaipur', source: 'GOOGLE_FORM', stage: 'FOLLOW_UP', score: 60, tags: ['insurance', 'finance'] },
  { firstName: 'Vijay', lastName: 'Patel', phone: '+919876543214', company: 'Patel Digital', city: 'Ahmedabad', source: 'REFERRAL', stage: 'APPOINTMENT_BOOKED', score: 90, tags: ['agency', 'digital-marketing'] },
  { firstName: 'Neha', lastName: 'Reddy', phone: '+919876543215', company: 'Reddy Associates', city: 'Hyderabad', source: 'AI_CALL', stage: 'HOT_LEAD', score: 78, tags: ['real-estate'] },
  { firstName: 'Deepak', lastName: 'Yadav', phone: '+919876543216', company: 'Yadav Enterprises', city: 'Patna', source: 'FACEBOOK_ADS', stage: 'NEW_LEAD', score: 30, tags: ['local-business'] },
  { firstName: 'Kavita', lastName: 'Joshi', phone: '+919876543217', company: 'Joshi Academy', city: 'Pune', source: 'LANDING_PAGE', stage: 'INTERESTED', score: 55, tags: ['education'] },
  { firstName: 'Rajesh', lastName: 'Kumar', phone: '+919876543218', company: 'Kumar Constructions', city: 'Bangalore', source: 'WEBSITE', stage: 'NEW_LEAD', score: 40, tags: ['construction', 'real-estate'] },
  { firstName: 'Anita', lastName: 'Desai', phone: '+919876543219', company: 'Desai Consultancy', city: 'Surat', source: 'WHATSAPP', stage: 'FOLLOW_UP', score: 65, tags: ['consulting'] },
  { firstName: 'Suresh', lastName: 'Nair', phone: '+919876543220', company: 'Nair Tech Solutions', city: 'Kochi', source: 'REFERRAL', stage: 'CLOSED', score: 95, tags: ['technology', 'b2b'] },
  { firstName: 'Pooja', lastName: 'Mehta', phone: '+919876543221', company: 'Mehta Realty', city: 'Chandigarh', source: 'FACEBOOK_ADS', stage: 'HOT_LEAD', score: 88, tags: ['real-estate', 'premium'] },
  { firstName: 'Manish', lastName: 'Tiwari', phone: '+919876543222', company: 'Tiwari Classes', city: 'Varanasi', source: 'GOOGLE_FORM', stage: 'INTERESTED', score: 50, tags: ['education', 'coaching'] },
  { firstName: 'Rekha', lastName: 'Bansal', phone: '+919876543223', company: 'Bansal Hospital', city: 'Indore', source: 'AI_CALL', stage: 'APPOINTMENT_BOOKED', score: 82, tags: ['clinic', 'healthcare'] },
  { firstName: 'Arvind', lastName: 'Saxena', phone: '+919876543224', company: 'Saxena Group', city: 'Lucknow', source: 'LANDING_PAGE', stage: 'LOST', score: 20, tags: ['real-estate'] },
];

async function main() {
  console.log('🌱 Seeding demo data...');

  const org = await prisma.organization.upsert({
    where: { id: 'demo-org' },
    update: {},
    create: {
      id: 'demo-org',
      name: 'Demo Business OS',
      companyName: 'Demo Business Pvt Ltd',
      phone: '+919999999999',
      timezone: 'Asia/Kolkata',
    },
  });

  await prisma.subscription.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
      planType: 'GROWTH',
      status: 'ACTIVE',
      aiMinutesLimit: 500,
      whatsappMessagesLimit: 5000,
      teamMembersLimit: 15,
      leadsLimit: 5000,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  const adminUser = await prisma.user.upsert({
    where: { phone: '+919999999999' },
    update: {},
    create: {
      phone: '+919999999999',
      name: 'Demo Admin',
      role: 'ADMIN',
      organizationId: org.id,
    },
  });

  for (const lead of DEMO_LEADS) {
    const existing = await prisma.lead.findFirst({
      where: { phone: lead.phone, organizationId: org.id },
    });
    if (!existing) {
      await prisma.lead.create({
        data: {
          firstName: lead.firstName,
          lastName: lead.lastName,
          phone: lead.phone,
          company: lead.company,
          city: lead.city,
          source: lead.source,
          stage: lead.stage,
          score: lead.score,
          tags: lead.tags,
          organizationId: org.id,
          createdById: adminUser.id,
          assignedToId: adminUser.id,
        },
      });
    }
  }

  console.log(`✅ Created 1 org, 1 user (+919999999999), ${DEMO_LEADS.length} demo leads`);
  console.log('\n📋 Demo Credentials:');
  console.log('   Phone: +919999999999');
  console.log('   Name: Demo Admin');
  console.log('\n🔑 Dev Login API:');
  console.log('   curl -X POST http://localhost:4000/api/v1/auth/dev-login \\');
  console.log('     -H "Content-Type: application/json" \\');
  console.log('     -d \'{"phone":"+919999999999","name":"Demo Admin"}\'');
  console.log('');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
