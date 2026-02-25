import { Heart } from 'lucide-react';

export default function Footer() {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'unknown-app';
  const utmContent = encodeURIComponent(hostname);

  return (
    <footer className="border-t border-border bg-card/80 backdrop-blur">
      <div className="container py-5">
        <div className="flex flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
          <p className="flex items-center gap-1">
            © {new Date().getFullYear()} Pure 369 Dashboard. Built with{' '}
            <Heart className="h-4 w-4 fill-primary text-primary" /> using{' '}
            <a
              href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${utmContent}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:underline"
            >
              caffeine.ai
            </a>
          </p>
          <p className="text-xs">
            For informational purposes only. Not financial advice. Always do your own research.
          </p>
        </div>
      </div>
    </footer>
  );
}
