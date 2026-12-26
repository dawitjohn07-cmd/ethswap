import { PrismaClient, Role, MemberStatus, ListingCondition, ListingStatus } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Phones & Tablets', slug: 'phones-tablets', description: 'Smartphones, tablets, e-readers and accessories', sortOrder: 1 },
  { name: 'Computers & Laptops', slug: 'computers-laptops', description: 'Laptops, desktops, monitors and peripherals', sortOrder: 2 },
  { name: 'Cameras & Audio', slug: 'cameras-audio', description: 'Cameras, lenses, headphones and speakers', sortOrder: 3 },
  { name: 'Home Appliances', slug: 'home-appliances', description: 'Kitchen appliances, vacuums and small electronics', sortOrder: 4 },
  { name: 'Furniture & Home', slug: 'furniture-home', description: 'Desks, chairs, lamps and home decor', sortOrder: 5 },
  { name: 'Books & Study', slug: 'books-study', description: 'Textbooks, novels and educational supplies', sortOrder: 6 },
  { name: 'Sports & Outdoors', slug: 'sports-outdoors', description: 'Bicycles, fitness gear and camping equipment', sortOrder: 7 },
  { name: 'Musical Instruments', slug: 'musical-instruments', description: 'Guitars, keyboards, krar and studio gear', sortOrder: 8 },
  { name: 'Tools & Hardware', slug: 'tools-hardware', description: 'Hand tools, power tools and workshop gear', sortOrder: 9 },
  { name: 'Gaming & Consoles', slug: 'gaming-consoles', description: 'Consoles, controllers and physical games', sortOrder: 10 },
];

const DEFAULT_SETTINGS = [
  {
    key: 'listing.expiryDays',
    value: 60,
    description: 'Number of days an active listing remains published before expiry.',
  },
  {
    key: 'listing.maxImages',
    value: 8,
    description: 'Maximum images allowed per listing.',
  },
  {
    key: 'upload.maxFileSizeBytes',
    value: 5 * 1024 * 1024,
    description: 'Maximum upload size per image (5 MB).',
  },
  {
    key: 'proposal.maxCashAmountMinor',
    value: 500_000_00,
    description: 'Maximum optional cash balancing amount in ETB minor units (500,000 ETB).',
  },
  {
    key: 'policy.prohibitedItemsText',
    value:
      'Weapons, illegal substances, counterfeit goods, stolen property, hazardous materials, live animals, prescription medicines, and government-issued IDs are strictly prohibited on EthSwap.',
    description: 'Platform prohibited items policy displayed on public policy pages.',
  },
];

async function main() {
  console.log('Seeding EthSwap database...');

  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  for (const setting of DEFAULT_SETTINGS) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { description: setting.description },
      create: setting,
    });
  }

  const devPasswordHash = await argon2.hash('EthSwapDev!2026', {
    type: argon2.argon2id,
  });

  const admin = await prisma.member.upsert({
    where: { email: 'admin@ethswap.local' },
    update: {},
    create: {
      email: 'admin@ethswap.local',
      passwordHash: devPasswordHash,
      displayName: 'EthSwap Admin',
      city: 'Addis Ababa',
      area: 'Bole',
      role: Role.ADMIN,
      status: MemberStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.member.upsert({
    where: { email: 'moderator@ethswap.local' },
    update: {},
    create: {
      email: 'moderator@ethswap.local',
      passwordHash: devPasswordHash,
      displayName: 'Trust & Safety Moderator',
      city: 'Addis Ababa',
      area: 'Kazanchis',
      role: Role.MODERATOR,
      status: MemberStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const abebe = await prisma.member.upsert({
    where: { email: 'abebe@ethswap.local' },
    update: {},
    create: {
      email: 'abebe@ethswap.local',
      passwordHash: devPasswordHash,
      displayName: 'Abebe Bikila',
      city: 'Addis Ababa',
      area: 'Bole',
      bio: 'Tech enthusiast open to fair local item exchanges in Addis Ababa.',
      role: Role.MEMBER,
      status: MemberStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const selam = await prisma.member.upsert({
    where: { email: 'selam@ethswap.local' },
    update: {},
    create: {
      email: 'selam@ethswap.local',
      passwordHash: devPasswordHash,
      displayName: 'Selamawit Tadesse',
      city: 'Addis Ababa',
      area: 'Yeka',
      bio: 'Photographer & reader swapping cameras, lenses and books.',
      role: Role.MEMBER,
      status: MemberStatus.ACTIVE,
      emailVerifiedAt: new Date(),
    },
  });

  const laptopsCategory = await prisma.category.findUnique({ where: { slug: 'computers-laptops' } });
  const camerasCategory = await prisma.category.findUnique({ where: { slug: 'cameras-audio' } });

  if (laptopsCategory && camerasCategory) {
    const existingCount = await prisma.listing.count();
    if (existingCount === 0) {
      const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

      await prisma.listing.create({
        data: {
          ownerId: abebe.id,
          categoryId: laptopsCategory.id,
          title: 'ThinkPad X1 Carbon Gen 9 (16GB / 512GB)',
          description:
            'Well-maintained ultrabook used for software development. Battery holds 7+ hours. Includes original USB-C charger. Minor scuff on bottom cover.',
          condition: ListingCondition.LIKE_NEW,
          city: 'Addis Ababa',
          area: 'Bole',
          lookingFor: 'Mirrorless camera kit (Sony A6400 / Fujifilm X-T30) or iPad Pro',
          brand: 'Lenovo',
          model: 'ThinkPad X1 Carbon Gen 9',
          approximateAge: '18 months',
          accessories: 'Original 65W USB-C charger, sleeve',
          defects: 'Minor cosmetic scuff on underside',
          estimatedValueMinor: 95000_00,
          status: ListingStatus.ACTIVE,
          publishedAt: new Date(),
          expiresAt,
          images: {
            create: [
              {
                objectKey: 'seed/thinkpad-x1.jpg',
                altText: 'ThinkPad X1 Carbon laptop front view',
                position: 0,
                isCover: true,
              },
            ],
          },
        },
      });

      await prisma.listing.create({
        data: {
          ownerId: selam.id,
          categoryId: camerasCategory.id,
          title: 'Sony Alpha A6400 Mirrorless Camera + 18-135mm Lens',
          description:
            'Clean mirrorless camera with low shutter count (~6,200). Sensor is spotless. Includes two batteries, strap, and camera bag.',
          condition: ListingCondition.LIKE_NEW,
          city: 'Addis Ababa',
          area: 'Yeka',
          lookingFor: 'Lightweight developer laptop (ThinkPad or MacBook) or studio monitor pair',
          brand: 'Sony',
          model: 'ILCE-6400',
          approximateAge: '1 year',
          accessories: '18-135mm kit lens, 2 batteries, strap, padded bag',
          defects: 'None',
          estimatedValueMinor: 105000_00,
          status: ListingStatus.ACTIVE,
          publishedAt: new Date(),
          expiresAt,
          images: {
            create: [
              {
                objectKey: 'seed/sony-a6400.jpg',
                altText: 'Sony Alpha A6400 camera with lens',
                position: 0,
                isCover: true,
              },
            ],
          },
        },
      });
    }
  }

  console.log(`Seed complete. Admin ID: ${admin.id}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
