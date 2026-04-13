import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { VideoCard } from '../components/video/VideoCard';
import { Edit2, Music, Video as VideoIcon, Users, Flag, Globe, Lock, EyeOff } from 'lucide-react';
import { reportContent, useVideos } from '../hooks/useFirestore';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const { user, profile: myProfile } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const isOwnProfile = user?.uid === id;
  const { videos, loading: videosLoading } = useVideos(undefined, undefined, id, isOwnProfile);

  useEffect(() => {
    if (!id) return;

    const unsubProfile = onSnapshot(doc(db, 'users', id), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        if (data.isRemoved) {
          setProfile(null);
        } else {
          setProfile(data);
        }
      }
      setProfileLoading(false);
    });

    return () => unsubProfile();
  }, [id]);

  const handleReport = async () => {
    if (!user || !profile) return;
    await reportContent({
      targetId: profile.uid,
      targetType: 'profile',
      reporterId: user.uid,
      reason: "Artist Guidelines Violation"
    });
    toast.success("Profile removed instantly.");
  };

  if (profileLoading) return <div className="pt-20 text-center">Loading profile...</div>;
  if (!profile) return <div className="pt-20 text-center text-2xl font-bold">Profile not found or removed</div>;

  return (
    <div className="pt-16 min-h-screen bg-background">
      <div className="h-48 md:h-80 bg-muted relative overflow-hidden">
        {profile.bannerUrl ? (
          <img src={profile.bannerUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-primary/20 to-primary/5" />
        )}
        {isOwnProfile && (
          <Button variant="secondary" size="sm" className="absolute bottom-4 right-4 gap-2">
            <Edit2 className="w-4 h-4" />
            Edit Banner
          </Button>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="relative -mt-12 md:-mt-16 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            <Avatar className="w-24 h-24 md:w-40 md:h-40 border-4 border-background shadow-xl">
              <AvatarImage src={profile.photoURL} />
              <AvatarFallback className="text-4xl">{profile.displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="text-center md:text-left mb-2">
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <h1 className="text-3xl font-bold">{profile.artistName || profile.displayName}</h1>
                {profile.isArtist && (
                  <Music className="w-5 h-5 text-primary" />
                )}
              </div>
              <p className="text-muted-foreground">@{profile.displayName.toLowerCase().replace(/\s/g, '')}</p>
              <div className="flex items-center gap-4 mt-2 text-sm font-medium">
                <span>1.2M subscribers</span>
                <span>{videos.length} videos</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-center">
            {isOwnProfile ? (
              <Button className="rounded-full px-8">Edit Profile</Button>
            ) : (
              <>
                <Button className="rounded-full px-8">Subscribe</Button>
                <Button variant="outline" size="icon" className="rounded-full" onClick={handleReport}>
                  <Flag className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        <Tabs defaultValue="videos" className="mt-6">
          <TabsList className="bg-transparent border-b rounded-none w-full justify-start h-auto p-0 gap-8">
            <TabsTrigger value="videos" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-bold">
              Videos
            </TabsTrigger>
            <TabsTrigger value="shorts" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-bold">
              Shorts
            </TabsTrigger>
            <TabsTrigger value="about" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 font-bold">
              About
            </TabsTrigger>
          </TabsList>

          <TabsContent value="videos" className="pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
              {videos.map(video => (
                <div key={video.id} className="relative group">
                  <VideoCard video={video} />
                  {isOwnProfile && (
                    <div className="absolute top-2 left-2 flex gap-1">
                      <div className={cn(
                        "p-1.5 rounded-full backdrop-blur-md text-white shadow-lg",
                        video.privacy === 'public' ? "bg-green-500/80" : 
                        video.privacy === 'unlisted' ? "bg-blue-500/80" : "bg-red-500/80"
                      )}>
                        {video.privacy === 'public' && <Globe className="w-3.5 h-3.5" />}
                        {video.privacy === 'unlisted' && <EyeOff className="w-3.5 h-3.5" />}
                        {video.privacy === 'private' && <Lock className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {videos.length === 0 && !videosLoading && (
              <div className="text-center py-20 text-muted-foreground">
                No videos uploaded yet.
              </div>
            )}
          </TabsContent>

          <TabsContent value="about" className="pt-6 max-w-2xl">
            <h3 className="font-bold text-lg mb-2">Description</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">
              {profile.bio || "No description provided."}
            </p>
            
            <div className="mt-8 space-y-4">
              <h3 className="font-bold text-lg">Details</h3>
              <div className="flex items-center gap-3 text-sm">
                <Users className="w-4 h-4 opacity-70" />
                <span>Joined {new Date(profile.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <VideoIcon className="w-4 h-4 opacity-70" />
                <span>{videos.length} total views</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
