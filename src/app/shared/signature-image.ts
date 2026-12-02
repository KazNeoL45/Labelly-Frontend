import { Component, OnDestroy, OnInit, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-signature-image',
  template: `
    @if (src(); as source) {
      <img [src]="source" alt="Signature" />
    } @else if (failed()) {
      <span class="material-symbols-rounded placeholder" aria-label="No signature image">image_not_supported</span>
    } @else {
      <span class="placeholder">…</span>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 92px;
      height: 46px;
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      animation: fadeIn 200ms var(--ease) both;
    }

    .placeholder {
      color: #a1a1aa;
      font-size: 16px;
    }
  `,
})
export class SignatureImage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private objectUrl: string | null = null;

  readonly id = input.required<number>();
  protected readonly src = signal<SafeUrl | null>(null);
  protected readonly failed = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      const blob = await this.api.signatureBlob(this.id());
      this.objectUrl = URL.createObjectURL(blob);
      this.src.set(this.sanitizer.bypassSecurityTrustUrl(this.objectUrl));
    } catch {
      this.failed.set(true);
    }
  }

  ngOnDestroy(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
  }
}
