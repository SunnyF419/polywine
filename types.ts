import type { ComponentType } from 'react';

export enum WineType {
  RED = 'Red',
  WHITE = 'White',
  ROSE = 'Rosé',
  SPARKLING = 'Sparkling',
  DESSERT = 'Dessert',
  FORTIFIED = 'Fortified'
}

export interface UserProfile {
  id: string;
  email?: string;
  name: string;
  role: 'Student' | 'Alumni' | 'Staff';
  major?: string;
  year?: string;
  favoriteWine: WineType;
  favoriteGrapes?: string;
  bio: string;
  avatarUrl: string;
}

export interface BuddyProfile extends UserProfile {
  connectionStatus?: 'none' | 'pending_sent' | 'pending_received' | 'connected';
}

export interface BuddyMessage {
  id: string;
  senderId: string;
  receiverId: string;
  body: string;
  timestamp: number;
  senderName?: string;
}

export interface TastingNote {
  id: string;
  wineName: string;
  producer?: string;
  vintage?: string;
  region?: string;
  rating: number; // 1-5
  notes: string;
  imageUrl?: string;
  timestamp: number;
  author?: {
    id: string;
    name: string;
    avatarUrl: string;
  };
}

export interface PairingSuggestion {
  wineType: string;
  specificRecommendation: string;
  reasoning: string;
  confidenceScore: number;
}

export interface NavItem {
  label: string;
  icon: ComponentType<any>;
  path: string;
}
