export interface FamilyMember {
  id: string;
  title: string;
  name: string;
  email?: string;
  joinedMonth?: string | null;
}

export const INITIAL_FAMILY: FamilyMember[] = [];

import { FAMILY_TITLES } from "@shared/family-original/familyTitles";
export const TITLES: readonly string[] = FAMILY_TITLES;
