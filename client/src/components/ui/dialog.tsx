import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { XIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * App dialog shell. Compose it as:
 *
 *   <DialogContent size="md">
 *     <DialogHeader>
 *       <DialogTitle>…</DialogTitle>
 *       <DialogDescription>…</DialogDescription>
 *     </DialogHeader>
 *     <DialogBody>…form fields…</DialogBody>      // scrolls when tall
 *     <DialogFooter>…buttons…</DialogFooter>       // tinted action bar
 *   </DialogContent>
 *
 * The content is centred with margins rather than a transform, so date pickers using
 * a fixed-position popper are never clipped by the scrolling body.
 */

function Dialog(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger(props: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal(props: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose(props: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "dialog-overlay fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px]",
        className
      )}
      {...props}
    />
  );
}

const dialogSizes = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

function DialogContent({
  className,
  children,
  size = "md",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  /** sm 384px · md 512px · lg 672px · xl 896px */
  size?: keyof typeof dialogSizes;
  showCloseButton?: boolean;
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "dialog-content fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl bg-white text-sm text-foreground shadow-2xl ring-1 ring-slate-900/10 outline-none",
          dialogSizes[size],
          className
        )}
        {...props}
      >
        {children}

        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
          >
            <XIcon aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({
  className,
  icon,
  tone = "primary",
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** Optional icon shown in a tinted tile beside the title. */
  icon?: React.ReactNode;
  tone?: DialogTone;
}) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex shrink-0 items-start gap-4 px-6 pt-6 pb-4 pr-14", className)}
      {...props}
    >
      {icon && <DialogIcon tone={tone}>{icon}</DialogIcon>}
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
    </div>
  );
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("min-h-0 flex-1 overflow-y-auto px-6 pb-6", className)}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  inset = false,
  ...props
}: React.ComponentProps<"div"> & {
  /** Set when the footer sits inside DialogBody (e.g. a form's buttons): it bleeds to the
   *  dialog edges and sticks to the bottom while the body scrolls. */
  inset?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        inset && "sticky bottom-0 z-10 -mx-6 mt-6 -mb-6",
        "flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-slate-50/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-end [&_[data-slot=button]]:h-9 [&_[data-slot=button]]:px-4",
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-7 font-semibold tracking-tight text-foreground", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm leading-6 text-muted", className)}
      {...props}
    />
  );
}

/* ---------- Icon tile shared with AlertDialog ---------- */

type DialogTone = "primary" | "danger" | "warning" | "success" | "neutral";

const toneClasses: Record<DialogTone, string> = {
  primary: "bg-primary-light text-primary ring-primary/10",
  danger: "bg-red-50 text-red-600 ring-red-600/10",
  warning: "bg-amber-50 text-amber-600 ring-amber-600/10",
  success: "bg-emerald-50 text-emerald-600 ring-emerald-600/10",
  neutral: "bg-slate-100 text-slate-600 ring-slate-600/10",
};

function DialogIcon({
  tone = "primary",
  className,
  ...props
}: React.ComponentProps<"div"> & { tone?: DialogTone }) {
  return (
    <div
      data-slot="dialog-icon"
      aria-hidden="true"
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-8 [&_svg:not([class*='size-'])]:size-5",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

export type { DialogTone };
export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogIcon,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
