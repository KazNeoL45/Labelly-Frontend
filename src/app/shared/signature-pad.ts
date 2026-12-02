import { AfterViewInit, Component, ElementRef, signal, viewChild } from '@angular/core';

interface Point {
  x: number;
  y: number;
}

@Component({
  selector: 'app-signature-pad',
  template: `
    <div class="pad-wrap">
      <canvas
        #pad
        width="900"
        height="360"
        aria-label="Signature area"
        (pointerdown)="start($event)"
        (pointermove)="move($event)"
        (pointerup)="end($event)"
        (pointercancel)="end($event)"
      ></canvas>
      @if (!hasInk()) {
        <span class="placeholder" aria-hidden="true">
          <span class="material-symbols-rounded">gesture</span>
          <span>Sign here</span>
        </span>
      }
    </div>
  `,
  styles: `
    .pad-wrap {
      position: relative;
      border: 1px solid var(--border-strong);
      border-radius: 14px;
      overflow: hidden;
      background: #ffffff;
      transition: border-color 180ms var(--ease), box-shadow 180ms var(--ease);
    }

    .pad-wrap:focus-within {
      box-shadow: 0 0 0 3px var(--ring);
    }

    canvas {
      display: block;
      width: 100%;
      aspect-ratio: 900 / 360;
      background: #ffffff;
      touch-action: none;
      cursor: crosshair;
    }

    .placeholder {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      color: #a1a1aa;
      font-size: 0.9rem;
      font-weight: 300;
      pointer-events: none;
    }

    .placeholder .material-symbols-rounded {
      font-size: 18px;
    }
  `,
})
export class SignaturePad implements AfterViewInit {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('pad');
  private drawing = false;
  private last: Point | null = null;
  private lastMid: Point | null = null;

  readonly hasInk = signal(false);

  ngAfterViewInit(): void {
    this.clear();
  }

  clear(): void {
    const element = this.canvas().nativeElement;
    const context = element.getContext('2d');
    if (!context) {
      return;
    }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, element.width, element.height);
    context.strokeStyle = '#000000';
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    this.hasInk.set(false);
    this.drawing = false;
    this.last = null;
    this.lastMid = null;
  }

  toDataUrl(): string {
    return this.canvas().nativeElement.toDataURL('image/png');
  }

  protected start(event: PointerEvent): void {
    event.preventDefault();
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
    this.drawing = true;
    this.last = this.point(event);
    this.lastMid = this.last;
  }

  protected move(event: PointerEvent): void {
    if (!this.drawing || !this.last || !this.lastMid) {
      return;
    }
    const context = this.canvas().nativeElement.getContext('2d');
    if (!context) {
      return;
    }
    const next = this.point(event);
    const mid: Point = { x: (this.last.x + next.x) / 2, y: (this.last.y + next.y) / 2 };
    context.beginPath();
    context.moveTo(this.lastMid.x, this.lastMid.y);
    context.quadraticCurveTo(this.last.x, this.last.y, mid.x, mid.y);
    context.stroke();
    this.last = next;
    this.lastMid = mid;
    this.hasInk.set(true);
  }

  protected end(event: PointerEvent): void {
    if (this.canvas().nativeElement.hasPointerCapture(event.pointerId)) {
      this.canvas().nativeElement.releasePointerCapture(event.pointerId);
    }
    this.drawing = false;
    this.last = null;
    this.lastMid = null;
  }

  private point(event: PointerEvent): Point {
    const element = this.canvas().nativeElement;
    const rect = element.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * element.width) / rect.width,
      y: ((event.clientY - rect.top) * element.height) / rect.height,
    };
  }
}
