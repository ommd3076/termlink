import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Icon, type IconName } from './Icon';
import { firstEnabled, isMenuNavKey, lastEnabled, nextIndex, placeMenu, type Position } from './menuNav';
import './Menu.css';

export interface MenuItem {
  kind?: 'item';
  id: string;
  label: string;
  icon?: IconName;
  /** Destructive actions use the amber tone. */
  tone?: 'default' | 'danger';
  disabled?: boolean;
  onSelect: () => void;
}

export interface MenuSeparator {
  kind: 'separator';
  id: string;
}

export type MenuEntry = MenuItem | MenuSeparator;

export interface MenuProps {
  /** Accessible name for the trigger and the menu, for example "Actions for pricing". */
  label: string;
  items: MenuEntry[];
  /** Trigger glyph. Defaults to the horizontal-dots "more" icon. */
  icon?: IconName;
  disabled?: boolean;
  className?: string;
}

function isMenuItem(entry: MenuEntry): entry is MenuItem {
  return entry.kind !== 'separator';
}

type OpenFocus = 'first' | 'last';

/**
 * Overflow menu. The trigger is an icon button with aria-haspopup="menu". The
 * menu renders in a portal, fixed to the viewport and placed under the trigger,
 * so it is never clipped by a scrolling or hidden ancestor.
 */
export function Menu({ label, items, icon = 'more', disabled = false, className }: MenuProps) {
  const reduce = useReducedMotion();
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocus = useRef<OpenFocus>('first');
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Position>({ top: 0, left: 0 });
  const [active, setActive] = useState(-1);

  const navItems = items.filter(isMenuItem);
  const enabled = navItems.map((item) => !item.disabled);
  const navIndex = new Map(navItems.map((item, i) => [item.id, i] as const));

  const anchorTo = useCallback((width: number, height: number) => {
    const trigger = triggerRef.current;
    if (!trigger) return null;
    const r = trigger.getBoundingClientRect();
    return placeMenu(
      { top: r.top, left: r.left, width: r.width, height: r.height },
      { width, height },
      { width: window.innerWidth, height: window.innerHeight },
    );
  }, []);

  const openMenu = (focus: OpenFocus) => {
    if (disabled) return;
    pendingFocus.current = focus;
    // Provisional position from the trigger; the layout effect refines it once the menu is measured.
    const provisional = anchorTo(200, 0);
    if (provisional) setPos(provisional);
    setOpen(true);
  };

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setActive(-1);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  // Measure, place and focus the first or last item before the first paint.
  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    if (menu) {
      const placed = anchorTo(menu.offsetWidth, menu.offsetHeight);
      if (placed) setPos(placed);
    }
    const target = pendingFocus.current === 'last' ? lastEnabled(enabled) : firstEnabled(enabled);
    if (target >= 0) {
      setActive(target);
      itemRefs.current[target]?.focus();
    }
    // enabled is derived from items; the trigger is the only open transition.
  }, [open, anchorTo]);

  // Outside pointer, resize and scroll all dismiss the menu.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close(true);
    };
    const dismiss = () => close(false);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', dismiss, true);
    };
  }, [open, close]);

  const choose = (item: MenuItem) => {
    if (item.disabled) return;
    setOpen(false);
    setActive(-1);
    triggerRef.current?.focus();
    item.onSelect();
  };

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      close(true);
      return;
    }
    if (isMenuNavKey(e.key)) {
      e.preventDefault();
      const next = nextIndex(active, e.key, enabled);
      if (next < 0) return;
      setActive(next);
      itemRefs.current[next]?.focus();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const item = active >= 0 ? navItems[active] : undefined;
      if (item) choose(item);
    }
  };

  const onTriggerKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openMenu(e.key === 'ArrowDown' ? 'first' : 'last');
    }
  };

  const panelMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.98 } };

  const menu = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="menu"
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          className="menu"
          style={{ top: pos.top, left: pos.left }}
          onKeyDown={onMenuKeyDown}
          initial={panelMotion.initial}
          animate={panelMotion.animate}
          exit={panelMotion.exit}
          transition={reduce ? { duration: 0 } : { duration: 0.15, ease: 'easeOut' }}
        >
          {items.map((entry) => {
            if (!isMenuItem(entry)) {
              return <div key={entry.id} role="separator" className="menu__sep" />;
            }
            const idx = navIndex.get(entry.id) ?? -1;
            const danger = entry.tone === 'danger';
            return (
              <button
                key={entry.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={entry.disabled}
                className={`menu__item${danger ? ' menu__item--danger' : ''}`}
                onFocus={() => setActive(idx)}
                onClick={() => choose(entry)}
              >
                {entry.icon && <Icon name={entry.icon} />}
                <span className="menu__label">{entry.label}</span>
              </button>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`icon-btn menu__trigger${className ? ` ${className}` : ''}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => (open ? close(true) : openMenu('first'))}
        onKeyDown={onTriggerKeyDown}
      >
        <Icon name={icon} />
      </button>
      {createPortal(menu, document.body)}
    </>
  );
}
