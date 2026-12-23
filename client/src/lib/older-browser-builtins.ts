// The build translates syntax for older browsers but not missing built-ins, so
// one call to `.at()` replaced a readable page with the error screen before
// Chrome 92 and Safari 15.4. Imported first, so these exist before any other
// module (or dependency) runs. Admin-only and optional built-ins are left out.
function define(target: object, name: string, value: unknown): void {
  if (name in target) return;
  Object.defineProperty(target, name, { value, writable: true, configurable: true });
}

function at(this: ArrayLike<unknown>, index: number): unknown {
  const position = Math.trunc(index) || 0;
  return this[position < 0 ? this.length + position : position];
}

define(Array.prototype, "at", at);
define(String.prototype, "at", at);
define(Object, "hasOwn", (target: object, key: PropertyKey) =>
  Object.prototype.hasOwnProperty.call(target, key));

if (typeof AbortSignal === "function") {
  define(AbortSignal, "timeout", (milliseconds: number) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), milliseconds);
    return controller.signal;
  });
}
