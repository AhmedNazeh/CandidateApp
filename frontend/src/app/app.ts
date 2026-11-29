import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatchPanel } from './features/match/match-panel';
import { SearchPanel } from './features/search/search-panel';

type Mode = 'search' | 'match';

@Component({
  selector: 'app-root',
  imports: [SearchPanel, MatchPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  protected readonly mode = signal<Mode>('search');

  protected tabClass(mode: Mode): string {
    const base =
      'min-h-11 rounded-lg px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
    return this.mode() === mode
      ? `${base} bg-white text-indigo-700 shadow-sm`
      : `${base} text-slate-600 hover:text-slate-900`;
  }

  // Arrow keys, Home and End move between the two tabs (standard tabs pattern).
  protected onTabKeydown(event: KeyboardEvent, searchTab: HTMLElement, matchTab: HTMLElement): void {
    let next: Mode | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      next = this.mode() === 'search' ? 'match' : 'search';
    } else if (event.key === 'Home') {
      next = 'search';
    } else if (event.key === 'End') {
      next = 'match';
    }

    if (next) {
      event.preventDefault();
      this.mode.set(next);
      (next === 'search' ? searchTab : matchTab).focus();
    }
  }
}
