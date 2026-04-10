import { NextResponse } from 'next/server';
import connectDB  from '@/lib/connectDB';

export async function GET() {
    try {
        await connectDB();
        return NextResponse.json({ status: 'ok' });
    } catch (error : any) {
        return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
    }
}