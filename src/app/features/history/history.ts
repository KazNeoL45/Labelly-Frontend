import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from '../../core/api.service';
import { RecordView } from '../../core/models';
import { SignatureImage } from '../../shared/signature-image';

const PAGE_SIZE = 30;

@Component({
  selector: 'app-history-page',
  imports: [DatePipe, SignatureImage],
  template: `
    <section class="card">
      <div class="page-head">
        <span class="material-symbols-rounded" aria-hidden="true">history</span>
        <h1>History</h1>
      </div>
      <p class="muted">Records are removed automatically after their retention period.</p>

      @if (error()) {
        <p class="alert error" role="alert">
          <span class="material-symbols-rounded" aria-hidden="true">error</span>
          <span>{{ error() }}</span>
        </p>
      }

      @for (record of records(); track record.id; let idx = $index) {
        <article class="list-item" [style.--i]="idx">
          <app-signature-image [id]="record.id" />
          <div>
            <div class="title">{{ record.name }}</div>
            <div class="meta">
              {{ record.createdAt | date: 'short' }} · {{ record.phoneMasked }} ·
              {{ record.daysLeft }}d left
            </div>
            <div class="meta" [class.bad]="isFailed(record)">SMS: {{ record.smsStatus }}</div>
          </div>
          <div class="actions">
            @if (isFailed(record)) {
              <button type="button" class="btn small" (click)="resend(record)">
                <span class="material-symbols-rounded" aria-hidden="true">refresh</span>
                <span>Resend</span>
              </button>
            }
            <button type="button" class="btn small danger" (click)="remove(record)">
              <span class="material-symbols-rounded" aria-hidden="true">delete_outline</span>
              <span>Delete</span>
            </button>
          </div>
        </article>
      } @empty {
        @if (!loading()) {
          <div class="empty-state">
            <span class="material-symbols-rounded" aria-hidden="true">inbox</span>
            <span>No records yet</span>
          </div>
        }
      }

      @if (hasMore()) {
        <button type="button" class="btn" [disabled]="loading()" (click)="loadMore()">
          <span class="material-symbols-rounded" aria-hidden="true">
            {{ loading() ? 'hourglass_top' : 'expand_more' }}
          </span>
          <span>{{ loading() ? 'Loading…' : 'Load more' }}</span>
        </button>
      }
    </section>
  `,
})
export class HistoryPage implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly records = signal<RecordView[]>([]);
  protected readonly loading = signal(false);
  protected readonly hasMore = signal(false);
  protected readonly error = signal('');

  private page = 0;

  ngOnInit(): void {
    void this.loadMore();
  }

  protected isFailed(record: RecordView): boolean {
    return record.smsStatus.startsWith('failed');
  }

  protected async loadMore(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.api.listRecords(this.page, PAGE_SIZE);
      this.records.update((current) => [...current, ...result.items]);
      this.page++;
      this.hasMore.set(this.records().length < result.total);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async resend(record: RecordView): Promise<void> {
    this.error.set('');
    try {
      const result = await this.api.resendSms(record.id);
      this.records.update((list) =>
        list.map((item) => (item.id === record.id ? { ...item, smsStatus: result.sms } : item)),
      );
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  protected async remove(record: RecordView): Promise<void> {
    if (!confirm(`Delete the record for ${record.name}?`)) {
      return;
    }
    this.error.set('');
    try {
      await this.api.deleteRecord(record.id);
      this.records.update((list) => list.filter((item) => item.id !== record.id));
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
