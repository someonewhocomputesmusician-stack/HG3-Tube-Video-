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
  notInterestedVideos?: string[]; // Array of video IDs
  blockedArtists?: string[]; // Array of artist UIDs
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
  notInterestedBy?: string[]; // Array of user UIDs
  privacy: 'public' | 'unlisted' | 'private';
  distributionTargets: string[];
}

export const DISTRIBUTION_PLATFORMS = [
  "Apple TV",
  "YouTube",
  "Tubi",
  "Netflix",
  "Hulu",
  "Amazon Prime Video",
  "Disney+",
  "Cable TV (Global)",
  "HG3 Music Partners"
];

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
