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
  template: `
    <article
      class="flex h-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none"
    >
      <header class="flex items-start gap-4">
        <div
          aria-hidden="true"
          class="flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
          [class]="avatarStyle()"
        >
          {{ initials() }}
        </div>

        <div class="min-w-0 flex-1 pt-0.5">
          <h3 class="truncate text-lg font-semibold tracking-tight text-slate-900">
            {{ candidate().name }}
          </h3>
          <p class="truncate text-sm font-medium text-slate-600">
            {{ candidate().major | humanize }}
          </p>
        </div>

        @if (score() !== undefined) {
          <div class="flex shrink-0 flex-col items-center">
            <div class="relative size-14" role="img" [attr.aria-label]="score() + ' percent match'">
              <svg viewBox="0 0 44 44" class="size-full -rotate-90" aria-hidden="true">
                <circle cx="22" cy="22" r="18" fill="none" stroke-width="4" class="stroke-slate-100" />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke-width="4"
                  stroke-linecap="round"
                  class="transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
                  [class]="scoreStyle().ring"
                  [attr.stroke-dasharray]="ringCircumference"
                  [attr.stroke-dashoffset]="ringOffset()"
                />
              </svg>
              <span
                class="absolute inset-0 flex items-center justify-center text-sm font-bold"
                [class]="scoreStyle().text"
              >
                {{ score() }}%
              </span>
            </div>
            <span class="mt-1 text-[10px] font-medium tracking-wide text-slate-500 uppercase">
              match
            </span>
          </div>
        }
      </header>

      <ul class="flex flex-col gap-1.5 text-sm text-slate-600">
        <li class="flex items-center gap-2">
          <app-icon name="pin" class="size-4 text-slate-400" />
          {{ candidate().city }}
        </li>
        <li class="flex items-center gap-2">
          <app-icon name="briefcase" class="size-4 text-slate-400" />
          {{ candidate().yearsOfExperience }}
          {{ candidate().yearsOfExperience === 1 ? 'year' : 'years' }} of experience
        </li>
        <li class="flex items-center gap-2">
          <app-icon name="cap" class="size-4 text-slate-400" />
          {{ candidate().educationLevel }}
        </li>
      </ul>

      <p class="line-clamp-3 text-sm leading-relaxed text-slate-700">{{ candidate().summary }}</p>

      <ul class="flex flex-wrap gap-1.5" aria-label="Skills">
        @for (skill of candidate().skills; track skill) {
          <li
            class="rounded-full px-3 py-1 text-xs font-medium"
            [class]="
              isMatchedSkill(skill)
                ? 'bg-indigo-100 text-indigo-800 ring-1 ring-indigo-300'
                : 'bg-slate-100 text-slate-700'
            "
          >
            {{ skill }}
            @if (isMatchedSkill(skill)) {
              <span class="sr-only">(matched)</span>
            }
          </li>
        }
      </ul>

      @if (reasons().length > 0) {
        <div class="mt-auto border-t border-slate-100 pt-3">
          <p class="mb-2 text-xs font-medium tracking-wide text-slate-500 uppercase">
            Why it matched
          </p>
          <ul class="flex flex-wrap gap-1.5">
            @for (reason of reasons(); track reason) {
              <li class="rounded-md bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">
                {{ reason }}
              </li>
            }
          </ul>
        </div>
      }
    </article>
  `,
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
      return { ring: 'stroke-amber-500', text: 'text-amber-700' };
    }
    return { ring: 'stroke-slate-400', text: 'text-slate-600' };
  });

  // The API reports matched skills as "Skill: Social Media".
  private readonly matchedSkills = computed(
    () =>
      new Set(
        this.reasons()
          .filter((reason) => reason.startsWith('Skill: '))
          .map((reason) => reason.slice('Skill: '.length).toLowerCase()),
      ),
  );

  protected isMatchedSkill(skill: string): boolean {
    return this.matchedSkills().has(skill.toLowerCase());
  }
}
