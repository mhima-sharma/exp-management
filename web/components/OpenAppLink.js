'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getToken } from '@/lib/api';

// Signed-in visitors go straight to the dashboard; others to the login screen.
export default function OpenAppLink({ className }) {
  const [authed, setAuthed] = useState(false);
  useEffect(() => { setAuthed(!!getToken()); }, []);
  return <Link href={authed ? '/' : '/login'} className={className}>{authed ? 'Back to app' : 'Open app'}</Link>;
}
