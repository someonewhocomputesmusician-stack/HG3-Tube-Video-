import * as React from "react"
import { useState } from 'react';
import { useVideos } from '../hooks/useFirestore';
import { VideoCard } from '../components/video/VideoCard';
import { CATEGORIES } from '../types';
import { Button } from '../components/ui/button';
import { ScrollArea, ScrollBar } from '../components/ui/scroll-area';

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const { videos, loading } = useVideos(selectedCategory);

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
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <h2 className="text-2xl font-bold mb-2">No videos found</h2>
          <p className="text-muted-foreground">Be the first to upload a video in this category!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-4 gap-y-8">
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
