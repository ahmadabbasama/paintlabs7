import { Painting, ProductVariant } from '../types';
import { isPosterPainting } from './posters';

export const DELIVERY_ESTIMATE_TEXT = 'Delivered across GIKI within 4–5 days';

export interface SizeOptionMeta {
  shortLabel: string;
  size: string;
}

/**
 * Normalize a painting's variants into the 5 exact sizes requested for Paint Labs:
 *  1. Small (4×4 in)      -> exact existing Small (6×6 in) price
 *  2. Medium (8×8 in)     -> exact existing Large (12×12 in) price
 *  3. Large (12×12 in)    -> Medium price + Rs. 50
 *  4. X Large (24×18 in)  -> exact existing Frame (9.5×13.5 in) price
 *  5. Frame (9.5×13.5 in) -> exact existing Frame (9.5×13.5 in) price
 *
 * Posters are NEVER modified.
 */
export function buildFivePaintingVariants(
  basePrice: number,
  idKey: string,
  existingVariants?: ProductVariant[]
): ProductVariant[] {
  const vars = Array.isArray(existingVariants) ? existingVariants : [];

  // Detect if already migrated to the 5-size schema (idempotent guard so +50 is never applied twice).
  const alreadyMigrated =
    vars.length === 5 &&
    vars.some((v) => v.size.replace(/\s+/g, '') === '4×4in') &&
    vars.some((v) => v.size.replace(/\s+/g, '') === '8×8in') &&
    vars.some((v) => v.size.replace(/\s+/g, '') === '24×18in');

  if (alreadyMigrated) {
    return vars.map((v) => ({ ...v, frame: '' }));
  }

  const findVariant = (matcher: (v: ProductVariant) => boolean) => vars.find(matcher);

  const oldSmall = findVariant(
    (v) =>
      v.name.toLowerCase().includes('small') ||
      v.size.replace(/\s+/g, '').includes('6×6') ||
      v.size.replace(/\s+/g, '').includes('6x6') ||
      v.size.replace(/\s+/g, '').includes('4×4') ||
      v.size.replace(/\s+/g, '').includes('4x4')
  );
  const oldLarge = findVariant(
    (v) =>
      (v.name.toLowerCase().includes('large') && !v.name.toLowerCase().includes('x large')) ||
      v.size.replace(/\s+/g, '').includes('12×12') ||
      v.size.replace(/\s+/g, '').includes('12x12')
  );
  const oldFrame = findVariant(
    (v) =>
      v.name.toLowerCase().includes('frame') ||
      v.size.replace(/\s+/g, '').includes('9.5×13.5') ||
      v.size.replace(/\s+/g, '').includes('9.5x13.5')
  );

  const smallPrice = oldSmall ? basePrice + oldSmall.priceDelta : Math.max(50, basePrice - 100);
  const mediumPrice = oldLarge ? basePrice + oldLarge.priceDelta : basePrice;
  const largePrice = mediumPrice + 50;
  const framePrice = oldFrame ? basePrice + oldFrame.priceDelta : basePrice + 300;
  const xLargePrice = framePrice;

  return [
    {
      id: `v-sml-${idKey}`,
      name: 'Small (4×4 in)',
      size: '4×4 in',
      frame: '',
      priceDelta: smallPrice - basePrice,
      inStock: true,
    },
    {
      id: `v-med-${idKey}`,
      name: 'Medium (8×8 in)',
      size: '8×8 in',
      frame: '',
      priceDelta: mediumPrice - basePrice,
      inStock: true,
    },
    {
      id: `v-lrg-${idKey}`,
      name: 'Large (12×12 in)',
      size: '12×12 in',
      frame: '',
      priceDelta: largePrice - basePrice,
      inStock: true,
    },
    {
      id: `v-xlrg-${idKey}`,
      name: 'X Large (24×18 in)',
      size: '24×18 in',
      frame: '',
      priceDelta: xLargePrice - basePrice,
      inStock: true,
    },
    {
      id: `v-frm-${idKey}`,
      name: 'Frame (9.5×13.5 in)',
      size: '9.5×13.5 in',
      frame: '',
      priceDelta: framePrice - basePrice,
      inStock: true,
    },
  ];
}

export function getShortSizeLabel(variant: ProductVariant): string {
  const n = variant.name.toLowerCase();
  if (n.includes('x large') || n.includes('xlarge') || n.includes('24×18')) return 'X Large';
  if (n.includes('small') || n.includes('4×4')) return 'Small';
  if (n.includes('medium') || n.includes('8×8')) return 'Medium';
  if (n.includes('large') || n.includes('12×12')) return 'Large';
  if (n.includes('frame') || n.includes('9.5×13.5')) return 'Frame';
  return variant.name;
}

export function normalizePaintingForStorefront(painting: Painting): Painting {
  const normalizedLeadTime =
    !painting.leadTime || painting.leadTime.includes('2–3') || painting.leadTime.includes('2-3')
      ? DELIVERY_ESTIMATE_TEXT
      : painting.leadTime;

  if (isPosterPainting(painting)) {
    return normalizedLeadTime === painting.leadTime
      ? painting
      : { ...painting, leadTime: normalizedLeadTime };
  }

  const idKey = painting.id.replace(/[^a-zA-Z0-9_-]/g, '');
  return {
    ...painting,
    leadTime: normalizedLeadTime,
    variants: buildFivePaintingVariants(painting.basePrice, idKey, painting.variants),
  };
}
