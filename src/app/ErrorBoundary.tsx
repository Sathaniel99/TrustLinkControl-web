import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface State {
  error: Error | null;
}

/** Evita que un fallo deje la pantalla en blanco. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error no controlado en la interfaz', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Alert variant="destructive" className="max-w-lg">
          <AlertTitle>Algo ha fallado</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{this.state.error.message}</p>
            <Button variant="outline" size="sm" onClick={() => location.reload()}>
              Recargar la página
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }
}

export default ErrorBoundary;
