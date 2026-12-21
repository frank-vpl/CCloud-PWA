"use client";

import { useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleEllipsis,
  Expand,
  Info,
  ListVideo,
  Play,
} from "lucide-react";
import {
  facts,
  isMovie,
  key,
  kind,
  nameOf,
  story,
  trailer,
  unique,
  type Film,
} from "../lib/model";
import { useCatalog } from "../lib/client";
import {
  useShell,
  featured,
  initial,
  Artwork,
  Bolt,
  Save,
  Rating,
  Shelf,
  Notice,
} from "./shared";

export function Hero({
  items,
  detail = false,
}: {
  items: Film[];
  detail?: boolean;
}) {
  const { select, open } = useShell();
  const [index, set] = useState(0);
  const current = index % items.length,
    f = items[current];
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const guard = useRef(false);
  const many = items.length > 1;
  const change = (x: number) =>
    set((current + x + items.length) % items.length);
  const choose = () => {
    if (!isMovie(f)) {
      if (detail)
        document.getElementById("seasons")?.scrollIntoView({ block: "start" });
      else select({ film: f });
    } else open({ type: "sources", film: f });
  };
  const showPoster = () => open({ type: "poster", film: f });
  const synopsis = story(f.description);
  const name = nameOf(f);
  return (
    <section
      className={"hero" + (detail ? " detailHero" : "")}
      aria-label={detail ? "اطلاعات عنوان" : "پیشنهادهای سی‌کلاد"}
      onTouchStart={(e) => {
        guard.current = false;
        const t = e.touches[0];
        swipe.current =
          many && e.touches.length === 1
            ? { x: t.clientX, y: t.clientY }
            : null;
      }}
      onTouchCancel={() => {
        swipe.current = null;
      }}
      onTouchEnd={(e) => {
        if (!swipe.current) return;
        const t = e.changedTouches[0],
          dx = t.clientX - swipe.current.x,
          dy = t.clientY - swipe.current.y;
        swipe.current = null;
        if (
          Math.abs(dx) > Math.min(46, e.currentTarget.offsetWidth * 0.14) &&
          Math.abs(dx) > Math.abs(dy) * 1.25
        ) {
          change(dx > 0 ? 1 : -1);
          guard.current = true;
          window.setTimeout(() => {
            guard.current = false;
          }, 400);
        }
      }}
      onClickCapture={(e) => {
        if (guard.current) {
          e.preventDefault();
          e.stopPropagation();
          guard.current = false;
        }
      }}
      onKeyDown={(e) => {
        if (many && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          change(e.key === "ArrowRight" ? -1 : 1);
        }
      }}
    >
      <div className="heroArt" key={key(f)}>
        <Artwork film={f} hero priority />
      </div>
      <div className="scrim" />
      {detail ? (
        <button
          aria-label="مشاهدهٔ تصویر"
          className="hitPoster"
          onClick={showPoster}
        >
          <span className="glass iconbutton">
            <Expand size={20} />
          </span>
        </button>
      ) : (
        <>
          <div aria-hidden className="hitLeft" onClick={() => change(1)} />
          <div aria-hidden className="hitRight" onClick={() => change(-1)} />
        </>
      )}
      <div className="heroLabel">
        <Bolt />
        {detail ? kind(f) : "پیشنهاد سی‌کلاد"}
      </div>
      <div className="heroInfo">
        <div key={key(f)} className="intro" aria-live="polite">
          {f.title !== name && (
            <div className="original" dir="ltr">
              {f.title}
            </div>
          )}
          <h1 className={name.length > 27 ? "long" : ""} dir="auto">
            {name}
          </h1>
          <div className="facts">
            <Rating n={f.imdb} />
            {facts(f)
              .slice(0, 4)
              .map((text, i) => (
                <span className="fact" key={i}>
                  {text}
                </span>
              ))}
          </div>
          {!detail && synopsis && <p>{synopsis}</p>}
        </div>
        <div className="heroActions">
          <button className="btn primary" onClick={choose}>
            {isMovie(f) ? (
              <Play size={19} fill="currentColor" />
            ) : (
              <ListVideo size={21} />
            )}
            {isMovie(f) ? "پخش در پلیر" : "قسمت‌ها"}
          </button>
          {!detail && (
            <button className="btn glass" onClick={() => select({ film: f })}>
              <Info size={20} />
              جزئیات
            </button>
          )}
          {detail && f.sources.some(trailer) && (
            <button
              className="btn glass"
              onClick={() =>
                open({
                  type: "sources",
                  film: { ...f, sources: f.sources.filter(trailer) },
                })
              }
            >
              <CircleEllipsis size={20} />
              تیزر
            </button>
          )}
          <Save film={f} large />
        </div>
      </div>
      {many && (
        <div className="paginator">
          <button
            className="arrow"
            aria-label="پیشنهاد قبلی"
            onClick={() => change(-1)}
          >
            <ChevronRight size={20} />
          </button>
          <div className="dots">
            {items.map((item, i) => (
              <button
                key={key(item)}
                aria-label={nameOf(item)}
                aria-current={current === i}
                onClick={() => set(i)}
              >
                <span />
              </button>
            ))}
          </div>
          <button
            className="arrow"
            aria-label="پیشنهاد بعدی"
            onClick={() => change(1)}
          >
            <ChevronLeft size={20} />
          </button>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const { go, revision, data } = useShell();
  const movies = useCatalog(
    { view: "movies", id: 0, order: "created", page: 0 },
    revision,
  );
  const popular = useCatalog(
    { view: "popular", id: 0, order: "created", page: 0 },
    revision,
  );
  const series = useCatalog(
    { view: "series", id: 0, order: "created", page: 0 },
    revision,
  );
  const first = movies.data?.films ?? initial.movies,
    second = series.data?.films ?? initial.series;
  const highlights = unique(
    [...(popular.data?.films ?? []), ...featured, ...first],
    key,
  ).slice(0, 8);
  return (
    <main className="homePage">
      <nav className="chips" aria-label="مرور فهرست">
        <button onClick={() => go("movies")}>فیلم‌ها</button>
        <button onClick={() => go("series")}>سریال‌ها</button>
        <button onClick={() => go("countries")}>کشورها</button>
      </nav>
      <Hero items={highlights} />
      <div className="shelves">
        {movies.state === "error" && <Notice r={movies} />}
        <Shelf
          title="اخیراً دیده‌شده"
          tab="history"
          items={unique(
            data.recent.map((v) => v.film),
            key,
          ).slice(0, 12)}
        />
        <Shelf
          title="تازه‌ترین فیلم‌ها"
          tab="movies"
          items={first.slice(0, 16)}
        />
        {series.state === "error" && <Notice r={series} />}
        <Shelf
          title="تازه‌ترین سریال‌ها"
          tab="series"
          items={second.slice(0, 16)}
        />
        <Shelf
          title="فهرست من"
          tab="favorites"
          items={data.saved.slice(0, 14)}
        />
      </div>
    </main>
  );
}
