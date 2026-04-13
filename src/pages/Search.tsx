import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useVideos, useArtists } from '../hooks/useFirestore';
import { VideoCard } from '../components/video/VideoCard';
import { Search as SearchIcon, Music, MoreHorizontal } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Link } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../contexts/AuthContext';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../components/ui/dropdown-menu';
import { markNotInterested, blockArtist } from '../hooks/useFirestore';
import { toast } from 'sonner';

export default function Search() {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || "";
  const { videos, loading: videosLoading } = useVideos(undefined, query);
  const { artists, loading: artistsLoading } = useArtists(query);

  const loading = videosLoading || artistsLoading;

  const filteredVideos = videos.filter(v => {
    if (!user || !profile) return true;
    const isNotInterested = profile.notInterestedVideos?.includes(v.id);
    const isBlocked = profile.blockedArtists?.includes(v.authorId);
    return !isNotInterested && !isBlocked;
  });

  const filteredArtists = artists.filter(a => {
    if (!user || !profile) return true;
    return !profile.blockedArtists?.includes(a.uid);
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
    <div className="pt-24 pb-10 px-4 md:px-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <SearchIcon className="w-6 h-6 text-muted-foreground" />
        <h1 className="text-2xl font-bold">
          Search results for: <span className="text-primary">"{query}"</span>
        </h1>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-8">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="videos">Videos ({filteredVideos.length})</TabsTrigger>
          <TabsTrigger value="artists">Artists ({filteredArtists.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-12">
          {filteredArtists.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Music className="w-5 h-5" />
                Artists
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredArtists.map(artist => (
                  <Link 
                    key={artist.uid} 
                    to={`/profile/${artist.uid}`}
                    className="flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <Avatar className="w-16 h-16">
                      <AvatarImage src={artist.photoURL} />
                      <AvatarFallback>{artist.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <h3 className="font-bold truncate">{artist.artistName || artist.displayName}</h3>
                      <p className="text-sm text-muted-foreground">Artist</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-xl font-bold mb-4">Videos</h2>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="aspect-video bg-muted rounded-xl animate-pulse" />
                    <div className="h-4 bg-muted rounded w-3/4 animate-pulse" />
                    <div className="h-3 bg-muted rounded w-1/2 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : filteredVideos.length === 0 && filteredArtists.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-xl font-semibold">No results found</h2>
                <p className="text-muted-foreground mt-2">Try different keywords or check your spelling.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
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
          </section>
        </TabsContent>

        <TabsContent value="videos">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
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
          {filteredVideos.length === 0 && !loading && (
            <div className="text-center py-20 text-muted-foreground">No videos found.</div>
          )}
        </TabsContent>

        <TabsContent value="artists">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredArtists.map(artist => (
              <Link 
                key={artist.uid} 
                to={`/profile/${artist.uid}`}
                className="flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors"
              >
                <Avatar className="w-16 h-16">
                  <AvatarImage src={artist.photoURL} />
                  <AvatarFallback>{artist.displayName.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h3 className="font-bold truncate">{artist.artistName || artist.displayName}</h3>
                  <p className="text-sm text-muted-foreground">Artist</p>
                </div>
              </Link>
            ))}
          </div>
          {filteredArtists.length === 0 && !loading && (
            <div className="text-center py-20 text-muted-foreground">No artists found.</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
