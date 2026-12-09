import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-16">
      <Card className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-text">Page Not Found</h1>
        <p className="mt-2 text-sm text-text-muted">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
          <Link href="/flights">
            <Button variant="outline">Search Flights</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
