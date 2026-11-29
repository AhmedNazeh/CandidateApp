import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Candidate, FilterOptions, MatchResult, SearchFilters } from './candidate.models';

// The .NET API (backend/CandidateApp.Api). It allows CORS from http://localhost:4200.
export const API_BASE_URL = 'http://localhost:5038';

@Injectable({ providedIn: 'root' })
export class CandidateApi {
  private readonly http = inject(HttpClient);

  search(filters: SearchFilters): Observable<Candidate[]> {
    let params = new HttpParams();

    const search = filters.search.trim();
    if (search) {
      params = params.set('search', search);
    }
    if (filters.major) {
      params = params.set('major', filters.major);
    }
    if (filters.location) {
      params = params.set('location', filters.location);
    }

    return this.http.get<Candidate[]>(`${API_BASE_URL}/api/candidates`, { params });
  }

  filters(): Observable<FilterOptions> {
    return this.http.get<FilterOptions>(`${API_BASE_URL}/api/candidates/filters`);
  }

  match(prompt: string): Observable<MatchResult[]> {
    return this.http.post<MatchResult[]>(`${API_BASE_URL}/api/candidates/match`, { prompt });
  }
}
