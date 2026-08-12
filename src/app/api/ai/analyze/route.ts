import { NextRequest } from 'next/server';
import { analyzeCandidate, AnalysisInput } from '@/lib/ai-engine';
import { apiResponse, apiError } from '@/lib/api-helpers';

// POST /api/ai/analyze — on-demand AI analysis
export async function POST(req: NextRequest) {
  try {
    const body: AnalysisInput = await req.json();
    if (!body.resumeText) return apiError('resumeText is required');
    const result = analyzeCandidate(body);
    return apiResponse(result);
  } catch (err) {
    return apiError('Analysis failed', 500, err instanceof Error ? err.message : err);
  }
}
