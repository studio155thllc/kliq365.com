import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSyncStore } from '@/store/syncStore';
import { seedUsers } from '@/data/seedUsers';
import { AI_AGENTS } from '@/data/aiAgents';
import { Bot, ArrowLeft, Activity, CheckCircle, Circle, Loader2, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const STATUSES = ['active', 'monitoring', 'idle'];
const STATUS_LABELS = { active: 'Active', monitoring: 'Monitoring', idle: 'Idle' };

function formatTime(ms) {
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  return `${Math.floor(min / 60)}h ago`;
}

export default function AdminAgents() {
  const user = useSyncStore((state) => state.user);
  const [agentStates, setAgentStates] = useState({});
  const [tick, setTick] = useState(0);

  const isAdmin =
    user?.role === 'admin' ||
    seedUsers.some((u) => u.username === user?.username && u.role === 'admin');

  useEffect(() => {
    if (!isAdmin) return;
    const initial = {};
    AI_AGENTS.forEach((a, i) => {
      initial[a.id] = {
        status: STATUSES[i % 3],
        lastCheck: Date.now() - Math.random() * 120000,
      };
    });
    setAgentStates(initial);
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
      setAgentStates((prev) => {
        const next = { ...prev };
        const idx = Math.floor(Math.random() * AI_AGENTS.length);
        const agent = AI_AGENTS[idx];
        if (agent && next[agent.id]) {
          next[agent.id] = {
            ...next[agent.id],
            status: STATUSES[(STATUSES.indexOf(next[agent.id].status) + 1) % 3],
            lastCheck: Date.now(),
          };
        }
        return next;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 dark:bg-[#0a0a0f]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Only admins can access AI agents</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0f] p-6">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20">
              <Bot className="w-8 h-8 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                AI Agents
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                Background agents monitoring platform • Admin only
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-4 text-sm text-slate-500 dark:text-slate-400">
          <Shield className="w-4 h-4" />
          <span>These agents run in the background. Only visible to admins.</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AI_AGENTS.map((agent) => {
            const state = agentStates[agent.id];
            const status = state?.status || 'idle';
            const lastCheck = state?.lastCheck || Date.now();
            const isActive = status === 'active' || status === 'monitoring';

            return (
              <Card
                key={agent.id}
                className="overflow-hidden border-slate-200 dark:border-white/10 bg-white dark:bg-white/5"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {isActive ? (
                        <Loader2 className="w-4 h-4 text-emerald-500 animate-spin shrink-0" />
                      ) : status === 'idle' ? (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <Activity className="w-4 h-4 text-indigo-500 shrink-0" />
                      )}
                      <CardTitle className="text-base font-mono truncate">
                        {agent.name}
                      </CardTitle>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                        status === 'active'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : status === 'monitoring'
                            ? 'bg-indigo-500/20 text-indigo-400'
                            : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {STATUS_LABELS[status]}
                    </span>
                  </div>
                  <CardDescription className="text-xs line-clamp-2">
                    {agent.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  {agent.entities.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {agent.entities.slice(0, 5).map((e) => (
                        <span
                          key={e}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400"
                        >
                          {e}
                        </span>
                      ))}
                      {agent.entities.length > 5 && (
                        <span className="text-[10px] text-slate-400">
                          +{agent.entities.length - 5}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">No entity scope</span>
                  )}
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" />
                    Last check {formatTime(Date.now() - lastCheck)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
