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

type DrawerSide = "left" | "right";

interface DrawerProps {
  open: boolean;
  title: string;
  description?: string;
  closeLabel: string;
  children: ReactNode;
  onClose: () => void;
  side?: DrawerSide;
  headerActions?: ReactNode;
  wide?: boolean;
}

export function Drawer({
  open,
  title,
  description,
  closeLabel,
  children,
  onClose,
  side = "right",
  headerActions,
  wide = false,
}: DrawerProps) {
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

  const isLeft = side === "left";

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex",
        isLeft ? "justify-start" : "justify-end"
      )}
    >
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
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative z-10 flex h-full flex-col overflow-hidden bg-background shadow-xl transition-transform ease-out",
          isLeft ? "-translate-x-full border-r" : "translate-x-full border-l",
          wide
            ? cn(
                "w-full max-w-3xl",
                isLeft
                  ? "sm:w-[min(360px,calc(100vw-48px))]"
                  : "sm:w-[min(760px,calc(100vw-48px))]"
              )
            : isLeft
              ? "w-[min(320px,calc(100vw-48px))]"
              : "w-[min(420px,calc(100vw-48px))]",
          visible && "translate-x-0"
        )}
        style={{ transitionDuration: `${DRAWER_ANIMATION.DURATION_MS}ms` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-normal"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {headerActions || <Button
              type={BUTTON_TYPE.BUTTON}
              variant={BUTTON_VARIANT.GHOST}
              size={BUTTON_SIZE.ICON}
              className="rounded-lg"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X aria-hidden="true" />
            </Button>}
            
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  );
}
