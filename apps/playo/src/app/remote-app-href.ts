import { isDevMode } from '@angular/core';

export function getRemoteAppHref(path: string, port: number): string {
  if (!isDevMode()) {
    return path;
  }

  const url = new URL(window.location.href);
  url.port = String(port);
  url.pathname = '/';
  url.search = '';
  url.hash = '';
  return url.toString();
}
