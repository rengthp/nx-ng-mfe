import { Component } from '@angular/core';
import { getRemoteAppHref } from './remote-app-href';

type GameLevel = 'Beginner' | 'Intermediate' | 'All levels';

interface Game {
  title: string;
  venue: string;
  time: string;
  price: string;
  level: GameLevel;
  image: string;
  spots: number;
}

@Component({
  selector: 'ng-mf-nx-welcome',
  templateUrl: './nx-welcome.html',
  styleUrl: './nx-welcome.scss',
})
export class NxWelcome {
  protected readonly loginHref = getRemoteAppHref('/login', 4201);
  protected readonly bookingHref = getRemoteAppHref('/booking', 4203);
  protected activeFilter = 'All games';

  protected readonly filters = ['All games', 'Beginner', 'Intermediate'];

  protected readonly games: Game[] = [
    {
      title: 'Sunday Smash Session',
      venue: 'Smash Point Arena · Indiranagar',
      time: 'Today, 6:30 PM',
      price: '₹180',
      level: 'All levels',
      image:
        'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=85',
      spots: 3,
    },
    {
      title: 'Rally & Meet',
      venue: 'The Shuttle Club · Koramangala',
      time: 'Today, 7:00 PM',
      price: '₹150',
      level: 'Beginner',
      image:
        'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=85',
      spots: 2,
    },
    {
      title: 'Intermediate Doubles',
      venue: 'Feather Sports · HSR Layout',
      time: 'Tomorrow, 7:30 AM',
      price: '₹220',
      level: 'Intermediate',
      image:
        'https://images.unsplash.com/photo-1613918431703-aa50889e3be8?auto=format&fit=crop&w=800&q=85',
      spots: 1,
    },
  ];

  protected get visibleGames(): Game[] {
    if (this.activeFilter === 'All games') {
      return this.games;
    }

    return this.games.filter((game) => game.level === this.activeFilter);
  }

  protected setFilter(filter: string): void {
    this.activeFilter = filter;
  }
}
