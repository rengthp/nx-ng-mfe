import { HttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideStore, Store } from '@ngrx/store';
import { authInterceptor } from './auth.interceptor';
import { UserActions } from './user.actions';
import { userReducer } from './user.reducer';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        provideStore({ user: userReducer }),
      ],
    });

    TestBed.inject(Store).dispatch(
      UserActions.loginSuccess({
        token: 'test-token',
        user: {
          id: '2',
          name: 'Demo Player',
          email: 'demo@example.com',
          role: 'user',
        },
        rememberMe: false,
      }),
    );
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends the stored bearer token with API requests', () => {
    http.get('http://localhost:3000/api/bookings').subscribe();

    const request = httpMock.expectOne('http://localhost:3000/api/bookings');
    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer test-token',
    );
    request.flush([]);
  });
});
