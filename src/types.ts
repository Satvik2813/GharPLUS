export type UserRole = 'Dad' | 'Mom' | 'Son' | 'Daughter' | 'Grandpa' | 'Grandma';
export type DietType = 'Vegetarian' | 'Non-Veg' | 'Eggetarian' | 'Jain' | 'Sattvic' | 'Vegan';
export type Region = 'Telangana' | 'Andhra' | 'Tamil' | 'North Indian' | 'Other';

export interface FamilyMember {
  id: string;
  name: string;
  role: UserRole;
  age: number;
  dietType: DietType;
  nonVegRestrictedDays: number[]; // 0=Mon...6=Sun
  fastingDays: number[];
  healthConditions: string[];
  birthday?: string;
  activityLevel: 'Sedentary' | 'Light' | 'Moderate' | 'Active' | 'Very Active';
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  region: Region;
  weeklyBudget: number;
  pantryItems: string[];
  createdAt: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  estimatedPrice: number;
  category: string;
  preferredPlatform?: string;
  isChecked: boolean;
  addedForDish?: string;
  expiryDate?: string;
}

export interface WeeklyPlan {
  id: string;
  weekId: string; // '2026-W12'
  weekStart: string;
  budgetTotal: number;
  budgetUsed: number;
  days: DayPlan[];
  shoppingList: GroceryItem[];
}

export interface DayPlan {
  dayIndex: number;
  breakfast: MealSlot;
  lunch: MealSlot;
  evening: MealSlot;
  dinner: MealSlot;
  isFastingDay: boolean;
  isNonVegRestricted: boolean;
  festivalName?: string;
}

export interface MealSlot {
  dish: string;
  ingredients: GroceryItem[];
}

export interface Festival {
  name: string;
  month?: number;
  approxDay?: number;
  type?: 'lunar' | '9-day';
  ingredients: string[];
  extraBudget: number;
}

// --- Supabase Schema Types ---

export interface SupabaseFamily {
  id: string;
  name: string;
  region: string;
  dietary_preferences: string;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface SupabaseProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  family_id: string | null;
  budget_limit: number;
  role: 'admin' | 'member';
  updated_at: string;
  is_manual?: boolean;
  relation?: string;
}

export interface SupabaseOrder {
  id: string;
  family_id: string;
  platform: string;
  items: any[];
  total_amount: number;
  status: string;
  created_at: string;
}
