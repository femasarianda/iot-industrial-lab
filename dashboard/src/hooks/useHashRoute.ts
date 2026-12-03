import { useEffect, useState } from "react";

export type Route = "overview" | "history" | "settings";

const ROUTES: Record<string, Route> = {
  "": "overview",
  "#/": "overview",
  "#/history": "history",
  "#/settings": "settings",
};

const read = (): Route => ROUTES[window.location.hash] ?? "overview";

export const hrefFor = (route: Route) => (route === "overview" ? "#/" : `#/${route}`);

/** Router hash minimal: cukup untuk 3 halaman, tanpa dependensi tambahan. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
