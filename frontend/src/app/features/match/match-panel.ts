import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, switchMap } from 'rxjs';
import { CandidateApi } from '../../core/candidate-api';
import { ResultsState } from '../../core/candidate.models';
import { ResultsGrid } from '../../shared/results-grid';

@Component({
  selector: 'app-match-panel',
  imports: [ResultsGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form
      class="rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-900/5 sm:p-5"
      (submit)="onSubmit($event)"
    >
      <label for="prompt" class="mb-1.5 block text-sm font-medium text-slate-700">
        Describe the candidate you need
      </label>
      <textarea
        id="prompt"
        rows="3"
        placeholder="e.g. Marketing graduate in Riyadh with social media and communication skills"
        class="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-600"
        [value]="prompt()"
        (input)="prompt.set(readValue($event))"
        (keydown.control.enter)="find()"
        (keydown.meta.enter)="find()"
      ></textarea>
      <p class="mt-1.5 text-xs text-slate-500">Tip: press Ctrl+Enter to search.</p>

      <div class="mt-4">
        <p class="text-xs font-medium tracking-wide text-slate-500 uppercase">Try an example</p>
        <ul class="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          @for (example of examples; track example) {
            <li>
              <button
                type="button"
                class="min-h-11 w-full rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-left text-sm text-indigo-800 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 sm:w-auto"
                (click)="prompt.set(example)"
              >
                {{ example }}
              </button>
            </li>
          }
        </ul>
      </div>

      <button
        type="submit"
        class="mt-5 min-h-11 w-full rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
        [disabled]="!canSubmit()"
      >
        {{ state().status === 'loading' ? 'Finding matches...' : 'Find matches' }}
      </button>
    </form>

    <div class="mt-6">
      <app-results-grid
        [state]="state()"
        idleMessage="Describe who you are looking for, or pick an example above."
        emptyMessage="No candidates matched that request. Try different wording."
        (retry)="find()"
      />
    </div>
  `,
})
export class MatchPanel {
  private readonly api = inject(CandidateApi);
  private readonly submit$ = new Subject<string>();

  // The first example is the sample request from the assessment brief.
  protected readonly examples = [
    'Marketing graduate in Riyadh with social media and communication skills.',
    'Finance graduate in Khobar with Excel skills',
    'Computer Science master in Jeddah with Python and cloud computing',
  ];

  protected readonly prompt = signal('');
  protected readonly state = signal<ResultsState>({ status: 'idle', items: [] });
  protected readonly canSubmit = computed(
    () => this.prompt().trim().length > 0 && this.state().status !== 'loading',
  );

  constructor() {
    this.submit$
      .pipe(
        // switchMap cancels the previous request if a new one starts.
        switchMap((prompt) =>
          this.api.match(prompt).pipe(
            map((results): ResultsState => ({ status: 'ready', items: results })),
            catchError(() => of<ResultsState>({ status: 'error', items: [] })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((state) => this.state.set(state));
  }

  protected find(): void {
    if (!this.canSubmit()) {
      return;
    }
    this.state.set({ status: 'loading', items: [] });
    this.submit$.next(this.prompt().trim());
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.find();
  }

  protected readValue(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
}
