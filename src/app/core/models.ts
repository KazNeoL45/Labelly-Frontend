export type Role = 'ADMIN' | 'OPERATOR';

export interface Session {
  token: string;
  username: string;
  role: Role;
  expiresAt: number;
}

export interface LoginResponse {
  token: string;
  expiresInSeconds: number;
  username: string;
  role: Role;
}

export interface ScanResponse {
  name: string | null;
  phone: string | null;
  nameHeight: number | null;
  lowQuality: boolean;
  contactFound: boolean;
  phoneMasked: string | null;
  smsStatus: string | null;
  smsOk: boolean | null;
  noticeId: number | null;
}

export interface LookupResponse {
  found: boolean;
  name: string | null;
  phone: string | null;
}

export interface CreateRecordRequest {
  name: string;
  phone: string;
  signature: string;
  noticeId: number | null;
}

export interface CreateRecordResponse {
  id: number;
  smsOk: boolean;
  sms: string;
  phoneMasked: string;
}

export interface ResendResponse {
  smsOk: boolean;
  sms: string;
}

export interface RecordView {
  id: number;
  createdAt: string;
  name: string;
  phoneMasked: string;
  smsStatus: string;
  createdBy: string;
  daysLeft: number;
}

export interface PageView<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface ContactView {
  id: number;
  name: string;
  phoneMasked: string;
  lastUsedAt: string;
  daysLeft: number;
}

export interface CreateContactRequest {
  name: string;
  phone: string;
}

export interface UserView {
  id: number;
  username: string;
  role: Role;
  enabled: boolean;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: Role;
}
