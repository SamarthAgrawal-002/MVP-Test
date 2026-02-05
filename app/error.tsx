'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
            <h1 className="text-4xl font-bold text-red-500/80">Thinking Error...</h1>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
                Something went wrong
            </h2>
            <p className="mt-4 text-muted-foreground max-w-md">
                We encountered an error while processing your request. Please try again.
            </p>
            <div className="mt-8">
                <Button onClick={() => reset()}>Try again</Button>
            </div>
        </div>
    );
}
