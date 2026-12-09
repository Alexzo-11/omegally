// app/api/products/route.js
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Product from '@/models/Product';
import User from '@/models/User';
import { verifyToken } from '@/lib/jwt';

// GET: Fetch products
export async function GET(req) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit')) || 1000;
    const page = parseInt(searchParams.get('page')) || 1;
    const skip = (page - 1) * limit;

    // lean() makes it faster and returns plain JS objects (includes variants)
    const products = await Product.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return NextResponse.json({ products });
  } catch (error) {
    console.error('GET Products Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Create a new product
export async function POST(req) {
  try {
    await connectToDatabase();
    
    // 1. Auth Check
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.split(' ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const decoded = verifyToken(token);
    if (!decoded) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    
    const user = await User.findById(decoded.id);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();

    // 2. Create Product with Variants
    const product = new Product({
      title: body.title,
      description: body.description || '',
      price: Number(body.price) || 0,
      discountPrice: Number(body.discountPrice) || 0,
      deliveryFee: Number(body.deliveryFee) || 0,
      stock: Number(body.stock) || 0,
      images: Array.isArray(body.images) ? body.images : [],
      category: body.category || 'Other',
      brand: body.brand || '',
      isFeatured: Boolean(body.isFeatured),
      // ✅ SAVE VARIANTS ARRAY
      variants: Array.isArray(body.variants) ? body.variants.map(v => ({
        size: v.size,
        color: v.color,
        price: Number(v.price),
        stock: Number(v.stock),
      })) : [],
    });

    await product.save();

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('POST Product Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 500 });
  }
}