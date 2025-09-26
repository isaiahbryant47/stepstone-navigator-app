-- Create opportunities table to store program/opportunity data
CREATE TABLE public.opportunities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT,
  min_grade INTEGER,
  max_grade INTEGER,
  interests TEXT[], -- Array of interest tags
  needs TEXT[],     -- Array of needs/goals
  zip_codes TEXT[], -- Array of supported ZIP codes
  is_online BOOLEAN DEFAULT false,
  url TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

-- Create policy to allow everyone to read opportunities (public data)
CREATE POLICY "Anyone can view opportunities" 
ON public.opportunities 
FOR SELECT 
USING (true);

-- Create policy for authenticated users to manage opportunities
-- (You can restrict this to admin users later if needed)
CREATE POLICY "Authenticated users can insert opportunities" 
ON public.opportunities 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update opportunities" 
ON public.opportunities 
FOR UPDATE 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete opportunities" 
ON public.opportunities 
FOR DELETE 
USING (auth.uid() IS NOT NULL);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_opportunities_updated_at
BEFORE UPDATE ON public.opportunities
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.opportunities (name, type, min_grade, max_grade, interests, needs, zip_codes, is_online, url, description) VALUES
('Summer STEM Camp at Temple University', 'Summer Program', 8, 12, 
 ARRAY['STEM', 'Science', 'Technology'], 
 ARRAY['Summer Programs', 'College Prep'], 
 ARRAY['19121', '19122', '19140', 'Citywide'], 
 false, 
 'https://example.com/stem-camp',
 'Intensive 4-week summer program focused on hands-on STEM learning, including robotics, coding, and laboratory research experiences.'),

('Philadelphia Youth Employment Program', 'Job Training', 9, 12,
 ARRAY['Career', 'Business', 'Leadership'],
 ARRAY['Summer Jobs', 'Work Experience'],
 ARRAY['Citywide'],
 false,
 'https://example.com/youth-employment',
 'Paid summer employment opportunities with local businesses, including job readiness training and mentorship.'),

('Creative Arts Workshop Series', 'Arts Program', 7, 11,
 ARRAY['Art', 'Creative', 'Design'],
 ARRAY['Creative Skills', 'Portfolio Building'],
 ARRAY['19121', '19130', '19123'],
 true,
 'https://example.com/arts-workshop',
 'Weekly virtual workshops covering digital art, graphic design, and creative writing with professional artists.');