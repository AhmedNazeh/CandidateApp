import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ResultItem } from '../core/candidate.models';
import { HumanizePipe } from './humanize.pipe';
import { Icon } from './icon';

// Full class names so Tailwind can see them. Picked by candidate id, so a person keeps their color.
const AVATAR_STYLES = [
  'bg-indigo-100 text-indigo-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
];

// Circle with radius 18: 2 * PI * 18
const RING_CIRCUMFERENCE = 113.1;

@Component({
  selector: 'app-candidate-card',
  imports: [HumanizePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  templateUrl: './candidate-card.html',
})
export class CandidateCard {
  readonly item = input.required<ResultItem>();

  protected readonly ringCircumference = RING_CIRCUMFERENCE;

  protected readonly candidate = computed(() => this.item().candidate);
  protected readonly score = computed(() => this.item().matchPercentage);
  protected readonly reasons = computed(() => this.item().matchedReasons ?? []);

  protected readonly avatarStyle = computed(
    () => AVATAR_STYLES[this.candidate().id % AVATAR_STYLES.length],
  );

  // First and last name initials, e.g. "Omar Al-Harbi" -> "OA".
  protected readonly initials = computed(() => {
    const parts = this.candidate().name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
    return (first + last).toUpperCase();
  });

  // Part of the ring that stays empty: 0 at 100%, the full circle at 0%.
  protected readonly ringOffset = computed(
    () => RING_CIRCUMFERENCE * (1 - (this.score() ?? 0) / 100),
  );

  // Green from 80%, amber from 50%, slate below. The number is always shown as text too.
  protected readonly scoreStyle = computed(() => {
    const score = this.score() ?? 0;
    if (score >= 80) {
      return { ring: 'stroke-emerald-500', text: 'text-emerald-700' };
    }
    if (score >= 50) {
      return { ring: 'stroke-amber-500', text: 'text-amber-800' };
    }
    return { ring: 'stroke-slate-400', text: 'text-slate-600' };
  });

  private readonly matchedSkills = computed(
    () => new Set(this.item().matchedSkills?.map((skill) => skill.toLowerCase())),
  );

  protected isMatchedSkill(skill: string): boolean {
    return this.matchedSkills().has(skill.toLowerCase());
  }
}
