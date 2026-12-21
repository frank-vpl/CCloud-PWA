"use client";
import { artPath } from "../lib/art";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Film as Movie,
  Globe2,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { fa, type Tag } from "../lib/model";
import { type Order, type Query } from "../lib/request";
import { useCatalog, usePages } from "../lib/client";
import { Grid, Notice, Empty, useShell } from "./shared";

const sort: Record<Order, string> = {
  created: "تازه‌ترین",
  year: "سال ساخت",
  imdb: "امتیاز IMDb",
};
function Pages({ q }: { q: Query }) {
  const { revision } = useShell();
  const { result, items, tail } = usePages(q, revision);
  return (
    <>
      <Grid items={items} />
      <div ref={tail} className="sentinel" />
      <Notice r={result}>
        {!items.length && (
          <Empty icon={<Movie />}>موردی پیدا نشد. فیلترها را تغییر بده.</Empty>
        )}
      </Notice>
    </>
  );
}
export function Browse({ view }: { view: "movies" | "series" | "countries" }) {
  const { revision } = useShell();
  const [genre, setGenre] = useState(0);
  const [order, setOrder] = useState<Order>("created");
  const [country, select] = useState<Tag | null>(null);
  const countries = view === "countries";
  const filter = useCatalog(
    { view: countries ? "countries" : "genres" },
    revision,
  );
  const [term, set] = useState("");
  const tags = filter.data?.tags || [];
  if (countries && !country) {
    const list = tags.filter((v) =>
      v.title.toLowerCase().includes(term.trim().toLowerCase()),
    );
    return (
      <>
        <div className="searchInput">
          <Search size={20} />
          <input
            aria-label="جست‌وجوی کشور"
            placeholder="نام کشور را بنویس"
            value={term}
            onChange={(e) => set(e.target.value)}
          />
        </div>
        <Notice r={filter}>
          <div className="countries">
            {list.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  select(t);
                  window.scrollTo(0, 0);
                }}
              >
                {t.image.startsWith("https:") ? (
                  <img
                    loading="lazy"
                    alt=""
                    src={artPath(t.image)}
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                ) : (
                  <Globe2 />
                )}
                {t.title}
                <ChevronLeft size={17} />
              </button>
            ))}
          </div>
          {!list.length && <Empty icon={<Globe2 />}>کشوری پیدا نشد.</Empty>}
        </Notice>
      </>
    );
  }
  const query: Query = {
    view: countries ? "country" : (view as "movies" | "series"),
    id: country?.id || genre,
    order,
  };
  return (
    <>
      <div className="tools">
        {country ? (
          <button className="btn quiet" onClick={() => select(null)}>
            <Globe2 size={19} />
            {country.title}
            <X size={15} />
          </button>
        ) : (
          <label className="dropdown">
            <SlidersHorizontal size={17} />
            <select
              aria-label="ژانر"
              value={genre}
              onChange={(e) => setGenre(+e.target.value)}
            >
              <option value="0">همهٔ ژانرها</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
        )}
        <label className="dropdown">
          <select
            aria-label="ترتیب"
            value={order}
            onChange={(e) => setOrder(e.target.value as Order)}
          >
            {Object.entries(sort).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
      </div>
      {filter.state === "error" && <Notice r={filter} />}
      <Pages key={JSON.stringify(query) + revision} q={query} />
    </>
  );
}
function Popular() {
  const { revision } = useShell();
  return (
    <>
      <h2 className="subtitle">🔥 پردانلودهای سی‌کلاد</h2>
      <Pages key={"popular" + revision} q={{ view: "popular" }} />
    </>
  );
}
export function SearchView() {
  const [raw, set] = useState("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState(0);
  const { revision } = useShell();
  useEffect(() => {
    const t = setTimeout(() => setQ(raw.trim()), 400);
    return () => clearTimeout(t);
  }, [raw]);
  const r = useCatalog(q ? { view: "search", q } : null, revision);
  const results = (r.data?.films || []).filter(
    (f) => !scope || (scope === 1) === (f.type === "movie"),
  );
  return (
    <>
      <form
        role="search"
        className="searchInput"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(raw.trim());
          (document.activeElement as HTMLElement)?.blur();
        }}
      >
        <Search />
        <input
          autoFocus
          aria-label="جست‌وجو"
          type="search"
          enterKeyHint="search"
          dir="auto"
          placeholder="نام فیلم یا سریال"
          maxLength={150}
          value={raw}
          onChange={(e) => set(e.target.value)}
        />
        {raw && (
          <button
            type="button"
            className="iconbutton"
            aria-label="پاک کردن جست‌وجو"
            onClick={() => {
              set("");
              setQ("");
            }}
          >
            <X size={18} />
          </button>
        )}
      </form>
      {q ? (
        <>
          <div className="filters">
            {["همه", "فیلم", "سریال"].map((s, i) => (
              <button
                className={"chip" + (scope === i ? " active" : "")}
                key={s}
                onClick={() => setScope(i)}
              >
                {scope === i && <Check size={15} />}
                {s}
              </button>
            ))}
            {r.state === "ready" && <small>{fa(results.length)} نتیجه</small>}
          </div>
          <Notice r={r}>
            {results.length ? (
              <Grid items={results} />
            ) : (
              <Empty icon={<SearchX />}>نتیجه‌ای برای «{q}» پیدا نشد.</Empty>
            )}
          </Notice>
        </>
      ) : (
        <Popular />
      )}
    </>
  );
}
