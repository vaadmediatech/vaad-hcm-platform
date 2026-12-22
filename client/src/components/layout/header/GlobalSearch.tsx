import PersonAvatar from "@/components/common/PersonAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import { quickActions } from "@/components/constant/quick-actions";
import { useEmployee } from "@/features/employees/hooks/useEmployee";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  History,
  Loader2,
  Search,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sidebarNavigation } from "../sidebar/sidebar.data";

/* ---------- Types & helpers ---------- */

type Kind = "person" | "page" | "action";

interface Result {
  key: string;
  kind: Kind;
  group: string;
  label: string;
  sub?: string;
  href: string;
  icon?: LucideIcon;
  person?: { firstName: string; lastName: string; avatarUrl?: string | null; status?: string };
}

type RecentEntry = Omit<Result, "icon" | "group">;

const MAX_RECENTS = 5;
const MIN_PEOPLE_QUERY = 2;
const LISTBOX_ID = "global-search-results";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const shortcutLabel = isMac ? "⌘K" : "Ctrl K";

const recentsKey = (userId: string) => `vaad-recent-search:${userId}`;

function loadRecents(userId: string): RecentEntry[] {
  try {
    const raw = localStorage.getItem(recentsKey(userId));
    return raw ? (JSON.parse(raw) as RecentEntry[]) : [];
  } catch {
    return [];
  }
}

function saveRecent(userId: string, entry: RecentEntry) {
  const next = [entry, ...loadRecents(userId).filter((r) => r.href !== entry.href)].slice(0, MAX_RECENTS);
  try {
    localStorage.setItem(recentsKey(userId), JSON.stringify(next));
  } catch {
    // Storage full or blocked: recents are a convenience, ignore.
  }
}

/** Wraps the matched part of `text` in a highlight. */
const Highlight = ({ text, query }: { text: string; query: string }) => {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-sm bg-amber-100 px-px text-foreground">{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  );
};

/* ---------- Component ---------- */

/*
 * Inline global search in the top bar. Results drop down under the field,
 * grouped People / Pages / Actions:
 * - People come from GET /api/employees (role-scoped by the API: admin/HR see
 *   everyone, managers their reports). Employees can't list people, so they
 *   only get pages and actions.
 * - Pages and actions come from the sidebar and Quick Action lists, so only
 *   destinations the role can open are offered.
 * Keyboard: Ctrl/⌘ K or "/" focuses; ↑/↓ move; Enter opens; Esc clears/closes.
 * Implements the ARIA combobox + listbox pattern.
 */
const GlobalSearch = () => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const role = user?.role;
  const canSearchPeople = role === "admin" || role === "hr" || role === "manager";
  const trimmed = query.trim();
  const debounced = useDebouncedValue(trimmed, 250);
  const peopleEnabled = canSearchPeople && debounced.length >= MIN_PEOPLE_QUERY;

  const people = useEmployee(
    { search: debounced, status: "all", department: "all", page: 1, limit: 5 },
    { enabled: peopleEnabled }
  );

  /* Global shortcuts: Ctrl/⌘ K anywhere, "/" when not typing in a field. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing =
        target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);

      if ((event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setMobileOpen(true);
        setOpen(true);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* Close when clicking outside. */
  useEffect(() => {
    if (!open && !mobileOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setMobileOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, mobileOpen]);

  /* This user's recent picks, re-read each time the dropdown opens. */
  const recents = useMemo(() => (open && user ? loadRecents(user.id) : []), [open, user]);

  const results = useMemo<Result[]>(() => {
    if (!role) return [];

    const sections = sidebarNavigation[role];
    const pageHrefs = new Set(sections.flatMap((s) => s.items.map((i) => i.href)));

    const pages: Result[] = [
      ...sections.flatMap((section) =>
        section.items.map((item) => ({
          key: `page:${item.href}`,
          kind: "page" as const,
          group: "Pages",
          label: item.title,
          sub: section.label,
          href: item.href,
          icon: item.icon,
        }))
      ),
      ...[
        { title: "My Profile", href: "/profile", icon: User },
        { title: "Notifications", href: "/notifications", icon: Bell },
      ]
        .filter((item) => !pageHrefs.has(item.href))
        .map((item) => ({
          key: `page:${item.href}`,
          kind: "page" as const,
          group: "Pages",
          label: item.title,
          sub: "Account",
          href: item.href,
          icon: item.icon,
        })),
    ];

    const actions: Result[] = quickActions[role].map((action) => ({
      key: `action:${action.label}`,
      kind: "action",
      group: "Actions",
      label: action.label,
      href: action.path,
      icon: action.icon,
    }));

    // Empty query: recents, then a short list of pages and actions to start from.
    if (!trimmed) {
      const recentResults: Result[] = recents.map((r) => ({
        ...r,
        key: `recent:${r.href}`,
        group: "Recent",
        icon: r.kind === "person" ? undefined : History,
      }));
      return [...recentResults, ...pages.slice(0, 5), ...actions];
    }

    const q = trimmed.toLowerCase();
    const matches = (r: Result) =>
      r.label.toLowerCase().includes(q) || (r.sub?.toLowerCase().includes(q) ?? false);

    const peopleResults: Result[] = peopleEnabled
      ? (people.data?.data ?? []).map((e) => ({
          key: `person:${e.id}`,
          kind: "person",
          group: "People",
          label: `${e.first_name} ${e.last_name}`,
          sub: [e.job_title, e.departments?.map((d) => d.name).join(", ")].filter(Boolean).join(" · ") || e.email,
          href: `/employees/${e.id}`,
          person: { firstName: e.first_name, lastName: e.last_name, avatarUrl: e.avatar_url, status: e.status },
        }))
      : [];

    return [...peopleResults, ...pages.filter(matches), ...actions.filter(matches)];
  }, [role, trimmed, recents, peopleEnabled, people.data]);

  const peopleTotal = people.data?.pagination.total ?? 0;
  const showSeeAllPeople = peopleEnabled && peopleTotal > results.filter((r) => r.kind === "person").length;
  const peopleLoading = canSearchPeople && trimmed.length >= MIN_PEOPLE_QUERY && (debounced !== trimmed || people.isFetching);

  // Highlighted row, clamped so it stays valid when results shrink.
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  // Scroll the highlighted row into view during keyboard navigation.
  useEffect(() => {
    document.getElementById(`gs-opt-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const close = () => {
    setOpen(false);
    setMobileOpen(false);
    inputRef.current?.blur();
  };

  const select = (result: Result) => {
    if (user) {
      saveRecent(user.id, {
        key: result.key,
        kind: result.kind,
        label: result.label,
        sub: result.sub,
        href: result.href,
        person: result.person,
      });
    }
    setQuery("");
    close();
    navigate(result.href);
  };

  const seeAllPeople = () => {
    setQuery("");
    close();
    navigate(`/employees?q=${encodeURIComponent(trimmed)}`);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive(results.length ? (activeIndex + 1) % results.length : 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(results.length ? (activeIndex - 1 + results.length) % results.length : 0);
    } else if (event.key === "Enter") {
      const result = results[activeIndex];
      if (result) {
        event.preventDefault();
        select(result);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (query) setQuery("");
      else close();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  if (!user) return null;

  const expanded = open && (results.length > 0 || trimmed.length > 0);
  let lastGroup = "";

  return (
    <>
      {/* Small screens: icon that expands the field over the header */}
      <button
        type="button"
        onClick={() => {
          setMobileOpen(true);
          setOpen(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
        aria-label="Search"
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
      >
        <Search aria-hidden="true" className="h-4.5 w-4.5" />
      </button>

      <div
        ref={containerRef}
        className={cn(
          "lg:relative lg:block",
          mobileOpen
            ? "fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-2 border-b border-border bg-surface px-3 lg:static lg:h-auto lg:border-0 lg:bg-transparent lg:px-0"
            : "hidden"
        )}
      >
        {mobileOpen && (
          <button
            type="button"
            onClick={close}
            aria-label="Close search"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-slate-100 lg:hidden"
          >
            <ArrowLeft aria-hidden="true" className="h-4.5 w-4.5" />
          </button>
        )}

        {/* Field */}
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-light"
          />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={canSearchPeople ? "Search people, pages and actions" : "Search pages and actions"}
            aria-expanded={expanded}
            aria-controls={LISTBOX_ID}
            aria-autocomplete="list"
            aria-activedescendant={expanded && results[activeIndex] ? `gs-opt-${activeIndex}` : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder={canSearchPeople ? "Search people, pages, actions…" : "Search pages and actions…"}
            autoComplete="off"
            spellCheck={false}
            className={cn(
              "h-9 w-full rounded-lg border bg-background pl-9 pr-16 text-sm text-foreground placeholder:text-muted-light",
              "transition-[width,border-color,background-color,box-shadow] duration-200",
              "focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15",
              "lg:w-72 lg:focus:w-96",
              expanded ? "border-primary bg-surface lg:w-96" : "border-border"
            )}
          />
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {query ? (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="flex h-6 w-6 items-center justify-center rounded text-muted-light hover:bg-slate-100 hover:text-foreground"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="hidden rounded border border-border bg-surface px-1.5 py-0.5 font-sans text-[10px] font-medium text-muted lg:block">
                {shortcutLabel}
              </kbd>
            )}
          </div>
        </div>

        {/* Results */}
        {expanded && (
          <div
            className={cn(
              "absolute z-50 overflow-hidden rounded-xl border border-border bg-surface shadow-xl",
              "inset-x-3 top-[calc(100%+0.25rem)] lg:inset-x-auto lg:right-0 lg:top-[calc(100%+0.5rem)] lg:w-md"
            )}
          >
            <ul
              id={LISTBOX_ID}
              role="listbox"
              aria-label="Search results"
              className="max-h-[min(28rem,70vh)] overflow-y-auto overscroll-contain p-1.5"
            >
              {results.map((result, index) => {
                const showHeading = result.group !== lastGroup;
                lastGroup = result.group;
                const isActive = index === activeIndex;
                const Icon = result.icon;

                return (
                  <li key={result.key} role="presentation">
                    {showHeading && (
                      <div
                        role="presentation"
                        className="flex items-center justify-between px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted"
                      >
                        {result.group}
                        {result.group === "People" && peopleLoading && (
                          <Loader2 aria-hidden="true" className="h-3 w-3 animate-spin" />
                        )}
                      </div>
                    )}

                    <div
                      id={`gs-opt-${index}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseMove={() => setActive(index)}
                      onClick={() => select(result)}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2",
                        isActive ? "bg-primary-light" : "hover:bg-slate-50"
                      )}
                    >
                      {result.person ? (
                        <PersonAvatar
                          firstName={result.person.firstName}
                          lastName={result.person.lastName}
                          avatarUrl={result.group === "Recent" ? null : result.person.avatarUrl}
                          size="sm"
                        />
                      ) : (
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            result.kind === "action" ? "bg-primary-light text-primary" : "bg-slate-100 text-muted"
                          )}
                        >
                          {Icon && <Icon aria-hidden="true" className="h-4 w-4" />}
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          <Highlight text={result.label} query={trimmed} />
                        </p>
                        {result.sub && (
                          <p className="truncate text-xs text-muted">
                            <Highlight text={result.sub} query={trimmed} />
                          </p>
                        )}
                      </div>

                      {result.person?.status && result.group === "People" ? (
                        <StatusBadge status={result.person.status} />
                      ) : (
                        isActive && <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                      )}
                    </div>
                  </li>
                );
              })}

              {/* Searching people, before the first result arrives */}
              {peopleLoading && !results.some((r) => r.kind === "person") && (
                <li role="presentation" className="flex items-center gap-2 px-2.5 py-3 text-sm text-muted">
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Searching people…
                </li>
              )}

              {trimmed && results.length === 0 && !peopleLoading && (
                <li role="presentation" className="px-2.5 py-8 text-center">
                  <p className="text-sm font-medium text-foreground">No results for “{trimmed}”</p>
                  <p className="mt-1 text-xs text-muted">
                    {canSearchPeople
                      ? "Try a name, email, employee ID or page name."
                      : "Try a page name such as “leave” or “documents”."}
                  </p>
                </li>
              )}

              {canSearchPeople && trimmed.length > 0 && trimmed.length < MIN_PEOPLE_QUERY && (
                <li role="presentation" className="px-2.5 py-2 text-xs text-muted">
                  Type at least {MIN_PEOPLE_QUERY} characters to search people.
                </li>
              )}
            </ul>

            <div className="flex items-center justify-between gap-3 border-t border-border bg-slate-50 px-3 py-2 text-[11px] text-muted">
              <span className="hidden items-center gap-3 sm:flex">
                <span><kbd className="font-sans font-semibold">↑↓</kbd> navigate</span>
                <span><kbd className="font-sans font-semibold">↵</kbd> open</span>
                <span><kbd className="font-sans font-semibold">esc</kbd> close</span>
              </span>
              {showSeeAllPeople && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={seeAllPeople}
                  className="ml-auto inline-flex items-center gap-1 rounded font-medium text-primary hover:text-primary-hover"
                >
                  See all {peopleTotal} people <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default GlobalSearch;
