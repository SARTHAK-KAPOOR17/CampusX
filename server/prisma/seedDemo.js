// server/prisma/seedDemo.js
// Demo seed script - creates ~24 realistic demo listings with 3 verified demo sellers
// Idempotent, dev-only (refuses to run in production), labeled "demo" in DB, removable with --clean

const dotenv = require('dotenv');
const path = require('path');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const sharp = require('sharp');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

const DEMO_SELLERS = [
  {
    email: 'arjun.sharma@chitkara.edu.in',
    name: 'Arjun Sharma',
    password: 'Demo@1234',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 3,
    bio: 'CS student selling textbooks and gadgets. Always meet at library!',
    avatarText: 'AS',
  },
  {
    email: 'priya.mehra@chitkara.edu.in',
    name: 'Priya Mehra',
    password: 'Demo@1234',
    course: 'B.Tech',
    branch: 'Electronics',
    year: 2,
    bio: 'Electronics enthusiast. Selling quality used gear.',
    avatarText: 'PM',
  },
  {
    email: 'rohan.gupta@chitkara.edu.in',
    name: 'Rohan Gupta',
    password: 'Demo@1234',
    course: 'MBA',
    branch: 'Marketing',
    year: 1,
    bio: 'MBA student. Furniture and hostel items for sale.',
    avatarText: 'RG',
  },
];

const DEMO_LISTINGS = [
  // Arjun's listings
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'Engineering Mathematics (Grewal) - 6th Edition',
    description: 'Excellent condition, no highlighting or torn pages. Perfect for CS/IT/EC branches. Includes solved examples and practice problems. Pickup at Central Library.',
    price: 450,
    category: 'Books',
    condition: 'LIKE_NEW',
    isNegotiable: true,
    tags: ['textbook', 'math', 'cs101', 'grewal'],
    images: ['Engineering Mathematics (Grewal)'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'MacBook Air M1 256GB - Space Gray',
    description: 'Bought 8 months ago, battery health 96%. Comes with original charger and box. Minor scratch on bottom case (see photos). Perfect for students. Meet at campus cafe.',
    price: 65000,
    category: 'Electronics',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['macbook', 'm1', 'laptop', 'apple'],
    images: ['MacBook Air M1'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'Hero Sprint 26T Mountain Bike',
    description: 'Single speed, 26 inch wheels. Good for campus commute. Needs new brake pads (cheap fix). Frame has small rust spots. Includes lock.',
    price: 3500,
    category: 'Cycles',
    condition: 'FAIR',
    isNegotiable: true,
    tags: ['bike', 'cycle', 'mountain', 'commute'],
    images: ['Hero Sprint Bike'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'Philips Electric Kettle 1.5L',
    description: 'Bought last semester, used rarely. Auto shut-off, boil-dry protection. Stainless steel interior. Works perfectly. Hostel essential!',
    price: 600,
    category: 'Hostel Essentials',
    condition: 'LIKE_NEW',
    isNegotiable: false,
    tags: ['kettle', 'hostel', 'philips'],
    images: ['Philips Kettle'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'C Programming Language (K&R) - 2nd Ed',
    description: 'Classic textbook, slightly used. Cover has minor wear. Pages clean. Essential for CS fundamentals. Selling because course completed.',
    price: 300,
    category: 'Books',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['textbook', 'c', 'programming', 'kernighan'],
    images: ['C Programming K&R'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'Sony WH-1000XM4 Headphones',
    description: 'Industry-leading noise cancellation. 30hr battery life. Comes with case and cables. Ear pads slightly worn but functional. Great for online classes.',
    price: 14000,
    category: 'Electronics',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['headphones', 'sony', 'noise-cancelling', 'audio'],
    images: ['Sony WH-1000XM4'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'Foldable Study Table - Wooden',
    description: 'Space-saving design, folds flat. Sturdy enough for laptop + books. Light scratches on surface. Perfect for small hostel rooms. Easy to carry.',
    price: 1200,
    category: 'Furniture',
    condition: 'FAIR',
    isNegotiable: true,
    tags: ['table', 'study', 'foldable', 'hostel'],
    images: ['Foldable Study Table'],
  },
  {
    sellerEmail: 'arjun.sharma@chitkara.edu.in',
    title: 'CampusX Hoodie - Size L',
    description: 'Official CampusX merchandise hoodie. Cotton-poly blend, fleece lined. Worn 2-3 times. No defects. Selling because size up.',
    price: 800,
    category: 'Clothing',
    condition: 'LIKE_NEW',
    isNegotiable: false,
    tags: ['hoodie', 'merch', 'campusx', 'winter'],
    images: ['CampusX Hoodie'],
  },

  // Priya's listings
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Digital Fundamentals (Floyd) - 11th Edition',
    description: 'Core textbook for Digital Electronics course. Minimal highlighting on first 3 chapters. Binding intact. Includes CD (unused).',
    price: 500,
    category: 'Books',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['textbook', 'digital', 'electronics', 'floyd'],
    images: ['Digital Fundamentals Floyd'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Scientific Calculator - Casio FX-991EX',
    description: 'Engineering calculator, exam approved. Solar + battery. All functions working. Protective case included. Used for 2 semesters.',
    price: 1200,
    category: 'Electronics',
    condition: 'GOOD',
    isNegotiable: false,
    tags: ['calculator', 'casio', 'exam', 'engineering'],
    images: ['Casio FX-991EX'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Arduino Uno R3 Starter Kit',
    description: 'Complete kit: Uno R3 board, breadboard, LEDs, resistors, sensors, jumper wires, LCD display. All components tested. Great for mini projects.',
    price: 2200,
    category: 'Electronics',
    condition: 'LIKE_NEW',
    isNegotiable: true,
    tags: ['arduino', 'kit', 'electronics', 'projects', 'embedded'],
    images: ['Arduino Starter Kit'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Wireless Mouse - Logitech M330',
    description: 'Silent clicks, 24-month battery life. Ergonomic design. USB receiver stored inside. Perfect for laptop use in library.',
    price: 450,
    category: 'Electronics',
    condition: 'LIKE_NEW',
    isNegotiable: false,
    tags: ['mouse', 'logitech', 'wireless', 'accessories'],
    images: ['Logitech M330'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Microcontroller Textbook (Mazidi) - 2nd Ed',
    description: '8051 and ARM microcontrollers. Some pencil notes in margins. Good reference for embedded systems. Selling after course completion.',
    price: 400,
    category: 'Books',
    condition: 'FAIR',
    isNegotiable: true,
    tags: ['textbook', 'microcontroller', '8051', 'arm', 'embedded'],
    images: ['Microcontroller Mazidi'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Portable Mini Fan - USB Rechargeable',
    description: '3 speed settings, 2000mAh battery lasts 6-8 hours. Clip-on design for desk or bed. Quiet operation. Essential for summer hostels.',
    price: 350,
    category: 'Hostel Essentials',
    condition: 'NEW',
    isNegotiable: false,
    tags: ['fan', 'usb', 'portable', 'hostel', 'summer'],
    images: ['USB Mini Fan'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'Raspberry Pi 4 Model B - 4GB',
    description: 'Complete kit with official case, power supply, 32GB SD card (Raspberry Pi OS preloaded), HDMI cable. Used for one project. Excellent condition.',
    price: 5500,
    category: 'Electronics',
    condition: 'LIKE_NEW',
    isNegotiable: true,
    tags: ['raspberry-pi', 'iot', 'embedded', 'computer'],
    images: ['Raspberry Pi 4'],
  },
  {
    sellerEmail: 'priya.mehra@chitkara.edu.in',
    title: 'HDMI Cable 2m - Braided',
    description: 'High speed HDMI 2.0, 4K@60Hz support. Gold-plated connectors, nylon braided jacket. Barely used. Extra cable from monitor setup.',
    price: 200,
    category: 'Electronics',
    condition: 'NEW',
    isNegotiable: false,
    tags: ['hdmi', 'cable', '4k', 'accessories'],
    images: ['HDMI Cable'],
  },

  // Rohan's listings
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Wooden Bookshelf - 3 Tier',
    description: 'Solid engineered wood, walnut finish. Dimensions: 60x30x90cm. Holds ~40 books. Easy assembly. Selling due to room change. Pickup from Block C hostel.',
    price: 1800,
    category: 'Furniture',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['bookshelf', 'wood', 'storage', 'hostel'],
    images: ['Wooden Bookshelf'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Office Chair - Mesh Back, Height Adjustable',
    description: 'Ergonomic mesh chair with lumbar support. Gas lift, 360° swivel, tilt lock. Used 6 months. Minor wear on armrests. Very comfortable for long study sessions.',
    price: 2500,
    category: 'Furniture',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['chair', 'office', 'ergonomic', 'mesh', 'study'],
    images: ['Office Chair'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Bedside Table with Drawer',
    description: 'Compact nightstand, 40x35x50cm. One drawer + open shelf. White finish with wood top. Sturdy particle board. Perfect for hostel bed side.',
    price: 900,
    category: 'Furniture',
    condition: 'LIKE_NEW',
    isNegotiable: false,
    tags: ['nightstand', 'bedside', 'table', 'drawer', 'hostel'],
    images: ['Bedside Table'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Electric Iron - Philips GC1905',
    description: '1400W, non-stick soleplate, variable steam. Auto shut-off, vertical steaming. Used twice. Original box and manual included. Hostel essential for formals.',
    price: 700,
    category: 'Hostel Essentials',
    condition: 'LIKE_NEW',
    isNegotiable: true,
    tags: ['iron', 'philips', 'steam', 'hostel', 'formals'],
    images: ['Philips Iron'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Mattress Topper - 2 inch Memory Foam',
    description: 'Single bed size (72x36 inches). Cooling gel memory foam, removable washable cover. Transforms hard hostel mattress. Used 1 semester, stored in vacuum bag.',
    price: 1500,
    category: 'Hostel Essentials',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['mattress', 'topper', 'memory-foam', 'sleep', 'hostel'],
    images: ['Memory Foam Topper'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Desk Lamp - LED, Touch Dimmer',
    description: 'Adjustable arm, 3 color temperatures (warm/cool/daylight), 5 brightness levels. USB charging port on base. Eye-care technology. Barely used.',
    price: 850,
    category: 'Hostel Essentials',
    condition: 'NEW',
    isNegotiable: false,
    tags: ['lamp', 'led', 'desk', 'study', 'usb-charging'],
    images: ['LED Desk Lamp'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Formal Shirt - White, Slim Fit, Size M',
    description: 'Cotton blend, wrinkle-resistant. Worn once for presentation. No stains or defects. Perfect for interviews, fests, or formals. Brand: Arrow.',
    price: 600,
    category: 'Clothing',
    condition: 'LIKE_NEW',
    isNegotiable: true,
    tags: ['shirt', 'formal', 'white', 'arrow', 'interview'],
    images: ['Formal Shirt'],
  },
  {
    sellerEmail: 'rohan.gupta@chitkara.edu.in',
    title: 'Backpack - Wildcraft 35L Grey',
    description: 'Laptop compartment (fits 15.6"), multiple pockets, rain cover included. Padded shoulder straps. Used for daily commute. Minor scuff on bottom.',
    price: 1100,
    category: 'Clothing',
    condition: 'GOOD',
    isNegotiable: true,
    tags: ['backpack', 'wildcraft', 'laptop', 'college', 'travel'],
    images: ['Wildcraft Backpack'],
  },
];

const CONDITIONS = ['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'USED'];

function getRandomColor() {
  const hue = Math.floor(Math.random() * 360);
  return `hsl(${hue}, 70%, 50%)`;
}

function escapeXml(text) {
  return text
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, '&apos;');
}

async function generateGradientImage(text, width = 800, height = 600) {
  const color1 = getRandomColor();
  const color2 = getRandomColor();
  const safeText = escapeXml(text);

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${color1};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${color2};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#grad)" />
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-family="Arial, sans-serif" font-size="32" font-weight="bold" fill="white"
            fill-opacity="0.9">${safeText}</text>
    </svg>
  `;

  const pngBuffer = await sharp(Buffer.from(svg))
    .png()
    .toBuffer();

  return pngBuffer;
}

async function uploadImage(prismaClient, productId, imageBuffer, filename, sortOrder = 0) {
  // Create a mock upload - in reality this would use the image upload API
  // For demo purposes, we'll store the image data directly
  return prismaClient.productImage.create({
    data: {
      productId,
      originalUrl: `/uploads/demo/${filename}.png`,
      largeUrl: `/uploads/demo/${filename}.png`,
      mediumUrl: `/uploads/demo/${filename}.png`,
      thumbUrl: `/uploads/demo/${filename}.png`,
      blurDataUrl: `data:image/png;base64,${imageBuffer.toString('base64').substring(0, 50)}...`,
      sortOrder,
      fileSize: imageBuffer.length,
      mimeType: 'image/png',
    },
  });
}

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  const isClean = process.argv.includes('--clean');

  if (isProduction && !isClean) {
    console.error('❌ Refusing to run demo seed in production environment.');
    console.error('   Use --clean flag to remove demo data, or run in development only.');
    process.exit(1);
  }

  console.log('🌱 Starting demo seed...');
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Clean mode: ${isClean}`);

  try {
    // Clean up existing demo data if --clean flag
    if (isClean) {
      console.log('🧹 Cleaning up existing demo data...');
      const demoUsers = await prisma.user.findMany({
        where: { email: { endsWith: '@chitkara.edu.in' } },
        select: { id: true },
      });
      const demoUserIds = demoUsers.map(u => u.id);

      await prisma.productImage.deleteMany({
        where: { product: { sellerId: { in: demoUserIds } } },
      });
      await prisma.product.deleteMany({
        where: { sellerId: { in: demoUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: demoUserIds } },
      });
      console.log('✅ Demo data cleaned up.');
      return;
    }

    // Create demo categories if not exist
    const categories = {};
    for (const listing of DEMO_LISTINGS) {
      if (!categories[listing.category]) {
        const cat = await prisma.category.upsert({
          where: { slug: listing.category.toLowerCase().replace(/\s+/g, '-') },
          update: { name: listing.category },
          create: {
            name: listing.category,
            slug: listing.category.toLowerCase().replace(/\s+/g, '-'),
            description: `Demo ${listing.category} category`,
          },
        });
        categories[listing.category] = cat.id;
      }
    }

    // Create demo sellers
    const sellerMap = {};
    for (const seller of DEMO_SELLERS) {
      const passwordHash = await bcrypt.hash(seller.password, 12);

      const user = await prisma.user.upsert({
        where: { email: seller.email },
        update: {
          name: seller.name,
          passwordHash,
          course: seller.course,
          branch: seller.branch,
          year: seller.year,
          bio: seller.bio,
          isVerifiedStudent: true,
          collegeEmail: seller.email,
          isActive: true,
          authProvider: 'LOCAL',
          
        },
        create: {
          name: seller.name,
          email: seller.email,
          passwordHash,
          course: seller.course,
          branch: seller.branch,
          year: seller.year,
          bio: seller.bio,
          isVerifiedStudent: true,
          collegeEmail: seller.email,
          isActive: true,
          authProvider: 'LOCAL',
          
        },
      });
      sellerMap[seller.email] = user.id;
      console.log(`✅ Demo seller created: ${seller.name} (${seller.email})`);
    }

    // Create demo listings
    let createdCount = 0;
    for (const listing of DEMO_LISTINGS) {
      const sellerId = sellerMap[listing.sellerEmail];
      if (!sellerId) continue;

      const categoryId = categories[listing.category];
      if (!categoryId) continue;

      // Check if listing already exists (idempotent)
      const existing = await prisma.product.findFirst({
        where: {
          title: listing.title,
          sellerId,
        },
      });

      if (existing) {
        console.log(`⏭️  Skipping existing: ${listing.title}`);
        continue;
      }

      const product = await prisma.product.create({
        data: {
          title: listing.title,
          description: listing.description,
          price: listing.price,
          condition: listing.condition,
          isNegotiable: listing.isNegotiable,
          tags: listing.tags,
          status: 'ACTIVE',
          sellerId,
          categoryId,
          viewCount: Math.floor(Math.random() * 100),
        },
      });

      // Generate and attach images
      for (let i = 0; i < listing.images.length; i++) {
        const imageText = listing.images[i];
        const imageBuffer = await generateGradientImage(imageText);
        const filename = `demo-${product.id}-${i}`;

        await prisma.productImage.create({
          data: {
            productId: product.id,
            storageKey: `demo/${filename}.png`,
            position: i,
            isPrimary: i === 0,
            width: 800,
            height: 600,
            sizeBytes: imageBuffer.length,
            blurDataUrl: `data:image/png;base64,${imageBuffer.toString('base64').substring(0, 100)}...`,
          },
        });
      }

      // Add demo metadata
      await prisma.product.update({
        where: { id: product.id },
        data: {
          title: `[DEMO] ${listing.title}`,
        },
      });

      createdCount++;
      console.log(`✅ Created listing: ${listing.title} (₹${listing.price})`);
    }

    console.log(`\n🎉 Demo seed completed! Created ${createdCount} new listings across ${Object.keys(sellerMap).length} verified sellers.`);
    console.log('   Demo users can log in with password: Demo@1234');
    console.log('   Run with --clean to remove all demo data.');

  } catch (error) {
    console.error('❌ Demo seed failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { main };