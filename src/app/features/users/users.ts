import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Role, UserView } from '../../core/models';

@Component({
  selector: 'app-users-page',
  template: `
    <section class="card">
      <div class="page-head">
        <span class="material-symbols-rounded" aria-hidden="true">group</span>
        <h1>Users</h1>
      </div>

      @for (user of users(); track user.id; let idx = $index) {
        <article class="list-item simple" [style.--i]="idx">
          <div>
            <div class="title">{{ user.username }}</div>
            <div class="meta">{{ user.role }} · {{ user.enabled ? 'active' : 'disabled' }}</div>
          </div>
          @if (user.username.toLowerCase() !== currentUser()) {
            <div class="actions">
              <button type="button" class="btn small" (click)="toggle(user)">
                <span class="material-symbols-rounded" aria-hidden="true">
                  {{ user.enabled ? 'person_off' : 'person_check' }}
                </span>
                <span>{{ user.enabled ? 'Disable' : 'Enable' }}</span>
              </button>
            </div>
          }
        </article>
      }
    </section>

    <section class="card">
      <div class="page-head">
        <span class="material-symbols-rounded" aria-hidden="true">person_add</span>
        <h1>Add user</h1>
      </div>

      <label class="field" for="new-username">Username</label>
      <input
        id="new-username"
        type="text"
        autocomplete="off"
        autocapitalize="none"
        placeholder="3+ characters"
        [value]="username()"
        (input)="username.set($any($event.target).value)"
      />

      <label class="field" for="new-password">Password</label>
      <input
        id="new-password"
        type="password"
        autocomplete="new-password"
        placeholder="10+ characters"
        [value]="password()"
        (input)="password.set($any($event.target).value)"
      />

      <label class="field" for="new-role">Role</label>
      <select id="new-role" [value]="role()" (change)="role.set($any($event.target).value)">
        <option value="OPERATOR">Operator</option>
        <option value="ADMIN">Administrator</option>
      </select>

      @if (error()) {
        <p class="alert error" role="alert">
          <span class="material-symbols-rounded" aria-hidden="true">error</span>
          <span>{{ error() }}</span>
        </p>
      }

      <button type="button" class="btn primary submit" [disabled]="busy()" (click)="create()">
        <span class="material-symbols-rounded" aria-hidden="true">
          {{ busy() ? 'hourglass_top' : 'add' }}
        </span>
        <span>{{ busy() ? 'Creating…' : 'Create user' }}</span>
      </button>
    </section>
  `,
  styles: `
    .submit {
      margin-top: 18px;
    }
  `,
})
export class UsersPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly users = signal<UserView[]>([]);
  protected readonly username = signal('');
  protected readonly password = signal('');
  protected readonly role = signal<Role>('OPERATOR');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected currentUser(): string {
    return this.auth.session()?.username.toLowerCase() ?? '';
  }

  ngOnInit(): void {
    void this.refresh();
  }

  protected async create(): Promise<void> {
    if (this.username().trim().length < 3 || this.password().length < 10) {
      this.error.set('Use a username of 3+ characters and a password of 10+ characters.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.createUser({
        username: this.username().trim(),
        password: this.password(),
        role: this.role(),
      });
      this.username.set('');
      this.password.set('');
      await this.refresh();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggle(user: UserView): Promise<void> {
    this.error.set('');
    try {
      await this.api.setUserEnabled(user.id, !user.enabled);
      await this.refresh();
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async refresh(): Promise<void> {
    try {
      this.users.set(await this.api.listUsers());
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
