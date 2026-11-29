/** Public projection only. Never fall back to a locally invented catalog. */
export const PUBLIC_TEMPLATES = new Set(['studio-dark','light','technical']);
export function publicUrl(value, social = false) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    const protocols = social ? ['https:', 'http:'] : ['https:', 'http:', 'mailto:', 'tel:'];
    if (!protocols.includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}
function string(value, max, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw Error('INVALID_PUBLISHED_SITE');
  return value;
}
export function readPublishedSite(input) {
  const d = input?.document;
  if (!d || d.schema !== 1 || !d.profile || !['dark','light','technical'].includes(d.theme) ||
      !/^#[a-f0-9]{6}$/i.test(d.accent) || !Array.isArray(d.items) || d.items.length > 100) throw Error('INVALID_PUBLISHED_SITE');
  const profile = {name: string(d.profile.name, 100, true), bio: string(d.profile.bio, 1000),
    logoText: string(d.profile.logoText, 8, true), youtube: publicUrl(d.profile.youtube, true), instagram: publicUrl(d.profile.instagram, true)};
  const ids = new Set();
  const items = d.items.filter(i => i.visible === true).map(i => {
    if (!i || !['machine','link','video'].includes(i.type)) throw Error('INVALID_PUBLISHED_SITE');
    const item = {id: string(i.id, 100, true), type: i.type, title: string(i.title, 150, true), description: string(i.description ?? '', 1000), visible:true};
    if (ids.has(item.id)) throw Error('INVALID_PUBLISHED_SITE');
    ids.add(item.id);
    if (i.type === 'machine') {
      if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(i.productId) || !['free','paid'].includes(i.access) ||
          !Number.isSafeInteger(i.priceIdr) || i.priceIdr < 0 || (i.access === 'free' ? i.priceIdr !== 0 : i.priceIdr < 1) ||
          !PUBLIC_TEMPLATES.has(i.template)) throw Error('INVALID_PUBLISHED_SITE');
      Object.assign(item, {productId:i.productId, access:i.access, priceIdr:i.priceIdr, template:i.template});
    } else {
      item.url = publicUrl(i.url);
      if (!item.url) throw Error('INVALID_PUBLISHED_SITE');
    }
    return item;
  });
  return {revision:input.revision, publishedAt:input.publishedAt, document:{schema:1,profile,theme:d.theme,accent:d.accent,items}};
}
export function workspaceUrl(item) {
  if (item.type !== 'machine' || !PUBLIC_TEMPLATES.has(item.template) || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(item.productId)) throw Error('INVALID_MACHINE');
  return '/workspace.html?'+new URLSearchParams({product:item.productId,template:item.template});
}
export function accentInk(hex) {
  const channels = hex.slice(1).match(/../g).map(c => parseInt(c,16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  const luminance = .2126*channels[0]+.7152*channels[1]+.0722*channels[2];
  return luminance > .179 ? '#101510' : '#ffffff';
}
