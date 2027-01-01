'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { Lock, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/core/api/http-client';
import { useAuth } from '@/core/auth/auth.provider';
import { useTheme } from '@/core/theme/theme.provider';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.',
      );
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      <div className="relative hidden overflow-hidden bg-[#101011] p-12 text-[#F2F2F2] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[#373451]/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-64 w-64 rounded-full bg-white/5 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <Logo height={28} />
          <div>
            <p className="text-[19px] font-semibold tracking-[-0.025em]">Trizazu</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#92929A]">Operator</p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-lg space-y-5"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1 text-xs font-medium text-[#A9A7B6]">
            <ShieldCheck className="h-3.5 w-3.5" /> Enterprise Multi-Tenant Security
          </span>
          <h1 className="font-display text-5xl leading-tight tracking-tight text-white">
            One platform for Super Admin and every travel agency.
          </h1>
          <p className="text-sm leading-relaxed text-[#92929A]">
            Sign in with email. Super Admin onboards agencies. Agencies add their own staff.
          </p>
        </motion.div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#92929A]">
          <span>Trizazu Operator</span>
          <span>Encrypted Session · HttpOnly Token Protection</span>
        </div>
      </div>

      <div className="relative flex flex-col justify-center px-6 py-12 lg:col-span-5 lg:px-14">
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--in)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-md"
        >
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo height={22} />
            <div>
              <p className="font-semibold tracking-[-0.025em]">Trizazu</p>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">Operator</p>
            </div>
          </div>
          <div className="mb-8">
            <h2 className="font-display text-3xl tracking-tight text-[var(--text-primary)]">
              Sign in
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Use the email and password from your Super Admin or agency account
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="glass space-y-5 rounded-[20px] p-7"
          >
            {serverError && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                {serverError}
              </motion.div>
            )}

            <div className="relative">
              <Input
                label="Email Address"
                type="email"
                placeholder="superadmin@trizazu.com"
                error={errors.email?.message}
                {...register('email')}
              />
              <Mail className="pointer-events-none absolute right-3.5 top-8 h-4 w-4 text-[var(--text-muted)]" />
            </div>

            <div className="relative">
              <Input
                label="Password"
                type="password"
                placeholder="••••••••••••"
                error={errors.password?.message}
                {...register('password')}
              />
              <Lock className="pointer-events-none absolute right-3.5 top-8 h-4 w-4 text-[var(--text-muted)]" />
            </div>

            <Button
              type="submit"
              size="lg"
              loading={isSubmitting}
              className="w-full"
            >
              Sign In to Trizazu
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
