import Link from "next/link";

export default function NotFound() {
  return (
    <main className="notFound">
      <div className="notFoundBackdrop" aria-hidden="true" />
      <section className="notFoundCard">
        <div className="notFoundBolt" aria-hidden="true">
          ⚡
        </div>
        <p className="notFoundCode" dir="ltr">
          404
        </p>
        <h1>این صحنه تو فیلم نیست!</h1>
        <p>صفحه‌ای که دنبالشی پیدا نشد؛ شاید آدرسش اشتباهه یا حذف شده.</p>
        <div className="notFoundActions">
          <Link className="notFoundHome" href="/">
            🏠 برگرد به خانه
          </Link>
          <Link className="notFoundSearch" href="/?tab=search">
            🔍 جست‌وجو کن
          </Link>
        </div>
      </section>
    </main>
  );
}
