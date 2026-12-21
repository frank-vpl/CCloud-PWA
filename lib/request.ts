export type View =
  | "movies"
  | "series"
  | "country"
  | "search"
  | "genres"
  | "countries"
  | "seasons"
  | "popular";
export type Order = "created" | "year" | "imdb";
export type Query = {
  view: View;
  id?: number;
  page?: number;
  q?: string;
  order?: Order;
};
export function readQuery(input: URLSearchParams): Query | null {
  const view = input.get("view") as View;
  const order = (input.get("order") ?? "created") as Order;
  const page = input.get("page") ?? "0",
    id = input.get("id") ?? "0";
  const q = (input.get("q") || "").trim();
  if (
    ![
      "movies",
      "series",
      "country",
      "search",
      "genres",
      "countries",
      "seasons",
      "popular",
    ].includes(view) ||
    !["created", "year", "imdb"].includes(order) ||
    !/^\d{1,5}$/.test(page) ||
    !/^\d{1,12}$/.test(id)
  )
    return null;
  if (["seasons", "country"].includes(view) && !Number(id)) return null;
  if (
    view === "search" &&
    (!q || q.length > 160 || /^[.]+$|[\/\\\p{Cc}]/u.test(q))
  )
    return null;
  return { view, order, page: +page, id: +id, q: view === "search" ? q : "" };
}
export function pathFor(
  { view, id = 0, page = 0, order = "created", q = "" }: Query,
  key: string,
) {
  const paths: Record<View, string> = {
    movies: "movie/by/filtres/" + id + "/" + order + "/" + page,
    series: "serie/by/filtres/" + id + "/" + order + "/" + page,
    country: "poster/by/filtres/0/" + id + "/" + order + "/" + page,
    search: "search/" + encodeURIComponent(q.trim()),
    countries: "country/all",
    genres: "genre/all",
    seasons: "season/by/serie/" + id,
    popular: "popular",
  };
  return paths[view] + "/" + encodeURIComponent(key) + "/";
}
export const retryDelays = [1000, 2000, 4000, 8000];
