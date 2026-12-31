// Vercel's private preview and localhost are intentionally not accepted by
// the public API's production-only CORS allow-list. Keep the same-origin,
// read-only preview catalogue separate from authenticated or write APIs.
export const PUBLIC_HOME_PATHS = {
 cards: '/api/cards',
 products: '/api/products',
 event: '/api/events/active',
} as const;
export type PublicHomeResource = keyof typeof PUBLIC_HOME_PATHS;
export function usesPreviewHomeData() {
 if(typeof window==='undefined')return false;
 const host=window.location.hostname;
 return host.endsWith('.vercel.app')||host==='localhost'||host==='127.0.0.1';
}
export function publicHomeEndpoint(resource:PublicHomeResource) {
 return usesPreviewHomeData()?'/api/home-data/'+resource+'/':`${process.env.NEXT_PUBLIC_API_URL}${PUBLIC_HOME_PATHS[resource]}`;
}
