import Link from "next/link";

const posters = [2696, 2709, 14853, 23981, 25961, 2696, 2709, 14853];

export default function NotFound() {
  return (
    <main className="notFound">
      <div className="notFoundCollage" aria-hidden="true">
        {posters.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={"/images/" + id + "-wide.webp"} alt="" />
        ))}
      </div>
      <div className="notFoundShade" aria-hidden="true" />
      <section className="notFoundCard">
        <div className="notFoundBolt" aria-hidden="true">
          ⚡
        </div>
        <p className="notFoundCode" dir="ltr" data-text="404">
          404
        </p>
        <h1>این صحنه تو فیلم نیست!</h1>
        <p>
          کارگردان این صفحه رو از فیلمنامه حذف کرده 🎬
          <br />
          ولی هزاران فیلم و سریال دیگه منتظرتن.
        </p>
        <div className="notFoundActions">
          <Link className="notFoundHome" href="/">
            🏠 برگرد به خانه
          </Link>
          <Link className="notFoundSearch" href="/?tab=search">
            🔍 جست‌وجو کن
          </Link>
        </div>
        <p className="notFoundBrand" dir="ltr">
          CCloud
        </p>
      </section>
    </main>
  );
}
