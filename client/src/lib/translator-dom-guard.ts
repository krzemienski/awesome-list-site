// Browser translators (Chrome Translate) replace text nodes with <font>
// wrappers behind React's back. React then calls removeChild/insertBefore with
// a node that is no longer a child of its parent, the call throws NotFoundError
// and the route falls to the error screen. This is the workaround Dan Abramov
// posted in facebook/react#11538 (comment 417504600): skip the stale operation
// instead of throwing, and say so once.
const GUARD_FLAG = "__translatorDomGuard";

type GuardedNode = typeof Node & { [GUARD_FLAG]?: true };

let warned = false;
function warnOnce(message: string, ...details: unknown[]) {
  if (warned) return;
  warned = true;
  console.warn(`[translator-dom-guard] ${message}`, ...details);
}

if (typeof Node === "function" && Node.prototype && !(Node as GuardedNode)[GUARD_FLAG]) {
  (Node as GuardedNode)[GUARD_FLAG] = true;

  // eslint-disable-next-line @typescript-eslint/unbound-method -- invoked with .call(this) below
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function removeChild<T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      warnOnce("skipped removeChild of a node that is not a child (page translated?)", child, this);
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  // eslint-disable-next-line @typescript-eslint/unbound-method -- invoked with .call(this) below
  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function insertBefore<T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      warnOnce("appended instead of insertBefore with a reference node that is not a child (page translated?)", referenceNode, this);
      // A detached translation anchor must not also swallow the new UI.
      return this.appendChild(newNode);
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  };
}
