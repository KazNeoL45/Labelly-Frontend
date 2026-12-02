import { Component, inject, signal, viewChild } from '@angular/core';
import { ApiService, errorMessage } from '../../core/api.service';
import { prepareImage } from '../../core/image.util';
import { ScanResponse } from '../../core/models';
import { SignaturePad } from '../../shared/signature-pad';

interface Banner {
  text: string;
  ok: boolean;
}

interface Hint {
  text: string;
  kind: 'ok' | 'warn';
}

@Component({
  selector: 'app-scan-page',
  imports: [SignaturePad],
  templateUrl: './scan.html',
})
export class ScanPage {
  private readonly api = inject(ApiService);
  private readonly pad = viewChild(SignaturePad);

  protected readonly step = signal<'capture' | 'review'>('capture');
  protected readonly busy = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly formError = signal('');
  protected readonly result = signal<Banner | null>(null);
  protected readonly notice = signal<Banner | null>(null);
  protected readonly lowQuality = signal(false);
  protected readonly nameFound = signal(false);
  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly phoneHint = signal<Hint | null>(null);

  private autoFilled = false;
  private scannedPhone: string | null = null;
  private lookupTimer: ReturnType<typeof setTimeout> | undefined;
  private lookupSeq = 0;
  private noticeId: number | null = null;
  private noticeSent = false;

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.result.set(null);
    try {
      const image = await prepareImage(file);
      this.openReview(await this.api.scan(image));
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
    this.scannedPhone = null;
    clearTimeout(this.lookupTimer);
    this.lookupTimer = setTimeout(() => void this.lookup(), 400);
  }

  protected onPhone(event: Event): void {
    this.phone.set((event.target as HTMLInputElement).value);
    this.autoFilled = false;
    this.scannedPhone = null;
  }

  protected clearSignature(): void {
    this.pad()?.clear();
    this.formError.set('');
  }

  protected retake(): void {
    this.result.set(
      this.noticeSent ? { text: 'Cancelled. The SMS had already been sent.', ok: true } : null,
    );
    this.resetForm();
  }

  protected async save(): Promise<void> {
    const name = this.name().trim();
    const phone = this.phone().trim();
    const pad = this.pad();
    if (!name) {
      this.formError.set('Enter the recipient name.');
      return;
    }
    if (!phone) {
      this.formError.set('Enter the phone number.');
      return;
    }
    if (!pad || !pad.hasInk()) {
      this.formError.set('Please sign in the box.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    try {
      const response = await this.api.createRecord({
        name,
        phone,
        signature: pad.toDataUrl(),
        noticeId: this.noticeId,
      });
      this.result.set({
        text: `Saved ${name}. SMS to ${response.phoneMasked}: ${response.sms}`,
        ok: response.smsOk,
      });
      this.resetForm();
    } catch (error) {
      this.formError.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  private openReview(response: ScanResponse): void {
    this.noticeId = response.noticeId;
    this.noticeSent = response.smsOk === true;
    this.notice.set(
      response.noticeId !== null && response.smsStatus !== null
        ? {
            text:
              `SMS to ${response.phoneMasked}: ${response.smsStatus}` +
              (response.smsOk ? '' : ' It will be retried when you save.'),
            ok: response.smsOk === true,
          }
        : null,
    );
    this.lowQuality.set(response.lowQuality);
    this.nameFound.set(response.name !== null);
    this.name.set(response.name ?? '');
    this.scannedPhone = response.phone;
    this.phone.set(response.phone ?? '');
    this.phoneHint.set(
      response.phone
        ? { text: 'Read from the label. Verify it before saving.', kind: 'warn' }
        : null,
    );
    this.autoFilled = response.phone !== null;
    this.formError.set('');
    this.step.set('review');
    if (response.name) {
      void this.lookup();
    }
  }

  private async lookup(): Promise<void> {
    const name = this.name().trim();
    const sequence = ++this.lookupSeq;
    if (!name) {
      this.phoneHint.set(null);
      return;
    }
    try {
      const response = await this.api.lookup(name);
      if (sequence !== this.lookupSeq) {
        return;
      }
      if (response.found && response.phone) {
        this.phone.set(response.phone);
        this.autoFilled = true;
        this.phoneHint.set({ text: 'Found in the directory. Change it if it is outdated.', kind: 'ok' });
      } else if (this.scannedPhone) {
        this.phone.set(this.scannedPhone);
        this.autoFilled = true;
        this.phoneHint.set({
          text: 'Read from the label (not in directory yet). Verify before saving.',
          kind: 'warn',
        });
      } else {
        if (this.autoFilled) {
          this.phone.set('');
          this.autoFilled = false;
        }
        this.phoneHint.set({ text: 'Not in the directory. Enter the phone number.', kind: 'warn' });
      }
    } catch {
      if (sequence === this.lookupSeq && !this.scannedPhone) {
        this.phoneHint.set({ text: 'Lookup failed. Enter the phone number.', kind: 'warn' });
      }
    }
  }

  private resetForm(): void {
    clearTimeout(this.lookupTimer);
    this.lookupSeq++;
    this.noticeId = null;
    this.noticeSent = false;
    this.notice.set(null);
    this.name.set('');
    this.phone.set('');
    this.phoneHint.set(null);
    this.formError.set('');
    this.autoFilled = false;
    this.scannedPhone = null;
    this.step.set('capture');
  }
}
