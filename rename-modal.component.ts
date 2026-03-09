import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'dmn-rename-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="cancel.emit()">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <div class="modal-title">Rename "{{ nodeName }}"</div>
        <input
          #nameInput
          class="modal-input"
          [(ngModel)]="value"
          (keydown.enter)="confirm.emit(value)"
          (keydown.escape)="cancel.emit()"
          autofocus
        />
        <div class="modal-actions">
          <button class="btn-cancel" (click)="cancel.emit()">Cancel</button>
          <button class="btn-confirm" (click)="confirm.emit(value)">Rename</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.4);
      z-index: 1000;
      display: flex; align-items: center; justify-content: center;
    }
    .modal-box {
      background: #fff; border-radius: 12px; padding: 28px;
      min-width: 320px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .modal-title { font-size: 15px; font-weight: 700; margin-bottom: 16px; color: #101828; }
    .modal-input {
      width: 100%; padding: 9px 12px;
      border: 2px solid #1a56db; border-radius: 8px;
      font-family: inherit; font-size: 14px; outline: none;
      box-sizing: border-box;
    }
    .modal-actions {
      display: flex; gap: 10px; margin-top: 18px; justify-content: flex-end;
    }
    .btn-cancel {
      padding: 7px 16px; border: 1px solid #d0d5dd; border-radius: 7px;
      background: #fff; cursor: pointer; font-family: inherit; font-size: 13px;
    }
    .btn-confirm {
      padding: 7px 20px; background: #1a56db; border: none; border-radius: 7px;
      color: #fff; cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 700;
    }
    .btn-cancel:hover { background: #f9fafb; }
    .btn-confirm:hover { background: #1344b0; }
  `],
})
export class RenameModalComponent {
  @Input() nodeName = '';
  @Output() confirm = new EventEmitter<string>();
  @Output() cancel  = new EventEmitter<void>();
  value = '';
  ngOnInit() { this.value = this.nodeName; }
}
