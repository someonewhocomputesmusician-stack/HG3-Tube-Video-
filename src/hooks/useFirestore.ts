import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  increment,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Video, Comment, Report, UserProfile } from '../types';

export function useVideos(category?: string, searchTerm?: string, authorId?: string, showPrivate?: boolean) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'videos';
    let q = query(
      collection(db, path),
      where('isRemoved', '==', false),
      orderBy('createdAt', 'desc')
    );

    if (authorId) {
      q = query(q, where('authorId', '==', authorId));
    } else {
      // Main feed only shows public videos
      q = query(q, where('privacy', '==', 'public'));
    }

    if (category && category !== 'All') {
      q = query(q, where('category', '==', category));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Video));
      
      // Client-side filtering for privacy if it's a profile view
      if (authorId && !showPrivate) {
        docs = docs.filter(v => v.privacy === 'public' || v.privacy === 'unlisted');
      }

      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        docs = docs.filter(v => 
          v.title.toLowerCase().includes(term) || 
          v.description.toLowerCase().includes(term) ||
          v.tags.some(t => t.toLowerCase().includes(term))
        );
      }
      
      setVideos(docs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [category, searchTerm, authorId, showPrivate]);

  return { videos, loading };
}

export function useArtists(searchTerm?: string) {
  const [artists, setArtists] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'users';
    const q = query(
      collection(db, path),
      where('isRemoved', '==', false),
      where('isArtist', '==', true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
      
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        docs = docs.filter(a => 
          a.displayName.toLowerCase().includes(term) || 
          (a.artistName && a.artistName.toLowerCase().includes(term))
        );
      }
      
      setArtists(docs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [searchTerm]);

  return { artists, loading };
}

export function useComments(videoId: string) {
  const [comments, setComments] = useState<Comment[]>([]);

  useEffect(() => {
    const path = 'comments';
    const q = query(
      collection(db, path),
      where('videoId', '==', videoId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [videoId]);

  return comments;
}

export async function reportContent(report: Omit<Report, 'id' | 'createdAt'>) {
  const path = 'reports';
  try {
    // Add report
    await addDoc(collection(db, path), {
      ...report,
      createdAt: Date.now()
    });

    // Instant removal logic: update the target content
    if (report.targetType === 'video') {
      await updateDoc(doc(db, 'videos', report.targetId), {
        isRemoved: true
      });
    } else if (report.targetType === 'profile') {
      await updateDoc(doc(db, 'users', report.targetId), {
        isRemoved: true
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleLike(videoId: string, userId: string, isLike: boolean) {
  const path = `videos/${videoId}`;
  try {
    const videoRef = doc(db, 'videos', videoId);
    if (isLike) {
      await updateDoc(videoRef, {
        likes: arrayUnion(userId),
        dislikes: arrayRemove(userId)
      });
    } else {
      await updateDoc(videoRef, {
        dislikes: arrayUnion(userId),
        likes: arrayRemove(userId)
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementViews(videoId: string) {
  const path = `videos/${videoId}`;
  try {
    const videoRef = doc(db, 'videos', videoId);
    await updateDoc(videoRef, {
      views: increment(1)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotInterested(videoId: string, userId: string) {
  const userPath = `users/${userId}`;
  const videoPath = `videos/${videoId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      notInterestedVideos: arrayUnion(videoId)
    });
    await updateDoc(doc(db, 'videos', videoId), {
      notInterestedBy: arrayUnion(userId)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function blockArtist(artistId: string, userId: string) {
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), {
      blockedArtists: arrayUnion(artistId)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
