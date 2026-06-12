import { NextResponse } from 'next/server';
import { createSessionToken } from '@/lib/auth';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';


export async function POST(request: Request) {
  try {
      const { email, password } = await request.json();
      const adminPassword = process.env.ADMIN_PASSWORD;
      const adminEmail = process.env.ADMIN_EMAIL;

      if (password !== adminPassword || email !== adminEmail) {
        return NextResponse.json({ success: false, error: 'Incorrect credentials' }, { status: 401 });
      }

    // Sign in with Firebase Auth so Firestore rules allow writes
    if (auth) {
      await signInWithEmailAndPassword(auth, email, password);
    }

    const token = await createSessionToken();
    const response = NextResponse.json({ success: true });
    response.cookies.set({
      name: 'admin_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24,
      path: '/'
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Server error' }, { status: 500 });
  }
}