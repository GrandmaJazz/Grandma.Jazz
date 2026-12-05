export const FAMILY_TITLES = [
  "Grandma", "Grandpa", "Mumma", "Papa", "Sister", "Brother", "Auntie",
  "Uncle", "Cousin", "Nephew", "Niece", "Little", "Big", "Our",
] as const;

export type FamilyTitle = typeof FAMILY_TITLES[number];
