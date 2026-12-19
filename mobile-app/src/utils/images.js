import { CATALOG_IMAGES } from './catalogImages';

const LOCAL_IMAGES = {
  ...CATALOG_IMAGES,
  '/images/cat-food-cutout.jpg': require('../../assets/images/cat-food-cutout.jpg'),
  '/images/cat-fresh-cutout.jpg': require('../../assets/images/cat-fresh-cutout.jpg'),
  '/images/cat-superzu-cutout.jpg': require('../../assets/images/cat-superzu-cutout.jpg'),
  '/images/cat-fresh.jpg': require('../../assets/images/cat-fresh.jpg'),
  '/images/cat-room.jpg': require('../../assets/images/cat-room.jpg'),
  '/images/zu-superman-splash.jpg': require('../../assets/images/zu-superman-splash.jpg'),
  '/images/hero-breakfast-dosa.jpg': require('../../assets/images/hero-breakfast-dosa.jpg'),
};

export function resolveImageSource(src, fallback = null) {
  if (!src) return fallback;
  if (typeof src === 'number') return src;
  if (typeof src === 'string') {
    const trimmed = src.trim();
    if (LOCAL_IMAGES[trimmed]) return LOCAL_IMAGES[trimmed];
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image')) {
      return { uri: trimmed };
    }
  }
  return fallback;
}

export function getShopHeroPhoto(shop, foodItems = []) {
  if (shop?.mainImage) return shop.mainImage;
  const itemWithImg = foodItems.find((f) => f.shopId === shop?.id && f.image);
  return itemWithImg?.image || '';
}
