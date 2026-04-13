import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Video } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { toggleLike, incrementViews, reportContent } from '../hooks/useFirestore';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ThumbsUp, ThumbsDown, Share2, Flag, Play, Pause, Volume2, VolumeX, Maximize, RotateCcw, RotateCw, Settings, MoreHorizontal } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { getRecommendations } from '../services/gemini';
import { VideoCard } from '../components/video/VideoCard';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuLabel
} from '../components/ui/dropdown-menu';
import { markNotInterested, blockArtist } from '../hooks/useFirestore';
import { cn } from '../lib/utils';

export default function Watch() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [video, setVideo] = useState<Video | null>(null);
  const [recommendations, setRecommendations] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  // Video Player State
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [quality, setQuality] = useState('Auto');
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (!id) return;

    const unsub = onSnapshot(doc(db, 'videos', id), (docSnap) => {
      if (docSnap.exists()) {
        const videoData = { id: docSnap.id, ...docSnap.data() } as Video;
        
        // Privacy Check
        const isOwner = user?.uid === videoData.authorId;
        if (videoData.isRemoved || (videoData.privacy === 'private' && !isOwner)) {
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

  // Player Controls
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (value: number[]) => {
    if (videoRef.current) {
      videoRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handlePlaybackSpeedChange = (value: string) => {
    const speed = parseFloat(value);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      setPlaybackSpeed(speed);
    }
  };

  const handleQualityChange = (value: string) => {
    setQuality(value);
    toast.info(`Quality changed to ${value}`);
  };

  const toggleCaptions = (checked: boolean) => {
    setCaptionsEnabled(checked);
    toast.info(`Captions ${checked ? 'enabled' : 'disabled'}`);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  const handleNotInterested = async (videoId: string) => {
    if (!user) return toast.error("Sign in to personalize recommendations");
    await markNotInterested(videoId, user.uid);
    setRecommendations(prev => prev.filter(v => v.id !== videoId));
    toast.success("We'll show you fewer videos like this");
  };

  const handleBlockArtist = async (artistId: string) => {
    if (!user) return toast.error("Sign in to block artists");
    await blockArtist(artistId, user.uid);
    setRecommendations(prev => prev.filter(v => v.authorId !== artistId));
    toast.success("We won't recommend this artist anymore");
  };

  return (
    <div className="pt-20 pb-10 px-4 md:px-8 max-w-[1800px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div 
          ref={containerRef}
          className="group relative aspect-video bg-black rounded-xl overflow-hidden shadow-2xl cursor-pointer"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => isPlaying && setShowControls(false)}
          onClick={togglePlay}
        >
          <video 
            ref={videoRef}
            src={video.videoUrl} 
            className="w-full h-full"
            poster={video.thumbnailUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={() => setIsPlaying(false)}
          />

          {/* Custom Controls Overlay */}
          <div className={cn(
            "absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-4 transition-opacity duration-300",
            showControls ? "opacity-100" : "opacity-0 pointer-events-none"
          )} onClick={(e) => e.stopPropagation()}>
            
            {/* Seek Bar */}
            <div className="mb-4">
              <input
                type="range"
                value={currentTime}
                max={duration}
                step={0.1}
                onChange={(e) => handleSeek([parseFloat(e.target.value)])}
                className="w-full h-1 accent-primary cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={togglePlay} className="text-white hover:bg-white/20">
                  {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
                </Button>
                
                <div className="flex items-center gap-2 group/volume">
                  <Button variant="ghost" size="icon" onClick={toggleMute} className="text-white hover:bg-white/20">
                    {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </Button>
                  <div className="w-0 overflow-hidden group-hover/volume:w-24 transition-all duration-300">
                    <input
                      type="range"
                      value={isMuted ? 0 : volume}
                      max={1}
                      step={0.01}
                      onChange={(e) => handleVolumeChange([parseFloat(e.target.value)])}
                      className="w-20 h-1 accent-white cursor-pointer"
                    />
                  </div>
                </div>

                <div className="text-white text-sm font-medium">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
                      <Settings className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>Video Settings</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        <span>Playback Speed</span>
                        <span className="ml-auto text-xs text-muted-foreground">{playbackSpeed}x</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuRadioGroup value={playbackSpeed.toString()} onValueChange={handlePlaybackSpeedChange}>
                          {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                            <DropdownMenuRadioItem key={speed} value={speed.toString()}>
                              {speed === 1 ? 'Normal' : `${speed}x`}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        <span>Quality</span>
                        <span className="ml-auto text-xs text-muted-foreground">{quality}</span>
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuRadioGroup value={quality} onValueChange={handleQualityChange}>
                          {['Auto', '1080p', '720p', '480p', '360p', '144p'].map((q) => (
                            <DropdownMenuRadioItem key={q} value={q}>
                              {q}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuSeparator />
                    
                    <DropdownMenuCheckboxItem
                      checked={captionsEnabled}
                      onCheckedChange={toggleCaptions}
                    >
                      Captions / Subtitles
                    </DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button variant="ghost" size="icon" onClick={toggleFullscreen} className="text-white hover:bg-white/20">
                  <Maximize className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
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
          {recommendations.length > 0 ? (
            recommendations.map(v => (
              <div key={v.id} className="relative group">
                <VideoCard video={v} />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <DropdownMenu>
                    <DropdownMenuTrigger className="bg-black/60 text-white p-1 rounded-full hover:bg-black/80">
                      <MoreHorizontal className="w-4 h-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleNotInterested(v.id)}>
                        Not interested
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleBlockArtist(v.authorId)}>
                        Don't recommend channel
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))
          ) : (
            <p className="text-muted-foreground text-sm italic">AI is analyzing your preferences for recommendations...</p>
          )}
        </div>
      </div>
    </div>
  );
}
