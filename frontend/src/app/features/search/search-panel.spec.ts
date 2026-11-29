import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../core/candidate-api';
import { SearchPanel } from './search-panel';

describe('SearchPanel', () => {
  it('reloads both results and filter options after an API outage', async () => {
    TestBed.configureTestingModule({
      imports: [SearchPanel],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(SearchPanel);
    const http = TestBed.inject(HttpTestingController);
    const panel = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();

    const filtersUrl = `${API_BASE_URL}/api/candidates/filters`;
    const candidatesUrl = `${API_BASE_URL}/api/candidates`;
    const unavailable = { status: 503, statusText: 'Service Unavailable' };
    http.expectOne(filtersUrl).flush(null, unavailable);
    http.expectOne(candidatesUrl).flush(null, unavailable);
    await fixture.whenStable();

    const retry = panel.querySelector<HTMLButtonElement>('[role="alert"] button')!;
    retry.click();
    await fixture.whenStable();
    http.expectOne(filtersUrl).flush({ majors: ['Marketing'], cities: ['Riyadh'] });
    http.expectOne(candidatesUrl).flush([]);
    await fixture.whenStable();

    expect(panel.querySelector('#major option[value="Marketing"]')).not.toBeNull();
    expect(panel.querySelector('#location option[value="Riyadh"]')).not.toBeNull();
    expect(panel.querySelector('[role="alert"]')).toBeNull();
    http.verify();
  });
});
