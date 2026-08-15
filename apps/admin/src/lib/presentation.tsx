import { Badge } from '../components/ui';

const labels: Record<string, string> = {
  ACTIVE: '正常', SUSPENDED: '已停用', CLOSED: '已关闭',
  PENDING: '待处理', VERIFIED: '已认证', APPROVED: '已通过', REJECTED: '已驳回',
  VISIBLE: '公开', HIDDEN: '已隐藏', ARCHIVED: '已归档',
  DRAFT: '草稿', PUBLISHED: '进行中', EXPIRED: '已过期',
  PLANNING: '筹备中', BLOCKED: '有阻塞', COMPLETED: '已完成', CANCELLED: '已取消',
  INITIAL_CONTACT: '初步接洽', NEEDS_CONFIRMED: '需求确认', SOLUTION_DISCUSSION: '方案沟通', COMMERCIAL_NEGOTIATION: '商务洽谈', WON: '已达成',
  LOW: '低风险', MEDIUM: '中风险', HIGH: '高风险', CRITICAL: '严重风险',
  HEALTHY: '运行正常', DEGRADED: '性能下降', ERROR: '异常', UNCONFIGURED: '未配置',
  USER: '普通用户', ADMIN: '超级管理员',
  COOPERATION: '产业合作', TALENT: '人才合作', SUPPLY: '供需合作', INVESTMENT: '投融资',
  LLM: '大模型', SMS: '短信', EMAIL: '邮件',
};

export function label(value?: string | null) { return value ? labels[value] ?? value : '—'; }

export function statusTone(value?: string | null): 'neutral' | 'success' | 'warning' | 'danger' | 'info' {
  if (!value) return 'neutral';
  if (['ACTIVE', 'VERIFIED', 'APPROVED', 'VISIBLE', 'PUBLISHED', 'COMPLETED', 'WON', 'HEALTHY'].includes(value)) return 'success';
  if (['PENDING', 'PLANNING', 'MEDIUM', 'DEGRADED', 'REVIEWING'].includes(value)) return 'warning';
  if (['SUSPENDED', 'REJECTED', 'HIDDEN', 'BLOCKED', 'HIGH', 'CRITICAL', 'ERROR'].includes(value)) return 'danger';
  if (['DRAFT', 'INITIAL_CONTACT', 'NEEDS_CONFIRMED', 'SOLUTION_DISCUSSION', 'COMMERCIAL_NEGOTIATION'].includes(value)) return 'info';
  return 'neutral';
}

export function StatusBadge({ value }: { value?: string | null }) {
  return <Badge tone={statusTone(value)}>{label(value)}</Badge>;
}

export function formatDate(value?: string | Date | null, withTime = false) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('zh-CN', withTime ? { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' } : { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
}

export function formatMoney(value?: number | null) {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0, notation: value >= 1000000 ? 'compact' : 'standard' }).format(value);
}
