import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  ContactView,
  CreateContactRequest,
  CreateRecordRequest,
  CreateRecordResponse,
  CreateUserRequest,
  LookupResponse,
  PageView,
  RecordView,
  ResendResponse,
  ScanResponse,
  UserView,
} from './models';

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const detail = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && detail.length > 0) {
      return detail;
    }
    if (error.status === 0) {
      return 'Cannot reach the server. Check your connection.';
    }
    if (error.status === 413) {
      return 'The photo is too large.';
    }
    return `The server returned an error (${error.status}).`;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  scan(image: Blob): Promise<ScanResponse> {
    const form = new FormData();
    form.append('image', image, 'label.jpg');
    return firstValueFrom(this.http.post<ScanResponse>('/api/scan', form));
  }

  lookup(name: string): Promise<LookupResponse> {
    const params = new HttpParams().set('name', name);
    return firstValueFrom(this.http.get<LookupResponse>('/api/contacts/lookup', { params }));
  }

  createRecord(request: CreateRecordRequest): Promise<CreateRecordResponse> {
    return firstValueFrom(this.http.post<CreateRecordResponse>('/api/records', request));
  }

  listRecords(page: number, size: number): Promise<PageView<RecordView>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return firstValueFrom(this.http.get<PageView<RecordView>>('/api/records', { params }));
  }

  signatureBlob(id: number): Promise<Blob> {
    return firstValueFrom(this.http.get(`/api/records/${id}/signature`, { responseType: 'blob' }));
  }

  deleteRecord(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/records/${id}`));
  }

  resendSms(id: number): Promise<ResendResponse> {
    return firstValueFrom(this.http.post<ResendResponse>(`/api/records/${id}/sms`, {}));
  }

  listContacts(query: string): Promise<ContactView[]> {
    const params = new HttpParams().set('query', query);
    return firstValueFrom(this.http.get<ContactView[]>('/api/contacts', { params }));
  }

  createContact(request: CreateContactRequest): Promise<ContactView> {
    return firstValueFrom(this.http.post<ContactView>('/api/contacts', request));
  }

  deleteContact(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/contacts/${id}`));
  }

  listUsers(): Promise<UserView[]> {
    return firstValueFrom(this.http.get<UserView[]>('/api/users'));
  }

  createUser(request: CreateUserRequest): Promise<UserView> {
    return firstValueFrom(this.http.post<UserView>('/api/users', request));
  }

  setUserEnabled(id: number, enabled: boolean): Promise<UserView> {
    return firstValueFrom(this.http.put<UserView>(`/api/users/${id}/enabled`, { enabled }));
  }
}
