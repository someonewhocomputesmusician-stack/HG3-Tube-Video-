import * as React from "react"
import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Video } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { toggleLike, incrementViews, reportContent } from '../hooks/useFirestore';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ThumbsUp, ThumbsDown, Share2, Flag, MoreHorizontal } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { getRecommendations } from '../services/gemini';
import { VideoCard } from '../components/video/VideoCard';

export default function Watch() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [video, setVideo] = useState<Video | null>(null);
  const [recommendations, setRecommendations] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const unsub = onSnapshot(doc(db, 'videos', id), (docSnap) => {
      if (docSnap.exists()) {
        const videoData = { id: docSnap.id, ...docSnap.data() } as Video;
        if (videoData.isRemoved) {
          setVideo(null);
        } else {
          setVideo(videoData);
        }
      } else {
        setVideo(null);
      }
      setLoading(false);
    });

    // Increment views
    incrementViews(id);

    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (video) {
      // Fetch recommendations (mocking allVideos for now, in real app we'd fetch a subset)
      // For demo, we'll just use the same category
      // In a real app, we'd fetch more videos to pass to Gemini
    }
  }, [video]);

  if (loading) return <div className="pt-20 px-4 text-center">Loading...</div>;
  if (!video) return <div className="pt-20 px-4 text-center text-2xl font-bold">Video not found or removed</div>;

  const handleLike = () => {
    if (!user) return toast.error("Sign in to like");
    toggleLike(video.id, user.uid, true);
  };

  const handleDislike = () => {
    if (!user) return toast.error("Sign in to dislike");
    toggleLike(video.id, user.uid, false);
  };

  const handleReport = async () => {
    if (!user) return toast.error("Sign in to report");
    await reportContent({
      targetId: video.id,
      targetType: 'video',
      reporterId: user.uid,
      reason: "Community Guidelines Violation"
    });
    toast.success("Video removed instantly.");
  };

  const isLiked = user && video.likes.includes(user.uid);
  const isDisliked = user && video.dislikes.includes(user.uid);

  return (
    <div className="pt-20 pb-10 px-4 md:px-8 max-w-[1800px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
          <video 
            src={video.videoUrl} 
            controls 
            autoPlay
            className="w-full h-full"
            poster={video.thumbnailUrl}
          />
        </div>

        <div className="mt-4">
          <h1 className="text-xl font-bold line-clamp-2">{video.title}</h1>
          
          <div className="flex flex-wrap items-center justify-between gap-4 mt-3">
            <div className="flex items-center gap-3">
              <Link to={`/profile/${video.authorId}`}>
                <Avatar className="w-10 h-10">
                  <AvatarImage src={video.authorPhoto} />
                  <AvatarFallback>{video.authorName.charAt(0)}</AvatarFallback>
                </Avatar>
              </Link>
              <div>
                <Link to={`/profile/${video.authorId}`} className="font-bold hover:text-primary transition-colors">
                  {video.authorName}
                </Link>
                <p className="text-xs text-muted-foreground">1.2M subscribers</p>
              </div>
              <Button className="ml-4 rounded-full px-6">Subscribe</Button>
            </div>

            <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-full">
              <div className="flex items-center border-r pr-1">
                <Button variant="ghost" size="sm" onClick={handleLike} className={`rounded-l-full gap-2 ${isLiked ? 'text-primary' : ''}`}>
                  <ThumbsUp className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  <span>{video.likes.length}</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={handleDislike} className={`rounded-r-full ${isDisliked ? 'text-primary' : ''}`}>
                  <ThumbsDown className={`w-4 h-4 ${isDisliked ? 'fill-current' : ''}`} />
                </Button>
              </div>
              <Button variant="ghost" size="sm" className="rounded-full gap-2">
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleReport} className="rounded-full text-destructive hover:text-destructive">
                <Flag className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="mt-4 bg-muted/50 rounded-xl p-3 text-sm">
            <div className="flex gap-2 font-bold mb-1">
              <span>{video.views.toLocaleString()} views</span>
              <span>{formatDistanceToNow(video.createdAt)} ago</span>
            </div>
            <p className="whitespace-pre-wrap">{video.description}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {video.tags.map(tag => (
                <span key={tag} className="text-primary hover:underline cursor-pointer">#{tag}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="font-bold text-lg">Up Next</h3>
        <div className="flex flex-col gap-4">
          {/* Recommendations would go here */}
          <p className="text-muted-foreground text-sm italic">AI is analyzing your preferences for recommendations...</p>
        </div>
      </div>
    </div>
  );
}
