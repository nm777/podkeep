import AppTopbar from '@/components/app-topbar';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    fillViewport?: boolean;
}

export default function AppLayout({ children, fillViewport = false }: AppLayoutProps) {
    return (
        <>
            <div className={cn('flex w-full flex-col', fillViewport ? 'h-dvh' : 'min-h-screen')}>
                <AppTopbar />
                <main className={cn('mx-auto w-full max-w-6xl flex-1 px-4 py-6', fillViewport && 'flex min-h-0 flex-col pt-4 pb-0')}>{children}</main>
            </div>
            <Toaster />
        </>
    );
}
