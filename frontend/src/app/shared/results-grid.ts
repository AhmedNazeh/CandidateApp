import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ResultsState } from '../core/candidate.models';
import { CandidateCard } from './candidate-card';
import { Icon } from './icon';

@Component({
  selector: 'app-results-grid',
  imports: [CandidateCard, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-label="Results">
      <p class="mb-4 min-h-6 text-base font-semibold text-slate-800" aria-live="polite">
        {{ summary() }}
      </p>

      @switch (state().status) {
        @case ('loading') {
          <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            @for (n of skeletons; track n) {
              <li
                class="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 motion-reduce:animate-none"
              >
                <div class="flex items-center gap-3">
                  <div class="size-11 rounded-full bg-slate-200"></div>
                  <div class="flex-1 space-y-2">
                    <div class="h-3 w-2/3 rounded bg-slate-200"></div>
                    <div class="h-3 w-1/2 rounded bg-slate-100"></div>
                  </div>
                </div>
                <div class="mt-6 space-y-2">
                  <div class="h-3 w-full rounded bg-slate-100"></div>
                  <div class="h-3 w-5/6 rounded bg-slate-100"></div>
                  <div class="h-3 w-2/3 rounded bg-slate-100"></div>
                </div>
              </li>
            }
          </ul>
        }

        @case ('error') {
          <div
            role="alert"
            class="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <p class="text-sm">
              Could not reach the API. Make sure it is running on
              <span class="font-semibold">http://localhost:5038</span>, then try again.
            </p>
            <button
              type="button"
              class="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              (click)="retry.emit()"
            >
              Retry
            </button>
          </div>
        }

        @case ('ready') {
          @if (state().items.length === 0) {
            <div
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"
            >
              <div
                class="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"
              >
                <app-icon name="search" class="size-6" />
              </div>
              <p class="text-sm text-slate-600">{{ emptyMessage() }}</p>
              @if (clearable()) {
                <button
                  type="button"
                  class="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  (click)="clear.emit()"
                >
                  Clear search and filters
                </button>
              }
            </div>
          } @else {
            <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (item of state().items; track item.candidate.id) {
                <li class="h-full">
                  <app-candidate-card [item]="item" />
                </li>
              }
            </ul>
          }
        }

        @default {
          @if (idleMessage()) {
            <div
              class="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600"
            >
              <div
                class="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"
              >
                <app-icon name="users" class="size-6" />
              </div>
              <p>{{ idleMessage() }}</p>
            </div>
          }
        }
      }
    </section>
  `,
})
export class ResultsGrid {
  readonly state = input.required<ResultsState>();
  readonly emptyMessage = input('No candidates found.');
  readonly idleMessage = input('');
  readonly clearable = input(false);

  readonly retry = output<void>();
  readonly clear = output<void>();

  protected readonly skeletons = [1, 2, 3, 4, 5, 6];

  protected readonly summary = computed(() => {
    const { status, items } = this.state();
    if (status === 'loading') {
      return 'Loading candidates...';
    }
    if (status === 'ready') {
      return `${items.length} ${items.length === 1 ? 'candidate' : 'candidates'} found`;
    }
    return '';
  });
}
