import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ResultsState } from '../core/candidate.models';
import { CandidateCard } from './candidate-card';
import { Icon } from './icon';

@Component({
  selector: 'app-results-grid',
  imports: [CandidateCard, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './results-grid.html',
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
