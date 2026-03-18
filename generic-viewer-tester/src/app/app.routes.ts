import { Routes } from '@angular/router';
import { ViewerContainerComponent } from './viewer-container/viewer-container.component';

export const routes: Routes = [
  { path: '', component: ViewerContainerComponent },
  { path: '**', redirectTo: '' },
];
