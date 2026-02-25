import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useInternetIdentity } from '../hooks/useInternetIdentity';
import { LogIn, Loader2 } from 'lucide-react';

export default function AccessDeniedScreen() {
  const { login, loginStatus } = useInternetIdentity();

  return (
    <main className="flex flex-1 items-center justify-center p-4 min-h-[calc(100vh-8rem)]">
      <div className="w-full max-w-md space-y-6">
        {/* Logo / Brand */}
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <span className="text-3xl font-bold text-primary font-mono">369</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Pure 369 Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Damped Oscillator · Zone-Based Trading Signals
          </p>
        </div>

        {/* Zone legend */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-lg border border-zone3/30 bg-zone3/5 p-3">
            <div className="text-2xl font-bold text-zone3 font-mono">3</div>
            <div className="text-xs text-muted-foreground mt-1">CREATION</div>
            <div className="text-xs font-medium text-zone3">ENTER</div>
          </div>
          <div className="rounded-lg border border-zone6/30 bg-zone6/5 p-3">
            <div className="text-2xl font-bold text-zone6 font-mono">6</div>
            <div className="text-xs text-muted-foreground mt-1">ENERGY</div>
            <div className="text-xs font-medium text-zone6">HOLD</div>
          </div>
          <div className="rounded-lg border border-zone9/30 bg-zone9/5 p-3">
            <div className="text-2xl font-bold text-zone9 font-mono">9</div>
            <div className="text-xs text-muted-foreground mt-1">COMPLETION</div>
            <div className="text-xs font-medium text-zone9">EXIT</div>
          </div>
        </div>

        <Card>
          <CardHeader className="text-center pb-3">
            <CardTitle className="text-lg">Authentication Required</CardTitle>
            <CardDescription>
              Log in to access the 369 signal engine, position tracker, signal log, and settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={login}
              disabled={loginStatus === 'logging-in'}
              className="w-full gap-2"
              size="lg"
            >
              {loginStatus === 'logging-in' ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  Login to Continue
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
