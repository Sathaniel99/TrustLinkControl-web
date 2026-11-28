import * as React from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Breadcrumbs estilo shadcn para navegar por rutas del dispositivo. */
export function Breadcrumb({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <nav aria-label="Ruta" className={className} {...props} />;
}

export function BreadcrumbList({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) {
  return <ol className={cn('flex flex-wrap items-center gap-1.5 text-sm', className)} {...props} />;
}

export function BreadcrumbItem({ className, ...props }: React.HTMLAttributes<HTMLLIElement>) {
  return <li className={cn('inline-flex items-center gap-1.5', className)} {...props} />;
}

export function BreadcrumbLink({ className, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={cn('text-muted-foreground transition-colors hover:text-foreground hover:underline', className)} {...props} />;
}

export function BreadcrumbButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn('text-muted-foreground transition-colors hover:text-foreground hover:underline', className)} {...props} />;
}

export function BreadcrumbPage({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span aria-current="page" className={cn('font-medium text-foreground', className)} {...props} />;
}

export function BreadcrumbSeparator({ children, className, ...props }: React.HTMLAttributes<HTMLLIElement>) {
  return (
    <li role="presentation" aria-hidden className={cn('text-muted-foreground/60', className)} {...props}>
      {children ?? <ChevronRight size={14} />}
    </li>
  );
}

export function BreadcrumbEllipsis({ className }: { className?: string }) {
  return <MoreHorizontal aria-hidden className={cn('h-4 w-4', className)} />;
}
