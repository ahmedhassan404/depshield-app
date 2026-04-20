import { API_ROUTES } from '@/constants/api';
import { fetchJson } from './http';

export async function getTyposquattingResult(packageName: string): Promise<{
  isTyposquat: boolean; target?: string; similarity?: number;
}> {
  try {
    const url = `${API_ROUTES.npmPackage(packageName)}/typosquat`;
    const { res, data } = await fetchJson<{
      success: boolean;
      data?: { isTyposquat: boolean; name?: string };
    }>(url);
    if (res.ok && data?.success && data.data) {
      return { isTyposquat: data.data.isTyposquat };
    }
  } catch (err) {
    console.error('Failed to check typosquatting', err);
  }
  return { isTyposquat: false };
}
