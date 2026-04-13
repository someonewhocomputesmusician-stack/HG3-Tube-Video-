import * as React from "react"
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { MoreVertical, Flag } from 'lucide-react';
import { Video } from '../../types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../ui/dropdown-menu';
import { reportContent } from '../../hooks/useFirestore';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

interface VideoCardProps {
  video: Video;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video }) => {
  const { user } = useAuth();

  const handleReport = async () => {
    if (!user) {
      toast.error("Please sign in to report content");
      return;
    }
    try {
      await reportContent({
        targetId: video.id,
        targetType: 'video',
        reporterId: user.uid,
        reason: "Community Guidelines Violation"
      });
      toast.success("Video reported and removed instantly.");
    } catch (e) {
      toast.error("Failed to report video");
    }
  };

  return (
    <div className="group flex flex-col gap-3">
      <Link to={`/watch/${video.id}`} className="relative aspect-video rounded-xl overflow-hidden bg-muted">
        <img 
          src={video.thumbnailUrl} 
          alt={video.title}
          className="object-cover w-full h-full transition-transform group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-medium">
          10:00
        </div>
      </Link>
      
      <div className="flex gap-3 px-1">
        <Link to={`/profile/${video.authorId}`}>
          <Avatar className="w-9 h-9">
            <AvatarImage src={video.authorPhoto} />
            <AvatarFallback>{video.authorName.charAt(0)}</AvatarFallback>
          </Avatar>
        </Link>
        
        <div className="flex-1 min-w-0">
          <Link to={`/watch/${video.id}`}>
            <h3 className="font-semibold leading-tight line-clamp-2 group-hover:text-primary transition-colors">
              {video.title}
            </h3>
          </Link>
          <div className="text-sm text-muted-foreground mt-1">
            <Link to={`/profile/${video.authorId}`} className="hover:text-foreground transition-colors">
              {video.authorName}
            </Link>
            <div className="flex items-center gap-1">
              <span>{video.views.toLocaleString()} views</span>
              <span>•</span>
              <span>{formatDistanceToNow(video.createdAt)} ago</span>
            </div>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
              <MoreVertical className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={handleReport} className="text-destructive focus:text-destructive">
              <Flag className="w-4 h-4 mr-2" />
              <span>Report</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
