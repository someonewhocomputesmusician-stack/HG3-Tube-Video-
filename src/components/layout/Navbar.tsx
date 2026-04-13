import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Upload, User, LogOut, Video as VideoIcon, Menu, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '../ui/button';
import { Input } from '../ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

export function Navbar() {
  const { user, profile, signIn, logout } = useAuth();
  const [search, setSearch] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/search?q=${encodeURIComponent(search)}`);
      setIsSearchOpen(false);
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-background border-b z-50 flex items-center px-4 justify-between">
      {isSearchOpen ? (
        <div className="absolute inset-0 bg-background flex items-center px-4 gap-2 z-50">
          <Button variant="ghost" size="icon" onClick={() => setIsSearchOpen(false)}>
            <X className="w-5 h-5" />
          </Button>
          <form onSubmit={handleSearch} className="flex-1 flex relative">
            <Input 
              autoFocus
              placeholder="Search videos..." 
              className="w-full pl-4 pr-12 rounded-full bg-muted/50 border-none focus-visible:ring-1"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button 
              type="submit" 
              variant="ghost" 
              size="icon" 
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full hover:bg-transparent"
            >
              <Search className="w-4 h-4 opacity-50" />
            </Button>
          </form>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="md:hidden">
              <Menu className="w-5 h-5" />
            </Button>
            <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tighter text-primary">
              <div className="bg-primary text-primary-foreground p-1 rounded">
                <VideoIcon className="w-5 h-5" />
              </div>
              <span className="hidden sm:inline">HG3 TUBE</span>
            </Link>
          </div>

          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl mx-8 relative">
            <Input 
              placeholder="Search videos..." 
              className="w-full pl-4 pr-12 rounded-full bg-muted/50 border-none focus-visible:ring-1"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button 
              type="submit" 
              variant="ghost" 
              size="icon" 
              className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full hover:bg-transparent"
            >
              <Search className="w-4 h-4 opacity-50" />
            </Button>
          </form>

          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden"
              onClick={() => setIsSearchOpen(true)}
            >
              <Search className="w-5 h-5" />
            </Button>
            {user ? (
          <>
            <Link 
              to="/upload" 
              className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "hidden sm:flex")}
            >
              <Upload className="w-5 h-5" />
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "relative h-8 w-8 rounded-full")}>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={profile?.photoURL} alt={profile?.displayName} />
                  <AvatarFallback>{profile?.displayName?.charAt(0)}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem className="p-0">
                  <Link to={`/profile/${user.uid}`} className="flex items-center gap-2 w-full px-1.5 py-1">
                    <User className="w-4 h-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem className="p-0">
                  <Link to="/upload" className="flex items-center gap-2 w-full px-1.5 py-1">
                    <Upload className="w-4 h-4" />
                    <span>Upload</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <LogOut className="w-4 h-4 mr-2" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <Button onClick={signIn} className="rounded-full px-6">
            Sign In
          </Button>
        )}
      </div>
    </>
  )}
</nav>
  );
}
