// Shapes returned by the .NET API (JSON is camelCase, enums travel as names).

export interface Candidate {
  id: number;
  name: string;
  major: string;
  city: string;
  educationLevel: string;
  yearsOfExperience: number;
  summary: string;
  skills: string[];
}

export interface MatchResult {
  candidate: Candidate;
  matchPercentage: number;
  matchedReasons: string[];
  matchedSkills: string[];
}

export interface FilterOptions {
  majors: string[];
  cities: string[];
}

export interface SearchFilters {
  search: string;
  major: string;
  location: string;
}

// What the results grid renders. Search results have no score or reasons.
export interface ResultItem {
  candidate: Candidate;
  matchPercentage?: number;
  matchedReasons?: string[];
  matchedSkills?: string[];
}

export interface ResultsState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  items: ResultItem[];
}
