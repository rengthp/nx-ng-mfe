import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter, take } from 'rxjs';
import { selectUserState, UserActions } from 'data-access-user';

@Component({
  selector: 'ng-mf-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly store = inject(Store);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [false],
  });

  isSubmitting = false;
  showPassword = false;
  errorMessage = '';
  statusMessage = '';

  get email(): AbstractControl {
    return this.loginForm.controls.email;
  }

  get password(): AbstractControl {
    return this.loginForm.controls.password;
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.statusMessage = '';

    if (this.isSubmitting || this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { email, password, rememberMe } = this.loginForm.getRawValue();
    this.store.dispatch(
      UserActions.login({
        email: email ?? '',
        password: password ?? '',
        rememberMe: rememberMe ?? false,
      }),
    );
    this.store
      .select(selectUserState)
      .pipe(
        filter((state) => !state.loading && Boolean(state.user || state.error)),
        take(1),
      )
      .subscribe((state) => {
        this.isSubmitting = false;
        if (state.error) {
          this.errorMessage = state.error;
          return;
        }
        const destination =
          state.user?.role === 'admin' ? '/dashboard' : '/user-dashboard';
        if (
          this.router.config.some(
            (route) => route.path === destination.slice(1),
          )
        ) {
          void this.router.navigate([destination]);
        } else {
          this.statusMessage =
            'Signed in. Use Playo at http://localhost:4200 to open your dashboard.';
        }
      });
  }
}
