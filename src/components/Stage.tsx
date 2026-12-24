import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Insets } from '../anim/viewer';
import type { PathId } from '../data/types';
import { coverPage } from '../lib/full';
import { useAppBack } from '../lib/native';
import { StageFigure } from './StageFigure';
import './Mannequin.css';
import './Stage.css';

interface Props {
  /** what this view is, for screen readers */
  label: string;
  path?: PathId;
  /** colour of the timer and the main button (any CSS colour); the path's colour by default */
  accent?: string;
  /** Escape or the browser's own close gesture */
  onEscape: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  figure: Omit<React.ComponentProps<typeof StageFigure>, 'insets'>;
  top: ReactNode;
  /** the text and controls: under the figure on a phone, beside it on a wide screen */
  children: ReactNode;
  className?: string;
  /** a menu that lies over the view, or beside the figure where there is room */
  menu?: { title: string; open: boolean; onClose: () => void; content: ReactNode };
}

const focusMain = (d: HTMLElement | null) => d?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** The full-screen view: one exercise fills the screen, everything else stays small at the edges. */
export function Stage({ label, path, accent, onEscape, onKeyDown, figure, top, children, className = '', menu }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const topEl = useRef<HTMLElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const [insets, setInsets] = useState(NONE);
  const escape = useRef(onEscape);
  const keys = useRef(onKeyDown);
  useEffect(() => {
    escape.current = onEscape;
    keys.current = onKeyDown;
    // the button you just used may be gone (next move, menu closed): the main button takes over the focus
    const at = document.activeElement;
    if (!at || at === document.body || at === dialog.current) focusMain(dialog.current);
  });

  useLayoutEffect(() => {
    const d = dialog.current!;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    focusMain(d);
    const uncover = coverPage();
    const cancel = (e: Event) => {
      e.preventDefault();
      escape.current();
    };
    // some browsers close a dialog on a second Escape without asking first
    const closed = () => d.isConnected && !d.open && escape.current();
    const key = (e: KeyboardEvent) => keys.current?.(e);
    window.addEventListener('keydown', key);
    d.addEventListener('cancel', cancel);
    d.addEventListener('close', closed);
    return () => {
      window.removeEventListener('keydown', key);
      d.removeEventListener('cancel', cancel);
      d.removeEventListener('close', closed);
      d.close();
      uncover();
      back?.focus?.({ preventScroll: true });
    };
  }, []);

  // the figure takes the room the text leaves
  const open = menu?.open ?? false;
  useLayoutEffect(() => {
    const d = dialog.current!;
    const measure = () => {
      // offsets, not rectangles: those would include the slide-in animations
      const i = info.current!;
      const beside = i.offsetWidth < d.clientWidth * 0.72;
      const next: Insets = {
        top: topEl.current!.offsetHeight,
        bottom: beside ? 0 : d.clientHeight - i.offsetTop,
        left: beside ? i.offsetWidth : 0,
        // a menu beside the figure moves it over; one lying on top (phones) leaves it alone
        right: beside && d.clientWidth >= 1100 ? (side.current?.offsetWidth ?? 0) : 0,
      };
      setInsets((was) => (Object.keys(next).every((k) => Math.abs(was[k as keyof Insets] - next[k as keyof Insets]) < 2) ? was : next));
    };
    const ro = new ResizeObserver(measure);
    for (const el of [d, topEl.current, info.current, side.current]) if (el) ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={`stage ${className}`}
      data-path={path}
      style={{ ...(accent ? { '--stage-c': accent } : {}), '--info-h': `${insets.bottom}px`, '--info-w': `${insets.left}px` } as CSSProperties}
      aria-label={label}
    >
      <StageFigure {...figure} insets={insets} />
      <div className="stage__shade" aria-hidden="true" />
      <header className="stage__top" ref={topEl}>
        {top}
      </header>
      <div className="stage__info" ref={info}>
        {children}
      </div>
      {menu?.open && (
        <>
          <div className="stage__scrim" onClick={menu.onClose} />
          <StageMenu ref={side} title={menu.title} onClose={menu.onClose}>
            {menu.content}
          </StageMenu>
        </>
      )}
    </dialog>
  );
}

function StageMenu({ ref, title, onClose, children }: { ref: React.Ref<HTMLElement>; title: string; onClose: () => void; children: ReactNode }) {
  useAppBack(onClose);
  return (
    <aside className="stage__menu" ref={ref} aria-label={title}>
      <div className="stage__menuhead">
        <h2>{title}</h2>
        <IconButton label={`Close ${title.toLowerCase()}`} icon="close" onClick={onClose} />
      </div>
      <div className="stage__menubody">{children}</div>
    </aside>
  );
}

const ICONS = {
  close: <path d="M4 4l12 12M16 4 4 16" />,
  prev: <path d="M12.5 4.5 7 10l5.5 5.5" />,
  next: <path d="M7.5 4.5 13 10l-5.5 5.5" />,
  play: <path className="is-solid" d="M6 3.8v12.4a.8.8 0 0 0 1.2.7l9.9-6.2a.8.8 0 0 0 0-1.4L7.2 3.1A.8.8 0 0 0 6 3.8Z" />,
  pause: <path className="is-solid" d="M5.5 3.5h3v13h-3zM11.5 3.5h3v13h-3z" />,
  list: <path d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01" />,
  sound: <path d="M3 7.8v4.4h2.8L10 15.7V4.3L5.8 7.8H3ZM13 7.4a3.6 3.6 0 0 1 0 5.2M15.3 5.2a6.8 6.8 0 0 1 0 9.6" />,
  mute: <path d="M3 7.8v4.4h2.8L10 15.7V4.3L5.8 7.8H3ZM13.2 7.8l4 4.4M17.2 7.8l-4 4.4" />,
  full: <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" />,
} as const;
export type IconName = keyof typeof ICONS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
    {ICONS[name]}
  </svg>
);

interface IconButtonProps extends Omit<React.ComponentProps<'button'>, 'children'> {
  label: string;
  icon: IconName;
}
export function IconButton({ label, icon, className = '', ...rest }: IconButtonProps) {
  return (
    <button type="button" className={`iconbtn ${className}`} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
