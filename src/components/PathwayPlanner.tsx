import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, BookOpen, MapPin, Heart, Target, ExternalLink, Volume2, User, Settings, LogOut } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

interface Opportunity {
  id: string;
  name: string;
  type?: string;
  min_grade?: number;
  max_grade?: number;
  interests?: string[];
  needs?: string[];
  zip_codes?: string[];
  is_online?: boolean;
  url?: string;
  description?: string;
}

export default function PathwayPlanner() {
  console.log('PathwayPlanner component loaded - using database version');
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [matches, setMatches] = useState<Opportunity[]>([]);
  
  // Form data
  const [grade, setGrade] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [interests, setInterests] = useState("");
  const [needs, setNeeds] = useState("");

  // Load user profile and opportunities on component mount
  useEffect(() => {
    console.log('PathwayPlanner useEffect running');
    if (user) {
      loadProfile();
    }
    loadOpportunities();
  }, [user, toast]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProfile(data);
        // Pre-fill form with profile data
        setGrade(data.grade?.toString() || '');
        setZipCode(data.zip_code || '');
        setInterests(data.interests?.join(', ') || '');
        setNeeds(data.needs?.join(', ') || '');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadOpportunities = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*')
        .order('name');

      if (error) throw error;

      setOpportunities(data || []);
      toast({
        title: "Success!",
        description: `Loaded ${data?.length || 0} opportunities from database`,
      });
    } catch (error) {
      console.error('Error loading opportunities:', error);
      toast({
        title: "Error",
        description: "Failed to load opportunities from database",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) {
      toast({
        title: "Not supported",
        description: "Text-to-speech not supported in this browser",
        variant: "destructive",
      });
      return;
    }

    // Stop any current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 0.8;

    window.speechSynthesis.speak(utterance);
    
    toast({
      title: "Reading aloud",
      description: "Playing description audio",
    });
  };

  const quickDemo = () => {
    setGrade("9");
    setZipCode("19121");
    setInterests("STEM");
    setNeeds("Summer Programs");
    toast({
      title: "Demo data filled!",
      description: "Ready to search for opportunities",
    });
  };

  const findMatches = async () => {
    if (!grade || !zipCode || !interests || !needs) {
      toast({
        title: "Missing information",
        description: "Please fill in all student filter fields",
        variant: "destructive",
      });
      return;
    }

    if (!/^\d{5}$/.test(zipCode)) {
      toast({
        title: "Invalid ZIP code",
        description: "Please enter a valid 5-digit ZIP code",
        variant: "destructive",
      });
      return;
    }

    if (opportunities.length === 0) {
      toast({
        title: "No data loaded",
        description: "No opportunities available in database",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const gradeLevel = parseInt(grade);
      const interestKeywords = interests.toLowerCase().split(',').map(i => i.trim());
      const needKeywords = needs.toLowerCase().split(',').map(n => n.trim());
      
      const filteredMatches = opportunities.filter(opportunity => {
        // Grade filter
        const minGrade = opportunity.min_grade || 0;
        const maxGrade = opportunity.max_grade || 12;
        const gradeMatch = gradeLevel >= minGrade && gradeLevel <= maxGrade;
        
        // ZIP code filter
        const zipMatch = opportunity.zip_codes?.some(zip => 
          zip.toLowerCase() === zipCode.toLowerCase() || zip.toLowerCase() === "citywide"
        );
        
        // Interest filter
        const interestMatch = opportunity.interests?.some(oppInterest =>
          interestKeywords.some(keyword => 
            oppInterest.toLowerCase().includes(keyword)
          )
        );
        
        // Need filter
        const needMatch = opportunity.needs?.some(oppNeed =>
          needKeywords.some(keyword => 
            oppNeed.toLowerCase().includes(keyword)
          )
        );
        
        return gradeMatch && zipMatch && (interestMatch || needMatch);
      });

      setMatches(filteredMatches);
      toast({
        title: `Found ${filteredMatches.length} matches!`,
        description: "Check the results below",
      });
    } catch (error) {
      toast({
        title: "Search error",
        description: "Something went wrong while finding matches",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen gradient-subtle">
      {/* Hero Section */}
      <div className="gradient-hero text-white py-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* User Navigation */}
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-white/80">Welcome back,</p>
                <p className="font-semibold">
                  {profile ? `${profile.first_name} ${profile.last_name}` : user?.email}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/profile">
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/20">
                  <Settings className="w-4 h-4 mr-2" />
                  Profile
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={signOut} className="text-white hover:bg-white/20">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>

          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Pathway Planner
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-8">
              Discover opportunities that match your goals, interests, and location
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2">
                <BookOpen className="h-4 w-4" />
                Educational Programs
              </div>
              <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2">
                <Target className="h-4 w-4" />
                Career Opportunities
              </div>
              <div className="flex items-center gap-2 bg-white/20 rounded-full px-4 py-2">
                <MapPin className="h-4 w-4" />
                Local & Online Options
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Database Status Section */}
        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              Opportunities Database
            </CardTitle>
            <CardDescription>
              Opportunities are automatically loaded from your Supabase database
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={loadOpportunities}
                disabled={isLoading}
                className="bg-primary hover:bg-primary/90"
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Refresh Data
              </Button>
            </div>
            {opportunities.length > 0 && (
              <div className="p-4 bg-success-soft rounded-lg">
                <p className="text-success-foreground font-medium">
                  ✅ Loaded {opportunities.length} opportunities from database!
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Student Filters Section */}
        <Card className="shadow-medium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-secondary" />
              Student Profile
            </CardTitle>
            <CardDescription>
              Tell us about yourself to find the best opportunities
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="grade">Grade Level</Label>
                <Select value={grade} onValueChange={setGrade}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your grade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="6">6th Grade</SelectItem>
                    <SelectItem value="7">7th Grade</SelectItem>
                    <SelectItem value="8">8th Grade</SelectItem>
                    <SelectItem value="9">9th Grade</SelectItem>
                    <SelectItem value="10">10th Grade</SelectItem>
                    <SelectItem value="11">11th Grade</SelectItem>
                    <SelectItem value="12">12th Grade</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="zipCode">ZIP Code</Label>
                <Input
                  id="zipCode"
                  placeholder="e.g., 19121"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  maxLength={5}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="interests">Interests</Label>
                <Input
                  id="interests"
                  placeholder="e.g., STEM, Art, Sports"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="needs">Goals & Needs</Label>
                <Input
                  id="needs"
                  placeholder="e.g., Summer Jobs, College Prep"
                  value={needs}
                  onChange={(e) => setNeeds(e.target.value)}
                />
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={findMatches}
                disabled={isSearching}
                className="bg-secondary hover:bg-secondary/90"
              >
                {isSearching && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Find Matches
              </Button>
              <Button variant="outline" onClick={quickDemo}>
                Quick Demo
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {matches.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground">
              Found {matches.length} Matching Opportunities
            </h2>
            <div className="grid gap-6">
              {matches.map((match, index) => (
                <Card key={index} className="shadow-medium hover:shadow-strong transition-smooth">
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="flex-1">
                        <CardTitle className="text-xl">{match.name}</CardTitle>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {match.type && (
                            <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20">
                              {match.type}
                            </Badge>
                          )}
                          {match.is_online && (
                            <Badge variant="default" className="bg-success/10 text-success hover:bg-success/20">
                              Online
                            </Badge>
                          )}
                        </div>
                      </div>
                      {match.url && (
                        <Button size="sm" className="shrink-0" asChild>
                          <a href={match.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Visit
                          </a>
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => speakText(match.description || "No description available")}
                        className="shrink-0"
                      >
                        <Volume2 className="h-4 w-4 mr-2" />
                        Listen
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-4">
                      {match.description || "No description available"}
                    </p>
                    <div className="text-sm text-muted-foreground italic">
                      Matched on: Grade {grade} ✓, ZIP {zipCode} ✓
                      {match.interests?.some(interest => 
                        interests.toLowerCase().split(',').some(userInterest => 
                          interest.toLowerCase().includes(userInterest.trim())
                        )
                      ) && `, Interest "${interests}" ✓`}
                      {match.needs?.some(need =>
                        needs.toLowerCase().split(',').some(userNeed =>
                          need.toLowerCase().includes(userNeed.trim())
                        )
                      ) && `, Need "${needs}" ✓`}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {matches.length === 0 && opportunities.length > 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No matches yet</h3>
              <p className="text-muted-foreground">
                Fill in your student profile and click "Find Matches" to discover opportunities!
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}