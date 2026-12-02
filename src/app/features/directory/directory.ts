import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ContactView } from '../../core/models';

@Component({
  selector: 'app-directory-page',
  imports: [DatePipe],
  template: `
    <section class="card">
      <div class="dir-head">
        <div class="page-head">
          <span class="material-symbols-rounded" aria-hidden="true">contacts</span>
          <h1>Directory</h1>
        </div>
        <button type="button" class="btn small" (click)="toggleAdd()">
          <span class="material-symbols-rounded" aria-hidden="true">
            {{ showAdd() ? 'close' : 'person_add' }}
          </span>
          <span>{{ showAdd() ? 'Cancel' : 'Add' }}</span>
        </button>
      </div>
      <p class="muted">
        Recipients with saved phone numbers. Unused entries expire automatically.
      </p>

      @if (showAdd()) {
        <div class="add-panel">
          <label class="field" for="contact-name">Recipient name</label>
          <input
            id="contact-name"
            type="text"
            autocomplete="off"
            autocapitalize="words"
            maxlength="120"
            placeholder="Full name"
            [value]="newName()"
            (input)="newName.set($any($event.target).value)"
          />

          <label class="field" for="contact-phone">Phone number</label>
          <input
            id="contact-phone"
            type="tel"
            inputmode="tel"
            autocomplete="off"
            maxlength="30"
            placeholder="10 digits"
            [value]="newPhone()"
            (input)="newPhone.set($any($event.target).value)"
            (keydown.enter)="saveContact()"
          />

          @if (formError()) {
            <p class="alert error" role="alert">
              <span class="material-symbols-rounded" aria-hidden="true">error</span>
              <span>{{ formError() }}</span>
            </p>
          }

          <button type="button" class="btn primary submit" [disabled]="saving()" (click)="saveContact()">
            <span class="material-symbols-rounded" aria-hidden="true">
              {{ saving() ? 'hourglass_top' : 'check' }}
            </span>
            <span>{{ saving() ? 'Saving…' : 'Save person' }}</span>
          </button>
        </div>
      }

      @if (notice()) {
        <p class="alert ok" role="status">
          <span class="material-symbols-rounded" aria-hidden="true">check_circle</span>
          <span>{{ notice() }}</span>
        </p>
      }

      <div class="search-wrap">
        <span class="material-symbols-rounded" aria-hidden="true">search</span>
        <input
          type="search"
          placeholder="Search by name"
          autocomplete="off"
          [value]="query()"
          (input)="onQuery($event)"
        />
      </div>

      @if (error()) {
        <p class="alert error" role="alert">
          <span class="material-symbols-rounded" aria-hidden="true">error</span>
          <span>{{ error() }}</span>
        </p>
      }

      @for (contact of contacts(); track contact.id; let idx = $index) {
        <article class="list-item simple" [style.--i]="idx">
          <div>
            <div class="title">{{ contact.name }}</div>
            <div class="meta">
              {{ contact.phoneMasked }} · {{ contact.lastUsedAt | date: 'shortDate' }} ·
              {{ contact.daysLeft }}d left
            </div>
          </div>
          @if (auth.isAdmin()) {
            <div class="actions">
              <button
                type="button"
                class="btn small danger"
                (click)="remove(contact)"
                aria-label="Delete contact"
              >
                <span class="material-symbols-rounded" aria-hidden="true">delete_outline</span>
                <span>Delete</span>
              </button>
            </div>
          }
        </article>
      } @empty {
        @if (!loading()) {
          <div class="empty-state">
            <span class="material-symbols-rounded" aria-hidden="true">person_off</span>
            <span>Nobody found</span>
          </div>
        }
      }
    </section>
  `,
  styles: `
    .dir-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .add-panel {
      margin: 12px 0 16px;
      padding: 4px 16px 16px;
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--bg);
      animation: popIn 240ms var(--ease) both;
    }

    .add-panel .submit {
      margin-top: 14px;
    }

    .alert.ok {
      margin-bottom: 14px;
    }
  `,
})
export class DirectoryPage implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);

  protected readonly contacts = signal<ContactView[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly query = signal('');

  protected readonly showAdd = signal(false);
  protected readonly newName = signal('');
  protected readonly newPhone = signal('');
  protected readonly saving = signal(false);
  protected readonly formError = signal('');
  protected readonly notice = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;
  private sequence = 0;

  ngOnInit(): void {
    void this.load();
  }

  protected toggleAdd(): void {
    this.showAdd.update((open) => !open);
    this.formError.set('');
    this.notice.set('');
  }

  protected async saveContact(): Promise<void> {
    if (this.saving()) {
      return;
    }
    const name = this.newName().trim();
    const phone = this.newPhone().trim();
    if (!name) {
      this.formError.set('Enter the recipient name.');
      return;
    }
    if (!phone) {
      this.formError.set('Enter the phone number.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    this.notice.set('');
    try {
      const saved = await this.api.createContact({ name, phone });
      this.newName.set('');
      this.newPhone.set('');
      this.showAdd.set(false);
      this.notice.set(`Saved ${saved.name} (${saved.phoneMasked}).`);
      await this.load();
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 300);
  }

  protected async remove(contact: ContactView): Promise<void> {
    if (!confirm(`Remove ${contact.name} from the directory?`)) {
      return;
    }
    try {
      await this.api.deleteContact(contact.id);
      this.contacts.update((list) => list.filter((item) => item.id !== contact.id));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  private async load(): Promise<void> {
    const current = ++this.sequence;
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.api.listContacts(this.query().trim());
      if (current === this.sequence) {
        this.contacts.set(result);
      }
    } catch (error) {
      if (current === this.sequence) {
        this.error.set(errorMessage(error));
      }
    } finally {
      if (current === this.sequence) {
        this.loading.set(false);
      }
    }
  }
}
