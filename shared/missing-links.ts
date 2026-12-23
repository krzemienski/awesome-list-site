import { normalizeTagPathSegment, tagLandingPath } from './tagNormalize';

/** An unknown tag is not the same thing as its nearest neighbour. Offer a
 * choice, not a redirect. Keep these available without client-side routing. */
export function missingLinks(pathname: string) {
  if (pathname.startsWith('/resource/')) {
    return [{ path: '/search', label: 'Search for a resource' }];
  }
  const segment = /^\/tag\/([^/]+)$/.exec(pathname)?.[1];
  if (!segment || segment.length > 100) return [];
  const tag = normalizeTagPathSegment(segment);
  if (!tag) return [];
  const query = tag.replaceAll('-', ' ');
  return [
    ...(tag === 'deployment' ? [{ path: tagLandingPath('cloud deployment'), label: 'Cloud deployment' }] : []),
    { path: `/search?q=${encodeURIComponent(query)}`, label: `Search for “${query}”` },
  ];
}
