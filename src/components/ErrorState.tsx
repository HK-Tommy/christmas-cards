import { Lock, Sparkles } from 'lucide-react';

interface ErrorStateProps {
  title: string;
  message: string;
}

export function ErrorState({ title, message }: ErrorStateProps) {
  return (
    <main className="error-shell">
      <div className="error-card">
        <div className="error-icon">
          {title.includes('Private') ? <Lock size={26} /> : <Sparkles size={26} />}
        </div>
        <h1>{title}</h1>
        <p>{message}</p>
      </div>
    </main>
  );
}
