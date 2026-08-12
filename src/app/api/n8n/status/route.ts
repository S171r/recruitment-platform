import { NextRequest } from 'next/server';
import { apiResponse, apiError } from '@/lib/api-helpers';
import { getUserFromRequest } from '@/lib/auth';
import connectDB from '@/lib/db';
import ActivityLog from '@/models/ActivityLog';

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return apiError('Unauthorized', 401);

  const n8nBaseUrl = process.env.N8N_BASE_URL || 'http://localhost:5678';
  const apiKey = process.env.N8N_API_KEY;

  try {
    // 1. Check if n8n is running by pinging the health check endpoint
    let isRunning = false;
    try {
      const healthRes = await fetch(`${n8nBaseUrl}/healthz`, { 
        signal: AbortSignal.timeout(1500) 
      });
      isRunning = healthRes.status === 200;
    } catch (e) {
      // Healthz might not be exposed, try root ping
      try {
        const rootRes = await fetch(n8nBaseUrl, { 
          signal: AbortSignal.timeout(1500) 
        });
        isRunning = rootRes.status >= 200 && rootRes.status < 500;
      } catch (err) {
        isRunning = false;
      }
    }

    if (!isRunning) {
      return apiResponse({
        isRunning: false,
        isActive: false,
        status: 'OFFLINE',
        message: 'n8n server is not running locally or unreachable.'
      });
    }

    // 2. If running and API key is provided, query n8n's workflows to check activation status
    if (apiKey) {
      try {
        const workflowsRes = await fetch(`${n8nBaseUrl}/api/v1/workflows`, {
          headers: { 'X-N8N-API-KEY': apiKey },
          signal: AbortSignal.timeout(2000),
        });

        if (workflowsRes.ok) {
          const data = await workflowsRes.json();
          const workflows = data.data || [];
          // Look for our specific workflow
          const targetWorkflow = workflows.find(
            (w: any) => w.name === 'New Resume Email' || w.id === '93ff5d42-2c19-41eb-9762-2d2995352217'
          );

          if (targetWorkflow) {
            return apiResponse({
              isRunning: true,
              isActive: !!targetWorkflow.active,
              status: targetWorkflow.active ? 'ACTIVE' : 'INACTIVE',
              message: targetWorkflow.active 
                ? 'n8n workflow is active and listening for emails.' 
                : 'n8n workflow is loaded but currently deactivated.'
            });
          }

          // Fallback: check if any workflow is active
          const hasActive = workflows.some((w: any) => w.active);
          return apiResponse({
            isRunning: true,
            isActive: hasActive,
            status: hasActive ? 'ACTIVE' : 'INACTIVE',
            message: hasActive 
              ? 'n8n automation is active.' 
              : 'No active workflows found in n8n.'
          });
        }
      } catch (apiErr) {
        // Fallback if API key fails/unauthorized
      }
    }

    // 3. Fallback when n8n is running but no API key is set
    // Check if we have received a webhook ingestion recently (within last 1 hour)
    await connectDB();
    const recentActivity = await ActivityLog.findOne({
      performedByName: 'n8n Automation',
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    }).lean();

    const isActive = !!recentActivity;

    return apiResponse({
      isRunning: true,
      isActive,
      status: isActive ? 'ACTIVE' : 'CONNECTED',
      message: isActive 
        ? 'n8n is running and actively sending webhooks.' 
        : 'n8n is running but has not sent webhooks recently (deactivated).'
    });

  } catch (err) {
    return apiResponse({
      isRunning: false,
      isActive: false,
      status: 'OFFLINE',
      message: 'Failed to verify n8n status.'
    });
  }
}
