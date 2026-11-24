"use client";

import { buttonVariants } from "@/components/ui/button";
import { Mail, Sparkles } from "lucide-react";
import { SALES_EMAIL } from "@/lib/constants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Nothing is locked any more: Premium lifts the free plan's row allowances.
// The exact numbers come from the API, so they are not repeated here.
const PERKS = [
  "An unlimited asset register",
  "Unlimited breakdown and rejection logging",
  "Unlimited PPC entries behind the OEE numbers",
];

export function UpgradeDialog({ open, onOpenChange }: any) {
  const subject = encodeURIComponent("OPMAX Premium upgrade");
  const body = encodeURIComponent(
    "Hello,\n\nI'd like to upgrade my OPMAX account to Premium.\n\nUser ID:\nPlant:\n\nThanks",
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <span
            className="grid size-10 place-items-center rounded-sm bg-brand-soft text-brand"
            aria-hidden="true"
          >
            <Sparkles size={20} strokeWidth={1.8} />
          </span>
          <DialogTitle>Upgrade to Premium</DialogTitle>
          <DialogDescription>
            Your account is on the free tier. Every page is open to you — only
            how much you can record is capped. Premium lifts that:
          </DialogDescription>
        </DialogHeader>

        <ul className="mt-4 grid gap-2 text-sm text-ink-2">
          {PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2">
              <span
                className="mt-[7px] size-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              {perk}
            </li>
          ))}
        </ul>

        <p className="mt-4 text-sm text-muted">
          Write to{" "}
          <a
            href={`mailto:${SALES_EMAIL}`}
            className={buttonVariants({ variant: "link", size: "inline" })}
          >
            {SALES_EMAIL}
          </a>{" "}
          and we’ll turn Premium on for your account.
        </p>

        <DialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={buttonVariants({ variant: "secondary" })}
          >
            Maybe later
          </button>
          <a
            href={`mailto:${SALES_EMAIL}?subject=${subject}&body=${body}`}
            className={buttonVariants()}
          >
            <Mail size={16} strokeWidth={1.8} aria-hidden="true" />
            Email us
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
