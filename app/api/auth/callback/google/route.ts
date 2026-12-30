import { connection } from 'next/server';
import { getAuth } from '@/core/auth';
import { errorResponse } from '@/core/http/errors';

export async function GET(request: Request): Promise<Response> {
  await connection();
  try {
    return await getAuth().handler(request);
  } catch (err) {
    return errorResponse(err, 'GET /api/auth/callback/google');
  }
}
