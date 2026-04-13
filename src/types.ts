export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio?: string;
  artistName?: string;
  isArtist: boolean;
  createdAt: number;
  bannerUrl?: string;
  isRemoved?: boolean;
}

export interface Video {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  views: number;
  likes: string[]; // Array of user UIDs
  dislikes: string[]; // Array of user UIDs
  category: string;
  createdAt: number;
  isRemoved: boolean;
  tags: string[];
}

export interface Comment {
  id: string;
  videoId: string;
  userId: string;
  userName: string;
  userPhoto: string;
  text: string;
  createdAt: number;
}

export interface Report {
  id: string;
  targetId: string;
  targetType: 'video' | 'profile';
  reporterId: string;
  reason: string;
  createdAt: number;
}

export const CATEGORIES = [
  "Music",
  "Entertainment",
  "Education",
  "Gaming",
  "Technology",
  "Vlogs",
  "News",
  "Sports",
  "Comedy",
  "Other"
];
