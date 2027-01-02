import { Component, lazy, Suspense, type ComponentProps, type ComponentType } from "react";
import { CHUNK_RELOAD_FLAG } from "@/lib/chunk-load-error";
import { safeSessionGetItem } from "@/lib/safeStorage";

/**
 * Lazy component for chrome that is optional to the page (a breadcrumb
 * disclosure, a contact link). It renders outside RouteErrorBoundary, so a
 * rejected chunk import must degrade to nothing instead of unmounting the app.
 *
 * React.lazy caches a rejection for the life of the lazy object, and the
 * browser's module map caches a failed `import()` per URL, so calling the same
 * import again rejects without a request. The lazy is therefore recreated, and
 * the retry imports the failed chunk's URL with a `?retry=n` suffix, which the
 * browser has never seen (`retryingImport`). The chunk's own dependencies keep
 * their URLs and are shared with the app. The retry is triggered when the
 * browser reports `online`, when the component mounts again, and when
 * `retryOptionalChunks()` is called (route change, user intent), never by a
 * loop.
 */
const RETRY_EVENT = "awesome:retry-optional-chunks";

export function retryOptionalChunks() {
  window.dispatchEvent(new Event(RETRY_EVENT));
}

/**
 * The address of the chunk the importer asks for, read from its own
 * `import("./chunk-hash.js")`, which the build leaves as a literal. The error
 * message is no guide when there is one: WebKit's names no file, and another
 * browser's can name a shared dependency, whose module must never stand in for
 * the chunk. A literal followed by `.then` picks a part of a merged file, so
 * its address alone is not the same module. A failed CSS preload is not a
 * failed module, so the importer itself runs again.
 */
function failedChunkUrl(error: unknown, importer: () => unknown): string | undefined {
  const message = error instanceof Error ? error.message : "";
  if (message.startsWith("Unable to preload")) return undefined;
  const literal = /\bimport\(\s*["'`]([^"'`]+)["'`]\s*\)(\s*\.then\b)?/.exec(String(importer));
  if (literal?.[2]) return undefined;
  const raw = literal?.[1] ?? /https?:\/\/[^\s"')]+/.exec(message)?.[0];
  if (!raw) return undefined;
  const url = new URL(raw, import.meta.url);
  return url.origin + url.pathname;
}

/** `importer`, except that after a failure it asks for an address the browser
 * has not cached as failed. */
export function retryingImport<M>(importer: () => Promise<M>): () => Promise<M> {
  let failedUrl: string | undefined;
  let attempt = 0;
  return () => {
    const load = failedUrl
      ? (import(/* @vite-ignore */ `${failedUrl}?retry=${++attempt}`) as Promise<M>)
      : importer();
    return load.catch((error: unknown) => {
      failedUrl = failedChunkUrl(error, importer) ?? failedUrl;
      throw error;
    });
  };
}

/**
 * `importer` for a page. WebKit still refuses a file that failed once after the
 * page is reloaded, without asking the server. So in a reloaded document, or a
 * tab that has reloaded itself for such a failure, a failed file is asked for
 * once more under an address the browser has not seen. Its own imports keep
 * their addresses: if one of those failed too, the first error stands. Once per
 * document: resource links ask for their page on every hover, and each new
 * address would be another download.
 */
export function retryAfterReload<M>(importer: () => Promise<M>): () => Promise<M> {
  let again: Promise<M> | undefined;
  return () =>
    importer().catch((error: unknown) => {
      const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const reloaded = entry?.type === "reload" || safeSessionGetItem(CHUNK_RELOAD_FLAG) !== null;
      const url = reloaded && navigator.onLine ? failedChunkUrl(error, importer) : undefined;
      if (!url) throw error;
      again ??= import(/* @vite-ignore */ `${url}?retry=${Date.now()}`) as Promise<M>;
      return again.catch(() => {
        throw error;
      });
    });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- props are contravariant; any accepts every component's own props
export function lazyOptional<M, T extends ComponentType<any>>(
  importer: () => Promise<M>,
  pick: (module: M) => T = (module) => (module as { default: T }).default,
) {
  let failed = false;
  const load = retryingImport(importer);
  const create = () =>
    lazy(() =>
      load().then(
        (module) => ({ default: pick(module) }),
        (error: unknown) => {
          failed = true;
          throw error;
        },
      ),
    );
  let Inner = create();
  const renew = () => {
    if (!failed) return;
    failed = false;
    Inner = create();
  };

  class OptionalChunk extends Component<ComponentProps<T>, { hasError: boolean }> {
    state = { hasError: false };

    static getDerivedStateFromError() {
      return { hasError: true };
    }

    constructor(props: ComponentProps<T>) {
      super(props);
      renew();
    }

    componentDidMount() {
      window.addEventListener("online", this.handleRetry);
      window.addEventListener(RETRY_EVENT, this.handleRetry);
    }

    componentWillUnmount() {
      window.removeEventListener("online", this.handleRetry);
      window.removeEventListener(RETRY_EVENT, this.handleRetry);
    }

    handleRetry = () => {
      if (!this.state.hasError) return;
      renew();
      this.setState({ hasError: false });
    };

    render() {
      if (this.state.hasError) return null;
      return (
        <Suspense fallback={null}>
          <Inner {...(this.props as ComponentProps<T>)} />
        </Suspense>
      );
    }
  }

  return OptionalChunk;
}
