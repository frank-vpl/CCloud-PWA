import { test } from "node:test";
import assert from "node:assert/strict";
import {
  webURL,
  vlcURL,
  visibleTitle,
  visibleCountry,
  films,
  parsePage,
  nameOf,
  describe,
  story,
  importFavorites,
  trailer,
  direct,
  preferred,
  key,
  unique,
} from "../lib/model.ts";
import { pathFor, readQuery, retryDelays } from "../lib/request.ts";
const fixture = {
  title: "Night",
  type: "movie",
  id: 12,
  description:
    "نام پارسی سریال： شب روشن\r\nخلاصه داستان :\n\nداستان قسمت 12\nدر شهر لندن.\nزیرنویس چسبیده",
};
test("Android original title exclusions precede any artwork access", () => {
  for (const s of [
    "",
    "  ",
    "\u200c\u200f",
    "به روزرسانی(نصب کنار نسخه قبلی)",
    "فيلم عربي",
    "فیلم 123",
    "اعلام جنگ آخرین شاگرد",
  ])
    assert.equal(visibleTitle(s), false);
  for (const s of [
    "Night 12",
    "Dune Part Three ( نسخه پرده ای )",
    "Soul Patrol · گشت روح",
    "Kampfansage Der letzte Schüler",
    "東京物語",
    "Начало",
  ])
    assert.equal(visibleTitle(s), true);
  const hidden = {
    id: 1,
    title: "فیلم",
    get image() {
      throw Error("must never access poster");
    },
  };
  assert.deepEqual(films([hidden], "movie"), []);
});
test("Persian field, fallback and story", () => {
  const f = films([fixture])[0];
  assert.equal(nameOf(f), "شب روشن");
  assert.equal(story(f.description), "داستان قسمت 12 در شهر لندن.");
  assert.ok(describe(f).startsWith("شب روشن\nNight\n"));
  for (const description of [
    "نام پارسی:   ",
    "عنوان فارسی: \u200c",
    "خلاصه: روز",
  ])
    assert.equal(nameOf({ ...f, description }), "Night");
});
test("Mixed-language search and pagination keys", () => {
  const rows = [
    fixture,
    null,
    { ...fixture, id: 13, type: "series", title: "Night · سریال" },
    { ...fixture, id: 13, title: "فیلم" },
    fixture,
    { ...fixture, id: 22, type: "tv" },
  ];
  const items = parsePage("search", { posters: rows }).films;
  assert.deepEqual(items.map(key), ["movie:12", "series:13"]);
  assert.equal(unique([...items, ...items], key).length, 2);
  assert.equal(parsePage("movies", []).more, false);
  assert.throws(() => parsePage("series", [null, 1]));
});
test("Country picker filtering does not affect film metadata", () => {
  for (const s of [
    "ایران",
    " ايران ",
    "Iran",
    "IRAN",
    "Islamic Republic of Iran",
    "جمهوری اسلامی ایران",
  ])
    assert.equal(visibleCountry(s), false);
  const country = [
    { title: "ایران", id: 1 },
    { title: "عراق", id: 2 },
    { title: "عراق", id: 2 },
  ];
  assert.equal(parsePage("countries", country).tags.length, 1);
  assert.match(describe(films([{ ...fixture, country }])[0]), /ایران/);
});
test("Link validation and the Android brackets fix", () => {
  for (const v of [
    "file:///etc/a",
    "https://user:pwd@example.org",
    "javascript:alert(0)",
    "http:///a",
    "http://abc:65536",
    "https://user@example.com",
    "vlc://abc",
    "http://x\\@a",
    "",
  ])
    assert.equal(vlcURL(v), "");
  assert.equal(
    webURL("http://media.example/[01] ep|^.mkv"),
    "http://media.example/%5B01%5D%20ep%7C%5E.mkv",
  );
});
test("VLC receives the original normalized HTTP URL and signed query exactly once", () => {
  const url =
    "http://cdn.example:8080/a [02]/قسمت.mkv?sig=a%2Bb%3D&part=2+3&x-success=other#one";
  for (const action of ["stream", "download"]) {
    const u = new URL(vlcURL(url, action));
    assert.equal(u.protocol, "vlc-x-callback:");
    assert.equal(u.host, "x-callback-url");
    assert.equal(u.pathname, "/" + action);
    assert.deepEqual([...u.searchParams.keys()], ["url"]);
    assert.equal(u.searchParams.get("url"), webURL(url));
    assert.match(u.searchParams.get("url"), /^http:\/\//);
  }
});
test("Adaptive streams are never offered for direct download", () => {
  for (const url of ["https://a.com/h.M3U8?sig=2", "http://a.com/m.mpd#hi"])
    assert.equal(direct({ url, type: "" }), false);
  assert.equal(direct({ url: "https://a.com/a.mkv", type: "hls" }), false);
  assert.equal(
    direct({ url: "http://a.com/a.mp4?token=2", type: "mp4" }),
    true,
  );
});
test("Source selection excludes trailers and invalid URLs", () => {
  const f = films([
    {
      ...fixture,
      sources: [
        { url: "javascript:123" },
        { url: "http://a.com/t.mp4", quality: "تیزر" },
        { url: "https://a.com/file.mkv", quality: "720 زیرنویس" },
        { url: "https://a.com/hi.mkv", quality: "1080" },
      ],
    },
  ])[0];
  assert.equal(f.sources.length, 3);
  assert.ok(trailer(f.sources[0]));
  assert.equal(preferred(f.sources, "").quality, "720 زیرنویس");
  assert.equal(preferred(f.sources, "1080").quality, "1080");
  assert.equal(preferred(f.sources.slice(0, 1), ""), undefined);
});
test("Season parsing keeps unavailable episodes", () => {
  const { seasons } = parsePage("seasons", [
    {
      episodes: [
        {
          id: 1,
          sources: [false, { url: "http://x.com/[01].mkv", quality: 720 }],
        },
        { id: 2, sources: null },
      ],
    },
  ]);
  assert.equal(seasons[0].episodes.length, 2);
  assert.equal(seasons[0].episodes[0].sources[0].quality, "720");
  assert.equal(seasons[0].episodes[1].sources.length, 0);
});
test("Favorites accept Android JSON and object backups, without duplicates", () => {
  const a = importFavorites([
    fixture,
    fixture,
    { ...fixture, title: "فقط فارسی", id: 23 },
  ]);
  assert.equal(a.length, 1);
  assert.deepEqual(
    importFavorites(JSON.parse(JSON.stringify({ favorites: a }))),
    a,
  );
  assert.throws(() => importFavorites({}));
});
test("Same catalog paths, page order, retry policy and input limits", () => {
  assert.equal(
    pathFor({ view: "movies", order: "year", id: 8, page: 3 }, "k"),
    "movie/by/filtres/8/year/3/k/",
  );
  assert.equal(
    pathFor({ view: "series" }, "k"),
    "serie/by/filtres/0/created/0/k/",
  );
  assert.equal(
    pathFor({ view: "seasons", id: 25 }, "k"),
    "season/by/serie/25/k/",
  );
  assert.equal(
    pathFor({ view: "country", id: 8, order: "imdb" }, "k"),
    "poster/by/filtres/0/8/imdb/0/k/",
  );
  assert.equal(
    pathFor({ view: "search", q: "Game of" }, "k"),
    "search/Game%20of/k/",
  );
  for (const q of [
    "view=country&id=-2",
    "view=search&q=..",
    "view=movies&page=3.1",
    "view=movies&order=length",
    "view=search&q=../../example",
    "view=proxy",
  ])
    assert.equal(readQuery(new URLSearchParams(q)), null);
  assert.deepEqual(retryDelays, [1000, 2000, 4000, 8000]);
});
import { thumbnail, thumbnailResponse } from "../lib/art.ts";
test("Restricted thumbnails never accept redirects, video files or arbitrary origins", async () => {
  const good =
    "https://server-hi-speed-iran.info/uploads/cache/poster_thumb/uploads/jpg/" +
    "a".repeat(32) +
    ".jpg";
  assert.ok(thumbnail(good));
  for (const url of [
    good + "?next=1",
    good.replace(".jpg", ".mkv"),
    good.replace("https", "http"),
    good.replace("server-hi-speed-iran.info", "127.0.0.1"),
    good.replace("https://", "https://guest@"),
  ]) {
    assert.ok(!thumbnail(url));
    assert.equal(
      (
        await thumbnailResponse(
          new Request("https://example.test?src=" + encodeURIComponent(url)),
        )
      ).status,
      400,
    );
  }
});
