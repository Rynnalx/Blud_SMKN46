const API_BASE = '/api';

export class ApiError extends Error {
  public status: number;
  public code?: string;
  public retryAfterSeconds?: number;
  public isNetworkError: boolean;

  constructor(
    message: string,
    status: number,
    code?: string,
    retryAfterSeconds?: number,
    isNetworkError: boolean = false
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.isNetworkError = isNetworkError;
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem('blud_token');
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('blud_token', token);
  } else {
    localStorage.removeItem('blud_token');
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Terjadi gangguan saat menghubungkan ke server. Silakan coba beberapa saat lagi.',
      0,
      'NETWORK_ERROR',
      undefined,
      true
    );
  }

  if (!response.ok) {
    let errorMsg = 'Terjadi kesalahan sistem';
    let errorCode: string | undefined;
    let retryAfterSeconds: number | undefined;

    const retryHeader = response.headers.get('Retry-After');
    if (retryHeader) {
      const parsed = parseInt(retryHeader, 10);
      if (!Number.isNaN(parsed)) retryAfterSeconds = parsed;
    }

    try {
      const errorData = await response.json();
      if (errorData.message) errorMsg = errorData.message;
      if (errorData.code) errorCode = errorData.code;
      if (typeof errorData.retryAfterSeconds === 'number') {
        retryAfterSeconds = errorData.retryAfterSeconds;
      }
    } catch {
      // response body not JSON
    }

    throw new ApiError(errorMsg, response.status, errorCode, retryAfterSeconds, false);
  }

  return response.json();
}

export async function uploadFile(
  file: File,
  category: 'design' | 'payment_proof',
  trackingToken?: string
): Promise<{ fileId: number; fileName: string; previewUrl: string }> {
  const formData = new FormData();

  if (category === 'payment_proof' && trackingToken) {
    formData.append('proof', file);
    const res = await apiRequest(`/orders/track/${trackingToken}/payment-proof`, {
      method: 'POST',
      body: formData,
    });
    return {
      fileId: res.order.paymentProofFileId,
      fileName: file.name,
      previewUrl: res.order.paymentProofUrl,
    };
  } else {
    formData.append('design', file);
    return apiRequest('/storage/upload-design', {
      method: 'POST',
      body: formData,
    });
  }
}
