export const productColours: Record<string, readonly string[]> = {
  '69296a1cbe2f425d5baed4a7': ['Cream', 'Black', 'Brown'],
  '6aaa37a3af0110889be25e65': ['Black', 'White'],
};
export const cartItemKey = (item: { productId: string; colour?: string; size?: string }) =>
  `${item.productId}:${item.colour || ''}:${item.size || ''}`;

export const SHIRT_ID = '6aaa37d4af0110889be25e6c';
export const SHIRT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export const SHIRT_COLOURS = ['Black', 'Beige'] as const;
export type ShirtSize = typeof SHIRT_SIZES[number];
export type ShirtColour = typeof SHIRT_COLOURS[number];
export type ShirtVariant = `${ShirtColour}:${ShirtSize}`;
export const shirtVariant = (colour: ShirtColour, size: ShirtSize): ShirtVariant => `${colour}:${size}`;
export const SHIRT_IMAGE_INDEX: Record<ShirtColour, number> = { Black: 2, Beige: 1 };

export function shirtStock(value: unknown): ShirtVariant[] {
  if (!Array.isArray(value)) return [];
  return SHIRT_COLOURS.flatMap(colour =>
    SHIRT_SIZES.map(size => shirtVariant(colour, size)).filter(variant => value.includes(variant)));
}

export function hasShirtOptions(line: { colour?: string; size?: string }): boolean {
  return SHIRT_COLOURS.some(colour => colour === line.colour) && SHIRT_SIZES.some(size => size === line.size);
}

export function productImageIndex(id: string, colour?: string): number {
  if (id === SHIRT_ID && (colour === 'Black' || colour === 'Beige')) return SHIRT_IMAGE_INDEX[colour];
  return Math.max(0, productColours[id]?.indexOf(colour || '') ?? 0);
}
