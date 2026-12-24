import { Routes } from '@angular/router';
import { NotFound } from './shared/not-found/not-found';
import { unsavedChangesGuard } from './core/unsaved-changes.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard) },

  { path: 'clients', loadComponent: () => import('./clients/client-list/client-list').then((m) => m.ClientList) },
  {
    path: 'clients/new',
    loadComponent: () => import('./clients/client-form/client-form').then((m) => m.ClientForm),
    canDeactivate: [unsavedChangesGuard],
  },
  { path: 'clients/:id', loadComponent: () => import('./clients/client-detail/client-detail').then((m) => m.ClientDetail) },
  {
    path: 'clients/:id/edit',
    loadComponent: () => import('./clients/client-form/client-form').then((m) => m.ClientForm),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'clients/:clientId/planners/new',
    loadComponent: () => import('./planners/planner-form/planner-form').then((m) => m.PlannerForm),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'planners/:id/edit',
    loadComponent: () => import('./planners/planner-form/planner-form').then((m) => m.PlannerForm),
    canDeactivate: [unsavedChangesGuard],
  },

  { path: 'bookings', loadComponent: () => import('./bookings/booking-list/booking-list').then((m) => m.BookingList) },
  {
    path: 'bookings/new',
    loadComponent: () => import('./bookings/booking-form/booking-form').then((m) => m.BookingForm),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'bookings/:id/edit',
    loadComponent: () => import('./bookings/booking-form/booking-form').then((m) => m.BookingForm),
    canDeactivate: [unsavedChangesGuard],
  },

  { path: '**', component: NotFound },
];
