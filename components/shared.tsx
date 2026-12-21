"use client";
import { artPath } from "../lib/art";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy as CopySymbol,
  Heart,
  ImageOff,
  LoaderCircle,
  RotateCw,
  Star,
  X,
} from "lucide-react";
import {
  fa,
  films,
  key,
  nameOf,
  type Film,
  type Action,
  type Source,
  type Episode,
} from "../lib/model";
import { type Library, type Prefs, type Result } from "../lib/client";
import seed from "../lib/start.json";

export type Tab =
  | "home"
  | "movies"
  | "series"
  | "countries"
  | "search"
  | "favorites"
  | "history"
  | "downloads"
  | "settings";
export const titles: Record<Tab, string> = {
  home: "خانه",
  movies: "فیلم‌ها",
  series: "سریال‌ها",
  countries: "کشورها",
  search: "جست‌وجو",
  favorites: "فهرست من",
  history: "تاریخچه",
  downloads: "دانلودها",
  settings: "تنظیمات",
};
export type Selection = { film: Film; season?: number; episode?: number };
export type Layer =
  | { type: "direct" | "install" }
  | { type: "poster"; film: Film }
  | {
      type: "sources";
      film: Film;
      ep?: Episode;
      season?: number;
      episode?: number;
    }
  | { type: "description"; film: Film };
export const featured = films(seed.editor);
export const initial = {
  movies: films(seed.movies),
  series: films(seed.series),
};
const images = seed.poster as Record<string, string>;
export const spotlight = (film: Film) =>
  featured.find((f) => key(f) === key(f) && film.title === f.title);
export type Shell = {
  tab: Tab;
  go: (tab: Tab) => void;
  select: (sel: Selection) => void;
  back: () => void;
  open: (layer: Layer) => void;
  say: (value: string) => void;
  toast: string;
  copy: (value: string) => Promise<void>;
  revision: number;
  reload: () => void;
  data: Library;
  setData: Dispatch<SetStateAction<Library>>;
  toggle: (f: Film) => void;
  liked: (f: Film) => boolean;
  prefs: Prefs;
  setPrefs: Dispatch<SetStateAction<Prefs>>;
  record: (action: Action, sel: Selection, label: string, s: Source) => void;
};
export const Store = createContext<Shell | null>(null);
export function useShell() {
  return useContext(Store)!;
}
export function Bolt() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="38"
      viewBox="17 8 62 81"
      className="bolt"
    >
      <path
        fill="#fa1031"
        d="M45 15C50 8 58 11 58 19V41H68C75 41 76 48 72 53L50 82C45 89 37 86 37 78V56H27C20 56 19 49 23 44Z"
      />
      <path fill="#ae001c" d="M37 56L58 41L48 56Z" />
    </svg>
  );
}
export function Artwork({
  film,
  hero = false,
  full = false,
  priority = false,
}: {
  film: Film;
  hero?: boolean;
  full?: boolean;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [broken, setBroken] = useState(false);
  const special = spotlight(film);
  const local = special ? "/images/" + film.id : "";
  const original = film.image || film.cover;
  const portrait =
    local && hero ? local + "-small.webp" : images[original] || original;
  const landscape = local ? local + "-wide.webp" : film.cover || original;
  // Full-screen detail view shows the original main poster, not the cropped cover.
  const primary = full ? images[original] || original : portrait;
  const url = failed
    ? primary.startsWith("https:")
      ? primary
      : original
    : artPath(primary);
  if (broken || !url || !/^(https:\/\/|\/api\/art\?|\/images\/)/.test(url))
    return (
      <span className="noart">
        <ImageOff />
        {nameOf(film)}
      </span>
    );
  return (
    <picture className="art">
      {hero && !failed && (
        <source media="(min-width: 760px)" srcSet={artPath(landscape)} />
      )}
      <img
        alt={nameOf(film)}
        src={url}
        draggable={false}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => (failed ? setBroken(true) : setFailed(true))}
      />
    </picture>
  );
}
export function Rating({ n }: { n: number }) {
  return n > 0 ? (
    <span className="score" dir="ltr">
      <Star size={14} fill="currentColor" />
      {n.toFixed(1)}
    </span>
  ) : null;
}
export function Save({ film, large = false }: { film: Film; large?: boolean }) {
  const { liked, toggle } = useShell(),
    yes = liked(film);
  return (
    <button
      aria-pressed={yes}
      aria-label={
        (yes ? "حذف از فهرست من، " : "افزودن به فهرست من، ") + nameOf(film)
      }
      onClick={() => toggle(film)}
      className={
        "heart " + (large ? "glass iconbutton big" : "") + (yes ? " liked" : "")
      }
    >
      <Heart fill={yes ? "currentColor" : "none"} />
    </button>
  );
}
export function Poster({ film }: { film: Film }) {
  const { select } = useShell();
  return (
    <article className="poster">
      <button
        className="tile"
        onClick={() => select({ film })}
        aria-label={"جزئیات " + nameOf(film)}
      >
        <span className="cover">
          <Artwork film={film} />
          <Rating n={film.imdb} />
        </span>
        <b dir="auto">{nameOf(film)}</b>
        <span className="meta">
          {[film.year ? fa(film.year) : "", film.genres[0]?.title]
            .filter(Boolean)
            .join("  ·  ")}
        </span>
      </button>
      <Save film={film} />
    </article>
  );
}
export function Grid({ items }: { items: Film[] }) {
  return (
    <div className="grid">
      {items.map((f) => (
        <Poster key={key(f)} film={f} />
      ))}
    </div>
  );
}
const railScroll = new Map<string, number>();
export function Shelf({
  title,
  tab,
  items,
}: {
  title: string;
  tab: Tab;
  items: Film[];
}) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = rail.current;
    if (!r) return;
    const saved = railScroll.get(title) || 0;
    r.scrollLeft = saved;
    requestAnimationFrame(() => {
      r.scrollLeft = saved;
    });
  }, [items, title]);
  const { go } = useShell();
  const slide = (sign: number) => {
    const r = rail.current;
    if (r)
      r.scrollBy({
        left: sign * r.clientWidth * 0.82,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  };
  if (!items.length) return null;
  return (
    <section className="shelf">
      <div className="sectionHeading">
        <h2>{title}</h2>
        <button className="all" onClick={() => go(tab)}>
          نمایش همه <ChevronLeft size={17} />
        </button>
      </div>
      <div className="railWrap">
        <div
          className="rail"
          ref={rail}
          onScroll={(e) => railScroll.set(title, e.currentTarget.scrollLeft)}
        >
          {items.map((f) => (
            <Poster key={key(f)} film={f} />
          ))}
        </div>
        <button
          className="railMove right"
          onClick={() => slide(1)}
          aria-label={"بازگشت در " + title}
        >
          <ChevronRight />
        </button>
        <button
          className="railMove left"
          onClick={() => slide(-1)}
          aria-label={"جلو رفتن در " + title}
        >
          <ChevronLeft />
        </button>
      </div>
    </section>
  );
}
export function Notice({ r, children }: { r: Result; children?: ReactNode }) {
  if (r.state === "loading" || r.state === "retrying")
    return (
      <div role="status" className="status">
        <LoaderCircle className="spin" />
        {r.state === "retrying" ? "در حال اتصال دوباره…" : "در حال دریافت…"}
      </div>
    );
  if (r.state === "error")
    return (
      <div className="status" role="alert">
        <CircleAlert />
        اتصال به فهرست برقرار نشد.
        <button className="textbtn" onClick={r.retry}>
          <RotateCw />
          تلاش دوباره
        </button>
      </div>
    );
  if (r.state === "invalid")
    return <div className="status">عبارت جست‌وجو را تغییر بده.</div>;
  return <>{children}</>;
}
export function Empty({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="empty">
      {icon}
      <p>{children}</p>
    </div>
  );
}
export function Copy({
  text,
  label = "کپی لینک",
  word = false,
  toast = "لینک دانلود کپی شد",
}: {
  text: string;
  label?: string;
  word?: boolean;
  toast?: string;
}) {
  const { copy, say } = useShell();
  const [ok, set] = useState(false);
  return (
    <button
      className={word ? "btn quiet" : "iconbutton quiet"}
      aria-label={label}
      onClick={async () => {
        try {
          await copy(text);
          say(toast);
          set(true);
          setTimeout(() => set(false), 1650);
        } catch {}
      }}
    >
      {ok ? <Check /> : <CopyIcon />}
      {word && label}
    </button>
  );
}
function CopyIcon() {
  return <CopySymbol size={20} />;
}

export function Sheet({
  title,
  children,
  close,
  viewer = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  viewer?: boolean;
}) {
  const { toast } = useShell();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      className={viewer ? "viewer" : "sheet"}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheetContent">
        <div className="sheetTop">
          <h2>{title}</h2>
          <button
            className="iconbutton quiet"
            aria-label="بستن"
            onClick={close}
          >
            <X size={21} />
          </button>
        </div>
        <div className="sheetBody">{children}</div>
        {toast && (
          <div className="toast sheetToast" role="status">
            <Check size={18} />
            {toast}
          </div>
        )}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({
  icon,
  title,
  text,
  okLabel,
  cancelLabel = "نه، برگرد",
  onOk,
  onCancel,
}: {
  icon: string;
  title: string;
  text: string;
  okLabel: string;
  cancelLabel?: string;
  onOk: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="confirmBackdrop" role="presentation" onClick={onCancel}>
      <div
        className="confirmCard"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirmIcon" aria-hidden="true">
          {icon}
        </div>
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="confirmActions">
          <button className="confirmStay" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button className="confirmLeave" onClick={onOk}>
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PlayerInstallList({
  players,
}: {
  players: {
    name: string;
    note: string;
    sources: { label: string; url: string }[];
  }[];
}) {
  const [picked, setPicked] = useState<(typeof players)[number] | null>(null);
  return (
    <>
      <div className="playerInstallList">
        {players.map((p) => (
          <button key={p.name} onClick={() => setPicked(p)}>
            <b>نصب {p.name}</b>
          </button>
        ))}
      </div>
      {picked && (
        <div
          className="confirmBackdrop"
          role="presentation"
          onClick={() => setPicked(null)}
        >
          <div
            className="confirmCard"
            role="dialog"
            aria-modal="true"
            aria-label={"نصب " + picked.name}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirmIcon" aria-hidden="true">
              ▶️
            </div>
            <h3>{picked.name} را از کجا نصب می‌کنی؟</h3>
            <div className="playerInstallList">
              {picked.sources.map((s) => (
                <a key={s.label} href={s.url} target="_blank" rel="noreferrer">
                  <b>{s.label}</b>
                  <small>{picked.name}</small>
                </a>
              ))}
            </div>
            <div className="confirmActions">
              <button className="confirmStay" onClick={() => setPicked(null)}>
                برگرد
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
