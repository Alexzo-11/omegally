// app/api/ads/[id]/route.js
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Ad from '@/models/Ad';
import User from '@/models/User';
import { verifyToken } from '@/lib/jwt';

export async function DELETE(req, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;
    
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.split(' ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (user?.role !== 'admin') return NextResponse.json({ error: 'Admin required' }, { status: 403 });

    await Ad.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}