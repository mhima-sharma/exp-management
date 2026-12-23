'use client';
import { useEffect, useState } from 'react';
import { getToken } from '@/lib/api';
import Dashboard from '@/components/Dashboard';

export default function HomeGate({ landing }) {
  const [authed, setAuthed] = useState(false);
  useEffect(() => { setAuthed(!!getToken()); }, []);
  return authed ? <Dashboard /> : landing;
}
