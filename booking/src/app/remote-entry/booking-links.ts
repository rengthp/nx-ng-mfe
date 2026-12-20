import { isDevMode } from '@angular/core';

export function getPlayoHomeHref(): string {
  if (!isDevMode() || typeof window === 'undefined') {
    return '/';
  }

  const url = new URL(window.location.href);
  url.port = '4200';
  url.pathname = '/';
  url.search = '';
  url.hash = '';
  return url.toString();
}
