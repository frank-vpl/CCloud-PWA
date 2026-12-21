"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  ChevronLeft,
  CircleHelp,
  Download,
  Heart,
  History,
  Mail,
  MessageCircle,
  Paintbrush,
  PlusSquare,
  Settings2,
  TrafficCone,
  Trash2,
  X,
} from "lucide-react";
import {
  downloadManagerInstalls,
  fa,
  importFavorites,
  key,
  nameOf,
  playerInstalls,
  unique,
} from "../lib/model";
import { usePlatform } from "./Media";
import { type Prefs } from "../lib/client";
import {
  Artwork,
  Bolt,
  ConfirmDialog,
  Copy,
  Empty,
  Grid,
  PlayerInstallList,
  useShell,
} from "./shared";

export function Favorites() {
  const { data, setData, say } = useShell();
  const [askClear, setAskClear] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [term, set] = useState("");
  const shown = data.saved.filter((f) =>
    [nameOf(f), f.title]
      .join(" ")
      .toLowerCase()
      .includes(term.toLowerCase().trim()),
  );
  async function read(file: File) {
    try {
      if (file.size > 16000000) throw Error("size");
      const incoming = importFavorites(
        JSON.parse((await file.text()).replace(/^\uFEFF/, "")),
      );
      const merged = unique([...data.saved, ...incoming], key);
      setData((old) => ({
        ...old,
        saved: unique([...old.saved, ...incoming], key),
      }));
      for (const f of incoming)
        fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            film: f.botKey || (f.type === "movie" ? "m" : "s") + f.id,
            add: true,
          }),
        }).catch(() => {});
      say(fa(merged.length - data.saved.length) + " عنوان اضافه شد");
    } catch {
      say("فایل JSON معتبر با حجم کمتر از ۱۶ مگابایت انتخاب کن.");
    }
  }
  function backup() {
    const blob = new Blob([JSON.stringify(data.saved)], {
      type: "application/json",
    });
    const file = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = file;
    a.download = "CCloud-favorites.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(file), 60000);
  }
  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        accept=".json,application/json,text/plain"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void read(f);
          e.target.value = "";
        }}
      />
      <div className="tools">
        <button className="btn quiet" onClick={() => input.current?.click()}>
          <ArrowDownToLine size={17} />
          ورود فایل
        </button>
        <button
          className="btn quiet"
          disabled={!data.saved.length}
          onClick={backup}
        >
          <ArrowUpFromLine size={17} />
          خروجی
        </button>
        <button
          className="iconbutton quiet danger"
          aria-label="حذف کل فهرست"
          disabled={!data.saved.length}
          onClick={() => setAskClear(true)}
        >
          <Trash2 size={18} />
        </button>
      </div>
      {askClear && (
        <ConfirmDialog
          icon="🗑️"
          title="همهٔ علاقه‌مندی‌ها حذف شوند؟"
          text="این کار تو ربات تلگرام هم اعمال می‌شود و برگشت‌پذیر نیست."
          okLabel="آره، حذف کن"
          onCancel={() => setAskClear(false)}
          onOk={() => {
            setAskClear(false);
            setData((old) => ({ ...old, saved: [] }));
            fetch("/api/favorites", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ clear: true }),
            }).catch(() => {});
          }}
        />
      )}
      {data.saved.length > 8 && (
        <input
          className="field spaced"
          placeholder="جست‌وجو در فهرست من"
          value={term}
          onChange={(e) => set(e.target.value)}
        />
      )}
      {shown.length ? (
        <Grid items={shown} />
      ) : (
        <Empty icon={<Heart />}>
          {data.saved.length
            ? "عنوانی پیدا نشد."
            : "با لمس قلب روی هر پوستر، آن را اینجا ذخیره کن."}
        </Empty>
      )}
    </>
  );
}
export function Records({ downloads = false }: { downloads?: boolean }) {
  const { data, setData, select } = useShell();
  const category = downloads ? "downloads" : "recent";
  const [bot, setBot] = useState<
    { at: number; film: (typeof data.recent)[number]["film"] }[]
  >([]);
  const [askClear, setAskClear] = useState(false);
  useEffect(() => {
    if (downloads) return;
    fetch("/api/history", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setBot(d.films || []))
      .catch(() => {});
  }, [downloads]);
  const local = data[category];
  const seen = new Set(local.map((v) => v.film.type + ":" + v.film.id));
  const merged = [
    ...local,
    ...bot
      .filter((b) => !seen.has(b.film.type + ":" + b.film.id))
      .map((b) => ({
        id: "bot:" + b.film.type + ":" + b.film.id,
        film: b.film,
        label: "از ربات تلگرام",
        at: b.at,
        season: -1,
        episode: -1,
      })),
  ].sort((a, b) => b.at - a.at);
  const items = downloads ? local : merged;
  const [term, set] = useState("");
  const list = items.filter((v) =>
    (nameOf(v.film) + " " + v.label + " " + v.film.title)
      .toLowerCase()
      .includes(term.toLowerCase().trim()),
  );
  return (
    <>
      <p className="muted note">
        {downloads
          ? "درخواست‌های دانلود در VLC اینجا ثبت می‌شوند. وضعیت و فایل‌ها را در خود VLC ببین."
          : "سوابق پخش سایت و ربات تلگرام یکی است؛ هرچه در یکی ببینی اینجا هم هست."}
      </p>
      {!!items.length && (
        <div className="tools">
          <input
            className="field"
            placeholder="جست‌وجو"
            value={term}
            onChange={(e) => set(e.target.value)}
          />
          <button
            className="iconbutton quiet danger"
            aria-label="پاک کردن سوابق"
            onClick={() => setAskClear(true)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      )}
      {askClear && (
        <ConfirmDialog
          icon="🗑️"
          title="همهٔ موارد این بخش پاک شوند؟"
          text="سوابق تو ربات تلگرام هم پاک می‌شود و برگشت‌پذیر نیست."
          okLabel="آره، پاک کن"
          onCancel={() => setAskClear(false)}
          onOk={() => {
            setAskClear(false);
            setData((old) => ({ ...old, [category]: [] }));
            setBot([]);
            if (!downloads)
              fetch("/api/history", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ clear: true }),
              }).catch(() => {});
          }}
        />
      )}
      {list.length ? (
        <div className="visits">
          {list.map((x) => (
            <div key={x.id} className="visit">
              <button
                onClick={() =>
                  select({ film: x.film, season: x.season, episode: x.episode })
                }
              >
                <Artwork film={x.film} />
                <span>
                  <b dir="auto">{nameOf(x.film)}</b>
                  <small>{x.label}</small>
                  <small>{new Date(x.at).toLocaleDateString("fa-IR")}</small>
                </span>
              </button>
              <button
                className="iconbutton"
                aria-label="حذف از سوابق"
                onClick={() => {
                  setData((old) => ({
                    ...old,
                    [category]: old[category].filter(
                      (item) =>
                        item.film.type + ":" + item.film.id !==
                        x.film.type + ":" + x.film.id,
                    ),
                  }));
                  setBot((old) =>
                    old.filter(
                      (b) =>
                        b.film.type + ":" + b.film.id !==
                        x.film.type + ":" + x.film.id,
                    ),
                  );
                  if (!downloads)
                    fetch("/api/history", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        film:
                          x.film.botKey ||
                          (x.film.type === "movie" ? "m" : "s") + x.film.id,
                      }),
                    }).catch(() => {});
                }}
              >
                <X size={18} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={downloads ? <Download /> : <History />}>
          هنوز موردی برای نمایش نیست.
        </Empty>
      )}
    </>
  );
}
type Account = {
  uid: number;
  until: number;
  username?: string;
  name?: string;
  admin?: boolean;
  dailyUsed?: number;
  dailyLimit?: number;
  favCount?: number;
  favCapacity?: number | null;
};
function Profile() {
  const [me, setMe] = useState<Account | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/api/auth", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setMe)
      .catch(() => {});
  }, []);
  if (!me) return null;
  const active = me.until * 1000 > Date.now();
  const days = Math.ceil((me.until * 1000 - Date.now()) / 86400000);
  const until = new Intl.DateTimeFormat("fa-IR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(me.until * 1000));
  const title = me.name || (me.username ? "@" + me.username : "کاربر سی‌کلاد");
  return (
    <>
      <section className="profileCard">
        <div className="profileAvatar" aria-hidden="true">
          {title.replace("@", "").charAt(0).toUpperCase()}
        </div>
        <div className="profileInfo">
          <b dir="auto">{title}</b>
          {me.username && me.name && (
            <span className="profileUser" dir="ltr">
              @{me.username}
            </span>
          )}
          <span
            className={"profileSub" + (active || me.admin ? " active" : "")}
          >
            {me.admin
              ? "👑 مدیر · اشتراک فعال نامحدود"
              : active
                ? "👑 اشتراک فعال تا " +
                  until +
                  " (" +
                  fa(days) +
                  " روز باقی‌مانده)"
                : "اشتراک فعال نداری"}
          </span>
        </div>
        <button className="profileLogout" onClick={() => setConfirm(true)}>
          خروج
        </button>
        <div className="profileBars">
          <div className="profileBar">
            <span>
              دانلود امروز
              <b>
                {active || me.admin
                  ? "نامحدود"
                  : fa(me.dailyUsed || 0) + " از " + fa(me.dailyLimit || 0)}
              </b>
            </span>
            <div className="barTrack">
              <i
                style={{
                  width:
                    (active || me.admin
                      ? 100
                      : Math.min(
                          100,
                          ((me.dailyUsed || 0) /
                            Math.max(1, me.dailyLimit || 1)) *
                            100,
                        )) + "%",
                }}
              />
            </div>
          </div>
          <div className="profileBar">
            <span>
              علاقه‌مندی‌ها
              <b>
                {me.favCapacity == null
                  ? fa(me.favCount || 0) + " · نامحدود"
                  : fa(me.favCount || 0) + " از " + fa(me.favCapacity)}
              </b>
            </span>
            <div className="barTrack">
              <i
                style={{
                  width:
                    (me.favCapacity == null
                      ? 100
                      : Math.min(
                          100,
                          ((me.favCount || 0) / Math.max(1, me.favCapacity)) *
                            100,
                        )) + "%",
                }}
              />
            </div>
          </div>
        </div>
      </section>
      {!me.admin && (
        <a
          className="buyButton"
          href="https://t.me/CCloudTV_bot?start=buy"
          target="_blank"
          rel="noreferrer"
        >
          👑{" "}
          {active
            ? "تمدید اشتراک در ربات تلگرام"
            : "خرید اشتراک در ربات تلگرام"}
        </a>
      )}
      {confirm && (
        <div
          className="confirmBackdrop"
          role="presentation"
          onClick={() => setConfirm(false)}
        >
          <div
            className="confirmCard"
            role="alertdialog"
            aria-modal="true"
            aria-label="تأیید خروج از حساب"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirmIcon" aria-hidden="true">
              👋
            </div>
            <h3>از حسابت خارج می‌شی؟</h3>
            <p>
              برای ورود دوباره باید از ربات تلگرام کد جدید بگیری. علاقه‌مندی‌ها
              و تاریخچه‌ات روی همین دستگاه می‌مانند.
            </p>
            <div className="confirmActions">
              <button
                className="confirmStay"
                onClick={() => setConfirm(false)}
                disabled={busy}
              >
                نه، می‌مانم
              </button>
              <button
                className="confirmLeave"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await fetch("/api/auth", { method: "DELETE" }).catch(
                    () => {},
                  );
                  location.reload();
                }}
              >
                {busy ? "در حال خروج…" : "آره، خروج"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
export function Settings() {
  const { prefs, setPrefs, open, go } = useShell();
  const [askCache, setAskCache] = useState(false);
  const [askPlayers, setAskPlayers] = useState(false);
  const [askManagers, setAskManagers] = useState(false);
  const platform = usePlatform();
  const device =
    platform === "ios"
      ? "آیفون و آیپد"
      : platform === "android"
        ? "اندروید"
        : platform === "windows"
          ? "ویندوز"
          : platform === "tv"
            ? "تلویزیون"
            : "دسکتاپ";
  const change = (x: Partial<Prefs>) => setPrefs((old) => ({ ...old, ...x }));
  return (
    <div className="settings">
      <Profile />
      <h2>نمایش و پخش</h2>
      <div className="group">
        <label>
          <Paintbrush />
          ظاهر برنامه
          <select
            aria-label="ظاهر برنامه"
            value={prefs.theme}
            onChange={(e) =>
              change({ theme: e.target.value as Prefs["theme"] })
            }
          >
            <option value="system">دستگاه</option>
            <option value="dark">تیره</option>
            <option value="light">روشن</option>
          </select>
          <ChevronDown />
        </label>
        <label>
          <Settings2 />
          کیفیت پیشنهادی
          <select
            aria-label="کیفیت پیشنهادی"
            value={prefs.quality}
            onChange={(e) => change({ quality: e.target.value })}
          >
            <option value="">پیش‌فرض</option>
            {[480, 720, 1080, 2160].map((n) => (
              <option value={n} key={n}>
                {n}p
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label>
          <History />
          ذخیرهٔ سوابق
          <input
            type="checkbox"
            role="switch"
            checked={prefs.history}
            onChange={(e) => change({ history: e.target.checked })}
          />
        </label>
        <button onClick={() => go("history")}>
          <History />
          تاریخچهٔ پخش
          <ChevronLeft />
        </button>
      </div>
      <h2>{device}</h2>
      <div className="group">
        <button onClick={() => open({ type: "install" })}>
          <PlusSquare />
          افزودن به صفحهٔ اصلی
          <ChevronLeft />
        </button>
        <button onClick={() => setAskPlayers(true)}>
          <TrafficCone />
          نصب پلیر
          <ChevronLeft />
        </button>
        <button onClick={() => setAskManagers(true)}>
          <Download />
          نصب دانلودمنیجر
          <ChevronLeft />
        </button>
        {platform === "windows" && (
          <a href="/vlc-protocol.reg" download>
            <TrafficCone />
            فعال‌سازی باز شدن مستقیم در VLC
            <ChevronLeft />
          </a>
        )}
        <button onClick={() => open({ type: "direct" })}>
          <CircleHelp />
          پخش لینک مستقیم
          <ChevronLeft />
        </button>
        <button onClick={() => setAskCache(true)}>
          <Trash2 />
          پاک کردن کش مرورگر
          <ChevronLeft />
        </button>
      </div>
      {askPlayers && (
        <div
          className="confirmBackdrop"
          role="presentation"
          onClick={() => setAskPlayers(false)}
        >
          <div
            className="confirmCard playerList"
            role="dialog"
            aria-modal="true"
            aria-label="نصب پلیر"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirmIcon" aria-hidden="true">
              ▶️
            </div>
            <h3>نصب پلیر</h3>
            <p>
              یکی از پلیرهای زیر را نصب کن تا فیلم و سریال مستقیم داخلش پخش شود.
            </p>
            <PlayerInstallList players={playerInstalls(platform)} />
            <div className="confirmActions">
              <button
                className="confirmStay"
                onClick={() => setAskPlayers(false)}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
      {askManagers && (
        <div
          className="confirmBackdrop"
          role="presentation"
          onClick={() => setAskManagers(false)}
        >
          <div
            className="confirmCard playerList"
            role="dialog"
            aria-modal="true"
            aria-label="نصب دانلودمنیجر"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="confirmIcon" aria-hidden="true">
              ⬇️
            </div>
            <h3>نصب دانلودمنیجر</h3>
            <p>
              یکی از دانلودمنیجرهای زیر را نصب کن تا دانلودها سریع‌تر و قابل
              ادامه باشند.
            </p>
            <PlayerInstallList players={downloadManagerInstalls(platform)} />
            <div className="confirmActions">
              <button
                className="confirmStay"
                onClick={() => setAskManagers(false)}
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
      {askCache && (
        <ConfirmDialog
          icon="🧹"
          title="کش مرورگر پاک شود؟"
          text="همهٔ کش سی‌کلاد در مرورگر پاک و صفحه تازه بارگذاری می‌شود؛ ورودت سر جایش می‌ماند."
          okLabel="آره، پاک کن"
          onCancel={() => setAskCache(false)}
          onOk={async () => {
            try {
              if ("caches" in window)
                for (const name of await caches.keys())
                  await caches.delete(name);
              if ("serviceWorker" in navigator)
                for (const reg of await navigator.serviceWorker.getRegistrations())
                  await reg.unregister();
              localStorage.clear();
              sessionStorage.clear();
            } catch {}
            location.reload();
          }}
        />
      )}
      <h2>نسخه‌های دیگر سی‌کلاد</h2>
      <div className="group">
        <a
          target="_blank"
          rel="noreferrer"
          href="https://github.com/frank-vpl/CCloud-Android/releases/latest"
        >
          <Download />
          دانلود نسخهٔ اندروید
          <ChevronLeft />
        </a>
        <a
          target="_blank"
          rel="noreferrer"
          href="https://github.com/frank-vpl/CCloud-GUI/releases/latest"
        >
          <Download />
          دانلود نسخهٔ دسکتاپ
          <ChevronLeft />
        </a>
      </div>
      <h2>ارتباط با سازنده</h2>
      <div className="group">
        <a target="_blank" rel="noreferrer" href="https://t.me/h3dev">
          <MessageCircle />
          تلگرام<span dir="ltr">@h3dev</span>
        </a>
        <div>
          <a href="mailto:h3dev.pira@gmail.com">
            <Mail />
            ایمیل
          </a>
          <span dir="ltr">h3dev.pira@gmail.com</span>
          <Copy
            label="کپی ایمیل"
            text="h3dev.pira@gmail.com"
            toast="ایمیل کپی شد"
          />
        </div>
      </div>
      <div className="about" dir="ltr">
        <Bolt /> CCloud · Web 2.2.9
      </div>
    </div>
  );
}
