import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DashboardSectionProps {
  title: string;
  description: string;
  link: { to: string; label: string };
  // Shown in place of the content while the section is folded.
  emptyMessage?: React.ReactNode;
  // Whether there is nothing to show, which folds the section.
  empty?: boolean;
  children: React.ReactNode;
}

/**
 * One type of report on the dashboard, under its own heading, so numbers of
 * one type are never read as another's. A type with nothing to show folds
 * to a line saying how to get it.
 */
export function DashboardSection({ title, description, link, emptyMessage, empty = false, children }: DashboardSectionProps) {
  const [open, setOpen] = useState(!empty);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <section className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b pb-2">
        <button
          type="button"
          className="flex items-center gap-1.5 text-left"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          <Chevron className="h-4 w-4 text-muted-foreground" />
          <span>
            <span className="block text-lg font-semibold">{title}</span>
            <span className="block text-sm text-muted-foreground">{description}</span>
          </span>
        </button>
        <Link to={link.to} className="text-sm text-primary underline-offset-2 hover:underline">
          {link.label}
        </Link>
      </div>
      {open ? children : empty && emptyMessage ? <p className="text-sm text-muted-foreground pl-6">{emptyMessage}</p> : null}
    </section>
  );
}
