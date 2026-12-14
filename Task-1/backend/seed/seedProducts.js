require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const User = require('../models/User');

const SAMPLE_PRODUCTS = [
  // Electronics (3)
  {
    name: 'SoundWave Pro Wireless Headphones',
    description:
      'Active noise-cancelling over-ear headphones with 40mm dynamic drivers, plush memory foam earcups, and 36-hour battery life.',
    price: 129.99,
    image: '/assets/products/headphones.svg',
    category: 'Electronics',
    stock: 25,
    rating: 4.8
  },
  {
    name: 'ChronoFit Smart Watch S2',
    description:
      'AMOLED fitness and lifestyle smartwatch with continuous heart-rate tracking, sleep insights, and 7-day battery performance.',
    price: 179.0,
    image: '/assets/products/smartwatch.svg',
    category: 'Electronics',
    stock: 18,
    rating: 4.7
  },
  {
    name: 'EchoMini Portable Bluetooth Speaker',
    description:
      'Compact 360-degree wireless speaker featuring rich bass, IP67 splash protection, and effortless USB-C fast charging.',
    price: 54.99,
    image: '/assets/products/speaker.svg',
    category: 'Electronics',
    stock: 30,
    rating: 4.5
  },

  // Clothing (3)
  {
    name: 'Essential Heavyweight Cotton Hoodie',
    description:
      'Relaxed-fit 400gsm brushed organic cotton fleece hoodie with double-lined hood and ribbed cuffs for everyday comfort.',
    price: 58.0,
    image: '/assets/products/hoodie.svg',
    category: 'Clothing',
    stock: 32,
    rating: 4.8
  },
  {
    name: 'Classic Everyday Denim Jacket',
    description:
      'Structured mid-wash cotton denim jacket with copper-tone hardware, twin chest pockets, and soft broken-in feel.',
    price: 84.5,
    image: '/assets/products/jacket.svg',
    category: 'Clothing',
    stock: 16,
    rating: 4.6
  },
  {
    name: 'BreezeLine Linen Overshirt',
    description:
      'Breathable cotton-linen blend button-down overshirt designed for effortless layering from desk to weekend.',
    price: 49.0,
    image: '/assets/products/shirt.svg',
    category: 'Clothing',
    stock: 22,
    rating: 4.4
  },

  // Accessories (3)
  {
    name: 'Nomad Commuter Laptop Backpack',
    description:
      'Water-resistant 22L commuter backpack with padded 16-inch laptop compartment, hidden passport pocket, and ergonomic straps.',
    price: 74.99,
    image: '/assets/products/backpack.svg',
    category: 'Accessories',
    stock: 20,
    rating: 4.9
  },
  {
    name: 'Heritage Polarized Sunglasses',
    description:
      'Lightweight acetate frame sunglasses fitted with UV400 polarized lenses to eliminate glare on sunny drives and walks.',
    price: 39.99,
    image: '/assets/products/sunglasses.svg',
    category: 'Accessories',
    stock: 40,
    rating: 4.6
  },
  {
    name: 'Minimalist Leather Card Wallet',
    description:
      'Slim full-grain leather bifold wallet with RFID shielding, 6 quick-access card slots, and full-length bill pocket.',
    price: 34.0,
    image: '/assets/products/wallet.svg',
    category: 'Accessories',
    stock: 35,
    rating: 4.7
  },

  // Home & Living (3)
  {
    name: 'Lumen Nordic LED Desk Lamp',
    description:
      'Matte-finish architectural desk lamp with touch dimmer, 3 warm-to-daylight color modes, and adjustable swing arm.',
    price: 62.0,
    image: '/assets/products/lamp.svg',
    category: 'Home & Living',
    stock: 19,
    rating: 4.8
  },
  {
    name: 'Artisan Ceramic Coffee Pour-Over Set',
    description:
      'Hand-glazed stoneware dripper and carafe crafted for clean, balanced morning pour-over coffee.',
    price: 44.0,
    image: '/assets/products/ceramic-set.svg',
    category: 'Home & Living',
    stock: 27,
    rating: 4.9
  },
  {
    name: 'CloudWeave Throw Blanket',
    description:
      'Ultra-soft waffle-knit cotton throw blanket in warm oatmeal tones, ideal for sofas, reading nooks, and guest beds.',
    price: 46.5,
    image: '/assets/products/blanket.svg',
    category: 'Home & Living',
    stock: 24,
    rating: 4.7
  }
];

async function seedDatabase({ closeConnection = true } = {}) {
  await connectDB();

  await Product.deleteMany({});
  const insertedProducts = await Product.insertMany(SAMPLE_PRODUCTS);

  // Ensure an admin and a demo customer exist for easy evaluation
  const demoEmail = 'demo@shopease.com';
  const adminEmail = 'admin@shopease.com';

  if (!(await User.findOne({ email: demoEmail }))) {
    await User.create({
      name: 'Demo Shopper',
      email: demoEmail,
      password: 'password123',
      role: 'customer'
    });
  }

  if (!(await User.findOne({ email: adminEmail }))) {
    await User.create({
      name: 'ShopEase Admin',
      email: adminEmail,
      password: 'admin1234',
      role: 'admin'
    });
  }

  if (closeConnection) {
    await mongoose.connection.close();
  }

  return insertedProducts;
}

if (require.main === module) {
  seedDatabase({ closeConnection: true })
    .then((products) => {
      console.log(`Seeded ${products.length} products into MongoDB.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, SAMPLE_PRODUCTS };
