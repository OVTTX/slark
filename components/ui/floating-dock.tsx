"use client";

import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { PanelBottomClose } from "lucide-react";
import {
  AnimatePresence,
  MotionValue,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { useSlarkReducedMotion } from "../hooks/use-slark-reduced-motion";

export type FloatingDockItem =
  | {
      id?: string;
      divider: true;
    }
  | {
      id?: string;
      divider?: false;
      title: string;
      icon: ReactNode;
      href?: string;
      to?: string;
      end?: boolean;
      onClick?: () => void;
      disabled?: boolean;
      external?: boolean;
      itemClassName?: string;
      activeClassName?: string;
      noIconScale?: boolean;
    };

export const FloatingDock = ({
  items,
  desktopClassName,
  mobileClassName,
  showMobile = true,
  compact = false,
}: {
  items: FloatingDockItem[];
  desktopClassName?: string;
  mobileClassName?: string;
  showMobile?: boolean;
  compact?: boolean;
}) => {
  return (
    <>
      <FloatingDockDesktop
        items={items}
        className={desktopClassName}
        compact={compact}
      />
      {showMobile && (
        <FloatingDockMobile items={items} className={mobileClassName} />
      )}
    </>
  );
};

export const FloatingDockMobile = ({
  items,
  className,
}: {
  items: FloatingDockItem[];
  className?: string;
}) => {
  const [open, setOpen] = useState(false);
  const actionItems = items.filter(
    (item): item is Exclude<FloatingDockItem, { divider: true }> =>
      !("divider" in item && item.divider),
  );

  return (
    <div className={cn("relative block md:hidden", className)}>
      <AnimatePresence>
        {open && (
          <motion.div
            layoutId="floating-dock-nav"
            className="absolute inset-x-0 bottom-full mb-2 flex flex-col gap-2"
          >
            {actionItems.map((item, idx) => {
              const content = (
                <div className="h-4 w-4 flex items-center justify-center">
                  {item.icon}
                </div>
              );
              const sharedClass = cn(
                "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-xl border border-white/15 text-white",
                item.itemClassName,
              );

              return (
                <motion.div
                  key={item.id || item.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: 10,
                    transition: { delay: idx * 0.04 },
                  }}
                  transition={{ delay: (actionItems.length - 1 - idx) * 0.04 }}
                >
                  {item.to ? (
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setOpen(false)}
                      aria-label={item.title}
                      className={sharedClass}
                    >
                      {content}
                    </NavLink>
                  ) : item.onClick ? (
                    <button
                      type="button"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(false);
                        item.onClick?.();
                      }}
                      aria-label={item.title}
                      className={sharedClass}
                    >
                      {content}
                    </button>
                  ) : (
                    <a
                      href={item.href || "#"}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      aria-label={item.title}
                      className={sharedClass}
                    >
                      {content}
                    </a>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Fechar dock" : "Abrir dock"}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-xl border border-white/15 text-white"
      >
        <PanelBottomClose className="h-5 w-5" />
      </button>
    </div>
  );
};

export const FloatingDockDesktop = ({
  items,
  className,
  compact = false,
}: {
  items: FloatingDockItem[];
  className?: string;
  compact?: boolean;
}) => {
  const mouseX = useMotionValue(Infinity);
  const reducedMotion = useSlarkReducedMotion();

  return (
    <motion.div
      onMouseMove={(e) => {
        if (!reducedMotion) mouseX.set(e.clientX);
      }}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={cn(
        "slark-dock slark-floating-dock mx-auto hidden h-16 items-end rounded-full px-3.5 pb-3 sm:flex overflow-visible",
        compact ? "gap-1.5" : "gap-2.5",
        className,
      )}
    >
      {items.map((item, idx) =>
        "divider" in item && item.divider ? (
          <div
            key={item.id || `divider-${idx}`}
            aria-hidden="true"
            className="slark-dock-divider w-px h-7 self-center mx-1 shrink-0 rounded-full"
          />
        ) : (
          <IconContainer
            mouseX={mouseX}
            reducedMotion={reducedMotion}
            compact={compact}
            key={item.id || item.to || item.title}
            {...item}
          />
        ),
      )}
    </motion.div>
  );
};

function IconContainer({
  mouseX,
  reducedMotion,
  compact,
  title,
  icon,
  href,
  to,
  end,
  onClick,
  disabled,
  external,
  itemClassName,
  activeClassName,
  noIconScale,
}: Exclude<FloatingDockItem, { divider: true }> & {
  mouseX: MotionValue<number>;
  reducedMotion: boolean;
  compact: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const distance = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return val - bounds.x - bounds.width / 2;
  });

  const baseSize = compact ? 36 : 40;
  const maxSize = compact ? 60 : 68;
  const baseIcon = compact ? 18 : 20;
  const maxIcon = compact ? 30 : 34;

  const widthTransform = useTransform(
    distance,
    [-140, 0, 140],
    [baseSize, maxSize, baseSize],
  );
  const heightTransform = useTransform(
    distance,
    [-140, 0, 140],
    [baseSize, maxSize, baseSize],
  );
  const widthTransformIcon = useTransform(
    distance,
    [-140, 0, 140],
    [baseIcon, maxIcon, baseIcon],
  );
  const heightTransformIcon = useTransform(
    distance,
    [-140, 0, 140],
    [baseIcon, maxIcon, baseIcon],
  );

  const springConfig = { mass: 0.1, stiffness: 165, damping: 14 };
  const width = useSpring(widthTransform, springConfig);
  const height = useSpring(heightTransform, springConfig);
  const widthIcon = useSpring(widthTransformIcon, springConfig);
  const heightIcon = useSpring(heightTransformIcon, springConfig);

  const [hovered, setHovered] = useState(false);

  const renderOrb = (isActive = false) => (
    <motion.div
      ref={ref}
      style={
        reducedMotion
          ? { width: baseSize, height: baseSize }
          : { width, height }
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-active={isActive ? "true" : undefined}
      className={cn(
        "slark-floating-dock-item relative flex aspect-square items-center justify-center rounded-full border transition-colors",
        isActive && "slark-floating-dock-item-active",
        disabled && "opacity-45",
        itemClassName,
        isActive && activeClassName,
      )}
    >
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 8, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 3, x: "-50%" }}
            transition={{ duration: 0.15 }}
            className="slark-floating-dock-tooltip pointer-events-none absolute -top-9 left-1/2 z-50 w-fit rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shadow-lg"
          >
            {title}
          </motion.div>
        )}
      </AnimatePresence>
      {noIconScale ? (
        <div className="h-full w-full flex items-center justify-center rounded-full overflow-hidden">
          {icon}
        </div>
      ) : (
        <motion.div
          style={
            reducedMotion
              ? { width: baseIcon, height: baseIcon }
              : { width: widthIcon, height: heightIcon }
          }
          className="flex items-center justify-center [&>svg]:h-full [&>svg]:w-full [&>img]:h-full [&>img]:w-full"
        >
          {icon}
        </motion.div>
      )}
      {isActive && (
        <span
          aria-hidden="true"
          className="slark-floating-dock-dot absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full"
        />
      )}
    </motion.div>
  );

  if (to) {
    return (
      <NavLink
        to={to}
        end={end}
        aria-label={title}
        className="focus-visible:outline-none rounded-full"
      >
        {({ isActive }) => renderOrb(isActive)}
      </NavLink>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={title}
        className="focus-visible:outline-none rounded-full"
      >
        {renderOrb(false)}
      </button>
    );
  }

  return (
    <a
      href={href || "#"}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={title}
      className="focus-visible:outline-none rounded-full"
    >
      {renderOrb(false)}
    </a>
  );
}

export default FloatingDock;
