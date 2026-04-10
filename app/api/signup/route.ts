import { NextRequest, NextResponse } from 'next/server';
import { AuthController } from '@/controllers/auth.controller';
import connectDB from '@/lib/connectDB';

export async function POST(req: NextRequest) {
  await connectDB();

  const { name, phone, password } = await req.json();

  const result = await AuthController.signup({ name, phone, password });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const response = NextResponse.json(result.data, { status: result.status });

  // Set token in HTTP-only cookie
  response.cookies.set({
    name: 'token',
    value: result.data.token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });

  return response;
}
