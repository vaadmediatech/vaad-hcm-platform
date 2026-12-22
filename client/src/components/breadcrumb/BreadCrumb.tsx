import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { breadcrumbRoutes } from "./breadcrumRoute";

/*
 * Location trail for the current route. Parents are links; the last crumb is
 * the current page (aria-current). On small screens only the current page shows.
 */
export const Breadcrumb = () => {
    const { pathname } = useLocation();

    const route = breadcrumbRoutes.find((route) => route.match.test(pathname));
    if (!route) return null;

    const crumbs = route.breadcrumbs;

    return (
        <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
                {crumbs.map((item, index) => {
                    const isLast = index === crumbs.length - 1;
                    const linkable = !isLast && item.path && item.path !== pathname;

                    return (
                        <li
                            key={item.label}
                            className={
                                isLast
                                    ? "flex min-w-0 items-center gap-1.5"
                                    : "hidden items-center gap-1.5 sm:flex"
                            }
                        >
                            {index !== 0 && (
                                <ChevronRight
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5 shrink-0 text-muted-light"
                                />
                            )}

                            {linkable ? (
                                <Link
                                    to={item.path!}
                                    className="rounded text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    {item.label}
                                </Link>
                            ) : (
                                <span
                                    aria-current={isLast ? "page" : undefined}
                                    className={
                                        isLast
                                            ? "truncate font-semibold text-foreground"
                                            : "text-muted"
                                    }
                                >
                                    {item.label}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};
