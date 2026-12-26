// Only first-screen art blocks Play; biome, rival, boss and prop art streams in on demand.
// SkulHunter's opening-night guest list: the first arena's essentials get the fast lane.
export const CORE_IMAGE_IDS = [
  'hero_warden', 'floor_grass', 'deco_bush', 'deco_rock',
  'yokai_oni', 'yokai_kitsune', 'yokai_kappa',
];
export function createImageLoader() {
  const imgs = {};
  const done = new Set();
  const pending = new Map();

  function loadOne(id) {
    if (done.has(id)) return Promise.resolve(imgs[id] || null);
    if (pending.has(id)) return pending.get(id);
    const asset = window.lib?.getAsset?.(id);
    if (!asset?.url) { done.add(id); return Promise.resolve(null); }
    const promise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { imgs[id] = img; done.add(id); pending.delete(id); resolve(img); };
      img.onerror = () => { done.add(id); pending.delete(id); resolve(null); };
      img.src = asset.url;
    });
    pending.set(id, promise);
    return promise;
  }

  function load(ids, onProgress) {
    const unique = [...new Set(ids)];
    let count = 0;
    onProgress?.(0, unique.length);
    return Promise.all(unique.map((id) => loadOne(id).then((img) => {
      count++;
      onProgress?.(count, unique.length);
      return img;
    })));
  }

  return { imgs, load, has: (id) => done.has(id) };
}

// Backwards-compatible convenience for small callers.
export function loadImages(ids = CORE_IMAGE_IDS) {
  const loader = createImageLoader();
  return { imgs: loader.imgs, ready: loader.load(ids), load: loader.load };
}
