import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-page',
  template: `
    <section class="card login">
      <div class="wordmark">
        <span class="mark">
          <span class="material-symbols-rounded" aria-hidden="true">qr_code_scanner</span>
        </span>
        <div>
          <h1>labelly</h1>
          <p class="muted">Scan labels and collect signatures.</p>
        </div>
      </div>

      <label class="field" for="username">Username</label>
      <input
        id="username"
        type="text"
        autocomplete="username"
        autocapitalize="none"
        placeholder="Enter username"
        [value]="username()"
        (input)="username.set($any($event.target).value)"
      />

      <label class="field" for="password">Password</label>
      <input
        id="password"
        type="password"
        autocomplete="current-password"
        placeholder="Enter password"
        [value]="password()"
        (input)="password.set($any($event.target).value)"
        (keydown.enter)="submit()"
      />

      @if (error()) {
        <p class="alert error" role="alert">
          <span class="material-symbols-rounded" aria-hidden="true">error</span>
          <span>{{ error() }}</span>
        </p>
      }

      <button type="button" class="btn primary submit" [disabled]="busy()" (click)="submit()">
        <span class="material-symbols-rounded" aria-hidden="true">
          {{ busy() ? 'hourglass_top' : 'login' }}
        </span>
        <span>{{ busy() ? 'Signing in…' : 'Sign in' }}</span>
      </button>
    </section>
  `,
  styles: `
    .login {
      margin-top: 10vh;
    }

    .wordmark {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 10px;
    }

    .wordmark h1 {
      margin: 0;
      font-size: 1.7rem;
      letter-spacing: -0.04em;
    }

    .wordmark p {
      margin: 2px 0 0;
    }

    .mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      color: var(--text);
    }

    .mark .material-symbols-rounded {
      font-size: 24px;
    }

    .submit {
      margin-top: 18px;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly username = signal('');
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async submit(): Promise<void> {
    if (this.busy()) {
      return;
    }
    if (!this.username().trim() || !this.password()) {
      this.error.set('Enter your username and password.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.login(this.username().trim(), this.password());
      await this.router.navigate(['/scan']);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
