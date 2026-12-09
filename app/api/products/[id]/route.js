// app/api/products/[id]/route.js
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Product from '@/models/Product';
import User from '@/models/User';
import { verifyToken } from '@/lib/jwt';

// GET single product
export async function GET(req, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    // lean() returns plain object with variants
    const product = await Product.findById(id).lean();
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Update product (for Edit page)
export async function PUT(req, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;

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

    // Find product and update fields
    const updated = await Product.findByIdAndUpdate(
      id,
      {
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
        // ✅ UPDATE VARIANTS ARRAY
        variants: Array.isArray(body.variants) ? body.variants.map(v => ({
          size: v.size,
          color: v.color,
          price: Number(v.price),
          stock: Number(v.stock),
        })) : [],
      },
      { new: true }
    ).lean();

    if (!updated) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE product
export async function DELETE(req, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const authHeader = req.headers.get('authorization');
    const token = authHeader?.split(' ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin required' }, { status: 403 });
    }

    await Product.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}