import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { CandidateApi } from '../../core/candidate-api';
import { FilterOptions, ResultsState } from '../../core/candidate.models';
import { HumanizePipe } from '../../shared/humanize.pipe';
import { Icon } from '../../shared/icon';
import { ResultsGrid } from '../../shared/results-grid';

const NO_OPTIONS: FilterOptions = { majors: [], cities: [] };

@Component({
  selector: 'app-search-panel',
  imports: [ResultsGrid, HumanizePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      role="search"
      class="rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-900/5 sm:p-5"
      (submit)="$event.preventDefault()"
    >
      <div class="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <label for="search" class="mb-1.5 block text-sm font-medium text-slate-700">
            Name or skill
          </label>
          <div class="relative">
            <app-icon
              name="search"
              class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id="search"
              type="search"
              autocomplete="off"
              placeholder="e.g. Sara, social media"
              class="block min-h-11 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
              [value]="searchText()"
              (input)="searchText.set(readValue($event))"
            />
          </div>
        </div>

        <div>
          <label for="major" class="mb-1.5 block text-sm font-medium text-slate-700">Major</label>
          <select
            id="major"
            class="block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:border-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
            [value]="major()"
            (change)="major.set(readValue($event))"
          >
            <option value="">All majors</option>
            @for (option of options().majors; track option) {
              <option [value]="option">{{ option | humanize }}</option>
            }
          </select>
        </div>

        <div>
          <label for="location" class="mb-1.5 block text-sm font-medium text-slate-700">
            Location
          </label>
          <select
            id="location"
            class="block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus-visible:border-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
            [value]="location()"
            (change)="location.set(readValue($event))"
          >
            <option value="">All locations</option>
            @for (option of options().cities; track option) {
              <option [value]="option">{{ option | humanize }}</option>
            }
          </select>
        </div>
      </div>
    </form>

    <div class="mt-6">
      <app-results-grid
        [state]="state()"
        [clearable]="true"
        emptyMessage="No candidates match your search and filters."
        (retry)="refresh.update((n) => n + 1)"
        (clear)="clearFilters()"
      />
    </div>
  `,
})
export class SearchPanel {
  private readonly api = inject(CandidateApi);

  protected readonly searchText = signal('');
  protected readonly major = signal('');
  protected readonly location = signal('');
  protected readonly refresh = signal(0);

  protected readonly state = signal<ResultsState>({ status: 'loading', items: [] });

  // Dropdown values come from the API. If it is down, the dropdowns stay on "All".
  protected readonly options = toSignal(
    this.api.filters().pipe(catchError(() => of(NO_OPTIONS))),
    { initialValue: NO_OPTIONS },
  );

  constructor() {
    // Typing is debounced; the dropdowns search immediately.
    const text$ = toObservable(this.searchText).pipe(
      debounceTime(300),
      startWith(''),
      distinctUntilChanged(),
    );

    combineLatest([
      text$,
      toObservable(this.major),
      toObservable(this.location),
      toObservable(this.refresh),
    ])
      .pipe(
        // Keep showing the previous results while a new search runs (avoids flicker).
        tap(() =>
          this.state.update((current) =>
            current.status === 'ready' ? current : { status: 'loading', items: [] },
          ),
        ),
        // switchMap cancels the previous request when a new one starts.
        switchMap(([search, major, location]) =>
          this.api.search({ search, major, location }).pipe(
            map((candidates): ResultsState => ({
              status: 'ready',
              items: candidates.map((candidate) => ({ candidate })),
            })),
            catchError(() => of<ResultsState>({ status: 'error', items: [] })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((state) => this.state.set(state));
  }

  protected clearFilters(): void {
    this.searchText.set('');
    this.major.set('');
    this.location.set('');
  }

  protected readValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
}
