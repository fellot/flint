export interface CriticRating {
  score: number;
  display_score: string;
  score_kind: 'point' | 'plus' | 'range';
  verification: string;
  source_urls: string[];
  researched_on?: string;
}
export type CriticRatings = Partial<Record<'wine_advocate' | 'james_suckling', CriticRating>>;

export interface Wine {
  id: string;
  bottle: string;
  country: string;
  region: string;
  vintage: number;
  drinkingWindow: string;
  peakYear: number | string;
  foodPairingNotes: string;
  mealToHaveWithThisWine: string;
  style: string;
  grapes: string;
  status: 'in_cellar' | 'consumed' | 'sold' | 'gifted';
  consumedDate: string | null;
  notes: string;
  rating: number | null; // Historical cellar rating, not a personal review.
  criticRating?: number | null;
  criticRatings?: CriticRatings;
  myRating?: number | null;
  myComment?: string;
  inMyJournal?: boolean;
  participants?: { id: string; name: string }[];
  price: number | null;
  location: string;
  shelfPosition?: number | null; // Order within a fridge level; null means alphabetical after ordered wines.
  quantity: number;
  technical_sheet?: string;
  bottle_image?: string;
  fromCellar?: boolean; // true if wine was originally in cellar, false if consumed from outside
  coravin?: boolean;
  coravinDate?: string | null;
}

export interface WineFilters {
  country: string;
  region: string;
  style: string;
  vintage: string;
  status: string;
  coravin: string;
  search: string;
}

export interface WineFormData {
  personIds?: string[];
  rating?: number | null;
  comment?: string;
  bottle: string;
  country: string;
  region: string;
  vintage: number;
  drinkingWindow: string;
  peakYear: number | string;
  foodPairingNotes: string;
  mealToHaveWithThisWine: string;
  style: string;
  grapes: string;
  location: string;
  quantity: number;
  price?: number;
  notes?: string;
  technical_sheet?: string;
  bottle_image?: string;
  fromCellar?: boolean;
  coravin?: boolean;
  coravinDate?: string | null;
  status?: 'in_cellar' | 'consumed' | 'sold' | 'gifted';
  consumedDate?: string | null;
  dataSource?: string;
}
