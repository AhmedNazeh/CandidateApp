import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../core/candidate-api';
import { MatchPanel } from './match-panel';

describe('MatchPanel', () => {
  it('keeps results tied to the submitted prompt when the draft changes', () => {
    TestBed.configureTestingModule({
      imports: [MatchPanel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(MatchPanel);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const panel = fixture.nativeElement as HTMLElement;
    const textarea = panel.querySelector<HTMLTextAreaElement>('textarea')!;
    const form = panel.querySelector('form')!;

    function editPrompt(value: string): void {
      textarea.value = value;
      textarea.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    function submitPrompt(expectedPrompt: string): void {
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      const request = http.expectOne({
        method: 'POST',
        url: `${API_BASE_URL}/api/candidates/match`,
      });
      expect(request.request.body).toEqual({ prompt: expectedPrompt });
      request.flush([]);
      fixture.detectChanges();
    }

    editPrompt('Finance in Khobar');
    submitPrompt('Finance in Khobar');
    expect(panel.textContent).toContain('Results for Finance in Khobar');
    expect(panel.querySelector('#match-examples')?.hasAttribute('hidden')).toBe(true);

    editPrompt('Marketing in Riyadh');
    expect(panel.textContent).toContain('Results for Finance in Khobar');
    expect(panel.querySelector('[role="status"]')?.textContent).toContain('Request edited');

    submitPrompt('Marketing in Riyadh');
    expect(panel.textContent).toContain('Results for Marketing in Riyadh');
    expect(panel.textContent).not.toContain('Request edited');
    http.verify();
  });
});
