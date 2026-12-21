import { Button } from "@/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon, HorizontalDotsIcon } from "@/icons";
import { cn } from "@/utils";
import * as React from "react";

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="Navigasi halaman"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn(
        "flex items-center gap-1 tabular-nums max-sm:[&>li:has([data-page-number])]:hidden",
        className,
      )}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = {
  isActive?: boolean;
  disabled?: boolean;
} & Pick<React.ComponentProps<typeof Button>, "size" | "variant"> &
  React.ComponentProps<"a">;

function PaginationLink({
  className,
  isActive,
  disabled,
  size = "icon",
  variant,
  onClick,
  ...props
}: PaginationLinkProps) {
  return (
    <Button
      variant={isActive ? "default" : (variant ?? "ghost")}
      size={size}
      disabled={disabled}
      className={cn(
        "min-h-10 min-w-10",
        isActive && "bg-brand-700 hover:bg-brand-800 dark:bg-brand-700 dark:hover:bg-brand-800",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
        className,
      )}
      nativeButton={false}
      render={
        <a
          data-page-number={isActive !== undefined ? "" : undefined}
          aria-current={isActive ? "page" : undefined}
          aria-disabled={disabled}
          tabIndex={disabled ? -1 : 0}
          data-slot="pagination-link"
          data-active={isActive}
          onClick={disabled ? (e) => e.preventDefault() : onClick}
          {...props}
        />
      }
    />
  );
}

function PaginationPrevious({
  className,
  text = "Sebelumnya",
  children,
  size = "default",
  variant,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Sebelumnya"
      size={size}
      variant={variant}
      className={cn(className)}
      {...props}
    >
      {children ?? (
        <>
          <ChevronLeftIcon
            data-icon="inline-start"
            className="rtl:rotate-180"
          />
          {size !== "icon" && <span className="hidden sm:block">{text}</span>}
        </>
      )}
    </PaginationLink>
  );
}

function PaginationNext({
  className,
  text = "Berikutnya",
  children,
  size = "default",
  variant,
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Berikutnya"
      size={size}
      variant={variant}
      className={cn(className)}
      {...props}
    >
      {children ?? (
        <>
          {size !== "icon" && <span className="hidden sm:block">{text}</span>}
          <ChevronRightIcon data-icon="inline-end" className="rtl:rotate-180" />
        </>
      )}
    </PaginationLink>
  );
}

function PaginationEllipsis({
  className,
  children,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      data-page-number=""
      className={cn(
        "flex size-8 items-center justify-center dark:text-white/90 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children ?? <HorizontalDotsIcon />}
      <span className="sr-only">Halaman lainnya</span>
    </span>
  );
}

interface PaginationControlsProps {
  page: number;
  total: number;
  onPageChange: (page: number) => void;
  label?: string;
}

function pageNumbers(page: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, "end", total];
  if (page >= total - 2) return [1, "start", total - 2, total - 1, total];
  return [1, "start", page, "end", total];
}

function PaginationControls({ page, total, onPageChange, label }: PaginationControlsProps) {
  if (total <= 1) return null;
  return (
    <Pagination aria-label={label ?? "Navigasi halaman"} className="mx-0 w-auto">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            size="icon"
            variant="outline"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          />
        </PaginationItem>
        <PaginationItem className="px-2 text-xs tabular-nums sm:hidden" aria-live="polite">
          Hal. {page} dari {total}
        </PaginationItem>
        {pageNumbers(page, total).map((number) => (
          <PaginationItem key={number} className="hidden sm:list-item">
            {typeof number === "number" ? (
              <PaginationLink
                variant="outline"
                aria-label={`Halaman ${number}`}
                isActive={page === number}
                onClick={() => onPageChange(number)}
              >
                {number}
              </PaginationLink>
            ) : <PaginationEllipsis />}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            size="icon"
            variant="outline"
            disabled={page >= total}
            onClick={() => onPageChange(page + 1)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export {
  PaginationControls,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
};
