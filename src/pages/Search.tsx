import * as React from "react"
import { useSearchParams } from 'react-router-dom';
import { useVideos } from '../hooks/useFirestore';
import { VideoCard } from '../components/video/VideoCard';
import { Search as SearchIcon } from 'lucide-react';

export default function Search() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || "";
  const { videos, loading } = useVideos(undefined, query);

  return (
    <div className="pt-24 pb-10 px-4 md:px-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <SearchIcon className="w-6 h-6 text-muted-foreground" />
        <h1 className="text-2xl font-bold">
          Search results for: <span className="text-primary">"{query}"</span>
        </h1>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex flex-col md:flex-row gap-4 animate-pulse">
              <div className="aspect-video w-full md:w-80 bg-muted rounded-xl" />
              <div className="flex-1 space-y-2 py-2">
                <div className="h-6 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-4 bg-muted rounded w-1/4 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-20">
          <h2 className="text-xl font-semibold">No results found</h2>
          <p className="text-muted-foreground mt-2">Try different keywords or check your spelling.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
