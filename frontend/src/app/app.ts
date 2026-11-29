import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatchPanel } from './features/match/match-panel';
import { SearchPanel } from './features/search/search-panel';
import { Icon } from './shared/icon';

type Mode = 'search' | 'match';

@Component({
  selector: 'app-root',
  imports: [SearchPanel, MatchPanel, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  protected readonly mode = signal<Mode>('search');

  protected tabClass(mode: Mode): string {
    // The tabs sit on the dark hero, so unselected tabs are light text and the selected one is white.
    const base =
      'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
    return this.mode() === mode
      ? `${base} bg-white text-indigo-700 shadow-sm`
      : `${base} text-white hover:bg-white/10`;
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
