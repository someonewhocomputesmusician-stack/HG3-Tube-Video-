import * as React from "react"
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CATEGORIES } from '../types';
import { generateSEOTags } from '../services/gemini';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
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
import { Upload as UploadIcon, X, Sparkles } from 'lucide-react';

export default function Upload() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generatingSEO, setGeneratingSEO] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Other",
    videoUrl: "",
    thumbnailUrl: "",
    tags: [] as string[]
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.videoUrl || !formData.thumbnailUrl) {
      return toast.error("Please provide video and thumbnail URLs");
    }

    setLoading(true);
    try {
      const videoData = {
        ...formData,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || "Anonymous",
        authorPhoto: profile?.photoURL || user.photoURL || "",
        views: Math.floor(Math.random() * 1000), // Start with some views as requested
        likes: [],
        dislikes: [],
        createdAt: Date.now(),
        isRemoved: false
      };

      const docRef = await addDoc(collection(db, 'videos'), videoData);
      toast.success("Video uploaded successfully!");
      navigate(`/watch/${docRef.id}`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to upload video");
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
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Video URL</label>
            <Input 
              placeholder="https://example.com/video.mp4" 
              value={formData.videoUrl}
              onChange={e => setFormData(prev => ({ ...prev, videoUrl: e.target.value }))}
              required
            />
            <p className="text-xs text-muted-foreground">Direct link to mp4/webm file</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Thumbnail URL</label>
            <Input 
              placeholder="https://example.com/thumb.jpg" 
              value={formData.thumbnailUrl}
              onChange={e => setFormData(prev => ({ ...prev, thumbnailUrl: e.target.value }))}
              required
            />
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
            {loading ? "Uploading..." : "Publish Video"}
          </Button>
        </div>
      </form>
    </div>
  );
}
