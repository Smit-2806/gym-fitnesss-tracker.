// Shared API client mapping to the FastAPI backend endpoints

const API_BASE_URL =
  (typeof window !== "undefined" && (window as any).VITE_API_BASE_URL) ||
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== "undefined" && window.location.hostname
    ? `http://${window.location.hostname}:8000`
    : "http://localhost:8000");

export interface Subscription {
  id: string;
  plan_duration: string;
  start_date: string;
  end_date: string;
  cost_paid: number;
}

export interface MissedReason {
  id: number;
  log_id: number;
  raw_user_note: string;
  category: string | null;
  sub_category: string | null;
  psychological_insight: string | null;
  recovery_mode_active: boolean;
}

export interface GymLog {
  id: number;
  log_date: string;
  attended: boolean;
  check_in_time: string | null;
  is_pending: boolean;
  subscription_id: string | null;
  missed_reason?: MissedReason | null;
}

export interface DashboardResponse {
  total_days_in_subscription: number;
  days_attended: number;
  days_missed: number;
  attendance_rate_pct: number;
  roi_utilisation_pct: number | null;
  recovery_mode_active: boolean;
  current_streak: number;
  behavioral_insights: string[];
  timeline: GymLog[];
}

export async function fetchDashboard(subscriptionId: string): Promise<DashboardResponse> {
  const res = await fetch(`${API_BASE_URL}/api/inferences/dashboard/?subscription_id=${subscriptionId}`);
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("Subscription not found");
    }
    throw new Error("Failed to fetch dashboard data");
  }
  return res.json();
}

export async function checkAthleteIdAvailability(athleteId: string): Promise<{
  available: boolean;
  id: string;
  reason: string | null;
}> {
  if (!athleteId.trim()) return { available: false, id: athleteId, reason: "ID is required" };
  const res = await fetch(`${API_BASE_URL}/api/subscription/check/${encodeURIComponent(athleteId.trim())}`);
  if (!res.ok) {
    return { available: false, id: athleteId, reason: "Server validation error" };
  }
  return res.json();
}

export async function createSubscription(payload: {
  id: string;
  plan_duration: string;
  start_date: string;
  end_date: string;
  cost_paid: number;
}): Promise<Subscription> {
  const res = await fetch(`${API_BASE_URL}/api/subscription/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({ detail: "Failed to create subscription" }));
    throw new Error(errData.detail || "Failed to create subscription");
  }
  return res.json();
}

export async function logAttendance(payload: {
  log_date: string;
  check_in_time: string;
  subscription_id: string;
}): Promise<GymLog> {
  const res = await fetch(`${API_BASE_URL}/api/logs/attend/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorData.detail || "Failed to log morning session");
  }
  return res.json();
}

export async function logMissedSession(payload: {
  log_date: string;
  raw_user_note: string;
  subscription_id: string;
}): Promise<GymLog> {
  const res = await fetch(`${API_BASE_URL}/api/logs/miss/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(errorData.detail || "Failed to log missed session");
  }
  return res.json();
}

export async function fetchSubscription(subscriptionId: string): Promise<Subscription> {
  const res = await fetch(`${API_BASE_URL}/api/subscription/${subscriptionId}`);
  if (!res.ok) {
    throw new Error("Failed to fetch subscription details");
  }
  return res.json();
}

export interface ModelOption {
  id: string;
  name: string;
  owner?: string;
}

export async function fetchAvailableModels(): Promise<ModelOption[]> {
  const res = await fetch(`${API_BASE_URL}/api/inferences/models/`);
  if (!res.ok) {
    return [];
  }
  const data = await res.json();
  return data.models || [];
}

export async function sendChatMessage(payload: {
  model?: string;
  messages: Array<{ role: string; content: string }>;
}): Promise<{ model: string; reply: string }> {
  const res = await fetch(`${API_BASE_URL}/api/inferences/chat/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Failed to get response from AI model");
  }
  return res.json();
}
