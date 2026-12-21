import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CCloud",
    short_name: "CCloud",
    id: "/",
    start_url: "/",
    scope: "/",
    lang: "fa",
    dir: "rtl",
    background_color: "#09090b",
    theme_color: "#09090b",
    display: "standalone",
    categories: ["entertainment"],
    icons: [192, 512].map((size) => ({
      src: "/icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
