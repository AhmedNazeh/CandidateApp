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
  templateUrl: './match-panel.html',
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
  protected readonly submittedPrompt = signal('');
  protected readonly examplesExpanded = signal(true);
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
    this.runMatch(this.prompt().trim());
  }

  protected runMatch(prompt: string): void {
    this.submittedPrompt.set(prompt);
    this.examplesExpanded.set(false);
    this.state.set({ status: 'loading', items: [] });
    this.submit$.next(prompt);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.find();
  }

  protected readValue(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
}
