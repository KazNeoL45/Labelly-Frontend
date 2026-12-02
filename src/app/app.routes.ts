import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'scan',
    canActivate: [authGuard],
    loadComponent: () => import('./features/scan/scan').then((m) => m.ScanPage),
  },
  {
    path: 'history',
    canActivate: [authGuard],
    loadComponent: () => import('./features/history/history').then((m) => m.HistoryPage),
  },
  {
    path: 'directory',
    canActivate: [authGuard],
    loadComponent: () => import('./features/directory/directory').then((m) => m.DirectoryPage),
  },
  {
    path: 'users',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./features/users/users').then((m) => m.UsersPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'scan' },
  { path: '**', redirectTo: 'scan' },
];
