/** Wall time until headers. Concurrent spans are counted once: running SQL
 * takes precedence over queueing, then cache work, then remaining app time. */
export class PageTiming {
  private since = performance.now();
  private active = { db: 0, wait: 0, cache: 0 };
  private elapsed = { server: 0, db: 0, cache: 0, wait: 0 };
  private misses = 0;
  private hits = 0;

  private flush() {
    const now = performance.now();
    const key = this.active.db
      ? "db"
      : this.active.wait
        ? "wait"
        : this.active.cache
          ? "cache"
          : "server";
    this.elapsed[key] += now - this.since;
    this.since = now;
  }

  start(key: keyof PageTiming["active"]) {
    this.flush();
    this.active[key]++;
    return () => {
      this.flush();
      this.active[key]--;
    };
  }

  hit(missed: boolean) {
    if (missed) this.misses++;
    else this.hits++;
  }

  header() {
    this.flush();
    const result = this.misses ? "miss" : this.hits ? "hit" : "none";
    return Object.entries(this.elapsed)
      .map(
        ([key, value]) =>
          `${key};dur=${value.toFixed(1)}${key === "cache" ? `;desc="${result}"` : ""}`,
      )
      .join(", ");
  }
}
