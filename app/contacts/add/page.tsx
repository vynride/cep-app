'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AddContactForm } from '@/components/contacts';

export default function AddContactPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Get the current logged-in user's ID from the token
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/check', {
          credentials: 'include',
        });

        if (res.ok) {
          const data = await res.json();
          setUserId(data.userId);
        } else {
          router.push('/auth');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        router.push('/auth');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  const handleSuccess = (contactName: string) => {
    alert(`Successfully added ${contactName}!`);
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!userId) {
    return null;
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <AddContactForm
        ownerId={userId}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
