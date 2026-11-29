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
  takeWhile,
  tap,
} from 'rxjs';
import { CandidateApi } from '../../core/candidate-api';
import { ResultsState } from '../../core/candidate.models';
import { HumanizePipe } from '../../shared/humanize.pipe';
import { Icon } from '../../shared/icon';
import { ResultsGrid } from '../../shared/results-grid';

@Component({
  selector: 'app-search-panel',
  imports: [ResultsGrid, HumanizePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-panel.html',
})
export class SearchPanel {
  private readonly api = inject(CandidateApi);

  protected readonly searchText = signal('');
  protected readonly major = signal('');
  protected readonly location = signal('');
  protected readonly refresh = signal(0);
  private readonly refresh$ = toObservable(this.refresh);

  protected readonly state = signal<ResultsState>({ status: 'loading', items: [] });

  // Retry failed metadata requests until the dropdowns have been populated.
  protected readonly options = toSignal(
    this.refresh$.pipe(
      switchMap(() => this.api.filters().pipe(catchError(() => of(null)))),
      takeWhile((options) => options === null, true),
    ),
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
      this.refresh$,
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
