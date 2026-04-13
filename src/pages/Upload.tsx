import { useState, ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CATEGORIES, DISTRIBUTION_PLATFORMS } from '../types';
import { generateSEOTags } from '../services/gemini';
import { addDoc, collection } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { toast } from 'sonner';
import { Upload as UploadIcon, X, Sparkles, FileVideo, Image as ImageIcon, CheckCircle2, Globe, Lock, EyeOff, Tv } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Upload() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generatingSEO, setGeneratingSEO] = useState(false);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [thumbProgress, setThumbProgress] = useState(0);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Other",
    tags: [] as string[],
    privacy: 'public' as 'public' | 'unlisted' | 'private',
    distributionTargets: [] as string[]
  });

  if (!user) {
    return (
      <div className="pt-32 text-center">
        <h2 className="text-2xl font-bold">Please sign in to upload</h2>
        <Button onClick={() => navigate('/')} className="mt-4">Go Home</Button>
      </div>
    );
  }

  const handleGenerateSEO = async () => {
    if (!formData.title || !formData.description) {
      return toast.error("Please provide a title and description first");
    }
    setGeneratingSEO(true);
    try {
      const tags = await generateSEOTags(formData.title, formData.description);
      setFormData(prev => ({ ...prev, tags }));
      toast.success("AI SEO tags generated!");
    } catch (e) {
      toast.error("Failed to generate SEO tags");
    } finally {
      setGeneratingSEO(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!videoFile || !thumbFile) {
      return toast.error("Please select both a video and a thumbnail file");
    }

    setLoading(true);
    try {
      // 1. Upload Thumbnail
      const thumbRef = ref(storage, `thumbnails/${user.uid}_${Date.now()}_${thumbFile.name}`);
      const thumbUploadTask = uploadBytesResumable(thumbRef, thumbFile);
      
      const thumbUrl = await new Promise<string>((resolve, reject) => {
        thumbUploadTask.on('state_changed', 
          (snapshot) => setThumbProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
          reject,
          () => getDownloadURL(thumbUploadTask.snapshot.ref).then(resolve)
        );
      });

      // 2. Upload Video
      const videoRef = ref(storage, `videos/${user.uid}_${Date.now()}_${videoFile.name}`);
      const videoUploadTask = uploadBytesResumable(videoRef, videoFile);
      
      const videoUrl = await new Promise<string>((resolve, reject) => {
        videoUploadTask.on('state_changed', 
          (snapshot) => setVideoProgress((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
          reject,
          () => getDownloadURL(videoUploadTask.snapshot.ref).then(resolve)
        );
      });

      // 3. Save to Firestore
      const videoData = {
        ...formData,
        videoUrl,
        thumbnailUrl: thumbUrl,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || "Anonymous",
        authorPhoto: profile?.photoURL || user.photoURL || "",
        views: Math.floor(Math.random() * 100),
        likes: [],
        dislikes: [],
        createdAt: Date.now(),
        isRemoved: false,
        privacy: formData.privacy,
        distributionTargets: formData.distributionTargets
      };

      const docRef = await addDoc(collection(db, 'videos'), videoData);
      toast.success("Video published successfully!");
      navigate(`/watch/${docRef.id}`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to upload files. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-24 pb-10 px-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Upload Video</h1>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <X className="w-5 h-5" />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Video Title</label>
            <Input 
              placeholder="Enter a catchy title" 
              value={formData.title}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea 
              placeholder="Tell viewers about your video" 
              className="min-h-[150px]"
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Category</label>
            <Select 
              value={formData.category} 
              onValueChange={val => setFormData(prev => ({ ...prev, category: val }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4 text-primary" />
              <h2 className="font-bold">Privacy Settings</h2>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {[
                { id: 'public', label: 'Public', icon: Globe, desc: 'Anyone can search for and view' },
                { id: 'unlisted', label: 'Unlisted', icon: EyeOff, desc: 'Anyone with the link can view' },
                { id: 'private', label: 'Private', icon: Lock, desc: 'Only you can view' }
              ].map((item) => (
                <div 
                  key={item.id}
                  onClick={() => setFormData(prev => ({ ...prev, privacy: item.id as any }))}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all",
                    formData.privacy === item.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50"
                  )}
                >
                  <item.icon className={cn("w-5 h-5 mt-0.5", formData.privacy === item.id ? "text-primary" : "text-muted-foreground")} />
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center gap-2 mb-2">
              <Tv className="w-4 h-4 text-primary" />
              <h2 className="font-bold">Distribution Channels</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Submit your content to major streaming platforms and cable networks.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {DISTRIBUTION_PLATFORMS.map((platform) => (
                <div key={platform} className="flex items-center space-x-2">
                  <input 
                    type="checkbox"
                    id={platform} 
                    checked={formData.distributionTargets.includes(platform)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData(prev => ({
                        ...prev,
                        distributionTargets: checked 
                          ? [...prev.distributionTargets, platform]
                          : prev.distributionTargets.filter(p => p !== platform)
                      }))
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <label 
                    htmlFor={platform} 
                    className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {platform}
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Video File</label>
            <div 
              className={cn(
                "border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-4 transition-colors",
                videoFile ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
              )}
            >
              <input 
                type="file" 
                accept="video/*" 
                className="hidden" 
                id="video-upload"
                onChange={e => setVideoFile(e.target.files?.[0] || null)}
              />
              <label htmlFor="video-upload" className="cursor-pointer flex flex-col items-center gap-2">
                {videoFile ? (
                  <>
                    <FileVideo className="w-10 h-10 text-primary" />
                    <span className="text-sm font-medium text-center line-clamp-1">{videoFile.name}</span>
                    <span className="text-xs text-muted-foreground">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-10 h-10 text-muted-foreground" />
                    <span className="text-sm font-medium">Click to upload video</span>
                    <span className="text-xs text-muted-foreground">MP4, WebM or OGG</span>
                  </>
                )}
              </label>
            </div>
            {loading && videoProgress > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Uploading video...</span>
                  <span>{Math.round(videoProgress)}%</span>
                </div>
                <progress value={videoProgress} max="100" className="w-full h-1 accent-primary" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Thumbnail Image</label>
            <div 
              className={cn(
                "border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-4 transition-colors",
                thumbFile ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
              )}
            >
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                id="thumb-upload"
                onChange={e => setThumbFile(e.target.files?.[0] || null)}
              />
              <label htmlFor="thumb-upload" className="cursor-pointer flex flex-col items-center gap-2">
                {thumbFile ? (
                  <>
                    <ImageIcon className="w-10 h-10 text-primary" />
                    <span className="text-sm font-medium text-center line-clamp-1">{thumbFile.name}</span>
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-10 h-10 text-muted-foreground" />
                    <span className="text-sm font-medium">Click to upload thumbnail</span>
                    <span className="text-xs text-muted-foreground">JPG, PNG or WebP</span>
                  </>
                )}
              </label>
            </div>
            {loading && thumbProgress > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Uploading thumbnail...</span>
                  <span>{Math.round(thumbProgress)}%</span>
                </div>
                <progress value={thumbProgress} max="100" className="w-full h-1 accent-primary" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">SEO Tags</label>
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                className="h-7 gap-1"
                onClick={handleGenerateSEO}
                disabled={generatingSEO}
              >
                <Sparkles className="w-3 h-3" />
                {generatingSEO ? "Generating..." : "AI Generate"}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 p-3 bg-muted rounded-lg min-h-[60px]">
              {formData.tags.map((tag, i) => (
                <span key={i} className="bg-background px-2 py-1 rounded text-xs border flex items-center gap-1">
                  {tag}
                  <button type="button" onClick={() => setFormData(prev => ({ ...prev, tags: prev.tags.filter((_, idx) => idx !== i) }))}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {formData.tags.length === 0 && <span className="text-xs text-muted-foreground italic">No tags yet</span>}
            </div>
          </div>

          <Button type="submit" className="w-full h-12 text-lg" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <UploadIcon className="w-5 h-5 animate-bounce" />
                Publishing...
              </span>
            ) : "Publish Video"}
          </Button>
        </div>
      </form>
    </div>
  );
}
