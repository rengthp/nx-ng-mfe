import { bootstrapApplication } from '@angular/platform-browser';
import { BookingApp } from './app/app';
import { appConfig } from './app/app.config';

bootstrapApplication(BookingApp, appConfig).catch((err) => console.error(err));
