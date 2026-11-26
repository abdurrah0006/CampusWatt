import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { PageContainer } from '../components/layout/PageContainer.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { FormField } from '../components/ui/FormField.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';

const DEFAULT_REDIRECT = '/manage/buildings';

// Helpers
function readRedirectPath(state) {
  const from = state?.from;
  if (typeof from !== 'string' || !from.startsWith('/') || from === '/login') return DEFAULT_REDIRECT;
  return from;
}

function findMissingFields(username, password) {
  if (!username.trim() && !password) return 'Enter your username and password.';
  if (!username.trim()) return 'Enter your username.';
  if (!password) return 'Enter your password.';
  return '';
}

export default function LoginPage() {
  const { isAdmin, loading, login } = useAuth();
  const location = useLocation();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const redirectPath = readRedirectPath(location.state);

  // Submit
  const handleSubmit = async (event) => {
    event.preventDefault();
    const missing = findMissingFields(username, password);
    if (missing) {
      setErrorMessage(missing);
      return;
    }
    setSubmitting(true);
    setErrorMessage('');
    try {
      await login(username.trim(), password);
      toast.success('Logged in as admin', 'You can now add, edit and delete data.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setPassword('');
      setShowPassword(false);
      setSubmitting(false);
    }
  };

  // Redirects
  if (isAdmin) return <Navigate to={redirectPath} replace />;

  if (loading) {
    return (
      <PageContainer title="Admin login">
        <div className="flex justify-center py-16 text-ink-muted"><Spinner size={24} label="Checking admin login" /></div>
      </PageContainer>
    );
  }

  // Render
  return (
    <PageContainer title="Admin login" description="Only the campus admin can change buildings, rooms and schedules. Everyone else can view everything.">
      <Card className="mx-auto w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand-primary">
            <Icon icon={ShieldCheck} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-ink-primary">Sign in as admin</h2>
            <p className="text-sm text-ink-secondary">Your session ends when you close this tab.</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-5">
          {errorMessage && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-energy-critical-soft px-3 py-2 text-sm font-medium text-energy-critical-ink">
              <Icon icon={AlertCircle} size="sm" className="mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <FormField id="login-username" label="Username">
            <input
              id="login-username"
              name="username"
              type="text"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={64}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(errorMessage) || undefined}
            />
          </FormField>

          <FormField id="login-password" label="Password">
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="input pr-12"
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                aria-invalid={Boolean(errorMessage) || undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-ink-muted hover:text-ink-primary"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                aria-controls="login-password"
              >
                <Icon icon={showPassword ? EyeOff : Eye} size="sm" />
              </button>
            </div>
          </FormField>

          <Button type="submit" icon={LogIn} loading={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Log in'}
          </Button>
        </form>

        {/* Footer */}
        <div className="border-t border-line px-5 py-4">
          <Link to="/" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-secondary hover:underline">
            <Icon icon={ArrowLeft} size="sm" />
            Back to dashboard
          </Link>
        </div>
      </Card>
    </PageContainer>
  );
}
