import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ResultItem } from '../core/candidate.models';
import { HumanizePipe } from './humanize.pipe';

@Component({
  selector: 'app-candidate-card',
  imports: [HumanizePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  template: `
    <article
      class="flex h-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <header class="flex items-start gap-3">
        <div
          aria-hidden="true"
          class="flex size-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700"
        >
          {{ initials() }}
        </div>

        <div class="min-w-0 flex-1">
          <h3 class="truncate text-base font-semibold text-slate-900">{{ candidate().name }}</h3>
          <p class="text-sm text-slate-600">
            {{ candidate().major | humanize }} &middot; {{ candidate().city }}
          </p>
        </div>

        @if (score() !== undefined) {
          <span
            class="shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold"
            [class]="scoreStyle().badge"
          >
            {{ score() }}%
            <span class="sr-only">match</span>
          </span>
        }
      </header>

      @if (score() !== undefined) {
        <div
          class="h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          [attr.aria-valuenow]="score()"
          [attr.aria-label]="'Match score ' + score() + ' percent'"
        >
          <div
            class="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
            [class]="scoreStyle().bar"
            [style.width.%]="score()"
          ></div>
        </div>
      }

      <p class="text-sm text-slate-500">
        {{ candidate().educationLevel }} &middot; {{ candidate().yearsOfExperience }}
        {{ candidate().yearsOfExperience === 1 ? 'year' : 'years' }} of experience
      </p>

      <p class="line-clamp-3 text-sm leading-relaxed text-slate-700">{{ candidate().summary }}</p>

      <ul class="flex flex-wrap gap-1.5" aria-label="Skills">
        @for (skill of candidate().skills; track skill) {
          <li
            class="rounded-full px-2.5 py-1 text-xs font-medium"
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

  protected readonly candidate = computed(() => this.item().candidate);
  protected readonly score = computed(() => this.item().matchPercentage);
  protected readonly reasons = computed(() => this.item().matchedReasons ?? []);

  // First and last name initials, e.g. "Omar Al-Harbi" -> "OA".
  protected readonly initials = computed(() => {
    const parts = this.candidate().name.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
    return (first + last).toUpperCase();
  });

  // Green from 80%, amber from 50%, slate below. The number is always shown as text too.
  protected readonly scoreStyle = computed(() => {
    const score = this.score() ?? 0;
    if (score >= 80) {
      return { badge: 'bg-emerald-100 text-emerald-800', bar: 'bg-emerald-500' };
    }
    if (score >= 50) {
      return { badge: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' };
    }
    return { badge: 'bg-slate-100 text-slate-700', bar: 'bg-slate-400' };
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
