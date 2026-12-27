import { Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Menubar, MenubarItem } from '../../ui/molecules/menubar/menubar';

const ROUTES: Partial<Record<MenubarItem, string>> = {
  entries: '/entries',
  statistics: '/statistics',
  calendar: '/calendar',
  settings: '/settings',
  activities: '/activities',
};

function selectedFromUrl(urlTree: UrlTree): MenubarItem | undefined {
  const segment = urlTree.root.children['primary']?.segments[0]?.path;
  if (segment === 'search') {
    return 'entries';
  }
  return segment ? (segment as MenubarItem) : undefined;
}

@Component({
  selector: 'app-page-menubar',
  imports: [Menubar],
  templateUrl: './page-menubar.html',
  styleUrl: './page-menubar.scss',
})
export class PageMenubar {
  private readonly router = inject(Router);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly selected = computed(() => selectedFromUrl(this.router.parseUrl(this.url())));

  protected onItemSelect(item: MenubarItem): void {
    const path = ROUTES[item];
    if (path) {
      this.router.navigateByUrl(path);
    }
  }
}
