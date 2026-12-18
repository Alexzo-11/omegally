// app/api/orders/[id]/send-receipt/route.js
import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongoose';
import Order from '@/models/Order';
import User from '@/models/User';
import { verifyToken } from '@/lib/jwt';
import { sendReceiptEmail } from '@/lib/sendEmail';

export async function POST(req, { params }) {
  try {
    await connectToDatabase();
    const { id } = await params;

    // Auth: admin only
    const token = req.headers.get('authorization')?.split(' ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const decoded = verifyToken(token);
    const admin = await User.findById(decoded?.id);
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Fetch order with user email
    const order = await Order.findById(id).populate('user', 'name email');
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    if (!order.user?.email) return NextResponse.json({ error: 'Customer has no email' }, { status: 400 });

    await sendReceiptEmail({ to: order.user.email, order });

    return NextResponse.json({ message: 'Receipt sent', sentTo: order.user.email });
  } catch (error) {
    console.error('Send receipt error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}