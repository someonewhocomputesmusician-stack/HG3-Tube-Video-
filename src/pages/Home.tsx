import React, { useState } from 'react';
import { useVideos } from '../hooks/useFirestore';
import { VideoCard } from '../components/video/VideoCard';
import { CATEGORIES } from '../types';
import { Button } from '../components/ui/button';
import { ScrollArea, ScrollBar } from '../components/ui/scroll-area';
import { useAuth } from '../contexts/AuthContext';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { markNotInterested, blockArtist } from '../hooks/useFirestore';
import { toast } from 'sonner';

export default function Home() {
  const { user, profile } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const { videos, loading } = useVideos(selectedCategory);

  const filteredVideos = videos.filter(v => {
    if (!user || !profile) return true;
    const isNotInterested = profile.notInterestedVideos?.includes(v.id);
    const isBlocked = profile.blockedArtists?.includes(v.authorId);
    return !isNotInterested && !isBlocked;
  });

  const handleNotInterested = async (videoId: string) => {
    if (!user) return toast.error("Sign in to personalize recommendations");
    await markNotInterested(videoId, user.uid);
    toast.success("We'll show you fewer videos like this");
  };

  const handleBlockArtist = async (artistId: string) => {
    if (!user) return toast.error("Sign in to block artists");
    await blockArtist(artistId, user.uid);
    toast.success("We won't recommend this artist anymore");
  };

  return (
    <div className="pt-20 pb-10 px-4 md:px-8 max-w-[2000px] mx-auto">
      <div className="sticky top-16 bg-background/95 backdrop-blur z-40 py-3 mb-6">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2">
            <Button 
              variant={selectedCategory === "All" ? "default" : "secondary"}
              size="sm"
              className="rounded-lg"
              onClick={() => setSelectedCategory("All")}
            >
              All
            </Button>
            {CATEGORIES.map(cat => (
              <Button 
                key={cat}
                variant={selectedCategory === cat ? "default" : "secondary"}
                size="sm"
                className="rounded-lg"
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="invisible" />
        </ScrollArea>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-4 gap-y-8">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <div className="aspect-video bg-muted animate-pulse rounded-xl" />
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-muted animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                  <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <h2 className="text-2xl font-bold mb-2">No videos found</h2>
          <p className="text-muted-foreground">Be the first to upload a video in this category!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-4 gap-y-8">
          {filteredVideos.map(video => (
            <div key={video.id} className="relative group">
              <VideoCard video={video} />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <DropdownMenu>
                  <DropdownMenuTrigger className="bg-black/60 text-white p-1 rounded-full hover:bg-black/80">
                    <MoreHorizontal className="w-4 h-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleNotInterested(video.id)}>
                      Not interested
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBlockArtist(video.authorId)}>
                      Don't recommend channel
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
