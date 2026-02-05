import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
            <h1 className="text-9xl font-bold text-primary/20">404</h1>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
                Page not found
            </h2>
            <p className="mt-4 text-muted-foreground">
                Sorry, we couldn&apos;t find the page you&apos;re looking for.
            </p>
            <div className="mt-8">
                <Button asChild>
                    <Link href="/">Back to Home</Link>
                </Button>
            </div>
        </div>
    );
}
