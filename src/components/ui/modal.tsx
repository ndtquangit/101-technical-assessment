"use client";

import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  BUTTON_SIZE,
  BUTTON_TYPE,
  BUTTON_VARIANT,
  DRAWER_ANIMATION,
} from "@/config/ui";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  closeLabel: string;
  children: ReactNode;
  onClose: () => void;
}

export function Modal({
  open,
  title,
  description,
  closeLabel,
  children,
  onClose,
}: ModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(open);

  useEffect(() => {
    let mountFrameId: number | undefined;
    let visibleFrameId: number | undefined;
    let closeTimerId: ReturnType<typeof setTimeout> | undefined;

    if (open) {
      mountFrameId = window.requestAnimationFrame(() => {
        setMounted(true);
        visibleFrameId = window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      visibleFrameId = window.requestAnimationFrame(() => {
        setVisible(false);
        closeTimerId = setTimeout(() => {
          setMounted(false);
        }, DRAWER_ANIMATION.DURATION_MS);
      });
    }

    return () => {
      if (mountFrameId) {
        window.cancelAnimationFrame(mountFrameId);
      }
      if (visibleFrameId) {
        window.cancelAnimationFrame(visibleFrameId);
      }
      if (closeTimerId) {
        clearTimeout(closeTimerId);
      }
    };
  }, [open]);

  if (!mounted) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type={BUTTON_TYPE.BUTTON}
        aria-label={closeLabel}
        className={cn(
          "absolute inset-0 bg-foreground/30 opacity-0 transition-opacity ease-out",
          visible && "opacity-100"
        )}
        style={{ transitionDuration: `${DRAWER_ANIMATION.DURATION_MS}ms` }}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-lg bg-background shadow-xl transition-all ease-out sm:rounded-lg",
          "translate-y-4 opacity-0 sm:translate-y-2",
          visible && "translate-y-0 opacity-100"
        )}
        style={{ transitionDuration: `${DRAWER_ANIMATION.DURATION_MS}ms` }}
      >
        <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-normal"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <Button
            type={BUTTON_TYPE.BUTTON}
            variant={BUTTON_VARIANT.GHOST}
            size={BUTTON_SIZE.ICON}
            className="rounded-lg"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
