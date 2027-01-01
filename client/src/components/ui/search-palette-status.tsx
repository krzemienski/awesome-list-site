import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Loader2, WifiOff } from "lucide-react";
import { ApiError } from "@/lib/queryClient";
import { SEARCH_QUERY_MAX_LENGTH } from "@shared/searchNormalize";

interface Props {
  showResults: boolean;
  queryLength: number;
  isPending: boolean;
  offline: boolean;
  resourceQuery: { isError: boolean; error: unknown; refetch: () => unknown };
  categoriesFailed: boolean;
  categoriesLoading: boolean;
  hasCategories: boolean;
  featuredFailed: boolean;
  inputRef: RefObject<HTMLInputElement>;
  keepNativeEnter: (event: KeyboardEvent) => void;
}

/**
 * The palette's status and loading messages. They live outside <CommandList>:
 * cmdk gives the list role=listbox, whose only allowed children are options and
 * groups. The region itself is always mounted, so it can announce changes and
 * take focus when the control that held it disappears.
 */
export function SearchPaletteStatus(props: Props) {
  const { showResults, queryLength, offline, resourceQuery, categoriesFailed, inputRef, keepNativeEnter } = props;
  const regionRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const [stillOffline, setStillOffline] = useState(false);

  useEffect(() => {
    if (!offline) {
      setStillOffline(false);
      return;
    }
    // Retry unmounts once the paused search runs again. Only when it holds
    // focus, hand that to the region: focusing the input would open a phone
    // keyboard nobody asked for.
    const onOnline = () => {
      if (document.activeElement === retryRef.current) regionRef.current?.focus();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [offline]);

  const retryOffline = () => {
    if (navigator.onLine === false) {
      setStillOffline(true);
      return;
    }
    regionRef.current?.focus();
    void resourceQuery.refetch();
  };

  let content: ReactNode = null;
  if (showResults) {
    if (queryLength > SEARCH_QUERY_MAX_LENGTH) {
      content = (
        <div className="search-palette-status search-palette-status-error" data-testid="search-too-long" role="alert">
          <span>
            Search is limited to {SEARCH_QUERY_MAX_LENGTH} characters. This query has{" "}
            {queryLength.toLocaleString()} — shorten it to search.
          </span>
        </div>
      );
    } else if (props.isPending) {
      content = (
        <div className="search-palette-status" data-testid="search-loading" role="status">
          <Loader2 className="animate-spin" />
          Searching…
        </div>
      );
    } else if (resourceQuery.isError) {
      content = (
        <div className="search-palette-status search-palette-status-error" data-testid="search-error" role="alert">
          {/* A 400 is the query itself being rejected: resending it
              can't succeed, so show the reason and no retry. */}
          {resourceQuery.error instanceof ApiError && resourceQuery.error.status === 400 ? (
            <span>{resourceQuery.error.message}</span>
          ) : (
            <>
              <span>Search failed. Please try again.</span>
              <button
                type="button"
                onKeyDown={keepNativeEnter}
                onClick={() => {
                  // This button unmounts while the refetch runs; keep
                  // the keyboard in the search input, where results land.
                  inputRef.current?.focus();
                  void resourceQuery.refetch();
                }}
              >
                Try again
              </button>
            </>
          )}
        </div>
      );
    } else if (offline || categoriesFailed) {
      content = (
        <>
          {offline && (
            <div className="search-palette-status" data-testid="search-offline" role="status">
              <WifiOff aria-hidden="true" />
              <strong>You’re offline</strong>
              <span>Resource results will load when your connection is back.</span>
              <button ref={retryRef} type="button" onKeyDown={keepNativeEnter} onClick={retryOffline}>
                Retry
              </button>
            </div>
          )}
          {categoriesFailed && (
            <div className="search-palette-inline-error" role="status">
              Categories are unavailable right now.
            </div>
          )}
        </>
      );
    }
  } else {
    const noCategoriesYet = !props.hasCategories;
    content = (
      <>
        {props.categoriesLoading && noCategoriesYet && (
          <div className="search-palette-inline-error" role="status">Loading categories…</div>
        )}
        {categoriesFailed && noCategoriesYet && (
          <div className="search-palette-inline-error" role="status">Categories are unavailable right now.</div>
        )}
        {props.featuredFailed && (
          <div className="search-palette-inline-error" role="status">Featured resources are unavailable right now.</div>
        )}
      </>
    );
  }

  return (
    <div ref={regionRef} tabIndex={-1} className="search-palette-status-region" data-testid="search-status-region">
      <p role="status" className={stillOffline ? "search-palette-inline-error text-center" : "sr-only"} data-testid="search-still-offline">
        {stillOffline ? "Still offline — reconnect and try again." : ""}
      </p>
      {content}
    </div>
  );
}
