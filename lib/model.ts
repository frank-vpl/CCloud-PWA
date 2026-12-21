// Same transport shape as Film.json() in Android. Links remain HTTP when supplied as HTTP.
export type Source = { id: number; quality: string; type: string; url: string };
export type Tag = { id: number; title: string; image: string };
export type Film = {
  id: number;
  botKey?: string;
  type: "movie" | "serie" | "series";
  title: string;
  description: string;
  duration: string;
  year: number;
  imdb: number;
  rating: number;
  image: string;
  cover: string;
  genres: Tag[];
  country: Tag[];
  sources: Source[];
};
export type Episode = {
  id: number;
  title: string;
  description: string;
  duration: string;
  image: string;
  sources: Source[];
};
export type Season = { title: string; episodes: Episode[] };
export type Page = {
  films: Film[];
  tags: Tag[];
  seasons: Season[];
  more: boolean;
};
export type Action = "stream" | "download";
export const appStore = "https://apps.apple.com/app/id650377962";
export const fa = (v: string | number) =>
  String(v).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[+d]);
export const key = (f: Film) => (f.type === "movie" ? "m" : "s") + ":" + f.id;
export const isMovie = (f: Film) => f.type === "movie";
export const kind = (f: Film) => (isMovie(f) ? "فیلم" : "سریال");
export const ink = (s: string) => /[^\p{White_Space}\p{Cf}\p{Cc}]/u.test(s);
const txt = (v: unknown) =>
  typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
const id = (v: unknown) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : 0;
const objects = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v)
    ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x))
    : [];
export function visibleTitle(v: string) {
  if (!ink(v)) return false;
  let arabic = false;
  for (const c of v) {
    if (!/\p{L}/u.test(c)) continue;
    if (/\p{Script=Latin}/u.test(c)) return true;
    if (/\p{Script=Arabic}/u.test(c)) arabic = true;
  }
  return !arabic;
}
export function visibleCountry(s: string) {
  const clean = s
    .toLowerCase()
    .replace(/[\s\u200c\u200f\u200eـَُِ]/g, "")
    .replace(/ي/g, "ی");
  return ![
    "",
    "iran",
    "ایران",
    "ایراناسلامی",
    "جمهوریاسلامیایران",
    "islamicrepublicofiran",
    "iran,islamicrepublicof",
    "iran(islamicrepublicof)",
  ].includes(clean);
}
export function field(text: string, ...names: string[]) {
  for (const line of text.split(/\r?\n/)) {
    const index = line.search(/[:：]/);
    if (
      index < 0 ||
      !names.some((n) => line.slice(0, index).trim().startsWith(n))
    )
      continue;
    const s = line.slice(index + 1).trim();
    if (ink(s)) return s;
  }
  return "";
}
export const nameOf = (f: Film) =>
  field(
    f.description,
    "نام پارسی",
    "نام فارسی",
    "عنوان فارسی",
    "عنوان پارسی",
  ) || f.title;
export function story(text: string) {
  const found: string[] = [];
  let started = false,
    fallback = "";
  for (const line of text
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)) {
    const p = line.search(/[:：]/);
    if (/^(خلاصه|داستان فیلم|داستان سریال|Synopsis|درباره فیلم)/.test(line)) {
      if (started && found.length && line.startsWith("درباره")) break;
      started = true;
      if (p >= 0) found.push(line.slice(p + 1).trim());
      else if (line.length > 24) found.push(line);
    } else if (/^(زیرنویس|دوبله|برای تماش|وضعیت|دانلود)/.test(line)) {
      if (started) break;
    } else if (started) {
      if (p >= 0 && p <= 18) break;
      found.push(line);
    } else if (!fallback && p < 0) fallback = line;
  }
  return found.join(" ").trim() || fallback;
}
export const facts = (f: Film) =>
  [
    f.year ? fa(f.year) : "",
    f.duration && f.duration !== "N/A"
      ? fa(f.duration.replace(/\s*min/i, " دقیقه"))
      : "",
    ...f.genres.slice(0, 3).map((g) => g.title),
  ].filter(Boolean);
export const describe = (f: Film) =>
  [
    nameOf(f),
    nameOf(f) !== f.title ? f.title : "",
    [
      ...facts(f),
      f.imdb ? "IMDb " + f.imdb.toFixed(1) + "/10" : "",
      f.country.map((x) => x.title).join("، "),
    ]
      .filter(Boolean)
      .join(" • "),
    f.description,
  ]
    .filter(Boolean)
    .join("\n");

// Protect the outer VLC query without changing the order, case or signing of the inner query.
export function webURL(input: unknown): string {
  const raw = txt(input);
  if (
    raw.length > 16384 ||
    /[\p{Cc}\\]/u.test(raw) ||
    !/^https?:\/\/[^/?#\s]+(?:[/?#]|$)/i.test(raw)
  )
    return "";
  const start = raw.indexOf("://") + 3;
  const cut = raw.slice(start).search(/[/?#]/);
  const head = cut === -1 ? raw : raw.slice(0, start + cut);
  if (head.includes("@")) return "";
  try {
    const safe =
      head +
      raw.slice(head.length).replace(/[\[\]{}|^\x60 ]/g, encodeURIComponent);
    const u = new URL(safe);
    return u.hostname && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
}
export type Platform = "ios" | "android" | "windows" | "desktop" | "tv";
export function platformOf(ua: string, touch = false): Platform {
  if (/web0s|webos|tizen|smart-?tv|hbbtv|netcast/i.test(ua)) return "tv";
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && touch))
    return "ios";
  if (/windows/i.test(ua)) return "windows";
  return "desktop";
}
export const vlcInstall: Record<Platform, string> = {
  ios: appStore,
  android: "https://play.google.com/store/apps/details?id=org.videolan.vlc",
  windows: "https://www.videolan.org/vlc/",
  desktop: "https://www.videolan.org/vlc/",
  tv: "https://www.videolan.org/vlc/",
};
export function vlcURL(
  value: string,
  action: Action = "stream",
  platform: Platform = "ios",
) {
  const url = webURL(value);
  if (!url) return "";
  if (platform === "ios")
    return (
      "vlc-x-callback://x-callback-url/" +
      action +
      "?url=" +
      encodeURIComponent(url)
    );
  if (action === "download") return url;
  if (platform === "android") {
    const u = new URL(url);
    return (
      "intent://" +
      u.host +
      u.pathname +
      u.search +
      "#Intent;scheme=" +
      u.protocol.slice(0, -1) +
      ";package=org.videolan.vlc;type=video/*;S.browser_fallback_url=" +
      encodeURIComponent(vlcInstall.android) +
      ";end"
    );
  }
  // Windows VLC has no vlc:// handler; a .m3u playlist opens in VLC instead.
  if (platform === "windows") return "/api/vlc?u=" + encodeURIComponent(url);
  return "vlc://" + url;
}
export const trailer = (s: Source) => /تیزر|تریلر|trailer/i.test(s.quality);
export const direct = (s: Source) =>
  !(
    /^(hls|m3u8|dash|mpd)$/i.test(s.type) ||
    /\.(m3u8|mpd)(?:[?#]|$)/i.test(s.url)
  );
export const sourceName = (s: Source) =>
  [s.quality || "کیفیت اصلی", s.type.toUpperCase()].filter(Boolean).join(" · ");
export function preferred(all: Source[], quality: string) {
  const choices = all.filter((s) => !trailer(s));
  return (
    (quality && choices.find((s) => s.quality.includes(quality))) || choices[0]
  );
}
function parseSources(list: unknown): Source[] {
  return objects(list)
    .map((s) => ({
      url: webURL(s.url),
      type: txt(s.type),
      quality: txt(s.quality),
      id: id(s.id),
    }))
    .filter((s) => !!s.url);
}
function tags(list: unknown): Tag[] {
  return objects(list)
    .map((s) => ({ title: txt(s.title), id: id(s.id), image: webURL(s.image) }))
    .filter((s) => ink(s.title));
}
export function unique<T>(items: T[], by: (v: T) => string | number) {
  const seen = new Set<string | number>();
  return items.filter((v) => {
    const k = by(v);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export function films(list: unknown, hint = ""): Film[] {
  const result: Film[] = [];
  for (const f of objects(list)) {
    const type = txt(f.type) || hint;
    const title = txt(f.title);
    // Reject the original title before parsing artwork, links or alternate names.
    if (
      !id(f.id) ||
      !visibleTitle(title) ||
      (type !== "movie" && type !== "serie" && type !== "series")
    )
      continue;
    result.push({
      id: id(f.id),
      type,
      title,
      description: txt(f.description),
      year: id(f.year),
      duration: txt(f.duration),
      image: webURL(f.image),
      cover: webURL(f.cover),
      imdb: +txt(f.imdb) > 0 && +txt(f.imdb) <= 10 ? +txt(f.imdb) : 0,
      rating: Number.isFinite(+txt(f.rating)) ? +txt(f.rating) : 0,
      genres: tags(f.genres),
      country: tags(f.country ?? f.countries),
      sources: parseSources(f.sources),
    });
  }
  return unique(result, key);
}
export function importFavorites(data: unknown) {
  const list = Array.isArray(data)
    ? data
    : (data as { favorites?: unknown })?.favorites;
  if (!Array.isArray(list)) throw Error("format");
  return films(list);
}
export function parsePage(view: string, data: unknown): Page {
  const rows =
    view === "search" ? (data as { posters: unknown })?.posters : data;
  if (!Array.isArray(rows) || (rows.length && !objects(rows).length))
    throw Error("format");
  const page: Page = { films: [], tags: [], seasons: [], more: false };
  if (view === "countries" || view === "genres") {
    page.tags = unique(
      tags(rows).filter(
        (x) => x.id > 0 && (view !== "countries" || visibleCountry(x.title)),
      ),
      (t) => t.id,
    ).sort((a, b) => a.title.localeCompare(b.title, "fa"));
  } else if (view === "seasons") {
    page.seasons = objects(rows).map((s, si) => ({
      title: txt(s.title) || "فصل " + fa(si + 1),
      episodes: objects(s.episodes).map((e, ei) => ({
        id: id(e.id),
        title: txt(e.title) || "قسمت " + fa(ei + 1),
        description: txt(e.description),
        duration: txt(e.duration),
        image: webURL(e.image),
        sources: parseSources(e.sources),
      })),
    }));
  } else {
    page.films = films(
      rows,
      view === "movies" ? "movie" : view === "series" ? "serie" : "",
    );
    page.more = view !== "search" && rows.length > 0;
  }
  return page;
}
export type Player = { name: string; url: string };
export function players(value: string, platform: Platform): Player[] {
  const url = webURL(value);
  if (!url) return [];
  const u = new URL(url);
  const intent = (pkg: string, store: string) =>
    "intent://" +
    u.host +
    u.pathname +
    u.search +
    "#Intent;scheme=" +
    u.protocol.slice(0, -1) +
    ";package=" +
    pkg +
    ";type=video/*;S.browser_fallback_url=" +
    encodeURIComponent(store) +
    ";end";
  if (platform === "android")
    return [
      {
        name: "MX Player",
        url: intent(
          "com.mxtech.videoplayer.ad",
          "https://play.google.com/store/apps/details?id=com.mxtech.videoplayer.ad",
        ),
      },
      {
        name: "KMPlayer",
        url: intent(
          "com.kmplayer",
          "https://play.google.com/store/apps/details?id=com.kmplayer",
        ),
      },
      {
        name: "BSPlayer",
        url: intent(
          "com.bsplayer.bspandroid.free",
          "https://play.google.com/store/apps/details?id=com.bsplayer.bspandroid.free",
        ),
      },
      {
        name: "Just Player",
        url: intent(
          "com.brouken.player",
          "https://play.google.com/store/apps/details?id=com.brouken.player",
        ),
      },
    ];
  if (platform === "ios")
    return [
      {
        name: "Infuse",
        url: "infuse://x-callback-url/play?url=" + encodeURIComponent(url),
      },
      { name: "nPlayer", url: "nplayer-" + url },
      { name: "Outplayer", url: "outplayer://" + url },
      {
        name: "PlayerXtreme",
        url:
          "playerxtreme://x-callback-url/play?url=" + encodeURIComponent(url),
      },
    ];
  return [];
}
export type PlayerSource = { label: string; url: string };
export type PlayerInstall = {
  name: string;
  url: string;
  note: string;
  sources: PlayerSource[];
};
const src = (label: string, url: string): PlayerSource => ({ label, url });
export function playerInstalls(platform: Platform): PlayerInstall[] {
  if (platform === "android")
    return [
      {
        name: "VLC",
        url: vlcInstall.android,
        note: "گوگل‌پلی",
        sources: [
          src("گوگل‌پلی", vlcInstall.android),
          src(
            "سایت رسمی",
            "https://www.videolan.org/vlc/download-android.html",
          ),
          src("گیت‌هاب", "https://github.com/videolan/vlc-android"),
        ],
      },
      {
        name: "MX Player",
        url: "https://play.google.com/store/apps/details?id=com.mxtech.videoplayer.ad",
        note: "گوگل‌پلی",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.mxtech.videoplayer.ad",
          ),
          src("سایت رسمی", "https://www.mxplayer.in/"),
        ],
      },
      {
        name: "KMPlayer",
        url: "https://play.google.com/store/apps/details?id=com.kmplayer",
        note: "گوگل‌پلی",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.kmplayer",
          ),
          src("سایت رسمی", "https://www.kmplayer.com/"),
        ],
      },
      {
        name: "BSPlayer",
        url: "https://play.google.com/store/apps/details?id=com.bsplayer.bspandroid.free",
        note: "گوگل‌پلی",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.bsplayer.bspandroid.free",
          ),
          src("سایت رسمی", "https://www.bsplayer.com/"),
        ],
      },
      {
        name: "Just Player",
        url: "https://play.google.com/store/apps/details?id=com.brouken.player",
        note: "گوگل‌پلی",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.brouken.player",
          ),
          src("گیت‌هاب", "https://github.com/moneytoo/Player/releases"),
        ],
      },
    ];
  if (platform === "ios")
    return [
      {
        name: "VLC",
        url: vlcInstall.ios,
        note: "اپ استور",
        sources: [
          src("اپ استور", vlcInstall.ios),
          src("سایت رسمی", "https://www.videolan.org/vlc/download-ios.html"),
          src("گیت‌هاب", "https://github.com/videolan/vlc-ios"),
        ],
      },
      {
        name: "Infuse",
        url: "https://apps.apple.com/app/id1136220934",
        note: "اپ استور",
        sources: [
          src("اپ استور", "https://apps.apple.com/app/id1136220934"),
          src("سایت رسمی", "https://firecore.com/infuse"),
        ],
      },
      {
        name: "nPlayer",
        url: "https://apps.apple.com/app/id1116905928",
        note: "اپ استور",
        sources: [
          src("اپ استور", "https://apps.apple.com/app/id1116905928"),
          src("سایت رسمی", "https://nplayer.com/"),
        ],
      },
      {
        name: "Outplayer",
        url: "https://apps.apple.com/app/id1445319158",
        note: "اپ استور",
        sources: [src("اپ استور", "https://apps.apple.com/app/id1445319158")],
      },
      {
        name: "PlayerXtreme",
        url: "https://apps.apple.com/app/id449153511",
        note: "اپ استور",
        sources: [
          src("اپ استور", "https://apps.apple.com/app/id449153511"),
          src("سایت رسمی", "https://playerxtreme.com/"),
        ],
      },
    ];
  const desktop: PlayerInstall[] = [
    {
      name: "VLC",
      url: "https://www.videolan.org/vlc/",
      note: "ویندوز · لینوکس · مک",
      sources: [
        src("سایت رسمی", "https://www.videolan.org/vlc/"),
        src(
          "مایکروسافت استور",
          "https://apps.microsoft.com/detail/xpdm1zw6815mqm",
        ),
        src("گیت‌هاب", "https://github.com/videolan/vlc"),
      ],
    },
    {
      name: "mpv",
      url: "https://mpv.io/installation/",
      note: "ویندوز · لینوکس · مک",
      sources: [
        src("سایت رسمی", "https://mpv.io/installation/"),
        src("گیت‌هاب", "https://github.com/mpv-player/mpv/releases"),
      ],
    },
    {
      name: "SMPlayer",
      url: "https://www.smplayer.info/en/downloads",
      note: "ویندوز · لینوکس",
      sources: [
        src("سایت رسمی", "https://www.smplayer.info/en/downloads"),
        src("گیت‌هاب", "https://github.com/smplayer-dev/smplayer/releases"),
      ],
    },
    {
      name: "PotPlayer",
      url: "https://potplayer.daum.net/",
      note: "ویندوز",
      sources: [
        src("سایت رسمی", "https://potplayer.daum.net/"),
        src(
          "مایکروسافت استور",
          "https://apps.microsoft.com/search?query=PotPlayer",
        ),
      ],
    },
    {
      name: "MPC-HC",
      url: "https://github.com/clsid2/mpc-hc/releases",
      note: "ویندوز",
      sources: [
        src("گیت‌هاب", "https://github.com/clsid2/mpc-hc/releases"),
        src("سایت رسمی", "https://mpc-hc.org/"),
      ],
    },
    {
      name: "IINA",
      url: "https://iina.io/",
      note: "مک",
      sources: [
        src("سایت رسمی", "https://iina.io/"),
        src("گیت‌هاب", "https://github.com/iina/iina/releases"),
      ],
    },
  ];
  return platform === "windows"
    ? desktop.filter((p) => p.note.includes("ویندوز"))
    : desktop;
}
export function downloadManagers(value: string, platform: Platform): Player[] {
  const url = webURL(value);
  if (!url) return [];
  const u = new URL(url);
  const intent = (pkg: string, store: string) =>
    "intent://" +
    u.host +
    u.pathname +
    u.search +
    "#Intent;scheme=" +
    u.protocol.slice(0, -1) +
    ";package=" +
    pkg +
    ";action=android.intent.action.VIEW;S.browser_fallback_url=" +
    encodeURIComponent(store) +
    ";end";
  if (platform === "android")
    return [
      {
        name: "1DM",
        url: intent(
          "idm.internet.download.manager",
          "https://play.google.com/store/apps/details?id=idm.internet.download.manager",
        ),
      },
      {
        name: "ADM",
        url: intent(
          "com.dv.adm",
          "https://play.google.com/store/apps/details?id=com.dv.adm",
        ),
      },
      {
        name: "FDM",
        url: intent(
          "org.freedownloadmanager.fdm",
          "https://play.google.com/store/apps/details?id=org.freedownloadmanager.fdm",
        ),
      },
      {
        name: "Gopeed",
        url: intent(
          "com.gopeed.gopeed",
          "https://play.google.com/store/apps/details?id=com.gopeed.gopeed",
        ),
      },
      {
        name: "VLC",
        url: intent("org.videolan.vlc", vlcInstall.android),
      },
    ];
  if (platform === "ios")
    return [
      { name: "VLC", url: vlcURL(url, "download", "ios") },
      { name: "Documents", url: "rdocuments://" + url },
      { name: "iDownloader", url: "idownloader://" + url },
    ];
  return [
    { name: "AB Download Manager", url: "abdm://" + url },
    { name: "Gopeed", url: "gopeed://" + url },
    { name: "IDM", url: "idm://" + url },
    { name: "FDM", url: "fdm://" + url },
    { name: "Motrix", url: "motrix://" + url },
    { name: "JDownloader", url: "jdownloader://" + url },
  ];
}
export function downloadManagerInstalls(platform: Platform): PlayerInstall[] {
  if (platform === "android")
    return [
      {
        name: "1DM",
        url: "https://play.google.com/store/apps/details?id=idm.internet.download.manager",
        note: "",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=idm.internet.download.manager",
          ),
        ],
      },
      {
        name: "ADM",
        url: "https://play.google.com/store/apps/details?id=com.dv.adm",
        note: "",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.dv.adm",
          ),
          src("سایت رسمی", "https://www.dvgetapp.com/"),
        ],
      },
      {
        name: "FDM",
        url: "https://play.google.com/store/apps/details?id=org.freedownloadmanager.fdm",
        note: "",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=org.freedownloadmanager.fdm",
          ),
          src("سایت رسمی", "https://www.freedownloadmanager.org/"),
        ],
      },
      {
        name: "Gopeed",
        url: "https://play.google.com/store/apps/details?id=com.gopeed.gopeed",
        note: "",
        sources: [
          src(
            "گوگل‌پلی",
            "https://play.google.com/store/apps/details?id=com.gopeed.gopeed",
          ),
          src("سایت رسمی", "https://gopeed.com/"),
          src("گیت‌هاب", "https://github.com/GopeedLab/gopeed/releases"),
        ],
      },
    ];
  if (platform === "ios")
    return [
      {
        name: "Documents",
        url: "https://apps.apple.com/app/id364901807",
        note: "",
        sources: [
          src("اپ استور", "https://apps.apple.com/app/id364901807"),
          src("سایت رسمی", "https://readdle.com/documents"),
        ],
      },
      {
        name: "iDownloader",
        url: "https://apps.apple.com/search?term=iDownloader",
        note: "",
        sources: [
          src("اپ استور", "https://apps.apple.com/search?term=iDownloader"),
        ],
      },
    ];
  const desktop: PlayerInstall[] = [
    {
      name: "AB Download Manager",
      url: "https://abdownloadmanager.com/",
      note: "ویندوز · لینوکس · مک",
      sources: [
        src("سایت رسمی", "https://abdownloadmanager.com/"),
        src(
          "گیت‌هاب",
          "https://github.com/amir1376/ab-download-manager/releases",
        ),
      ],
    },
    {
      name: "Gopeed",
      url: "https://gopeed.com/",
      note: "ویندوز · لینوکس · مک",
      sources: [
        src("سایت رسمی", "https://gopeed.com/"),
        src("گیت‌هاب", "https://github.com/GopeedLab/gopeed/releases"),
      ],
    },
    {
      name: "IDM",
      url: "https://www.internetdownloadmanager.com/",
      note: "ویندوز",
      sources: [src("سایت رسمی", "https://www.internetdownloadmanager.com/")],
    },
    {
      name: "FDM",
      url: "https://www.freedownloadmanager.org/",
      note: "ویندوز · لینوکس · مک",
      sources: [src("سایت رسمی", "https://www.freedownloadmanager.org/")],
    },
    {
      name: "Motrix",
      url: "https://motrix.app/",
      note: "ویندوز · لینوکس · مک",
      sources: [
        src("سایت رسمی", "https://motrix.app/"),
        src("گیت‌هاب", "https://github.com/agalwood/Motrix/releases"),
      ],
    },
    {
      name: "JDownloader",
      url: "https://jdownloader.org/download/index",
      note: "ویندوز · لینوکس · مک",
      sources: [src("سایت رسمی", "https://jdownloader.org/download/index")],
    },
  ];
  return platform === "windows"
    ? desktop.filter((p) => p.note.includes("ویندوز"))
    : desktop;
}
